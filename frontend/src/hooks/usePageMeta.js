import { useEffect } from 'react';

function upsertMeta(attrName, attrValue, content) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Manages document metadata safely per route.
 * Public routes opt into indexing and social sharing metadata;
 * authenticated/private routes strictly enforce noindex, nofollow, noarchive
 * and omit canonical and social sharing URLs so private data is never exposed.
 */
export function usePageMeta({
  title,
  description = '',
  isPublic = false,
  canonicalPath = '',
}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | RetailQ` : 'RetailQ — Retail Management System';
    document.title = fullTitle;

    const robotsValue = isPublic ? 'index, follow' : 'noindex, nofollow, noarchive';
    upsertMeta('name', 'robots', robotsValue);
    upsertMeta('name', 'googlebot', robotsValue);

    if (isPublic) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const canonicalUrl = canonicalPath ? `${origin}${canonicalPath}` : '';
      const ogImageUrl = origin ? `${origin}/og-retailq.png` : '/og-retailq.png';

      upsertMeta('name', 'description', description);
      upsertCanonical(canonicalUrl);

      upsertMeta('property', 'og:site_name', 'RetailQ');
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:title', fullTitle);
      upsertMeta('property', 'og:description', description);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:image', ogImageUrl);
      upsertMeta('property', 'og:image:alt', 'RetailQ Retail Management System Operations Console');

      upsertMeta('name', 'twitter:card', 'summary_large_image');
      upsertMeta('name', 'twitter:title', fullTitle);
      upsertMeta('name', 'twitter:description', description);
      upsertMeta('name', 'twitter:image', ogImageUrl);
    } else {
      upsertMeta('name', 'description', 'RetailQ authenticated internal operations workspace.');
      upsertCanonical('');
      upsertMeta('property', 'og:title', '');
      upsertMeta('property', 'og:description', '');
      upsertMeta('property', 'og:url', '');
      upsertMeta('property', 'og:image', '');
      upsertMeta('property', 'og:image:alt', '');
      upsertMeta('name', 'twitter:title', '');
      upsertMeta('name', 'twitter:description', '');
      upsertMeta('name', 'twitter:image', '');
    }
  }, [title, description, isPublic, canonicalPath]);
}
