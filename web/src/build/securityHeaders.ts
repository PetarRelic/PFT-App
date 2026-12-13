/**
 * PROD-6, PRIV-03: the headers the web app is served with. render.yaml sends the same values in production
 * (checked by a test) and `vite preview` sends them in the end-to-end tests, so a policy that breaks the app fails there.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // SCN-2, BAR-1: Tesseract and ZXing run WebAssembly; Tesseract starts its worker from a blob; the photo shows from a blob.
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()',
  'X-Frame-Options': 'DENY',
};
