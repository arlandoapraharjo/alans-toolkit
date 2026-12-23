import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const srcDir = join(root, 'src');

// Raw HTML/script sinks are banned in app code (SEC-01). Tests may contain payload fixtures.
const BANNED = [
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
  ['innerHTML', /\.innerHTML\b/],
  ['outerHTML', /\.outerHTML\b/],
  ['insertAdjacentHTML', /insertAdjacentHTML\b/],
  ['document.write', /document\.write\s*\(/],
  ['eval()', /\beval\s*\(/],
  ['new Function', /\bnew\s+Function\b/],
  ['srcdoc', /\bsrcdoc\b/],
  ['window.open()', /\bwindow\.open\s*\(/],
];

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name) && !/\.test\./.test(entry.name)) files.push(full);
  }
  return files;
}

const hits = [];
for (const file of walk(srcDir)) {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const [label, pattern] of BANNED) {
      if (pattern.test(line)) {
        hits.push(`${relative(root, file)}:${index + 1} ${label}`);
      }
    }
  });
}

if (hits.length > 0) {
  console.error('Banned DOM sinks found:\n' + hits.map(hit => `  ${hit}`).join('\n'));
  process.exit(1);
}
console.log('Sink check passed: no banned DOM sinks in src/.');
