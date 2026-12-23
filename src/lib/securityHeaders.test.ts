import { describe, expect, it } from 'vitest';
import {
  PERMISSIONS_POLICY,
  buildCsp,
  buildHeaders,
  cspDirective,
  extractThemeScript,
} from './securityHeaders';

const HASH = 'abc123';

describe('extractThemeScript', () => {
  it('returns the inline theme script and throws when missing', () => {
    expect(extractThemeScript('<script>run()</script><script type="module" src="/x.js"></script>')).toBe(
      'run()'
    );
    expect(() => extractThemeScript('<script type="module" src="/x.js"></script>')).toThrow(
      'missing the inline theme script'
    );
  });
});

describe('buildCsp', () => {
  it('locks production script-src to self plus the theme hash', () => {
    const csp = buildCsp({ scriptHash: HASH });
    expect(cspDirective(csp, 'script-src')).toBe(`'self' 'sha256-${HASH}'`);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("worker-src 'self'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(cspDirective(csp, 'connect-src')).toBe(
      "'self' https://generativelanguage.googleapis.com https://api.openai.com https://api.anthropic.com"
    );
  });

  it('omits frame-ancestors for meta delivery', () => {
    const csp = buildCsp({ scriptHash: HASH, forMeta: true });
    expect(csp).not.toContain('frame-ancestors');
    expect(cspDirective(csp, 'script-src')).toBe(`'self' 'sha256-${HASH}'`);
  });

  it('relaxes only script-src and connect-src for the dev server', () => {
    const csp = buildCsp({ scriptHash: HASH, dev: true });
    expect(cspDirective(csp, 'script-src')).toBe("'self' 'unsafe-inline'");
    expect(cspDirective(csp, 'connect-src')).toContain("'self' ws: wss:");
  });
});

describe('buildHeaders', () => {
  it('emits authoritative security and cache headers', () => {
    const headers = buildHeaders('default-src \'self\'');
    expect(headers).toContain("Content-Security-Policy: default-src 'self'");
    expect(headers).toContain('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(headers).toContain(`Permissions-Policy: ${PERMISSIONS_POLICY}`);
    expect(headers).toContain('/assets/*\n  Cache-Control: public, max-age=31536000, immutable');
    expect(headers).toContain('/index.html\n  Cache-Control: no-cache');
  });
});

describe('cspDirective', () => {
  it('finds directives and returns null for absent ones', () => {
    const csp = "default-src 'self'; upgrade-insecure-requests; script-src 'self'";
    expect(cspDirective(csp, 'default-src')).toBe("'self'");
    expect(cspDirective(csp, 'upgrade-insecure-requests')).toBe('');
    expect(cspDirective(csp, 'frame-src')).toBeNull();
  });
});
