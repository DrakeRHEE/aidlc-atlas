// The CSP with the U8 image exception (NFR2.45, security-design.md): img-src 'self' data: for
// the PDF / PNG export, scripts still 'self' only, and no connect-src widening.
import { describe, expect, it } from 'vitest';
import { alphaSnapshot, call, intentRecord, u8Double, u8DoubleApp } from '../fixtures/u8-setup.ts';

describe('U8 content security policy', () => {
  it("allows data: images only, keeps script-src 'self' and adds no connect-src", async () => {
    const app = await u8DoubleApp(u8Double(alphaSnapshot([intentRecord({ slug: 'one' })])));
    const res = await call(app, '/api/v1/reports/summary');
    const csp = String(res.headers['content-security-policy']);
    const directives = csp.split(';').map((d) => d.trim());
    expect(directives).toContain("img-src 'self' data:");
    expect(directives).toContain("script-src 'self'");
    expect(directives).toContain("default-src 'self'");
    expect(directives.some((d) => d.startsWith('connect-src'))).toBe(false);
    expect(directives.some((d) => d.startsWith('style-src'))).toBe(false);
  });
});
