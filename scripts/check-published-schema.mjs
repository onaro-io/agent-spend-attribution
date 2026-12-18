// Confirms the static site serves each schema file at its $id, byte for byte.
// --live fetches https://oasaspec.org and checks Content-Type.
//
// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishPlan, sitePath, writeSite } from './publish-schema.mjs';
import { ROOT_REDIRECT_URL, writePages } from './site-pages.mjs';

const REQUIRED = [
  'https://oasaspec.org/schema/0.1/oasa-record.schema.json',
  'https://oasaspec.org/schema/0.1/oasa-batch.schema.json',
  'https://oasaspec.org/schema/0.1.3/oasa-record.schema.json',
  'https://oasaspec.org/schema/0.1.3/oasa-batch.schema.json',
  'https://oasaspec.org/schema/0.2.0/oasa-record.schema.json',
  'https://oasaspec.org/schema/0.2.0/oasa-batch.schema.json',
  'https://oasaspec.org/schema/0.3.0/oasa-record.schema.json',
  'https://oasaspec.org/schema/0.3.0/oasa-batch.schema.json',
];

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exitCode = 1;
}

function checkLocal(plan, siteDir) {
  const byUrl = new Map(plan.map((item) => [item.url, item]));
  for (const url of REQUIRED) {
    if (!byUrl.has(url)) fail(`repo has no schema file whose $id is ${url}`);
  }
  if (process.exitCode) return;
  for (const item of plan) {
    const published = readFileSync(sitePath(siteDir, item.pathname));
    if (!published.equals(item.bytes)) {
      fail(`${item.pathname} does not match ${item.file}`);
    }
  }
  if (!process.exitCode) console.log(`ok   ${plan.length} schema file(s) publish at their $id paths`);
}

function readPage(siteDir, pathname) {
  return readFileSync(join(siteDir, pathname), 'utf8');
}

function versionBar(html) {
  const start = html.indexOf('class="versions"');
  const end = html.indexOf('</p>', start);
  return html.slice(start, end);
}

function checkPages(siteDir) {
  if (ROOT_REDIRECT_URL) fail(`root redirect is set to ${ROOT_REDIRECT_URL}`);
  const index = readPage(siteDir, 'index.html');
  if (index.includes('http-equiv="refresh"')) fail('root still redirects');
  if (!index.includes('id="open-agent-spend-attribution-oasa-specification"')) {
    fail('root is not the specification');
  }
  if (!index.includes('href="agent-record/"')) fail('root does not link the agent record');
  if (!index.includes('>Agent record</a>')) fail('root navigation is missing the agent record');
  const indexVersions = versionBar(index);
  if (!indexVersions.includes('href="spec/v0.1.2/"')) fail('root does not link /spec/v0.1.2/');
  if (!indexVersions.includes('href="spec/v0.1.1/"')) fail('root does not link /spec/v0.1.1/');
  if (indexVersions.includes('onaro.io')) fail('root version list still points at onaro.io');

  const spec = readPage(siteDir, join('spec', 'index.html'));
  const pinned = readPage(siteDir, join('spec', 'v0.1.3', 'index.html'));
  for (const page of [spec, pinned]) {
    const versions = versionBar(page);
    if (!versions.includes('href="v0.1.2/"') && !versions.includes('href="../v0.1.2/"')) {
      fail('specification page does not link version 0.1.2 on this site');
    }
    if (!versions.includes('href="v0.1.1/"') && !versions.includes('href="../v0.1.1/"')) {
      fail('specification page does not link version 0.1.1 on this site');
    }
    if (versions.includes('onaro.io')) fail('specification version list still points at onaro.io');
    if (!page.includes('id="attribution"')) fail('specification page is missing the attribution anchor');
    if (!page.includes('id="oasa--opentelemetry-genai"')) {
      fail('specification page is missing the OpenTelemetry anchor');
    }
    if (!page.includes('<code>record_id</code>')) fail('specification tables dropped inline code');
    if (!page.includes('OASA is maintained by <a href="https://www.onaro.io/">Onaro</a>.')) {
      fail('specification page is missing the maintainer footer');
    }
    if (page.includes('Meridian')) fail('specification page names Meridian');
  }
  if (!spec.includes('<strong>Version 0.2.0</strong>')) fail('current specification is not 0.2.0');
  if (spec.includes('<strong>Version 0.3.0-draft</strong>')) fail('current specification includes the 0.3.0 draft text');
  if (spec.includes('1.5 (scheduled)')) fail('current specification still calls FOCUS 1.5 scheduled');
  if (!spec.includes('1.5 (ratified on 3 December 2026)')) fail('current specification does not say FOCUS 1.5 was ratified');
  if (!spec.includes('href="../schema/0.1/oasa-record.schema.json"')) {
    fail('specification does not link the 0.1 schema at its $id path');
  }
  if (!spec.includes('href="../schema/0.2.0/oasa-record.schema.json"')) {
    fail('specification does not link the 0.2.0 schema at its $id path');
  }
  if (!pinned.includes('<strong>Version 0.1.3</strong>')) fail('0.1.3 page is not that specification');
  if (pinned.includes('<strong>Version 0.2.0</strong>')) fail('0.1.3 page includes the 0.2.0 text');
  if (!spec.includes('href="../focus-mapping/"')) fail('specification does not link the FOCUS mapping');
  if (!spec.includes('href="../focus-1-5/"')) fail('specification does not link OASA and FOCUS 1.5');
  if (!spec.includes('https://github.com/onaro-io/agent-spend-attribution/blob/main/docs/research/attribution-identity-by-platform.md')) {
    fail('specification research link does not point at the repository');
  }

  const v012 = readPage(siteDir, join('spec', 'v0.1.2', 'index.html'));
  if (!v012.includes('<strong>Version 0.1.2</strong>')) fail('0.1.2 page is not that specification');
  if (v012.includes('id="attribution"')) fail('0.1.2 page includes the 0.1.3 attribution section');
  if (!v012.includes('id="machine-readable-schema"')) fail('0.1.2 page is missing its schema section');
  if (versionBar(v012).includes('onaro.io')) fail('0.1.2 version list still points at onaro.io');

  const v011 = readPage(siteDir, join('spec', 'v0.1.1', 'index.html'));
  if (!v011.includes('<strong>Version 0.1.1</strong>')) fail('0.1.1 page is not that specification');
  if (v011.includes('id="machine-readable-schema"')) fail('0.1.1 page includes the 0.1.2 schema section');
  if (versionBar(v011).includes('onaro.io')) fail('0.1.1 version list still points at onaro.io');

  const guide = readPage(siteDir, join('guides', 'attribution-best-practices', 'index.html'));
  if (!guide.includes('id="attributing-agent-spend"')) fail('best-practices page is missing its heading');
  if (!guide.includes('href="../../spec/#attribution"')) fail('best-practices page does not link the attribution section');
  if (!guide.includes('https://github.com/onaro-io/agent-spend-attribution/blob/main/examples/charge-declared-tag-mapped-agent.json')) {
    fail('best-practices page does not link the mixed golden record');
  }
  if (guide.includes('Meridian')) fail('best-practices page names Meridian');

  const record = readPage(siteDir, join('agent-record', 'index.html'));
  if (!record.includes('id="the-agent-record"')) fail('agent record page is missing its heading');
  if (!record.includes('id="1-why-the-agent-record-matters"')) fail('agent record contents link has no heading');
  if (!record.includes('<p class="byline">Brian Diamond</p>')) fail('agent record page is missing the byline');
  if (!record.includes('Creative Commons Attribution 4.0 license (CC BY 4.0)')) {
    fail('agent record page is missing the license footer');
  }
  if (!record.includes('href="https://oasaspec.org/agent-record"')) fail('agent record canonical is wrong');
  if (record.includes('Meridian')) fail('agent record page names Meridian');

  const focus = readPage(siteDir, join('focus-mapping', 'index.html'));
  if (!focus.includes('id="oasa--focus-14-mapping"')) fail('FOCUS mapping page is missing its heading');
  if (focus.includes('Meridian')) fail('FOCUS mapping page names Meridian');
  if (!focus.includes('href="../focus-1-5/"')) fail('FOCUS 1.4 mapping does not link OASA and FOCUS 1.5');

  const focus15 = readPage(siteDir, join('focus-1-5', 'index.html'));
  if (!focus15.includes('id="oasa-and-focus-15"')) fail('FOCUS 1.5 page is missing its heading');
  if (!focus15.includes('id="summary"')) fail('FOCUS 1.5 page is missing the summary');
  if (!focus15.includes('id="crosswalk"')) fail('FOCUS 1.5 page is missing the crosswalk');
  if (!focus15.includes('id="worked-example"')) fail('FOCUS 1.5 page is missing the worked example');
  if (!focus15.includes('https://focus.finops.org/focus-1-5-release-scope/')) {
    fail('FOCUS 1.5 page is missing its source');
  }
  if (focus15.includes('Meridian')) fail('FOCUS 1.5 page names Meridian');
  if (focus15.includes('endorsed by')) fail('FOCUS 1.5 page claims an endorsement');
  if (!focus15.includes('<title>OASA and FOCUS 1.5</title>')) fail('FOCUS 1.5 title changed');

  const glossary = readPage(siteDir, join('glossary', 'index.html'));
  if (!glossary.includes('id="glossary"')) fail('glossary page is missing its heading');
  if (!glossary.includes('href="../focus-1-5/"')) fail('glossary does not link OASA and FOCUS 1.5');
  if (glossary.includes('Meridian')) fail('glossary page names Meridian');

  const home = readPage(siteDir, 'index.html');
  if (!home.includes('href="focus-1-5/"')) fail('spec home does not link OASA and FOCUS 1.5');
  if (!home.includes('href="glossary/"')) fail('spec home does not link the glossary');
  if (!home.includes('href="spec/v0.3.0-draft/"')) fail('spec home does not link the 0.3.0 draft');
  if (home.includes('1.5 (scheduled)')) fail('home page mapping table still calls FOCUS 1.5 scheduled');

  const draft = readPage(siteDir, join('spec', 'v0.3.0-draft', 'index.html'));
  if (!draft.includes('<strong>Version 0.3.0-draft</strong>')) fail('0.3.0 draft page is not that specification');
  if (!draft.includes('id="record-schema-v030"')) fail('0.3.0 draft page is missing the 0.3.0 schema section');
  if (!draft.includes('focus.task.id')) fail('0.3.0 draft page is missing the focus.task.id mapping');
  if (!draft.includes('href="../../schema/0.3.0/oasa-record.schema.json"')) {
    fail('0.3.0 draft page does not link the 0.3.0 schema at its $id path');
  }
  if (draft.includes('Meridian')) fail('0.3.0 draft page names Meridian');

  const sitemap = readFileSync(join(siteDir, 'sitemap.xml'), 'utf8');
  if (!sitemap.includes('https://oasaspec.org/focus-1-5/')) fail('sitemap omits OASA and FOCUS 1.5');
  if (!sitemap.includes('https://oasaspec.org/glossary/')) fail('sitemap omits the glossary');
  if (!sitemap.includes('https://oasaspec.org/spec/v0.3.0-draft/')) fail('sitemap omits the 0.3.0 draft');
  const llms = readFileSync(join(siteDir, 'llms.txt'), 'utf8');
  if (!llms.includes('https://oasaspec.org/focus-1-5/')) fail('llms.txt omits OASA and FOCUS 1.5');
  if (!llms.includes('## Glossary')) fail('llms.txt omits the glossary section');
  if (!llms.includes('https://oasaspec.org/spec/v0.3.0-draft/')) fail('llms.txt omits the 0.3.0 draft');

  const contributing = readPage(siteDir, join('contributing', 'index.html'));
  if (!contributing.includes('href="mailto:hello@onaro.io"')) fail('contributing page is missing the contact address');
  if (!contributing.includes('id="contributing"')) fail('contributing page is missing its heading');

  for (const page of [guide, record, focus, focus15, glossary, contributing]) {
    if (!page.includes('OASA is maintained by <a href="https://www.onaro.io/">Onaro</a>.')) {
      fail('a page is missing the maintainer footer');
    }
    if (!page.includes('>OASA</a>')) fail('a page is missing the OASA mark');
  }
  if (!process.exitCode) console.log('ok   spec, prior versions, guides, FOCUS mapping, and contributing');
}

async function fetchPublished(url) {
  let lastError = new Error(`${url} did not respond`);
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (response.status === 404 || response.status === 502 || response.status === 503) {
        lastError = new Error(`${url} returned ${response.status}`);
      } else {
        return response;
      }
    } catch (error) {
      lastError = error;
    }
    if (attempt < 8) await new Promise((resolve) => setTimeout(resolve, 15000));
  }
  throw lastError;
}

async function checkLive(plan) {
  let failures = 0;
  for (const item of plan) {
    let response;
    try {
      response = await fetchPublished(item.url);
    } catch (error) {
      failures++;
      console.error(`FAIL ${error.message}`);
      continue;
    }
    const type = response.headers.get('content-type') || '';
    const media = type.split(';')[0].trim().toLowerCase();
    if (!response.ok) {
      failures++;
      console.error(`FAIL ${item.url} returned ${response.status}`);
      continue;
    }
    if (media !== 'application/json') {
      failures++;
      console.error(`FAIL ${item.url} Content-Type is "${type}", expected application/json`);
      continue;
    }
    const body = Buffer.from(await response.arrayBuffer());
    if (!body.equals(item.bytes)) {
      failures++;
      console.error(`FAIL ${item.url} body does not match ${item.file}`);
      continue;
    }
    console.log(`ok   ${item.url}  ${type}`);
  }
  if (failures > 0) process.exitCode = 1;
}

async function main() {
  const live = process.argv.includes('--live');
  const plan = publishPlan();
  const siteDir = writeSite(plan);
  writePages(siteDir);
  checkLocal(plan, siteDir);
  if (process.exitCode) return;
  checkPages(siteDir);
  if (process.exitCode) return;
  if (live) await checkLive(plan);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`FAIL ${error.message}`);
    process.exit(1);
  });
}
