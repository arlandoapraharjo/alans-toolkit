export const THEME_SCRIPT_PATTERN = /<script>([\s\S]*?)<\/script>/;

export const PERMISSIONS_POLICY =
  'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=()';

const AI_CONNECT_SRC = [
  'https://generativelanguage.googleapis.com',
  'https://api.openai.com',
  'https://api.anthropic.com',
].join(' ');

export interface CspOptions {
  scriptHash: string;
  dev?: boolean;
  forMeta?: boolean;
}

/** Returns the exact inline theme script text (CRLF normalized for hashing). */
export function extractThemeScript(html: string): string {
  const match = html.match(THEME_SCRIPT_PATTERN);
  if (!match || match[1] === undefined) {
    throw new Error('index.html is missing the inline theme script');
  }
  return match[1];
}

export function buildCsp({ scriptHash, dev = false, forMeta = false }: CspOptions): string {
  const scriptSrc = dev ? "'self' 'unsafe-inline'" : `'self' 'sha256-${scriptHash}'`;
  const connectSrc = dev ? `'self' ws: wss: ${AI_CONNECT_SRC}` : `'self' ${AI_CONNECT_SRC}`;
  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];
  if (!forMeta) directives.push("frame-ancestors 'none'");
  return `${directives.join('; ')};`;
}

export function buildHeaders(csp: string): string {
  return `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: ${PERMISSIONS_POLICY}

/
  Cache-Control: no-cache

/index.html
  Cache-Control: no-cache

/tasks
  Cache-Control: no-cache

/tools
  Cache-Control: no-cache

/tools/*
  Cache-Control: no-cache

/privacy
  Cache-Control: no-cache

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
}

export function cspDirective(csp: string, name: string): string | null {
  for (const part of csp.split(';')) {
    const trimmed = part.trim();
    if (trimmed === name) return '';
    if (trimmed.startsWith(`${name} `)) return trimmed.slice(name.length + 1);
  }
  return null;
}
