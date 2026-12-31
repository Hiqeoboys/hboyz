import { SITE_CONFIG } from '@/config/site';
import type { FaqItem } from '@/data/faq';
import { HIQEO_PLANS, planPriceText } from '@/data/hiqeo-content';
import { LEGAL_CONFIG } from '@/lib/legal-config';
import { mountainSummary } from '@/lib/mountain-text';
import type { Mountain } from '@/lib/mountains';
import { SITE_URL } from '@/lib/seo';

export type JsonLdNode = Record<string, unknown>;

export interface Crumb {
  name: string;
  path: string;
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export const ORGANIZATION: JsonLdNode = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: LEGAL_CONFIG.brandName,
  legalName: LEGAL_CONFIG.legalEntity,
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png`, width: 512, height: 512 },
  email: LEGAL_CONFIG.supportEmail,
  sameAs: [SITE_CONFIG.social.instagram, SITE_CONFIG.social.threads],
};

export const WEBSITE: JsonLdNode = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: LEGAL_CONFIG.brandName,
  url: SITE_URL,
  inLanguage: 'id-ID',
  publisher: { '@id': ORGANIZATION_ID },
};

/** Tanpa rating dan `availability`: rating belum ada, dan paket Plus belum bisa dibeli di aplikasi. */
export const MOBILE_APP: JsonLdNode = {
  '@type': 'MobileApplication',
  '@id': `${SITE_URL}/#app`,
  name: LEGAL_CONFIG.brandName,
  description:
    'Aplikasi navigasi gunung offline untuk pendaki di Indonesia: peta jalur, rekam GPS, panduan kembali ke jalur, dan SOS.',
  url: SITE_URL,
  installUrl: `${SITE_URL}/unduh`,
  operatingSystem: 'Android 8.0+',
  applicationCategory: 'NavigationApplication',
  softwareVersion: SITE_CONFIG.androidApkVersion.replace(/^v/i, ''),
  fileSize: SITE_CONFIG.androidApkSize,
  inLanguage: 'id-ID',
  publisher: { '@id': ORGANIZATION_ID },
  offers: HIQEO_PLANS.map((plan) => ({
    '@type': 'Offer',
    name: plan.name,
    description: `${planPriceText(plan)}. ${plan.note}.`,
    price: plan.priceAmountIdr,
    priceCurrency: 'IDR',
    url: `${SITE_URL}/langganan`,
  })),
};

export function breadcrumbNode(crumbs: readonly Crumb[]): JsonLdNode {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Beranda', path: '' }, ...crumbs].map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}

export function faqNode(path: string, faqs: readonly FaqItem[]): JsonLdNode {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}${path}#faq`,
    inLanguage: 'id-ID',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export function mountainNode(mountain: Mountain): JsonLdNode {
  const url = `${SITE_URL}/gunung/${mountain.slug}`;
  return {
    '@type': 'Mountain',
    '@id': `${url}#gunung`,
    name: mountain.name,
    description: mountainSummary(mountain),
    url,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: mountain.lat,
      longitude: mountain.lng,
      elevation: mountain.elevationM,
    },
    containedInPlace: mountain.provinces.map((name) => ({
      '@type': 'AdministrativeArea',
      name,
      containedInPlace: { '@type': 'Country', name: 'Indonesia' },
    })),
    ...(mountain.elevationSource ? { sameAs: mountain.elevationSource } : {}),
  };
}
