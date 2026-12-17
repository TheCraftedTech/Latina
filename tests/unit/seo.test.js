import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (name) => readFileSync(`${root}/${name}`, 'utf8');
const SITE = 'https://thecraftedtech.github.io/Latina/';
const index = read('index.html');

test('Suchmaschinen: Adresse, Beschreibung und strukturierte Daten passen zusammen', () => {
  assert.ok(index.includes(`<link rel="canonical" href="${SITE}">`));
  const description = index.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(description.length >= 70 && description.length <= 165, `Beschreibung: ${description.length} Zeichen`);
  const data = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
  assert.equal(data.url, SITE);
  for (const address of [data.image, ...data.screenshot]) assert.ok(existsSync(`${root}/${address.replace(SITE, '')}`), address);
});

test('Sitemap nennt nur die Startseite und vorhandene Bilder', () => {
  const sitemap = read('sitemap.xml');
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), [SITE]);
  for (const [, address] of sitemap.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)) {
    assert.ok(address.startsWith(SITE) && existsSync(`${root}/${address.replace(SITE, '')}`), address);
  }
});
