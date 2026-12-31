import type { Metadata } from 'next';
import { LEGAL_CONFIG } from '@/lib/legal-config';

export const SITE_URL = LEGAL_CONFIG.websiteUrl;

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  /** Pakai judul apa adanya, tanpa akhiran "| Hiqeo". */
  absoluteTitle?: boolean;
  type?: 'website' | 'article';
  /** Isi false bila rutenya punya `opengraph-image.tsx` sendiri. */
  defaultImage?: boolean;
}

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = 'website',
  defaultImage = true,
}: PageMetadataInput): Metadata {
  const url = `${SITE_URL}${path}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    // `openGraph` halaman menggantikan milik induk seluruhnya, jadi gambarnya ditulis lagi di sini.
    openGraph: {
      title: absoluteTitle ? title : `${title} | ${LEGAL_CONFIG.brandName}`,
      description,
      url,
      siteName: LEGAL_CONFIG.brandName,
      locale: 'id_ID',
      type,
      ...(defaultImage
        ? {
            images: [
              {
                url: `${SITE_URL}/opengraph-image`,
                width: 1200,
                height: 630,
                alt: 'Hiqeo, aplikasi navigasi gunung offline',
              },
            ],
          }
        : {}),
    },
    twitter: { card: 'summary_large_image' },
  };
}
