// Compare the actual HTML handler and shipped assets of two checkouts with fixed public data.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const [baseline, candidate, output] = process.argv.slice(2).map(value => path.resolve(value));
const origin = 'https://betv.test';
const video = { id: 'demo', data: { title: 'Concert', publicId: '12345678', sectionName: 'Concert', description: 'Concert recording.' } };
const rows = { videos: [video], news: [{ id: 'album', data: { type: 'album', title: 'Album' } }] };
global.fetch = async (_, options = {}) => ({
  ok: true, json: async () => rows[JSON.parse(options.body || '{}').p_collection] || []
});

async function capture(browser, root, label) {
  process.chdir(root);
  const handler = require(path.join(root, 'server/api-routes/site-page.js'));
  const folder = path.join(output, label);
  fs.mkdirSync(folder, { recursive: true });
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (route.request().resourceType() === 'document') {
        const headers = {};
        const res = {
          setHeader(key, value) { headers[key] = value; },
          status(code) { this.code = code; return this; },
          send(body) { return route.fulfill({ status: this.code, headers, body }); },
          end() { return this.send(''); }
        };
        return handler({ method: 'GET', url: url.pathname, headers: { host: 'betv.test' }, query: {} }, res);
      }
      if (url.pathname.startsWith('/_static/')) {
        const file = path.join(root, url.pathname);
        if (fs.existsSync(file)) return route.fulfill({ path: file });
      }
      if (url.pathname === '/api/public-data') return route.fulfill({ json: { items: rows[url.searchParams.get('name')] || [] } });
      return route.abort();
    });
    for (const [name, pathname] of Object.entries({ home: '/pt-br', video: '/pt-br/show/concert', album: '/en-us/albuns/album', community: '/es/comunidad' })) {
      const page = await context.newPage();
      await page.clock.install({time: new Date('2026-11-30T12:00:00Z')});
      await page.clock.pauseAt(new Date('2026-11-30T12:00:02Z'));
      const response = await page.goto(origin + pathname, {waitUntil: 'networkidle'});
      assert.equal(response.status(), 200);
      await page.clock.runFor(1200);
      await page.screenshot({path:path.join(folder, width + '-' + name + '.png'), animations:'disabled', timeout:15000});
      await page.close();
    }
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({headless: true});
  try {
    await capture(browser, baseline, 'before');
    await capture(browser, candidate, 'after');
    for (const name of fs.readdirSync(path.join(output, 'before'))) {
      const before = fs.readFileSync(path.join(output, 'before', name));
      const after = fs.readFileSync(path.join(output, 'after', name));
      assert(before.equals(after), 'Screenshot differs: ' + name);
      console.log('Identical screenshot: ' + name);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
