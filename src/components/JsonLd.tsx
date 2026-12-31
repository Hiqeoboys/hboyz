import { breadcrumbNode, ORGANIZATION, WEBSITE, type Crumb, type JsonLdNode } from '@/lib/jsonld';

/** Satu `@graph` per halaman. `<` di-escape supaya isi data tidak bisa menutup tag script. */
export function JsonLd({
  crumbs = [],
  nodes = [],
}: {
  crumbs?: readonly Crumb[];
  nodes?: readonly JsonLdNode[];
}) {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [ORGANIZATION, WEBSITE, ...(crumbs.length > 0 ? [breadcrumbNode(crumbs)] : []), ...nodes],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }}
    />
  );
}
