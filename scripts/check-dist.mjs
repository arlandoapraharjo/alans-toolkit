import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const failures = [];
const check = (ok, message) => {
  if (!ok) failures.push(message);
};

const indexHtmlPath = join(dist, 'index.html');
const headersPath = join(dist, '_headers');
check(existsSync(indexHtmlPath), 'dist/index.html is missing');
check(existsSync(headersPath), 'dist/_headers is missing');
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

const html = readFileSync(indexHtmlPath, 'utf8');
const headers = readFileSync(headersPath, 'utf8');

// Required response headers (SEC-04, SEC-05).
const headerValue = (name, block = headers) => {
  const match = block.match(new RegExp(`^\\s*${name}:\\s*(.+)$`, 'm'));
  return match ? match[1].trim() : null;
};
const csp = headerValue('Content-Security-Policy');
check(!!csp, '_headers is missing Content-Security-Policy');
check(headerValue('Strict-Transport-Security')?.includes('max-age=31536000'), 'HSTS missing');
check(headerValue('X-Content-Type-Options') === 'nosniff', 'nosniff missing');
check(headerValue('X-Frame-Options') === 'DENY', 'X-Frame-Options missing');
check(!!headerValue('Referrer-Policy'), 'Referrer-Policy missing');
const permissions = headerValue('Permissions-Policy') ?? '';
for (const feature of ['camera=()', 'microphone=()', 'geolocation=()', 'payment=()', 'usb=()']) {
  check(permissions.includes(feature), `Permissions-Policy missing ${feature}`);
}

// Theme hash and single-source CSP (SEC-04).
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
check(!!scriptMatch, 'Built index.html is missing the inline theme script');
const scriptHash = createHash('sha256')
  .update((scriptMatch?.[1] ?? '').replace(/\r\n/g, '\n'))
  .digest('base64');

const cspDirective = (policy, name) => {
  const part = policy.split(';').map(s => s.trim()).find(s => s === name || s.startsWith(name + ' '));
  return part ? part.slice(name.length).trim() : null;
};
const headerScript = cspDirective(csp ?? '', 'script-src') ?? '';
check(headerScript.includes(`'sha256-${scriptHash}'`), 'CSP script-src does not match theme hash');
check(!headerScript.includes("'unsafe-inline'"), 'Production script-src allows unsafe-inline');
check(!headerScript.includes("'unsafe-eval'"), 'Production script-src allows unsafe-eval');
for (const directive of [
  "default-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-src 'none'",
]) {
  check((csp ?? '').includes(directive), `CSP missing: ${directive}`);
}

const metaMatch = html.match(
  /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i
);
check(!!metaMatch, 'Built index.html is missing the meta CSP');
const metaCsp = metaMatch?.[1] ?? '';
const metaScript = cspDirective(metaCsp, 'script-src') ?? '';
check(metaScript.includes(`'sha256-${scriptHash}'`), 'Meta CSP does not match theme hash');
check(!metaScript.includes("'unsafe-inline'"), 'Meta script-src allows unsafe-inline');
check(!metaScript.includes("'unsafe-eval'"), 'Meta script-src allows unsafe-eval');

// No external runtime resources in HTML/CSS/JS loaders (SEC-06, SEC-12).
const externalTag = /<(?:script|link)\b[^>]*(?:src|href)="(https?:|\/\/)[^"]*"/i;
check(!externalTag.test(html), 'index.html loads an external script or stylesheet');

const assetsDir = join(dist, 'assets');
const assets = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const externalCss = /(?:url\(\s*['"]?https?:|@import\s+(?:url\()?['"]?https?:)/i;
const externalLoader = /(?:importScripts\s*\(|new\s+Worker\s*\(\s*['"`]https?:|import\s*\(\s*['"`]https?:)/;
for (const name of assets) {
  const content = readFileSync(join(assetsDir, name), 'utf8');
  if (name.endsWith('.css')) {
    check(!externalCss.test(content), `${name} references an external URL`);
  }
  if (name.endsWith('.js')) {
    check(!externalLoader.test(content), `${name} loads remote script or worker code`);
  }
}

// Entry chunk must stay light: no PDF library and no task workspace code (SEC-06, performance).
const entryMatch = html.match(/<script\s+type="module"[^>]*src="([^"]+)"/);
check(!!entryMatch, 'index.html has no module entry script');
const entryName = (entryMatch?.[1] ?? '').split('/').pop() ?? '';
const entryPath = join(assetsDir, entryName);
check(existsSync(entryPath), `Entry chunk missing: ${entryName}`);
if (existsSync(entryPath)) {
  const entry = readFileSync(entryPath, 'utf8');
  check(!entry.includes('PDFDocument'), 'Entry chunk contains pdf-lib');
  check(
    !entry.includes('Review the quarterly design sprint notes'),
    'Entry chunk contains the task workspace'
  );
}
check(assets.length > 1, 'Expected lazy chunks besides the entry bundle');

// Performance budgets (recorded in docs/EXPANSION-PLAN.md).
const gzipSize = file => gzipSync(readFileSync(join(assetsDir, file))).length;
const entryGzip = entryName ? gzipSize(entryName) : 0;
const cssFiles = assets.filter(name => name.endsWith('.css'));
const cssGzip = cssFiles.reduce((sum, name) => sum + gzipSize(name), 0);
const jsGzip = Object.fromEntries(
  assets.filter(name => name.endsWith('.js')).map(name => [name, gzipSize(name)])
);
const largestToolGzip = Math.max(0, ...Object.values(jsGzip));
const ENTRY_JS_GZIP_MAX = 120 * 1024;
const CSS_GZIP_MAX = 16 * 1024;
const CHUNK_GZIP_MAX = 350 * 1024;
check(entryGzip <= ENTRY_JS_GZIP_MAX, `Entry JS ${entryGzip} B gzip exceeds ${ENTRY_JS_GZIP_MAX} B`);
check(cssGzip <= CSS_GZIP_MAX, `CSS ${cssGzip} B gzip exceeds ${CSS_GZIP_MAX} B`);
check(
  largestToolGzip <= CHUNK_GZIP_MAX,
  `Largest JS chunk ${largestToolGzip} B gzip exceeds ${CHUNK_GZIP_MAX} B`
);

if (failures.length) {
  console.error('Dist security/budget checks failed:\n' + failures.map(f => `  - ${f}`).join('\n'));
  process.exit(1);
}
console.log(
  `Dist check passed. entry=${(entryGzip / 1024).toFixed(1)} kB gzip, css=${(cssGzip / 1024).toFixed(1)} kB gzip, chunks=${Object.keys(jsGzip).length}, largest=${(largestToolGzip / 1024).toFixed(1)} kB gzip`
);
