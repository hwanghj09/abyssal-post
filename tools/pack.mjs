// Run with node tools/pack.mjs. Paths resolve from this script, even when
// launched from another directory. No bundler, install step or network.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const mime = new Map([
  ['woff2', 'font/woff2'],
  ['png', 'image/png'],
  ['mp3', 'audio/mpeg'],
]);

let html = read('index.html').toString();
// Keep each classic script separate and in document order. Callback returns
// preserve literal replacement tokens such as $& in the source.
html = html.replace(/<script\s+src\s*=\s*(["'])(?:\.\/)?(src\/[\w.-]+\.js)\1\s*>\s*<\/script>/gi,
  (_, quote, file) => {
    const js = read(file).toString().replace(/<\/script\b/gi, match => '<\\/' + match.slice(2));
    return `<script>\n${js}\n</script>`;
  });
if (/<script\b[^>]*\bsrc\s*=/i.test(html)) {
  throw new Error('Only local classic scripts in src/ can be packed.');
}

// Quoted paths in CSS, HTML and JS are all resolved by the same rule.
// Accept a single filename, so no reference can walk out of assets/.
const urls = new Map();
html = html.replace(/(["'])(?:\.\/)?(assets\/[^"'\n]*)\1/g, (_, quote, file) => {
  const type = mime.get(/^assets\/[\w.-]+\.(\w+)$/.exec(file)?.[1]);
  if (!type) throw new Error(`Unsupported asset reference: ${file}`);
  if (!urls.has(file)) urls.set(file, `data:${type};base64,${read(file).toString('base64')}`);
  return quote + urls.get(file) + quote;
});

// Leave the document's charset declaration within the first 1024 bytes.
const license = read('assets/LICENSE.txt').toString();
if (/--!?>/.test(license)) throw new Error('Invalid HTML comment in font license');
html += `\n<!-- Galmuri font license\n${license}\n-->\n`;

mkdirSync(new URL('dist/', root), {recursive: true});
writeFileSync(new URL('dist/AbyssalPost.html', root), html);
console.log(`dist/AbyssalPost.html · ${urls.size} assets · ${Buffer.byteLength(html)} bytes`);
