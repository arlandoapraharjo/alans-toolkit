import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { buildCsp, buildHeaders, extractThemeScript } from './src/lib/securityHeaders';

function themeScriptHash(html: string): string {
  const script = extractThemeScript(html).replace(/\r\n/g, '\n');
  return createHash('sha256').update(script).digest('base64');
}

// Single source for the production CSP: injects the <meta> policy, overwrites dist/_headers,
// and keeps the dev-only HMR relaxation out of production.
function securityHeaders(): Plugin {
  let isDev = false;

  return {
    name: 'oc-security-headers',
    configResolved(config) {
      isDev = config.command === 'serve';
    },
    transformIndexHtml(html) {
      const hash = themeScriptHash(html);
      const csp = buildCsp({ scriptHash: hash, dev: isDev, forMeta: true });
      const meta = `<meta http-equiv="Content-Security-Policy" content="${csp}" />`;
      return html.replace(/<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?\/>/, meta);
    },
    writeBundle(options) {
      if (isDev) return;
      const outDir = options.dir ?? resolve(process.cwd(), 'dist');
      const builtHtml = readFileSync(resolve(outDir, 'index.html'), 'utf8');
      const csp = buildCsp({ scriptHash: themeScriptHash(builtHtml) });
      writeFileSync(resolve(outDir, '_headers'), buildHeaders(csp));
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), securityHeaders()],
  server: {
    port: 5173,
    host: false,
  },
});
