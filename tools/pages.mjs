// Keep URLs relative to index.html so the game works under /abyssal-post/.
// Stage only game files. Leave the desktop and offline builds in dist/ intact.
import {copyFileSync, mkdirSync, readFileSync, rmSync} from 'node:fs';
import {Script} from 'node:vm';

const root = new URL('../', import.meta.url);
const site = new URL('dist/pages/', root);
const files = new Set(['index.html', 'assets/LICENSE.txt']);
const html = readFileSync(new URL('index.html', root), 'utf8');
const refs = /["']((?:src|assets)\/[\w.-]+\.(?:js|png|woff2|mp3))["']/g;
for (const [,file] of html.matchAll(refs)) files.add(file);
for (const file of files) {
  if (!file.endsWith('.js')) continue;
  const source = readFileSync(new URL(file, root), 'utf8');
  new Script(source, {filename: file});
  for (const [,asset] of source.matchAll(refs)) files.add(asset);
}

rmSync(site, {recursive:true, force:true});
for (const file of files) {
  const target = new URL(file, site);
  mkdirSync(new URL('./', target), {recursive:true});
  copyFileSync(new URL(file, root), target);
}
console.log('Pages build:', [...files].join(', '));
