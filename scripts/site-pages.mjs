// Renders the specification site into site/ next to the schema files.
// ROOT_REDIRECT_URL is empty, so / is the current specification.
// Set it to a URL to send / there instead.
//
// SPDX-License-Identifier: Apache-2.0

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import { Marked } from 'marked';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://github.com/onaro-io/agent-spend-attribution';

export const ROOT_REDIRECT_URL = '';

const CURRENT_VERSION = { version: '0.2.0', date: '2026-10-27', pathname: '/spec/v0.2.0/' };

// Pinned pages are the git tag for that version. v0.1.3 is the published text
// before 0.2.0. v0.1.2 is the last main commit on 2026-10-08. v0.1.1 is SPEC.md
// as added on 2026-09-15.
export const HISTORICAL_VERSIONS = [
  {
    version: '0.1.3',
    date: '2026-10-22',
    pathname: '/spec/v0.1.3/',
    tag: 'v0.1.3',
    rev: 'f58e3644956e526b0cfc3586358eb7c3a157e314',
  },
  {
    version: '0.1.2',
    date: '2026-10-08',
    pathname: '/spec/v0.1.2/',
    tag: 'v0.1.2',
    rev: '43d1d10d486c76af0e76f015bfb9df5ead7c5f29',
  },
  {
    version: '0.1.1',
    date: '2026-09-15',
    pathname: '/spec/v0.1.1/',
    tag: 'v0.1.1',
    rev: '072a0654a9d2e1be72b194d29ed4178587c1c0ab',
  },
];

const VERSION_LINKS = [CURRENT_VERSION, ...HISTORICAL_VERSIONS];

const PAGES = [
  {
    source: 'SPEC.md',
    pathname: '/spec/',
    nav: 'spec',
    title: 'Open Agent Spend Attribution (OASA) Specification',
    spec: true,
  },
  {
    source: 'SPEC.md',
    pathname: '/spec/v0.2.0/',
    nav: 'spec',
    title: 'Open Agent Spend Attribution (OASA) Specification 0.2.0',
    spec: true,
    pinned: true,
    version: '0.2.0',
    date: '2026-10-27',
  },
  {
    source: 'SPEC-0.3.0-draft.md',
    pathname: '/spec/v0.3.0-draft/',
    nav: 'spec',
    title: 'Open Agent Spend Attribution (OASA) Specification 0.3.0-draft',
    spec: true,
    draft: true,
    version: '0.3.0-draft',
    date: '2026-12-18',
  },
  {
    source: 'docs/guides/attribution-best-practices.md',
    pathname: '/guides/attribution-best-practices/',
    nav: 'guide',
    title: 'Attributing agent spend',
  },
  {
    source: 'docs/guides/agent-record.md',
    pathname: '/agent-record/',
    nav: 'record',
    title: 'The Agent Record',
    canonical: 'https://oasaspec.org/agent-record',
  },
  {
    source: 'docs/focus-mapping.md',
    pathname: '/focus-mapping/',
    nav: 'focus',
    title: 'OASA ↔ FOCUS 1.4 Mapping',
  },
  {
    source: 'docs/focus-1-5.md',
    pathname: '/focus-1-5/',
    nav: 'focus15',
    title: 'OASA and FOCUS 1.5',
  },
  {
    source: 'docs/glossary.md',
    pathname: '/glossary/',
    nav: 'glossary',
    title: 'Glossary',
  },
  {
    source: 'docs/contributing.md',
    pathname: '/contributing/',
    nav: 'contributing',
    title: 'Contributing',
  },
];

const NAV = [
  { id: 'spec', href: '/spec/', label: 'Specification' },
  { id: 'guide', href: '/guides/attribution-best-practices/', label: 'Best practices' },
  { id: 'record', href: '/agent-record/', label: 'Agent record' },
  { id: 'focus', href: '/focus-mapping/', label: 'FOCUS 1.4' },
  { id: 'focus15', href: '/focus-1-5/', label: 'FOCUS 1.5' },
  { id: 'glossary', href: '/glossary/', label: 'Glossary' },
  { id: 'contributing', href: '/contributing/', label: 'Contributing' },
];

const PUBLISHED = new Map([
  ...PAGES.filter((page) => !page.pinned).map((page) => [page.source, page.pathname]),
  ['schema/oasa-record.schema.json', '/schema/0.1/oasa-record.schema.json'],
  ['schema/oasa-batch.schema.json', '/schema/0.1/oasa-batch.schema.json'],
  ['schema/0.1.3/oasa-record.schema.json', '/schema/0.1.3/oasa-record.schema.json'],
  ['schema/0.1.3/oasa-batch.schema.json', '/schema/0.1.3/oasa-batch.schema.json'],
  ['schema/0.2.0/oasa-record.schema.json', '/schema/0.2.0/oasa-record.schema.json'],
  ['schema/0.2.0/oasa-batch.schema.json', '/schema/0.2.0/oasa-batch.schema.json'],
  ['schema/0.3.0/oasa-record.schema.json', '/schema/0.3.0/oasa-record.schema.json'],
  ['schema/0.3.0/oasa-batch.schema.json', '/schema/0.3.0/oasa-batch.schema.json'],
  ['SPEC-0.3.0-draft.md', '/spec/v0.3.0-draft/'],
]);

function sitePath(siteDir, pathname) {
  return join(siteDir, pathname.replace(/^\//, ''));
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function relativeUrl(fromPage, toPath) {
  const fromDir = fromPage.endsWith('/') ? fromPage : `${posix.dirname(fromPage)}/`;
  let rel = posix.relative(fromDir, toPath);
  if (rel === '') return './';
  if (toPath.endsWith('/') && !rel.endsWith('/')) rel += '/';
  return rel;
}

function resolveHref(href, sourceRel, pagePath) {
  const hashAt = href.indexOf('#');
  const hash = hashAt >= 0 ? href.slice(hashAt) : '';
  const raw = hashAt >= 0 ? href.slice(0, hashAt) : href;
  if (raw === '') return hash;
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return href;
  const dir = sourceRel.includes('/') ? sourceRel.slice(0, sourceRel.lastIndexOf('/') + 1) : '';
  let resolved = posix.normalize(`${dir}${raw}`);
  if (resolved.startsWith('./')) resolved = resolved.slice(2);
  if (resolved.endsWith('/')) return `${REPO}/tree/main/${resolved.slice(0, -1)}${hash}`;
  const published = PUBLISHED.get(resolved);
  if (published) return `${relativeUrl(pagePath, published)}${hash}`;
  return `${REPO}/blob/main/${resolved}${hash}`;
}

function renderMarkdown(markdown, sourceRel, pagePath) {
  const slugger = new GithubSlugger();
  const parser = new Marked({ gfm: true });
  parser.use({
    walkTokens(token) {
      if (token.type === 'link' && typeof token.href === 'string') {
        token.href = resolveHref(token.href, sourceRel, pagePath);
      }
    },
    renderer: {
      heading(token) {
        const id = slugger.slug(token.text);
        const inner = this.parser.parseInline(token.tokens);
        return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`;
      },
    },
  });
  return labelTableCells(parser.parse(markdown)
    .replaceAll('<table>', '<div class="table-scroll"><table>')
    .replaceAll('</table>', '</table></div>'));
}

function labelTableCells(html) {
  return html.replace(/<div class="table-scroll"><table>([\s\S]*?)<\/table><\/div>/g, (block, inner) => {
    const heads = [...inner.matchAll(/<th>([\s\S]*?)<\/th>/g)].map((match) =>
      escapeHtml(match[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim())
    );
    if (heads.length === 0) return block;
    const labeled = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (row) => {
      if (row.includes('<th>')) return row;
      let index = 0;
      return row.replace(/<td>/g, () => `<td data-label="${heads[index++] || ''}">`);
    });
    return `<div class="table-scroll"><table>${labeled}</table></div>`;
  });
}

function versionHtml(page) {
  const version = page.version || CURRENT_VERSION.version;
  const date = page.date || CURRENT_VERSION.date;
  const others = VERSION_LINKS
    .filter((item) => item.version !== version)
    .map((item) => `<a href="${relativeUrl(page.pathname, item.pathname)}">${item.version}</a> <span class="date">(${item.date})</span>`)
    .join(', ');
  const onCurrent = page.pathname === '/' || page.pathname === '/spec/';
  const pin = onCurrent
    ? ` <a href="${relativeUrl(page.pathname, CURRENT_VERSION.pathname)}">Pinned ${CURRENT_VERSION.version}</a>.`
    : '';
  const current = onCurrent
    ? ''
    : ` <a href="${relativeUrl(page.pathname, '/spec/')}">Current version</a>.`;
  return `<p class="versions">Version ${version} <span class="date">(${date})</span>.${pin}${current} Other versions: ${others}.</p>`;
}

function canonicalUrl(page) {
  if (page.canonical) return page.canonical;
  if (page.spec && ROOT_REDIRECT_URL) {
    return page.pinned ? 'https://www.onaro.io/spec/v0.1.3' : ROOT_REDIRECT_URL;
  }
  return `https://oasaspec.org${page.pathname}`;
}

function splitFrontMatter(markdown) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return { meta: {}, body: markdown };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const cut = line.indexOf(':');
    if (cut === -1) continue;
    meta[line.slice(0, cut).trim()] = line.slice(cut + 1).trim();
  }
  return { meta, body: match[2] };
}

function specRevision(version) {
  try {
    return execFileSync('git', ['rev-parse', '--verify', `v${version}^{}`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    const fallback = HISTORICAL_VERSIONS.find((item) => item.version === version);
    if (!fallback) throw new Error(`no tag v${version} and no committed SPEC.md for that version`);
    return fallback.rev;
  }
}

function specAt(rev) {
  return execFileSync('git', ['show', `${rev}:SPEC.md`], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
}

function renderDocument(page, markdown = readFileSync(join(ROOT, page.source), 'utf8')) {
  const { meta, body } = splitFrontMatter(markdown);
  const article = renderMarkdown(body, page.source, page.pathname);
  const nav = NAV.map((item) => {
    const current = item.id === page.nav ? ' aria-current="page"' : '';
    return `<a href="${relativeUrl(page.pathname, item.href)}"${current}>${item.label}</a>`;
  }).join('\n');
  const versions = page.spec ? versionHtml(page) : '';
  const homeGuide = page.pathname === '/'
    ? `<p class="site-guide"><a href="${relativeUrl(page.pathname, '/agent-record/')}">The Agent Record</a> · <a href="${relativeUrl(page.pathname, '/focus-1-5/')}">OASA and FOCUS 1.5</a> · <a href="${relativeUrl(page.pathname, '/glossary/')}">Glossary</a> · <a href="${relativeUrl(page.pathname, '/spec/v0.3.0-draft/')}">Draft 0.3.0</a></p>\n`
    : '';
  const byline = meta.author ? `<p class="byline">${escapeHtml(meta.author)}</p>\n` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page.title)}</title>
<link rel="canonical" href="${escapeHtml(canonicalUrl(page))}">
<link rel="stylesheet" href="${relativeUrl(page.pathname, '/assets/site.css')}">
</head>
<body>
<header>
<a class="mark" href="${relativeUrl(page.pathname, '/')}">OASA</a>
<p class="tagline">Open Agent Spend Attribution</p>
<nav aria-label="Site">
${nav}
</nav>
</header>
<main>
${versions}
${homeGuide}${byline}${article}
</main>
<footer>
<p>OASA is maintained by <a href="https://www.onaro.io/">Onaro</a>.</p>
</footer>
</body>
</html>
`;
}

function redirectDocument(url) {
  const safe = escapeHtml(url);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Open Agent Spend Attribution</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="${safe}">
<meta http-equiv="refresh" content="0; url=${safe}">
<script>location.replace(${JSON.stringify(url)});</script>
</head>
<body>
<p>OASA</p>
<p><a href="${safe}">Open Agent Spend Attribution</a></p>
</body>
</html>
`;
}

const CSS = `:root {
  color-scheme: light;
  --ink: #1c1917;
  --muted: #57534e;
  --line: #d6d3d1;
  --link: #1e3a8a;
  --paper: #ffffff;
  --code: #f5f5f4;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  color: var(--ink);
  background: var(--paper);
  font-family: Georgia, "Iowan Old Style", Palatino, "Palatino Linotype", serif;
  line-height: 1.55;
}
header, main, footer {
  padding-left: 1.25rem;
  padding-right: 1.25rem;
}
header {
  max-width: 70rem;
  margin: 0 auto;
  padding-top: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--line);
}
.mark {
  color: var(--ink);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-decoration: none;
  font-family: "Segoe UI", system-ui, sans-serif;
}
.tagline {
  margin: 0.15rem 0 0.75rem;
  color: var(--muted);
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 0.95rem;
}
nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 0.95rem;
}
nav a { color: var(--link); }
nav a[aria-current="page"] {
  color: var(--ink);
  text-decoration: none;
  font-weight: 600;
}
main {
  max-width: 70rem;
  margin: 0 auto;
  padding-top: 1.5rem;
  padding-bottom: 3rem;
}
.versions {
  color: var(--muted);
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 0.92rem;
}
h1, h2, h3, h4 { line-height: 1.25; }
a { color: var(--link); }
code, pre {
  font-family: Consolas, ui-monospace, monospace;
  font-size: 0.9em;
}
code { background: var(--code); padding: 0 0.15em; }
pre { background: var(--code); padding: 1rem; overflow-x: auto; }
pre code { background: none; padding: 0; }
.table-scroll { overflow-x: auto; margin: 1rem 0; }
table { border-collapse: collapse; width: 100%; min-width: 36rem; }
th, td {
  border-bottom: 1px solid var(--line);
  text-align: left;
  vertical-align: top;
  padding: 0.45rem 0.6rem;
}
th { font-family: "Segoe UI", system-ui, sans-serif; font-size: 0.85rem; }
blockquote {
  margin-left: 0;
  padding-left: 1rem;
  border-left: 3px solid var(--line);
  color: var(--muted);
}
footer {
  max-width: 70rem;
  margin: 0 auto;
  padding-top: 1rem;
  padding-bottom: 2rem;
  border-top: 1px solid var(--line);
  color: var(--muted);
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 0.9rem;
}
.date { white-space: nowrap; }
.byline, .site-guide {
  font-family: "Segoe UI", system-ui, sans-serif;
}
@media (max-width: 48rem) {
  .table-scroll { overflow-x: visible; }
  table { min-width: 0; }
  thead { display: none; }
  tr {
    display: block;
    border-bottom: 1px solid var(--line);
    padding: 0.75rem 0;
  }
  td {
    display: block;
    width: auto;
    border-bottom: none;
    padding: 0.35rem 0;
  }
  td::before {
    content: attr(data-label);
    display: block;
    font-family: "Segoe UI", system-ui, sans-serif;
    font-size: 0.75rem;
    font-weight: 700;
  }
}
`;

export function writePages(siteDir) {
  const cssPath = sitePath(siteDir, '/assets/site.css');
  mkdirSync(dirname(cssPath), { recursive: true });
  writeFileSync(cssPath, CSS);
  const written = [];
  for (const page of PAGES) {
    const dest = sitePath(siteDir, `${page.pathname}index.html`);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, renderDocument(page));
    written.push(page.pathname);
  }
  for (const version of HISTORICAL_VERSIONS) {
    const rev = specRevision(version.version);
    const page = {
      source: 'SPEC.md',
      pathname: version.pathname,
      nav: 'spec',
      title: `Open Agent Spend Attribution (OASA) Specification ${version.version}`,
      spec: true,
      version: version.version,
      date: version.date,
    };
    const dest = sitePath(siteDir, `${page.pathname}index.html`);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, renderDocument(page, specAt(rev)));
    written.push(`${page.pathname} @ ${rev.slice(0, 7)}`);
  }
  const indexPath = sitePath(siteDir, '/index.html');
  if (ROOT_REDIRECT_URL) {
    writeFileSync(indexPath, redirectDocument(ROOT_REDIRECT_URL));
  } else {
    const home = PAGES.find((page) => page.pathname === '/spec/');
    writeFileSync(indexPath, renderDocument({ ...home, pathname: '/' }));
  }
  written.push('/');
  writeFileSync(sitePath(siteDir, '/sitemap.xml'), sitemapXml());
  writeFileSync(sitePath(siteDir, '/llms.txt'), llmsTxt());
  written.push('/sitemap.xml', '/llms.txt');
  return written;
}

function publicPaths() {
  const paths = ['/', ...PAGES.filter((page) => !page.pinned).map((page) => page.pathname)];
  for (const version of HISTORICAL_VERSIONS) paths.push(version.pathname);
  return paths;
}

function sitemapXml() {
  const urls = publicPaths()
    .map((pathname) => `  <url><loc>https://oasaspec.org${pathname}</loc></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function llmsTxt() {
  const lines = [
    '# OASA',
    '',
    '> Open Agent Spend Attribution. FOCUS standardizes the bill. OASA carries each line to an agent, an owner, a cost center, and the charge record a ledger books.',
    '',
    '## Guides',
    '- [OASA and FOCUS 1.5](https://oasaspec.org/focus-1-5/): How the FOCUS 1.5 release scope meets OASA 0.2.0 fields.',
    '- [Attributing agent spend](https://oasaspec.org/guides/attribution-best-practices/): Which identity to use, the tag keys, and what the bill can attribute.',
    '- [The Agent Record](https://oasaspec.org/agent-record/): Best practices for owning and accounting for AI agents.',
    '- [OASA and FOCUS 1.4 mapping](https://oasaspec.org/focus-mapping/): Column-by-column join between FOCUS 1.4 and OASA records.',
    '',
    '## Specification',
    '- [Specification](https://oasaspec.org/spec/): Current OASA specification.',
    '- [Specification 0.2.0](https://oasaspec.org/spec/v0.2.0/): Pinned 0.2.0 text.',
    '- [Specification 0.3.0-draft](https://oasaspec.org/spec/v0.3.0-draft/): Draft 0.3.0. Current remains 0.2.0.',
    '',
    '## Glossary',
    '- [Glossary](https://oasaspec.org/glossary/): Agent, owner, cost center, model, token counts, requester, consumption currency, SKU Price, booking period, journal line, workload, pool cost, and quality gate.',
    '',
    '## Optional',
    '- [Contributing](https://oasaspec.org/contributing/): How to correct a mapping or propose a field.',
    '- Sitemap: https://oasaspec.org/sitemap.xml',
    '',
  ];
  return lines.join('\n');
}
