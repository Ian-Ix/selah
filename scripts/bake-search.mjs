// Builds public/search/bsb.txt: every verse of the Berean Standard Bible as one line,
// "GEN 1:1<TAB>In the beginning God created…", for the app's search to find words and phrases in.
// Reads .cache/bsb-complete.json (https://bible.helloao.org/api/BSB/complete.json).
import fs from 'node:fs';

const full = JSON.parse(fs.readFileSync('.cache/bsb-complete.json', 'utf8'));
const lines = [];
for (const b of full.books)
  for (const c of b.chapters)
    for (const item of c.chapter.content) {
      if (item.type !== 'verse') continue;
      const text = item.content
        .map((x) => (typeof x === 'string' ? x : x.text ?? ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .replace(/\s+([,.;:!?’”)])/g, '$1')
        .trim();
      if (text) lines.push(`${b.id} ${c.chapter.number}:${item.number}\t${text}`);
    }
fs.mkdirSync('public/search', { recursive: true });
fs.writeFileSync('public/search/bsb.txt', lines.join('\n'));
console.log(`${lines.length} verses, ${(fs.statSync('public/search/bsb.txt').size / 1024).toFixed(0)} KB`);
