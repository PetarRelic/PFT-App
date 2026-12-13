// @vitest-environment node
import { readFileSync } from 'node:fs';
import { CONTENT_SECURITY_POLICY, SECURITY_HEADERS } from './securityHeaders';

const renderBlueprint = readFileSync(new URL('../../../render.yaml', import.meta.url), 'utf8');

/** The value Render sends for a header on every path of the web service, as written in render.yaml. */
function renderHeader(name: string): string | undefined {
  const pattern = new RegExp(`- path: /\\*\\s+name: ${name}\\s+value: "([^"]*)"`);
  return pattern.exec(renderBlueprint)?.[1];
}

describe('PROD-6: security headers', () => {
  it('PRIV-03: the browser may load scripts, styles, fonts, images and data only from the app itself', () => {
    expect(CONTENT_SECURITY_POLICY).toContain("default-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("connect-src 'self'");
    expect(CONTENT_SECURITY_POLICY).toContain("frame-ancestors 'none'");
    expect(CONTENT_SECURITY_POLICY).not.toContain('unsafe-inline');
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/https?:/);
  });

  it('SCN-2, BAR-1: the scanner may run WebAssembly and a worker from a blob, and show the photo, but nothing from outside', () => {
    expect(CONTENT_SECURITY_POLICY).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(CONTENT_SECURITY_POLICY).toContain("worker-src 'self' blob:");
    expect(CONTENT_SECURITY_POLICY).toContain("img-src 'self' data: blob:");
    expect(CONTENT_SECURITY_POLICY).not.toContain("'unsafe-eval'");
  });

  it('BAR-1: only the app itself may use the camera', () => {
    expect(SECURITY_HEADERS['Permissions-Policy']).toContain('camera=(self)');
    expect(SECURITY_HEADERS['Permissions-Policy']).toContain('microphone=()');
  });

  it('PROD-6: the spec headers are all set', () => {
    expect(Object.keys(SECURITY_HEADERS).sort()).toEqual([
      'Content-Security-Policy',
      'Permissions-Policy',
      'Referrer-Policy',
      'Strict-Transport-Security',
      'X-Content-Type-Options',
      'X-Frame-Options',
    ]);
  });

  it.each(Object.entries(SECURITY_HEADERS))('PROD-6: render.yaml sends %s with the same value as the tests use', (name, value) => {
    expect(renderHeader(name)).toBe(value);
  });
});
