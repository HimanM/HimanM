import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const credentials = JSON.parse(read('data/certifications.json'));
assert.deepEqual(credentials, JSON.parse(read('../certifications.json')), 'Credential source and build copy must match');
const homepage = read('out/index.html');
const list = homepage.match(/<ul id="certification-list"[^>]*>([\s\S]*?)<\/ul>/)?.[1];
assert(list, 'Missing certification list');
assert.equal((list.match(/<li\b/g) || []).length, credentials.length, 'All credentials must be in initial HTML');
assert.equal((list.match(/ inert=""/g) || []).length, credentials.length - 4, 'Only four credentials are initially interactive');
const jsonLd = [...homepage.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
const profile = jsonLd.find(item => item['@type'] === 'ProfilePage');
assert.equal(profile.mainEntity['@id'], 'https://www.himanm.com/#person');
assert.equal(profile.mainEntity.hasCredential.length, credentials.length);
for (const [index, credential] of credentials.entries()) {
  const schema = profile.mainEntity.hasCredential[index];
  assert.equal(schema.name, credential.credentialName || credential.title);
  assert.equal(schema.url, credential.link);
  if (credential.link) assert(list.includes(credential.link.replaceAll('&', '&amp;')), `Missing verification link: ${credential.title}`);
  if (!credential.verifiedOn) {
    assert.equal(schema.dateCreated, undefined, 'Do not invent issue dates');
    assert.equal(schema.expires, undefined, 'Do not invent expiry dates');
  }
}
const urls = [...read('public/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
const titles = new Set();
for (const url of urls) {
  const pathname = new URL(url).pathname;
  const html = read(`out/${pathname === '/' ? 'index' : pathname.slice(1)}.html`);
  const head = html.split('</head>')[0];
  const title = head.match(/<title>(.*?)<\/title>/)?.[1];
  assert(title && !titles.has(title), `Missing or duplicate title: ${url}`);
  titles.add(title);
  assert(head.includes(`rel="canonical" href="${url.replace(/\/$/, '')}"`), `Incorrect canonical: ${url}`);
  assert(/<meta name="description" content="[^"]+"/.test(head));
  assert(!/name="robots" content="[^"]*noindex/.test(head));
}
console.log(`SEO checks passed: ${urls.length} indexable pages; ${credentials.length} initial-HTML credentials and matching schema.`);
