'use strict';

// PostgREST may cap both table and set-returning RPC responses. Read the
// reported range before treating a collection as complete (and emitting 404s).
module.exports = async function readCatalog(url, options) {
  const target = new URL(url);
  const headers = { ...options.headers, Prefer: 'count=exact' };
  const rows = [];
  let total;
  for (;;) {
    if (rows.length) target.searchParams.set('offset', String(rows.length));
    const response = await fetch(target.href, { ...options, headers });
    if (!response.ok) throw new Error('Catalog HTTP ' + response.status);
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error('Invalid catalog response');
    const range = response.headers?.get?.('content-range') || '';
    const match = /^(?:(\d+)-(\d+)|\*)\/(\d+)$/.exec(range);
    if (match) {
      if ((match[1] && Number(match[1]) !== rows.length) || (total !== undefined && total !== Number(match[3]))) {
        throw new Error('Catalog changed during pagination');
      }
      total = Number(match[3]);
    }
    rows.push(...page);
    if (total === undefined || rows.length === total) return rows;
    if (!page.length || rows.length > total) throw new Error('Incomplete catalog range');
  }
};
