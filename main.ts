// Fastest Top-10 Word Frequency Sprint (Node 22, stdlib only).
//
// Reads the single input file in /input, counts lowercase words, and writes
// the ten most frequent to /output/<id>.out as "word count" lines, ordered
// by count descending with ties broken by word ascending (byte order).
// Fewer than ten distinct words: all of them are written.
//
// Approach: one regex pass extracts every [a-z]+ token, a Map tallies them
// (full string keys, so words like "constructor" are ordinary entries and
// hash collisions can never merge distinct words), then a bounded top-10
// selection scans the distinct words once without sorting all of them.

import { readdirSync, readFileSync, writeFileSync, chmodSync, mkdirSync } from 'node:fs';

const inputDir = '/input';
const outputDir = '/output';

// The test id comes from the only file in /input ("<id>.in").
const entries = readdirSync(inputDir);
let inputName = entries[0];
for (const name of entries) {
  if (name.endsWith('.in')) {
    inputName = name;
    break;
  }
}
const id = inputName.endsWith('.in') ? inputName.slice(0, -3) : inputName;

const text = readFileSync(inputDir + '/' + inputName, 'utf8');

// Count every word. Input is ASCII: lowercase a-z words separated by
// whitespace runs (space/tab/LF/CR), so [a-z]+ matches exactly the words.
const counts = new Map();
const wordRe = /[a-z]+/g;
let match;
while ((match = wordRe.exec(text)) !== null) {
  const word = match[0];
  const prev = counts.get(word);
  counts.set(word, prev === undefined ? 1 : prev + 1);
}

// Bounded top-N selection: keep at most `limit` [word, count] pairs, best
// first. "Better" means higher count, or equal count and lexicographically
// smaller word, so a tie at the cutoff keeps the lexicographically earlier
// word. Most distinct words are rejected by one comparison against the
// current last place once the list is full, and the list never exceeds
// limit + 1 entries before trimming, so this stays O(distinct) overall
// instead of sorting every distinct word.
function selectTop(counts, limit) {
  const top = [];
  for (const [word, count] of counts) {
    if (top.length === limit) {
      const worst = top[limit - 1];
      if (count < worst[1] || (count === worst[1] && word > worst[0])) {
        continue;
      }
    }
    // Insert keeping best-first order.
    let i = top.length;
    while (i > 0) {
      const prev = top[i - 1];
      if (prev[1] > count || (prev[1] === count && prev[0] < word)) break;
      i--;
    }
    top.splice(i, 0, [word, count]);
    if (top.length > limit) top.length = limit;
  }
  return top;
}

const top = selectTop(counts, 10);

let out = '';
for (const [word, count] of top) {
  out += word + ' ' + count + '\n';
}

mkdirSync(outputDir, { recursive: true });
const outputPath = outputDir + '/' + id + '.out';
writeFileSync(outputPath, out, { mode: 0o644 });
// mode above only applies when the file is created; chmod guarantees the
// output stays readable by other users even if the file already existed.
chmodSync(outputPath, 0o644);
