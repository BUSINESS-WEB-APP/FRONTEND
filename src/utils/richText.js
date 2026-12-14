const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'H1',
  'H2',
  'H3',
  'H4',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'UL',
  'OL',
  'LI',
  'A',
  'BLOCKQUOTE',
]);

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isSafeUrl(href) {
  const clean = String(href || '').trim();
  if (!clean) return false;
  if (clean.startsWith('/') || clean.startsWith('#')) return true;
  return /^(https?:|mailto:|tel:)/i.test(clean);
}

function cleanNode(node, doc) {
  if (node.nodeType === 3) {
    return doc.createTextNode(node.textContent || '');
  }
  if (node.nodeType !== 1) return null;

  const tag = node.tagName.toUpperCase();
  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') {
    return null;
  }

  // Convert bare <div> from contentEditable into <p> when top-level or unwrap
  const mappedTag = tag === 'DIV' ? 'P' : tag;

  if (!ALLOWED_TAGS.has(mappedTag)) {
    const frag = doc.createDocumentFragment();
    Array.from(node.childNodes).forEach((child) => {
      const cleaned = cleanNode(child, doc);
      if (cleaned) frag.appendChild(cleaned);
    });
    return frag;
  }

  const el = doc.createElement(mappedTag.toLowerCase());
  if (mappedTag === 'A') {
    const rawHref = node.getAttribute('href') || '';
    if (isSafeUrl(rawHref)) {
      el.setAttribute('href', rawHref.trim());
      if (/^https?:/i.test(rawHref.trim())) {
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }
  }

  Array.from(node.childNodes).forEach((child) => {
    const cleaned = cleanNode(child, doc);
    if (cleaned) el.appendChild(cleaned);
  });

  return el;
}

/**
 * Sanitizes HTML produced by the CMS rich text editor to allowlist tags & safe links.
 */
export function sanitizeRichHtml(html) {
  const input = String(html || '');
  if (!input.trim()) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return input;
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(input, 'text/html');
  const container = parsed.createElement('div');

  Array.from(parsed.body.childNodes).forEach((child) => {
    const cleaned = cleanNode(child, parsed);
    if (cleaned) container.appendChild(cleaned);
  });

  return container.innerHTML;
}

/**
 * Converts legacy plain-text CMS content (separated by newlines) into clean HTML paragraphs,
 * while preserving and sanitizing content that already contains HTML tags.
 */
export function normalizeToHtml(content) {
  const raw = String(content || '');
  if (!raw.trim()) return '';

  const hasHtmlTags = /<\/?(p|h[1-6]|ul|ol|li|div|br|strong|em|b|i|u|a|blockquote)\b[^>]*>/i.test(
    raw
  );

  if (hasHtmlTags) {
    return sanitizeRichHtml(raw);
  }

  return raw
    .trim()
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block.trim()).replace(/\n/g, '<br />')}</p>`)
    .join('');
}

/**
 * Computes word and character statistics from HTML content.
 */
export function getTextStats(html) {
  const text = String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) return { words: 0, chars: 0 };
  const words = text.split(' ').filter(Boolean).length;
  return { words, chars: text.length };
}
