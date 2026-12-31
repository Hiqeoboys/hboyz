import type { GpxCatalogItem } from '@/data/gpx-catalog';
import type { FaqItem } from '@/data/faq';
import {
  formatKm,
  formatMeters,
  formatWalkingTime,
  isTraverse,
  trailPosts,
  type Mountain,
} from '@/lib/mountains';

export const WALKING_TIME_RULE =
  'Waktu jalan dihitung dari 5 km per jam ditambah 1 jam untuk setiap 600 m tanjakan, sekali jalan dan tanpa istirahat.';

const list = new Intl.ListFormat('id-ID', { type: 'conjunction' });

export function formatList(items: readonly string[]): string {
  return list.format(items);
}

function trailFacts(trail: GpxCatalogItem): string {
  return `${formatKm(trail.distanceKm)} dengan tanjakan ${formatMeters(trail.gainM)} m`;
}

/** Ringkasan 40 sampai 60 kata yang bisa dikutip tanpa konteks halaman. */
export function mountainSummary({ name, elevationM, provinces, trails }: Mountain): string {
  const place = `${name} (${formatMeters(elevationM)} mdpl) berada di ${formatList(provinces)}.`;
  const [first] = trails;

  if (trails.length > 1) {
    const shortest = [...trails].sort((a, b) => a.distanceKm - b.distanceKm)[0];
    return `${place} Hiqeo memuat ${trails.length} jalur pendakiannya: ${formatList(trails.map((trail) => trail.via))}. Yang terpendek adalah jalur ${shortest.via}, ${trailFacts(shortest)}, atau sekitar ${formatWalkingTime(shortest.estAscentMin)} jalan tanpa istirahat. Peta, pos, dan profil elevasinya bisa disimpan di ponsel untuk dipakai tanpa sinyal.`;
  }

  if (isTraverse(first)) {
    const [from, to] = first.via.split(' - ');
    return `${place} Hiqeo memuat jalur lintas dari ${from} ke ${to} sepanjang ${trailFacts(first)}. Seluruh lintasan butuh sekitar ${formatWalkingTime(first.estAscentMin)} jalan tanpa istirahat, jadi biasanya dibagi ke beberapa hari. Peta, pos, dan profil elevasinya bisa disimpan di ponsel untuk dipakai tanpa sinyal.`;
  }

  return `${place} Hiqeo memuat jalur ${first.via} sepanjang ${trailFacts(first)}, mulai dari ketinggian ${formatMeters(first.startEleM)} mdpl. Perjalanan ke puncak butuh sekitar ${formatWalkingTime(first.estAscentMin)} jalan tanpa istirahat. Peta, pos, dan profil elevasinya bisa disimpan di ponsel untuk dipakai tanpa sinyal.`;
}

/** Hanya pertanyaan yang jawabannya ada di data gunung itu. */
export function mountainFaqs(mountain: Mountain): FaqItem[] {
  const { name, elevationM, elevationSource, gpxHighestM, trails } = mountain;
  const faqs: FaqItem[] = [
    {
      id: 'ketinggian',
      question: `Berapa ketinggian ${name}?`,
      answer: elevationSource
        ? `${name} setinggi ${formatMeters(elevationM)} mdpl menurut Wikipedia Indonesia. Titik tertinggi di data GPX Hiqeo tercatat ${formatMeters(gpxHighestM)} m, karena ketinggian dari rekaman GPS bisa meleset.`
        : `${name} setinggi ${formatMeters(elevationM)} mdpl. Angka ini adalah titik tertinggi di data GPX Hiqeo.`,
    },
    {
      id: 'waktu',
      question: `Berapa lama mendaki ${name}?`,
      answer: `${trails
        .map((trail) => `Jalur ${trail.via}: sekitar ${formatWalkingTime(trail.estAscentMin)}${isTraverse(trail) ? ' untuk seluruh lintasan' : ''}.`)
        .join(' ')} ${WALKING_TIME_RULE} Beban tas, cuaca, dan waktu bermalam menambah angka itu.`,
    },
  ];

  if (trails.length > 1) {
    const byDistance = [...trails].sort((a, b) => a.distanceKm - b.distanceKm);
    const byGain = [...trails].sort((a, b) => a.gainM - b.gainM);
    faqs.push({
      id: 'jalur-terpendek',
      question: `Jalur ${name} mana yang paling pendek?`,
      answer: `Jalur ${byDistance[0].via}, yaitu ${formatKm(byDistance[0].distanceKm)} sekali jalan. Jalur dengan total tanjakan paling kecil adalah ${byGain[0].via}, yaitu ${formatMeters(byGain[0].gainM)} m.`,
    });
  }

  for (const trail of trails) {
    const posts = trailPosts(trail);
    if (posts.length < 2) continue;
    faqs.push({
      id: `pos-${trail.id}`,
      question: `Ada pos apa saja di jalur ${trail.via}?`,
      answer: `Data GPX Hiqeo mencatat ${posts.length} titik di jalur ${trail.via}: ${formatList(
        posts.map((post) => `${post.name} (${formatMeters(post.eleM)} mdpl)`),
      )}.`,
    });
  }

  return faqs;
}
