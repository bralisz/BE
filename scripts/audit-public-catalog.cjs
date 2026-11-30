// Exercise the public sitemap and HTML handler against published Supabase rows.
// No authenticated sessions, writes, third-party players or media downloads.
'use strict';
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const sitemap = require('../server/api-handlers/sitemap');
const page = require('../server/api-routes/site-page');

async function request(handler, pathname) {
  const res = {
    headers: {}, setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.code = code; return this; },
    end() {}, send(body) { this.body = body; }
  };
  await handler({ method: 'GET', url: pathname, query: {}, headers: { host: 'billieilishtv.site' } }, res);
  return res;
}

(async () => {
  const xml = await request(sitemap, '/sitemap.xml');
  assert.equal(xml.code, 200, 'Public Supabase catalog must be available');
  const doc = new JSDOM(xml.body, {contentType:'application/xml'}).window.document;
  const entries = [...doc.getElementsByTagName('url')];
  const seen = new Set();
  const failures = [];
  for (const entry of entries) {
    const loc = entry.getElementsByTagName('loc')[0].textContent;
    const url = new URL(loc);
    assert.equal(url.hostname, 'billieilishtv.site');
    assert(!seen.has(loc), 'Duplicate sitemap URL: ' + loc);
    seen.add(loc);
    const response = await request(page, url.pathname);
    const head = response.body?.split('</head>', 1)[0] || '';
    const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    const alternate = head.match(/hreflang="x-default" href="([^"]+)"/)?.[1];
    const title = head.match(/<title[^>]*>([^<]+)<\/title>/)?.[1];
    const expectedDefault = [...entry.getElementsByTagNameNS('http://www.w3.org/1999/xhtml','link')].find(link => link.getAttribute('hreflang') === 'x-default')?.getAttribute('href');
    if (response.code !== 200 || !canonical || new URL(canonical).href !== loc || !alternate || new URL(alternate).href !== expectedDefault || !title || /<meta name="robots" content="noindex/.test(head)) {
      failures.push({path:url.pathname,status:response.code,canonical});
    }
  }
  console.log(JSON.stringify({ sitemapUrls:seen.size, failed:failures.length, examples:failures.slice(0,15) }));
  assert(entries.some(entry => entry.textContent.includes('/albuns/')), 'Expected public album details');
  assert.equal(failures.length, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
