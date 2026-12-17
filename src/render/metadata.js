import { publicUrl } from '../project/public-urls.js';
import { imageMediaType } from '../project/image-types.js';
import { escapeHtml, htmlFragment, jsonLdFragment } from './template.js';

const escape = escapeHtml;
function meta(attribute, name, content) {
  return `<meta ${attribute}="${escape(name)}" content="${escape(content)}">`;
}

export function metadataFragment(project, page, locale, view, assets) {
  const content = page.content[locale];
  const route = page.routes[locale];
  const image = (key) => assets.find((asset) => asset.key === key && asset.kind === 'image');
  const absolute = (asset) => new URL(asset.href, project.config.origin).href;
  const graph = [
    {
      '@type': 'WebSite', '@id': `${publicUrl(project.config)}#website`, url: publicUrl(project.config),
      name: project.config.site.name, description: project.shared[locale].summary,
      inLanguage: project.languages.locales.map(({ code }) => code),
    },
    {
      '@type': 'WebPage', '@id': `${route.canonicalUrl}#webpage`, url: route.canonicalUrl,
      name: content.title, description: content.description, inLanguage: locale, dateModified: content.updatedAt,
      isPartOf: { '@id': `${publicUrl(project.config)}#website` },
      breadcrumb: { '@id': `${route.canonicalUrl}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList', '@id': `${route.canonicalUrl}#breadcrumb`,
      itemListElement: page.relationships.breadcrumbs.map((key, index) => {
        const ancestor = project.pages.find((entry) => entry.key === key);
        return { '@type': 'ListItem', position: index + 1, name: ancestor.content[locale].title,
          item: ancestor.routes[locale].canonicalUrl };
      }),
    },
  ];
  const tags = [
    '<meta charset="UTF-8">', '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    `<title>${escape(view.derived.metaTitle)}</title>`,
    meta('name', 'description', content.description), meta('name', 'robots', project.config.robots),
    `<link rel="canonical" href="${escape(route.canonicalUrl)}">`,
    `<link rel="alternate" type="text/markdown" href="${escape(route.markdownPath)}">`,
    ...view.derived.alternates.map((entry) => `<link rel="alternate" hreflang="${escape(entry.hreflang)}" href="${escape(entry.href)}">`),
    `<link rel="alternate" hreflang="x-default" href="${escape(view.derived.xDefaultUrl)}">`,
    meta('property', 'og:type', 'website'), meta('property', 'og:url', route.canonicalUrl),
    meta('property', 'og:site_name', project.config.site.name),
  ];
  const og = content.social?.openGraph ?? {};
  tags.push(meta('property', 'og:title', og.title ?? view.derived.metaTitle));
  tags.push(meta('property', 'og:description', og.description ?? content.description));
  const ogImage = image(og.image);
  if (ogImage) {
    tags.push(meta('property', 'og:image', absolute(ogImage)),
      meta('property', 'og:image:alt', ogImage.definition.alt),
      meta('property', 'og:image:width', ogImage.definition.width),
      meta('property', 'og:image:height', ogImage.definition.height));
    const imageUrl = absolute(ogImage);
    const mediaType = imageMediaType(imageUrl);
    if (mediaType) tags.push(meta('property', 'og:image:type', mediaType));
    if (imageUrl.startsWith('https:')) tags.push(meta('property', 'og:image:secure_url', imageUrl));
    graph[1].primaryImageOfPage = { '@type': 'ImageObject', url: absolute(ogImage),
      width: ogImage.definition.width, height: ogImage.definition.height };
  }
  const twitter = content.social?.twitter ?? {};
  const twitterImage = image(twitter.image) ?? ogImage;
  tags.push(meta('name', 'twitter:card', twitter.card ?? (twitterImage ? 'summary_large_image' : 'summary')),
    meta('name', 'twitter:title', twitter.title ?? view.derived.metaTitle),
    meta('name', 'twitter:description', twitter.description ?? content.description));
  if (twitterImage) tags.push(meta('name', 'twitter:image', absolute(twitterImage)),
    meta('name', 'twitter:image:alt', twitterImage.definition.alt));
  tags.push(jsonLdFragment({ '@context': 'https://schema.org', '@graph': graph }).value);
  return htmlFragment(tags.join('\n'));
}
