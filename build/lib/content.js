/* ==========================================================================
   YADA — content loading helpers
   Reads content/*.yml and the Markdown files under content/ (YAML front
   matter + Markdown body).
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { marked } = require('marked');

const ROOT = path.resolve(__dirname, '..', '..');
const CONTENT = path.join(ROOT, 'content');

marked.setOptions({ gfm: true, breaks: false });

/** Turn a heading into a URL-safe id. */
function slugify(text) {
  return String(text)
    .replace(/<[^>]+>/g, '')
    .toLowerCase()
    .replace(/&amp;/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Every heading gets an id, so pages can link to sections (e.g. #documentation).
marked.use({
  renderer: {
    heading(token) {
      const inner = this.parser.parseInline(token.tokens);
      const id = slugify(token.text);
      return '<h' + token.depth + ' id="' + id + '">' + inner + '</h' + token.depth + '>\n';
    }
  }
});

/** Escape for HTML text/attribute contexts. */
function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Read a YAML file. */
function readYaml(rel) {
  return yaml.load(fs.readFileSync(path.join(CONTENT, rel), 'utf8')) || {};
}

/** Split YAML front matter from a Markdown body. */
function parseFrontMatter(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  if (!text.startsWith('---')) {
    return { data: {}, body: text.trim() };
  }
  const end = text.indexOf('\n---', 3);
  if (end === -1) {
    return { data: {}, body: text.trim() };
  }
  const head = text.slice(3, end);
  const rest = text.slice(end + 4).replace(/^\r?\n/, '');
  let data = {};
  try {
    data = yaml.load(head) || {};
  } catch (err) {
    throw new Error('Invalid front matter: ' + err.message);
  }
  return { data, body: rest.trim() };
}

/** Read one Markdown file -> { data, body, html }. */
function readMarkdown(rel) {
  const raw = fs.readFileSync(path.join(CONTENT, rel), 'utf8');
  const { data, body } = parseFrontMatter(raw);
  return { data, body, html: marked.parse(body) };
}

/** Read every .md in a content folder, sorted by `order` then `date` desc. */
function readCollection(folder) {
  const dir = path.join(CONTENT, folder);
  if (!fs.existsSync(dir)) return [];
  const items = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const item = readMarkdown(path.join(folder, file));
      item.file = file;
      item.data.slug = item.data.slug || file.replace(/\.md$/, '');
      return item;
    });
  items.sort((a, b) => {
    const oa = a.data.order == null ? 999 : Number(a.data.order);
    const ob = b.data.order == null ? 999 : Number(b.data.order);
    if (oa !== ob) return oa - ob;
    return String(b.data.date || '').localeCompare(String(a.data.date || ''));
  });
  return items;
}

// Normalise a date value that may be a YAML Date object (js-yaml parses bare
// ISO timestamps into Date) or a plain string into an ISO string.
function isoDate(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/** Format an ISO date as "18 November 2026". */
function humanDate(iso) {
  iso = isoDate(iso);
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
}

/** ISO date -> "18 Nov 2026" for cards. */
function shortDate(iso) {
  iso = isoDate(iso);
  if (!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Number(m[3]) + ' ' + months[Number(m[2]) - 1] + ' ' + m[1];
}

/** Trim text to a maximum character count on a word boundary. */
function clamp(text, max) {
  const s = String(text || '').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:.]$/, '') + '…';
}

module.exports = {
  ROOT,
  CONTENT,
  esc,
  readYaml,
  readMarkdown,
  readCollection,
  parseFrontMatter,
  humanDate,
  shortDate,
  clamp,
  slugify
};
