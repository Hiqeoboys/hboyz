// Memeriksa HTML mentah semua URL di sitemap.
// Jalankan: npm run build, npx next start -p 3100, lalu node scripts/check-seo.mjs http://localhost:3100
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';

const BASE = (process.argv[2] ?? 'http://localhost:3100').replace(/\/$/, '');
const SITE = 'https://hiqeo.com';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const PRICES = [...read('src/data/hiqeo-content.ts').matchAll(/priceAmountIdr: (\d+)/g)].map((m) => Number(m[1]));
const MOUNTAIN_COUNT = new Set(
  [...read('src/data/gpx-catalog.ts').matchAll(/"?mountain"?: "([^"]+)"/g)].map((m) => m[1]),
).size;

const problems = [];
const check = (ok, message) => ok || problems.push(message);
const local = (url) => url.replace(SITE, BASE);
const decode = (text) =>
  text
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
const visibleText = (html) =>
  decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

async function pool(items, worker) {
  const queue = [...items];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) await worker(queue.shift());
  }));
}

const titles = new Map();
const descriptions = new Map();
const links = new Set();
const images = new Set();

async function checkPage(url) {
  const response = await fetch(local(url), { redirect: 'manual' });
  const html = await response.text();
  const path = url.slice(SITE.length) || '/';
  const meta = (key) => decode(html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1] ?? '');
  check(response.status === 200, `${path}: status ${response.status}`);

  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const description = meta('description');
  check(title && !titles.has(title), `${path}: judul kosong atau sama dengan ${titles.get(title)}`);
  check(description && !descriptions.has(description), `${path}: deskripsi kosong atau sama dengan ${descriptions.get(description)}`);
  check(description.length <= 200, `${path}: deskripsi ${description.length} karakter`);
  titles.set(title, path);
  descriptions.set(description, path);

  const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
  check(h1 === 1, `${path}: ${h1} <h1>`);
  const main = html.match(/<main[\s>]/g)?.length ?? 0;
  check(main === 1, `${path}: ${main} <main>`);
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  check(canonical === url, `${path}: canonical ${canonical}`);
  check(!meta('robots').includes('noindex'), `${path}: noindex`);
  check(meta('og:title') && meta('og:description') && meta('twitter:card') === 'summary_large_image', `${path}: Open Graph tidak lengkap`);
  check(meta('og:image').startsWith(SITE), `${path}: og:image ${meta('og:image')}`);
  images.add(meta('og:image'));

  const text = visibleText(html);
  check(!text.includes('\u2014'), `${path}: ada em dash`);
  for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) links.add(href);

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  check(blocks.length === 1, `${path}: ${blocks.length} blok JSON-LD`);
  for (const [, raw] of blocks) {
    check(!/aggregateRating|"review"/i.test(raw), `${path}: ada rating atau review`);
    const graph = JSON.parse(raw)['@graph'];
    const ids = new Set(graph.map((node) => node['@id']).filter(Boolean));
    const types = graph.map((node) => node['@type']);
    check(types.includes('Organization') && types.includes('WebSite'), `${path}: tanpa Organization atau WebSite`);
    check(path === '/' || types.includes('BreadcrumbList'), `${path}: tanpa BreadcrumbList`);
    for (const node of graph) {
      const ref = node.publisher?.['@id'] ?? node.isPartOf?.['@id'];
      check(!ref || ids.has(ref), `${path}: rujukan ${ref} tidak ada di graph`);
      if (node['@type'] === 'MobileApplication') {
        check(JSON.stringify(node.offers.map((offer) => offer.price)) === JSON.stringify(PRICES), `${path}: harga JSON-LD berbeda dari HIQEO_PLANS`);
      }
      for (const faq of node.mainEntity ?? []) {
        check(text.includes(faq.name) && text.includes(faq.acceptedAnswer.text), `${path}: FAQ tidak tampil di HTML: ${faq.name}`);
      }
    }
    if (path.startsWith('/gunung/')) check(types.includes('Mountain') && types.includes('FAQPage'), `${path}: tanpa Mountain atau FAQPage`);
  }
}

function statusForHost(host) {
  return new Promise((resolve, reject) => {
    request(`${BASE}/langganan`, { headers: { Host: host } }, (response) => {
      response.resume();
      resolve([response.statusCode, response.headers.location]);
    }).on('error', reject).end();
  });
}

assert(PRICES.length === 4 && MOUNTAIN_COUNT > 0, 'data harga atau katalog tidak terbaca');
const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(urls.length === MOUNTAIN_COUNT + 12, `sitemap berisi ${urls.length} URL`);
check(new Set(urls).size === urls.length, 'sitemap berisi URL ganda');

await pool(urls, checkPage);
await pool(images, async (url) => {
  const response = await fetch(local(url));
  check(response.status === 200 && response.headers.get('content-type') === 'image/png', `${url}: gambar OG ${response.status}`);
});
await pool(links, async (href) => {
  if (href === '/download/android') return;
  const response = await fetch(`${BASE}${href}`, { redirect: 'manual' });
  await response.arrayBuffer();
  check(response.status === 200, `tautan ${href}: ${response.status}`);
});

const robots = await (await fetch(`${BASE}/robots.txt`)).text();
for (const rule of ['User-Agent: GPTBot', 'User-Agent: OAI-SearchBot', 'Disallow: /admin', 'Disallow: /api/', `Sitemap: ${SITE}/sitemap.xml`]) {
  check(robots.includes(rule), `robots.txt tanpa "${rule}"`);
}
for (const file of ['/llms.txt', '/llms-full.txt']) {
  const response = await fetch(`${BASE}${file}`);
  const text = await response.text();
  check(response.status === 200 && text.startsWith('# Hiqeo'), `${file}: ${response.status}`);
  check(PRICES.every((price) => text.includes(`Rp ${price.toLocaleString('id-ID')},`)), `${file}: harga tidak lengkap`);
  check(!/undefined|NaN|\u2014/.test(text), `${file}: ada nilai rusak`);
}

const admin = await fetch(`${BASE}/admin/login`);
check(/<meta name="robots" content="noindex, nofollow"/.test(await admin.text()), '/admin/login: meta noindex tidak ada');
for (const path of ['/admin/login', '/api/auth/me', '/download/android']) {
  const response = await fetch(`${BASE}${path}`, { redirect: 'manual' });
  check(response.headers.get('x-robots-tag')?.includes('noindex'), `${path}: tanpa X-Robots-Tag`);
}
const missing = await fetch(`${BASE}/gunung/tidak-ada`);
check(missing.status === 404, `/gunung/tidak-ada: ${missing.status}`);
const [status, location] = await statusForHost('www.hiqeo.com');
check(status === 308 && location === `${SITE}/langganan`, `www: ${status} ${location}`);

console.log(`${urls.length} URL, ${links.size} tautan, ${images.size} gambar OG diperiksa`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Semua pemeriksaan lolos');
