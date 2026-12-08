'use strict';

const readCatalog = require('../seo-catalog-request');
const ALBUM_ROUTES = require('../../assets/js/album-routes');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const LEGAL_TRANSLATIONS = require('../config/legal-translations');
const PUBLIC_PROFILE_API = require('./public-profile');
const CONTENT_PAGE = require('../content-public-page');
const CONTENT_DETAILS = require('../content-public-details');

const DEFAULT_PUBLISHABLE_KEY = 'sb_publishable_yj_yBwVhaUPj7nQdcFDxrg_g_ukcwTX';
const FIXED_SHARE_IMAGE_URL = 'https://i.imgur.com/tnBMpHr.png';
const OFFICIAL_SITE_ORIGIN = String(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://billieilishtv.site').replace(/\/$/, '');
const SETTINGS_CACHE_TTL_MS = 5 * 60 * 1000;
const SEO_CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;
const SEO_CONTENT_COLLECTIONS = Object.freeze(['videos', 'movies', 'series', 'contents', 'news']);
const I18N_REV = '20260810-original-titles-v3';
const { LOCALIZED_ROUTE_SLUGS, languageLinks } = require('../seo-locales');
const LOCALIZED_ROUTE_ALIASES = Object.freeze({
  '/avocados': '/avocados',
  '/comunidade': '/comunidade', '/community': '/comunidade', '/comunidad': '/comunidade', '/communaute': '/comunidade', '/communauté': '/comunidade', '/comunita': '/comunidade', '/comunità': '/comunidade',
  '/fãs': '/fãs', '/fas': '/fãs', '/fans': '/fãs',
  '/billie': '/billie-eilish', '/álbuns': '/albuns', '/albums': '/albuns'
});
const LOCALE_PREFIXES = Object.freeze({
  'pt-br': { locale: 'pt-BR', ogLocale: 'pt_BR', slug: 'pt-br' },
  'en-us': { locale: 'en-US', ogLocale: 'en_US', slug: 'en-us' },
  'us': { locale: 'en-US', ogLocale: 'en_US', slug: 'en-us' },
  'es-419': { locale: 'es-419', ogLocale: 'es_419', slug: 'es-419' },
  'es': { locale: 'es', ogLocale: 'es_ES', slug: 'es' },
  'fr': { locale: 'fr-FR', ogLocale: 'fr_FR', slug: 'fr' },
  'it': { locale: 'it-IT', ogLocale: 'it_IT', slug: 'it' }
});
let cachedTemplate = '';
let settingsCache = { value: {}, expiresAt: 0, promise: null };
const seoCollectionCaches = new Map();

function supabaseConfig() {
  return {
    url: String(process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cxkevnnxibhezvospkce.supabase.co').replace(/\/$/, ''),
    publishableKey: process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_PUBLISHABLE_KEY
  };
}

function readTemplate() {
  if (cachedTemplate) return cachedTemplate;
  const candidates = [
    path.join(process.cwd(), 'index.html'),
    path.join(__dirname, '..', 'index.html')
  ];
  for (const file of candidates) {
    try {
      if (fs.existsSync(file)) {
        cachedTemplate = fs.readFileSync(file, 'utf8');
        return cachedTemplate;
      }
    } catch (_) {}
  }
  throw new Error('index.html não encontrado');
}

function deploymentVersion() {
  const commit = String(process.env.VERCEL_GIT_COMMIT_SHA || '').trim();
  const deploymentUrl = String(process.env.VERCEL_URL || '').trim();
  const environment = String(process.env.VERCEL_ENV || process.env.NODE_ENV || 'development').trim();
  if (!commit && !deploymentUrl) return `local:${environment}`;
  const fingerprint = crypto.createHash('sha256').update(`${commit}:${deploymentUrl}`).digest('hex').slice(0, 24);
  return `v:${fingerprint}`;
}

function injectDeploymentVersion(html) {
  const version = deploymentVersion();
  const serialized = JSON.stringify(version).replace(/</g, '\u003c');
  const buildToken = encodeURIComponent(version);
  // Dynamic HTML supplies a deployment-scoped URL for every public JS/CSS
  // asset so Vercel and the app's Service Worker never reuse a stale module.
  const withFreshCriticalAssets = String(html || '').replace(
    /((?:src|href)=["'])(\/_static\/(?:chunks|styles|locales)\/[^"'?\s]+)(?:\?[^"']*)?(["'])/gi,
    (_, prefix, asset, suffix) => `${prefix}${asset}?rev=${buildToken}${suffix}`
  );
  const script = `<script>(function(){window.__BETV_DEPLOYMENT_VERSION__=${serialized};window.__BETV_ASSET_REV__=${serialized};try{var u=new URL(window.location.href);if(!u.searchParams.has('__betv_update'))return;var localKeys=[];for(var i=0;i<localStorage.length;i+=1){var k=String(localStorage.key(i)||'');if(k.indexOf('betvDynamicI18n:')===0||k.indexOf('betvHomeBootstrap')===0||k.indexOf('betvDeploymentVersionCheck')===0||k.indexOf('betvObservedReleaseState')===0||k==='betvUpdateAssetCache'||k==='betvUpdateVersion'||k==='beContentAnalyticsSession')localKeys.push(k);}localKeys.forEach(function(k){try{localStorage.removeItem(k);}catch(_){}});var sessionKeys=[];for(var j=0;j<sessionStorage.length;j+=1){var sk=String(sessionStorage.key(j)||'');if(sk.indexOf('betvHomeBootstrap')===0)sessionKeys.push(sk);}sessionKeys.forEach(function(k){try{sessionStorage.removeItem(k);}catch(_){}});var jobs=[];if('serviceWorker'in navigator)jobs.push(navigator.serviceWorker.getRegistrations().then(function(regs){return Promise.all(regs.map(function(reg){try{return reg.update();}catch(_){return Promise.resolve();}}));}));window.__BETV_UPDATE_CACHE_CLEANUP__=Promise.allSettled(jobs);}catch(_){window.__BETV_UPDATE_CACHE_CLEANUP__=Promise.resolve();}})();<\/script>`;
  return withFreshCriticalAssets.replace('</head>', `${script}
</head>`);
}

function attr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function publicOrigin(req) {
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || String(req.headers.host || new URL(OFFICIAL_SITE_ORIGIN).host);
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const protocol = forwardedProto || (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  return `${protocol}://${host}`;
}

function absoluteHttpUrl(value, origin) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch (_) {
    return '';
  }
}

function proxiedMediaUrl(value, origin) {
  const absolute = absoluteHttpUrl(value, origin);
  if (!absolute) return FIXED_SHARE_IMAGE_URL;
  try {
    const parsed = new URL(absolute);
    if (parsed.origin === origin) return parsed.href;
  } catch (_) {}
  const token = Buffer.from(absolute, 'utf8').toString('base64url');
  return `${origin}/api/media?u=${token}`;
}

async function loadSettings() {
  const currentTime = Date.now();
  if (settingsCache.expiresAt > currentTime) return settingsCache.value;
  if (settingsCache.promise) return settingsCache.promise;

  const { url, publishableKey } = supabaseConfig();
  settingsCache.promise = (async () => {
    try {
      const response = await fetch(`${url}/rest/v1/site_settings?id=eq.site&select=data,updated_at&limit=1`, {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${publishableKey}`,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(4000)
      });
      if (!response.ok) throw new Error('settings_unavailable');
      const rows = await response.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      settingsCache.value = row ? { ...(row.data || {}), _updatedAt: row.updated_at || '' } : {};
      settingsCache.expiresAt = Date.now() + SETTINGS_CACHE_TTL_MS;
      return settingsCache.value;
    } catch (_) {
      settingsCache.expiresAt = Date.now() + 10000;
      return settingsCache.value || {};
    } finally {
      settingsCache.promise = null;
    }
  })();

  return settingsCache.promise;
}

function normalizedRequestPath(req) {
  const candidates = [
    req.query?.format === 'seo' ? req.query.path : '',
    req && req.headers && req.headers['x-vercel-original-path'],
    req && req.headers && req.headers['x-original-url'],
    req && req.headers && req.headers['x-rewrite-url'],
    req && req.url
  ];
  for (const candidate of candidates) {
    const raw = String(candidate || '').split('?')[0].trim();
    if (!raw || raw.startsWith('/api/site-page')) continue;
    try {
      const parsed = new URL(raw, OFFICIAL_SITE_ORIGIN);
      return parsed.pathname || '/';
    } catch (_) {}
  }
  return '/';
}

function canonicalLocalizedRoutePath(value) {
  let raw = String(value || '/');
  try { raw = decodeURIComponent(raw); } catch (_) {}
  raw = raw.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
  const key = raw.toLowerCase();
  const albumDetail = raw.match(/^\/(?:álbuns|albums)\/(.+)$/i);
  return LOCALIZED_ROUTE_ALIASES[key] || (albumDetail ? `/albuns/${albumDetail[1]}` : raw);
}

function localizedLogicalRoutePath(value, slug) {
  const canonical = canonicalLocalizedRoutePath(value);
  const routes = LOCALIZED_ROUTE_SLUGS[String(slug || 'pt-br').toLowerCase()] || LOCALIZED_ROUTE_SLUGS['pt-br'];
  return routes[canonical] || canonical;
}

function routeLocaleInfo(req) {
  const requestPath = normalizedRequestPath(req).replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
  const first = String(requestPath.split('/')[1] || '').toLowerCase();
  const config = LOCALE_PREFIXES[first] || LOCALE_PREFIXES['pt-br'];
  const hasPrefix = Boolean(LOCALE_PREFIXES[first]);
  const rawLogicalPath = hasPrefix
    ? (requestPath.replace(new RegExp(`^/${first}(?=/|$)`, 'i'), '') || '/')
    : requestPath;
  const logicalPath = canonicalLocalizedRoutePath(rawLogicalPath);
  const localizedLogicalPath = localizedLogicalRoutePath(logicalPath, config.slug);
  const prefix = hasPrefix ? `/${config.slug}` : '';
  const publicPath = prefix + (localizedLogicalPath === '/' ? '' : localizedLogicalPath);
  return {
    locale: config.locale,
    ogLocale: config.ogLocale,
    prefix,
    logicalPath: logicalPath || '/',
    localizedLogicalPath: localizedLogicalPath || '/',
    publicPath: publicPath || '/',
    slug: config.slug,
    contentSlug: config.slug === 'es-419' ? 'es' : config.slug,
    hasPrefix
  };
}

function injectLocaleDocument(html, routeInfo, record) {
  const detail = record && record.collection !== 'news' ? ' data-detail-id="' + numericPublicId(record.data.publicId || record.id) + '" data-detail-path="' + attr(routeInfo.logicalPath) + '"' : '';
  return html.replace(/<html\s+lang=["'][^"']+["']/i, `<html lang="${attr(routeInfo.locale)}"${detail}`);
}

function decodeHtmlText(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function escapeHtmlText(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function localizeStaticText(html, routeInfo) {
  const translations = LEGAL_TRANSLATIONS[routeInfo.contentSlug];
  if (!translations) return html;
  return html.replace(/>([^<>]+)</g, (match, rawText) => {
    const leading = (rawText.match(/^\s*/) || [''])[0];
    const trailing = (rawText.match(/\s*$/) || [''])[0];
    const normalized = decodeHtmlText(rawText).replace(/\s+/g, ' ').trim();
    const translated = translations[normalized];
    if (!translated || translated === normalized) return match;
    return `>${leading}${escapeHtmlText(translated)}${trailing}<`;
  });
}

function injectLocalePreload(html) {
  return html;
}

function isLegalRouteInfo(routeInfo) {
  const logical = String(routeInfo && routeInfo.logicalPath || '').replace(/\/+$/, '') || '/';
  return ['/terms', '/comunidade', '/privacy', '/cookies', '/dmca'].includes(logical);
}

function profileUsernameFromRoute(routeInfo) {
  const logicalPath = String(routeInfo && routeInfo.logicalPath || '').replace(/\/+$/, '') || '/';
  const match = logicalPath.match(/^\/@([^/]+)$/i);
  if (!match) return '';
  const username = PUBLIC_PROFILE_API.normalizeUsername(match[1]);
  return PUBLIC_PROFILE_API.validUsername(username) ? username : '';
}

function numericPublicId(value) {
  const text = String(value || 'video').trim();
  if (/^\d{8}$/.test(text)) return text;
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return String(10000000 + ((hash >>> 0) % 90000000));
}

function unwrapSeoRow(collection, row) {
  const wrapped = row && typeof row === 'object'
    ? (row.get_public_content_items_v2 || row.get_public_content_items || row.item || row)
    : null;
  if (!wrapped || typeof wrapped !== 'object') return null;
  const data = wrapped.data && typeof wrapped.data === 'object' ? wrapped.data : {};
  const active = data.active !== false && String(data.active).toLowerCase() !== 'false';
  if (!active) return null;
  const id = String(wrapped.id || data.id || '').trim();
  if (!id && !String(data.title || '').trim()) return null;
  return {
    collection,
    id,
    data,
    updatedAt: String(wrapped.updated_at || wrapped.updatedAt || wrapped.created_at || wrapped.createdAt || '').trim()
  };
}

async function fetchSeoCollection(collection, deadline, locale) {
  const timeout = maximum => AbortSignal.timeout(Math.max(1, Math.min(maximum, deadline - Date.now())));
  const { url, publishableKey } = supabaseConfig();
  const headers = {
    apikey: publishableKey,
    Authorization: `Bearer ${publishableKey}`,
    Accept: 'application/json'
  };
  try {
    const localized = collection === 'news' || collection === 'series';
    const rpc = localized ? 'get_public_content_items_v2' : 'get_public_content_items';
    const payload = await readCatalog(`${url}/rest/v1/rpc/${rpc}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_collection: collection, p_id: null, ...(localized && { p_locale: locale }) }),
      signal: timeout(10000),
      cache: 'no-store'
    });
    return payload.map(row => unwrapSeoRow(collection, row)).filter(Boolean);
  } catch (_) {}

  const params = new URLSearchParams({ select: 'id,data,created_at,updated_at', order: 'id.asc', collection: `eq.${collection}` });
  const payload = await readCatalog(`${url}/rest/v1/content_items?${params.toString()}`, { headers, signal: timeout(4000), cache: 'no-store' });
  return payload
    .map(row => unwrapSeoRow(collection, row))
    .filter(Boolean);
}

async function cachedSeoCollection(collection, deadline, locale) {
  const key = collection === 'news' || collection === 'series' ? collection + ':' + locale : collection;
  const entry = seoCollectionCaches.get(key) || { records: [], complete: false, expiresAt: 0, promise: null };
  seoCollectionCaches.set(key, entry);
  if (entry.expiresAt > Date.now()) return { records: entry.records, complete: entry.complete };
  if (entry.promise) return entry.promise;
  entry.promise = (async () => {
    try {
      entry.records = await fetchSeoCollection(collection, deadline, locale);
      if (collection === 'news') {
        const keys = ALBUM_ROUTES.build(entry.records);
        for (const row of entry.records) if (keys.has(row.id)) row.albumPath = '/albuns/' + keys.get(row.id);
      }
      if (collection === 'videos') CONTENT_PAGE.distinguishVideoPaths(entry.records);
      entry.complete = true;
      entry.expiresAt = Date.now() + SEO_CATALOG_CACHE_TTL_MS;
    } catch (_) {
      entry.complete = false;
      entry.expiresAt = Date.now() + 10000;
    } finally { entry.promise = null; }
    return { records: entry.records, complete: entry.complete };
  })();
  return entry.promise;
}

async function loadSeoCatalog(routeInfo) {
  // Most public detail URLs are videos. Do not wait for unrelated movies,
  // series or albums when the requested video has already been identified.
  const deadline = Date.now() + 14000;
  if (/^\/(?:albuns|álbuns|albums)\//i.test(routeInfo.logicalPath)) return cachedSeoCollection('news', deadline, routeInfo.contentSlug);
  const preferred = routeInfo.logicalPath.startsWith('/filme/') ? 'movies' : routeInfo.logicalPath.startsWith('/serie/') ? 'series' : 'videos';
  const first = await cachedSeoCollection(preferred, deadline, routeInfo.contentSlug);
  if (seoRecordFromRoute(routeInfo, first.records)) return first;
  const others = await Promise.all(SEO_CONTENT_COLLECTIONS.filter(name => name !== preferred && name !== 'news').map(name => cachedSeoCollection(name, deadline, routeInfo.contentSlug)));
  const results = [first, ...others];
  return { records: results.flatMap(result => result.records), complete: results.every(result => result.complete) };
}

function seoRecordFromRoute(routeInfo, catalog) {
  const logical = String(routeInfo && routeInfo.logicalPath || '').replace(/\/+$/, '') || '/';
  const contentMatch = logical.match(/^\/(\d{6,12})$/) || (CONTENT_PAGE.contentRouteId(logical) ? [logical, CONTENT_PAGE.contentRouteId(logical)] : null);
  if (contentMatch) {
    const itemId = contentMatch[1];
    return (catalog || []).find(record => {
      if (record.collection === 'news') return false;
      const data = record.data || {};
      const publicId = numericPublicId(data.publicId || record.id || data.title);
      return record.id === itemId || publicId === itemId;
    }) || null;
  }

  if (CONTENT_PAGE.friendlyContentRoute(logical) && !CONTENT_PAGE.contentRouteId(logical)) {
    const matching = (catalog || []).filter(record => record.collection !== 'news' &&
      (CONTENT_PAGE.contentPath(record) === logical || (record.collection !== 'videos' && CONTENT_PAGE.contentPath(record).replace(/-\d{8}$/, '') === logical)));
    return matching.length === 1 ? matching[0] : null;
  }
  const albumMatch = logical.match(/^\/(?:albuns|álbuns|albums)\/([^/]+)$/i);
  if (albumMatch) {
    let albumId = albumMatch[1];
    try { albumId = decodeURIComponent(albumId); } catch (_) {}
    return (catalog || []).find(record => record.collection === 'news' && (record.id === albumId || record.albumPath === '/albuns/' + albumId)) || null;
  }
  return null;
}

const LOCALE_TRANSLATION_KEYS = Object.freeze({
  'pt-br': ['pt-br', 'pt-BR', 'pt'], 'en-us': ['en-us', 'en-US', 'en'],
  'es-419': ['es-419', 'es', 'es-ES'], es: ['es', 'es-ES'], fr: ['fr', 'fr-FR'], it: ['it', 'it-IT']
});
const MUSIC_SECTION_IDS = new Set(['18db9515-179c-4bad-9646-1fcda63df14a', '14386598-4978-403a-8548-db0ee582e291']);
const MUSIC_SECTION_NAMES = new Set(['videoclipes', 'videoclips', 'music videos', 'music video', 'videos musicais', 'vídeos musicais', 'videos musicales', 'vídeos musicales', 'vidéos musicales', 'vidéos musicaux', 'live performances & tv']);
function plainDescription(value) {
  return decodeHtmlText(String(value || '').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, ' ').replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`#]/g, '')).replace(/\s+/g, ' ').trim();
}

function localizedRecord(record, slug) {
  if (!record) return null;
  const base = record.data && typeof record.data === 'object' ? record.data : {};
  const translations = base.translations && typeof base.translations === 'object' ? base.translations : {};
  const key = (LOCALE_TRANSLATION_KEYS[slug] || [slug]).find(key => translations[key] && typeof translations[key] === 'object');
  const translated = key ? translations[key] : null;
  const data = translated ? { ...base, ...translated } : { ...base };
  if (!String(data.title || '').trim()) data.title = base.title;
  const descriptionSources = slug === 'pt-br' ? [translated, base] : [translated];
  data.description = descriptionSources.flatMap(source => [source?.description, source?.synopsis, source?.summary])
    .find(value => plainDescription(value)) || '';
  const collection = String(record.collection || base.collection || '').toLowerCase();
  const explicit = base.preserveTitle === true || String(base.preserveTitle || '').toLowerCase() === 'true';
  const music = collection === 'videos' && (MUSIC_SECTION_IDS.has(String(base.sectionId || '')) || MUSIC_SECTION_NAMES.has(String(base.sectionName || base.sourceSectionTitle || '').toLowerCase().trim()));
  const album = collection === 'news' && ['album', 'álbum', 'single'].includes(String(base.type || base.itemType || '').toLowerCase());
  const keepTitle = ['es', 'fr', 'it'].includes(slug) && (explicit || music || album || ['albums', 'albuns', 'álbuns'].includes(collection));
  if (keepTitle) {
    if (Object.prototype.hasOwnProperty.call(base, 'title')) data.title = base.title;
    if (Object.prototype.hasOwnProperty.call(base, 'name')) data.name = base.name;
  }
  return { ...record, data };
}

function canonicalPathForRoute(routeInfo, seoRecord) {
  if (seoRecord?.albumPath) return '/' + routeInfo.slug + localizedLogicalRoutePath(seoRecord.albumPath, routeInfo.slug);
  const logical = seoRecord && seoRecord.collection !== 'news' ? CONTENT_PAGE.contentPath(seoRecord) : (String(routeInfo.logicalPath || '/').replace(/\/+$/, '') || '/');
  if (seoRecord && seoRecord.collection !== 'news') return `/${routeInfo.slug}${logical}`;
  if (routeInfo.hasPrefix) return routeInfo.publicPath === '/' ? `/${routeInfo.slug}` : routeInfo.publicPath;
  return `/${routeInfo.slug}${logical === '/' ? '' : logical}`;
}

function localizedRouteUrl(origin, slug, logicalPath) {
  const logical = canonicalLocalizedRoutePath(String(logicalPath || '/').replace(/\/+$/, '') || '/');
  const localized = localizedLogicalRoutePath(logical, slug);
  return `${origin}/${slug}${localized === '/' ? '' : localized}`;
}

function isNoindexRoute(routeInfo) {
  const logical = String(routeInfo && routeInfo.logicalPath || '').replace(/\/+$/, '') || '/';
  return routeInfo.contentUnavailable === 404 || process.env.VERCEL_ENV === 'preview' ||
    !(CONTENT_PAGE.friendlyContentRoute(logical) || /^\/(?:$|billie-eilish$|albuns(?:\/[^/]+)?$|ong$|avocados$|suporte$|atualizacoes(?:\/[^/]+)?$|terms$|privacy$|cookies$|dmca$|comunidade$|fãs$|@[^/]+$|\d{6,12}$)/.test(logical)) ||
    logical === '/login' ||
    logical === '/reset-password' ||
    logical === '/config' ||
    logical === '/auth/callback' ||
    logical.startsWith('/oauth/consent');
}

// Use only the recorded content and category to describe searchable videos.
// Never guess a show, venue, date or performance type from an unrelated record.
function seoVideoKind(record) {
  if (!record || record.collection !== 'videos') return '';
  const data = record.data || {};
  const routeKind = CONTENT_PAGE.contentType(record);
  if (routeKind === 'podcast') return 'podcast';
  if (routeKind === 'videoclipe') return 'musicvideo';
  if (routeKind === 'show') return 'performance';
  if (routeKind === 'entrevista') return 'interview';
  const context = [
    data.title, data.sectionName, data.sourceSectionTitle,
    data.categoryName, data.videoType, data.itemType, data.type
  ].filter(Boolean).join(' ').toLowerCase();
  if (/(?:entrevist|interview|entretien|intervista)/i.test(context)) return 'interview';
  if (/(?:live performance|ao vivo|apresenta[cç][aã]o|concert|concerto|show ao vivo|esibizione dal vivo|spectacle en direct)/i.test(context)) return 'performance';
  return '';
}

function seoVideoTitle(recordTitle, kind, slug) {
  const base = recordTitle + ' | Billie Eilish TV';
  if (!kind || recordTitle.length > 48 || /billie\s+eilish/i.test(recordTitle)) return base;
  const context = {
    'pt-br': { interview: 'Entrevista com Billie Eilish', performance: 'Billie Eilish ao vivo' },
    'en-us': { interview: 'Billie Eilish interview', performance: 'Billie Eilish live' },
    es: { interview: 'Entrevista con Billie Eilish', performance: 'Billie Eilish en vivo' },
    fr: { interview: 'Interview de Billie Eilish', performance: 'Billie Eilish en concert' },
    it: { interview: 'Intervista a Billie Eilish', performance: 'Billie Eilish dal vivo' }
  }[slug] || {};
  const special = {
    'pt-br': { podcast:'Podcast com Billie Eilish', musicvideo:'Videoclipe de Billie Eilish' },
    'en-us': { podcast:'Billie Eilish podcast', musicvideo:'Billie Eilish music video' },
    es: { podcast:'Podcast de Billie Eilish', musicvideo:'Videoclip de Billie Eilish' },
    fr: { podcast:'Podcast Billie Eilish', musicvideo:'Clip de Billie Eilish' },
    it: { podcast:'Podcast di Billie Eilish', musicvideo:'Video musicale di Billie Eilish' }
  }[slug] || {};
  const prefix = context[kind] || special[kind];
  return prefix ? recordTitle + ' — ' + prefix + ' | Billie Eilish TV' : base;
}

function seoVideoDescription(recordTitle, kind, slug) {
  const messages = {
    'pt-br': { interview: 'Assista à entrevista {title} com Billie Eilish na Billie Eilish TV.', performance: 'Assista à apresentação {title} de Billie Eilish ao vivo na Billie Eilish TV.' },
    'en-us': { interview: 'Watch the {title} interview with Billie Eilish on Billie Eilish TV.', performance: 'Watch Billie Eilish perform {title} live on Billie Eilish TV.' },
    es: { interview: 'Mira la entrevista {title} con Billie Eilish en Billie Eilish TV.', performance: 'Mira la presentación en vivo {title} de Billie Eilish en Billie Eilish TV.' },
    fr: { interview: 'Regardez l’entretien {title} avec Billie Eilish sur Billie Eilish TV.', performance: 'Regardez la prestation en direct {title} de Billie Eilish sur Billie Eilish TV.' },
    it: { interview: 'Guarda l’intervista {title} con Billie Eilish su Billie Eilish TV.', performance: 'Guarda l’esibizione dal vivo {title} di Billie Eilish su Billie Eilish TV.' }
  };
  const additional = {
    'pt-br': { podcast:'Ouça ou assista ao podcast {title} sobre Billie Eilish na Billie Eilish TV.', musicvideo:'Assista ao videoclipe {title} de Billie Eilish na Billie Eilish TV.' },
    'en-us': { podcast:'Watch or listen to the {title} podcast about Billie Eilish on Billie Eilish TV.', musicvideo:'Watch the {title} Billie Eilish music video on Billie Eilish TV.' },
    es: { podcast:'Mira o escucha el podcast {title} sobre Billie Eilish en Billie Eilish TV.', musicvideo:'Mira el videoclip {title} de Billie Eilish en Billie Eilish TV.' },
    fr: { podcast:'Écoutez ou regardez le podcast {title} consacré à Billie Eilish sur Billie Eilish TV.', musicvideo:'Regardez le clip {title} de Billie Eilish sur Billie Eilish TV.' },
    it: { podcast:'Ascolta o guarda il podcast {title} su Billie Eilish su Billie Eilish TV.', musicvideo:'Guarda il video musicale {title} di Billie Eilish su Billie Eilish TV.' }
  }[slug] || {};
  const template = (messages[slug] || messages['pt-br'])[kind] || additional[kind];
  return template ? template.replace('{title}', recordTitle) : '';
}

function pageCopy(routeInfo, settings, seoRecord) {
  const siteTitle = 'Billie Eilish TV';
  const copies = {
    'pt-br': {
      homeTitle: "Billie TV | Billie Eilish TV — Vídeos e shows",
      homeDescription: 'Billie TV, também conhecida como Billie Eilish TV, reúne vídeos, shows, filmes, séries e álbuns sobre Billie Eilish em um projeto independente feito por fãs.',
      billieTitle: `Billie Eilish — Biografia e informações | ${siteTitle}`,
      billieDescription: 'Conheça Billie Eilish, sua trajetória, informações e redes sociais reunidas pela Billie Eilish TV, um projeto de fãs.',
      albumsTitle: `Álbuns e singles de Billie Eilish | ${siteTitle}`,
      albumsDescription: 'Explore álbuns, singles e faixas de Billie Eilish reunidos pela Billie Eilish TV.',
      ongTitle: `Apoie ONGs | ${siteTitle}`,
      ongDescription: 'Conheça as ONGs apresentadas pela Billie Eilish TV e veja formas de apoiar iniciativas selecionadas no site.',
      supportTitle: `Suporte | ${siteTitle}`,
      supportDescription: 'Central de suporte da Billie Eilish TV com respostas para dúvidas frequentes e formas de contato.',
      updatesTitle: `Atualizações | ${siteTitle}`,
      updatesDescription: 'Acompanhe novidades e atualizações publicadas pela Billie Eilish TV.',
      termsTitle: `Termos e Condições | ${siteTitle}`,
      privacyTitle: `Política de Privacidade | ${siteTitle}`,
      cookiesTitle: `Política de Cookies | ${siteTitle}`,
      dmcaTitle: `DMCA e direitos autorais | ${siteTitle}`,
      communityTitle: `Diretrizes da Comunidade | ${siteTitle}`,
      communityDescription: 'Confira as diretrizes da página de fãs da Billie Eilish TV, como perfis e comunidades podem aparecer, quais informações públicas podem ser exibidas e como solicitar remoção.',
      avocadosTitle: `Avocados | ${siteTitle}`,
      avocadosDescription: "Participe da comunidade Avocados no Billie Eilish TV. Encontre fãs da Billie, descubra perfis e compartilhe o seu.",
      fansTitle: `Fãs que ajudaram o site | ${siteTitle}`,
      fansDescription: 'Conheça fãs e comunidades que ajudam a Billie Eilish TV divulgando e apoiando o projeto.',
      fanProject: 'Projeto de fãs não oficial dedicado a organizar conteúdo e informações sobre Billie Eilish.'
    },
    'en-us': {
      homeTitle: "Billie TV | Billie Eilish TV — Videos and concerts",
      homeDescription: 'Billie TV, also known as Billie Eilish TV, brings together videos, performances, films, series and albums about Billie Eilish in an independent fan-made project.',
      billieTitle: `Billie Eilish — Biography and information | ${siteTitle}`,
      billieDescription: 'Learn about Billie Eilish, her journey, information and social links gathered by Billie Eilish TV, a fan-made project.',
      albumsTitle: `Billie Eilish albums and singles | ${siteTitle}`,
      albumsDescription: 'Explore Billie Eilish albums, singles and tracks gathered by Billie Eilish TV.',
      ongTitle: `Support nonprofits | ${siteTitle}`,
      ongDescription: 'Discover nonprofits featured by Billie Eilish TV and ways to support initiatives selected on the site.',
      supportTitle: `Support | ${siteTitle}`,
      supportDescription: 'Billie Eilish TV support center with answers to common questions and contact options.',
      updatesTitle: `Updates | ${siteTitle}`,
      updatesDescription: 'Follow news and updates published by Billie Eilish TV.',
      termsTitle: `Terms & Conditions | ${siteTitle}`,
      privacyTitle: `Privacy Policy | ${siteTitle}`,
      cookiesTitle: `Cookie Policy | ${siteTitle}`,
      dmcaTitle: `DMCA and copyright | ${siteTitle}`,
      communityTitle: `Community Guidelines | ${siteTitle}`,
      communityDescription: 'Read the Billie Eilish TV fan page guidelines, including how profiles and communities may be featured, what public information may be shown, and how to request removal.',
      avocadosTitle: `Avocados | ${siteTitle}`,
      avocadosDescription: "Join Avocados on Billie Eilish TV. Meet other Billie fans, discover profiles and share yours.",
      fansTitle: `Fans who helped the site | ${siteTitle}`,
      fansDescription: 'Meet fans and communities that help Billie Eilish TV by sharing and supporting the project.',
      fanProject: 'Unofficial fan-made project dedicated to organizing content and information about Billie Eilish.'
    },
    fr: {
      homeTitle: "Billie TV | Billie Eilish TV — Vidéos et concerts",
      homeDescription: 'Billie TV, également connu sous le nom de Billie Eilish TV, réunit des vidéos, concerts, films, séries et albums sur Billie Eilish dans un projet indépendant créé par des fans.',
      billieTitle: `Billie Eilish — Biographie et informations | ${siteTitle}`,
      billieDescription: 'Découvre Billie Eilish, son parcours, ses informations et ses réseaux sociaux réunis par Billie Eilish TV, un projet de fans.',
      albumsTitle: `Albums et singles de Billie Eilish | ${siteTitle}`,
      albumsDescription: 'Explore les albums, singles et titres de Billie Eilish réunis par Billie Eilish TV.',
      ongTitle: `Soutenir des associations | ${siteTitle}`,
      ongDescription: 'Découvre les associations présentées par Billie Eilish TV et les moyens de soutenir les initiatives sélectionnées sur le site.',
      supportTitle: `Assistance | ${siteTitle}`,
      supportDescription: 'Centre d’assistance de Billie Eilish TV avec des réponses aux questions fréquentes et des moyens de contact.',
      updatesTitle: `Mises à jour | ${siteTitle}`,
      updatesDescription: 'Suis les nouveautés et mises à jour publiées par Billie Eilish TV.',
      termsTitle: `Conditions générales | ${siteTitle}`,
      privacyTitle: `Politique de confidentialité | ${siteTitle}`,
      cookiesTitle: `Politique relative aux cookies | ${siteTitle}`,
      dmcaTitle: `DMCA et droits d’auteur | ${siteTitle}`,
      communityTitle: `Règles de la communauté | ${siteTitle}`,
      communityDescription: 'Consulte les règles de la page des fans de Billie Eilish TV, la manière dont les profils et communautés peuvent apparaître, les informations publiques qui peuvent être affichées et la procédure de retrait.',
      avocadosTitle: `Avocados | ${siteTitle}`,
      avocadosDescription: "Rejoins Avocados sur Billie Eilish TV. Rencontre d'autres fans de Billie, découvre des profils et partage le tien.",
      fansTitle: `Fans qui ont aidé le site | ${siteTitle}`,
      fansDescription: 'Découvre les fans et communautés qui aident Billie Eilish TV en partageant et en soutenant le projet.',
      fanProject: 'Projet non officiel créé par des fans pour organiser du contenu et des informations sur Billie Eilish.'
    },
    es: {
      homeTitle: "Billie TV | Billie Eilish TV — Videos y conciertos",
      homeDescription: 'Billie TV, también conocido como Billie Eilish TV, reúne videos, conciertos, películas, series y álbumes sobre Billie Eilish en un proyecto independiente creado por fans.',
      billieTitle: `Billie Eilish — Biografía e información | ${siteTitle}`,
      billieDescription: 'Conoce a Billie Eilish, su trayectoria, información y redes sociales reunidas por Billie Eilish TV, un proyecto de fans.',
      albumsTitle: `Álbumes y singles de Billie Eilish | ${siteTitle}`,
      albumsDescription: 'Explora álbumes, singles y canciones de Billie Eilish reunidos por Billie Eilish TV.',
      ongTitle: `Apoya a una ONG | ${siteTitle}`,
      ongDescription: 'Conoce las ONG presentadas por Billie Eilish TV y formas de apoyar iniciativas seleccionadas en el sitio.',
      supportTitle: `Soporte | ${siteTitle}`,
      supportDescription: 'Centro de soporte de Billie Eilish TV con respuestas a preguntas frecuentes y opciones de contacto.',
      updatesTitle: `Actualizaciones | ${siteTitle}`,
      updatesDescription: 'Sigue las novedades y actualizaciones publicadas por Billie Eilish TV.',
      termsTitle: `Términos y condiciones | ${siteTitle}`,
      privacyTitle: `Política de privacidad | ${siteTitle}`,
      cookiesTitle: `Política de cookies | ${siteTitle}`,
      dmcaTitle: `DMCA y derechos de autor | ${siteTitle}`,
      communityTitle: `Directrices de la comunidad | ${siteTitle}`,
      communityDescription: 'Consulta las directrices de la página de fans de Billie Eilish TV, cómo pueden aparecer perfiles y comunidades, qué información pública puede mostrarse y cómo solicitar su eliminación.',
      avocadosTitle: `Avocados | ${siteTitle}`,
      avocadosDescription: "Únete a Avocados en Billie Eilish TV. Conoce a otros fans de Billie, descubre perfiles y comparte el tuyo.",
      fansTitle: `Fans que ayudaron al sitio | ${siteTitle}`,
      fansDescription: 'Conoce a fans y comunidades que ayudan a Billie Eilish TV compartiendo y apoyando el proyecto.',
      fanProject: 'Proyecto no oficial creado por fans para organizar contenido e información sobre Billie Eilish.'
    },
    it: {
      homeTitle: "Billie TV | Billie Eilish TV — Video e concerti",
      homeDescription: 'Billie TV, conosciuto anche come Billie Eilish TV, raccoglie video, concerti, film, serie e album su Billie Eilish in un progetto indipendente creato dai fan.',
      billieTitle: `Billie Eilish — Biografia e informazioni | ${siteTitle}`,
      billieDescription: 'Scopri Billie Eilish, il suo percorso, le informazioni e i social raccolti da Billie Eilish TV, un progetto creato dai fan.',
      albumsTitle: `Album e singoli di Billie Eilish | ${siteTitle}`,
      albumsDescription: 'Esplora album, singoli e brani di Billie Eilish raccolti da Billie Eilish TV.',
      ongTitle: `Sostieni le organizzazioni | ${siteTitle}`,
      ongDescription: 'Scopri le organizzazioni presentate da Billie Eilish TV e i modi per sostenere le iniziative selezionate sul sito.',
      supportTitle: `Assistenza | ${siteTitle}`,
      supportDescription: 'Centro assistenza di Billie Eilish TV con risposte alle domande frequenti e opzioni di contatto.',
      updatesTitle: `Aggiornamenti | ${siteTitle}`,
      updatesDescription: 'Segui le novità e gli aggiornamenti pubblicati da Billie Eilish TV.',
      termsTitle: `Termini e condizioni | ${siteTitle}`,
      privacyTitle: `Informativa sulla privacy | ${siteTitle}`,
      cookiesTitle: `Informativa sui cookie | ${siteTitle}`,
      dmcaTitle: `DMCA e diritti d’autore | ${siteTitle}`,
      communityTitle: `Linee guida della community | ${siteTitle}`,
      communityDescription: 'Consulta le linee guida della pagina fan di Billie Eilish TV, come possono apparire profili e community, quali informazioni pubbliche possono essere mostrate e come richiedere la rimozione.',
      avocadosTitle: `Avocados | ${siteTitle}`,
      avocadosDescription: "Unisciti ad Avocados su Billie Eilish TV. Incontra altri fan di Billie, scopri i profili e condividi il tuo.",
      fansTitle: `Fan che hanno aiutato il sito | ${siteTitle}`,
      fansDescription: 'Scopri i fan e le community che aiutano Billie Eilish TV condividendo e sostenendo il progetto.',
      fanProject: 'Progetto non ufficiale creato dai fan per organizzare contenuti e informazioni su Billie Eilish.'
    }
  };
  const copy = copies[routeInfo.contentSlug] || copies['pt-br'];
  const localizedSettings = settings.translations && typeof settings.translations === 'object'
    ? settings.translations[routeInfo.contentSlug]
    : null;
  const configuredDescription = String(
    (localizedSettings && localizedSettings.description) ||
    (routeInfo.slug === 'pt-br' && settings.description) ||
    ''
  ).trim();
  const logical = String(routeInfo.logicalPath || '/').replace(/\/+$/, '') || '/';
  let title = copy.homeTitle;
  let description = configuredDescription || copy.homeDescription;
  let pageType = 'WebPage';

  if (logical === '/billie-eilish') {
    title = copy.billieTitle;
    description = copy.billieDescription;
    pageType = 'ProfilePage';
  } else if (/^\/(?:albuns|álbuns|albums)(?:\/|$)/i.test(logical)) {
    title = copy.albumsTitle;
    description = copy.albumsDescription;
    pageType = 'CollectionPage';
  } else if (logical === '/ong') {
    title = copy.fansTitle;
    description = copy.fansDescription;
    pageType = 'CollectionPage';
  } else if (logical === '/suporte') {
    title = copy.supportTitle;
    description = copy.supportDescription;
  } else if (logical === '/atualizacoes' || logical === '/notificacoes' || logical.startsWith('/atualizacoes/') || logical.startsWith('/notificacoes/')) {
    title = copy.updatesTitle;
    description = copy.updatesDescription;
    pageType = 'CollectionPage';
  } else if (logical === '/terms') {
    title = copy.termsTitle;
    description = copy.fanProject;
  } else if (logical === '/privacy') {
    title = copy.privacyTitle;
    description = copy.fanProject;
  } else if (logical === '/cookies') {
    title = copy.cookiesTitle;
    description = copy.fanProject;
  } else if (logical === '/dmca') {
    title = copy.dmcaTitle;
    description = copy.fanProject;
  } else if (logical === '/comunidade') {
    title = copy.communityTitle;
    description = copy.communityDescription;
  } else if (logical === '/avocados') {
    title = copy.avocadosTitle;
    description = copy.avocadosDescription;
    pageType = 'CollectionPage';
  } else if (/^\/(?:fãs|fas|fans)$/i.test(logical)) {
    title = copy.fansTitle;
    description = copy.fansDescription;
    pageType = 'CollectionPage';
  }

  if (seoRecord) {
    const localized = localizedRecord(seoRecord, routeInfo.slug);
    const data = localized.data || {};
    const recordTitle = String(data.title || data.name || '').trim();
    const recordDescription = plainDescription(data.description);
    const contentLabel = { 'pt-br': 'Conteúdo', 'en-us': 'Content', es: 'Contenido', fr: 'Contenu', it: 'Contenuto' }[routeInfo.contentSlug] || 'Content';
    const videoKind = seoVideoKind(seoRecord);
    title = seoVideoTitle(recordTitle || contentLabel, videoKind, routeInfo.contentSlug);
    if (recordDescription) description = recordDescription.slice(0, 300);
    else if (recordTitle) {
      description = seoVideoDescription(recordTitle, videoKind, routeInfo.contentSlug) || (routeInfo.slug === 'en-us'
        ? `Explore ${recordTitle} and more Billie Eilish content on Billie Eilish TV.`
        : routeInfo.contentSlug === 'es'
          ? `Explora ${recordTitle} y más contenido de Billie Eilish en Billie Eilish TV.`
          : routeInfo.slug === 'fr'
            ? `Explore ${recordTitle} et d’autres contenus sur Billie Eilish sur Billie Eilish TV.`
            : routeInfo.slug === 'it'
              ? `Esplora ${recordTitle} e altri contenuti su Billie Eilish su Billie Eilish TV.`
              : `Explore ${recordTitle} e outros conteúdos de Billie Eilish na Billie Eilish TV.`);
    }
    pageType = 'ItemPage';
  }

  if (routeInfo.contentUnavailable) {
    const unavailable = {
      'pt-br': ['Conteúdo indisponível', 'Não foi possível encontrar ou carregar este conteúdo.'],
      'en-us': ['Content unavailable', 'This content could not be found or loaded.'],
      es: ['Contenido no disponible', 'No se pudo encontrar o cargar este contenido.'],
      fr: ['Contenu indisponible', 'Ce contenu est introuvable ou ne peut pas être chargé.'],
      it: ['Contenuto non disponibile', 'Non è stato possibile trovare o caricare questo contenuto.']
    }[routeInfo.contentSlug] || ['Content unavailable', 'This content could not be found or loaded.'];
    title = `${unavailable[0]} | ${siteTitle}`; description = unavailable[1];
  }
  return { title, description, pageType, fanProject: copy.fanProject };
}

function catalogSchemaType(record) {
  const data = record.data || {};
  if (record.collection === 'contents' && /^(article|artigo)$/i.test(String(data.type || data.itemType || '').trim())) return 'Article';
  return ({ videos: 'VideoObject', movies: 'Movie', series: 'TVSeries', news: 'MusicAlbum' })[record.collection] || 'CreativeWork';
}

function injectStructuredData(html, origin, canonical, routeInfo, copy, seoRecord, publicProfile) {
  const organizationId = `${origin}/#organization`;
  const graph = [{
    '@type': 'Organization',
    '@id': organizationId,
    name: 'Billie Eilish TV',
    alternateName: ['BETV', 'Billie TV'],
    url: `${origin}/`,
    description: copy.fanProject,
    sameAs: ['https://www.instagram.com/billieilishtv_/']
  }];
  graph.push({
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    url: `${origin}/`,
    name: 'Billie Eilish TV',
    alternateName: ['BETV', 'Billie TV'],
    description: copy.fanProject,
    publisher: { '@id': organizationId },
    inLanguage: ['pt-BR', 'en-US', 'es', 'es-419', 'fr-FR', 'it-IT']
  });

  const page = {
    '@type': copy.pageType,
    '@id': `${canonical}#webpage`,
    url: canonical,
    name: copy.title,
    description: copy.description,
    isPartOf: { '@id': `${origin}/#website` },
    inLanguage: routeInfo.locale,
    about: { '@type': 'Person', name: 'Billie Eilish' }
  };

  if (seoRecord) {
    const localized = localizedRecord(seoRecord, routeInfo.slug);
    const data = localized.data || {};
    const mainEntity = {
      '@type': catalogSchemaType(seoRecord),
      '@id': `${canonical}#content`,
      url: canonical,
      mainEntityOfPage: { '@id': page['@id'] },
      name: String(data.title || '').trim() || copy.title,
      about: { '@type': 'Person', name: 'Billie Eilish' }
    };
    if (mainEntity['@type'] === 'Article') mainEntity.headline = mainEntity.name;
    mainEntity.description = plainDescription(data.description).slice(0, 1000) || copy.description;
    const videoKind = seoVideoKind(seoRecord);
    if (videoKind) mainEntity.genre = ({ interview:'Interview', performance:'Live performance', podcast:'Podcast', musicvideo:'Music video' })[videoKind] || 'Video';
    if (String(data.year || '').trim()) mainEntity.datePublished = String(data.year).trim();
    const image = absoluteHttpUrl(data.thumbnailUrl || data.imageUrl || data.bannerUrl, origin);
    if (image) {
      mainEntity.image = image;
      if (seoRecord.collection === 'videos') mainEntity.thumbnailUrl = image;
      page.primaryImageOfPage = { '@type': 'ImageObject', url: image };
    }
    if (seoRecord.collection === 'news') {
      if (String(data.type).toLowerCase() === 'single') mainEntity.albumReleaseType = 'https://schema.org/SingleRelease';
      const tracks = Array.isArray(data.tracks) ? data.tracks : [];
      const recordings = tracks.filter(track => track && typeof track.title === 'string' && track.title.trim() && track.active !== false && track.active !== 'false');
      if (recordings.length) mainEntity.track = recordings.map(track => ({ '@type': 'MusicRecording', name: track.title.trim() }));
    }
    if (seoRecord.collection === 'series' && Array.isArray(data.episodes)) {
      const episodes = data.episodes.filter(ep => ep && typeof ep.title === 'string' && ep.title.trim() && ep.active !== false && ep.active !== 'false');
      if (episodes.length) mainEntity.episode = episodes.map(ep => ({
        '@type': 'TVEpisode', name: ep.title.trim(), partOfSeries: { '@id': mainEntity['@id'] },
        ...(Number.isInteger(Number(ep.episode)) && Number(ep.episode) > 0 && { episodeNumber: Number(ep.episode) })
      }));
    }
    if (mainEntity['@type'] === 'VideoObject') {
      const clock = /^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/.exec(String(data.duration || data.videoDuration || '').trim());
      if (clock) mainEntity.duration = 'PT' + (clock[1] ? Number(clock[1]) + 'H' : '') + Number(clock[2]) + 'M' + Number(clock[3]) + 'S';
      const upload = String(data.uploadDate || '').trim();
      if (/^\d{4}-\d{2}-\d{2}T/.test(upload) && Number.isFinite(Date.parse(upload))) mainEntity.uploadDate = upload;
    }
    const songs = CONTENT_PAGE.mediaSetlist(data);
    if (songs.length && CONTENT_PAGE.contentType(seoRecord) === 'show') {
      mainEntity.hasPart = { '@type': 'ItemList', name: 'Setlist', itemListElement: songs.map((name, index) => ({ '@type': 'ListItem', position: index + 1, name })) };
    }
    page.mainEntity = mainEntity;
  } else if (routeInfo.logicalPath === '/billie-eilish') {
    page.mainEntity = { '@type': 'Person', name: 'Billie Eilish' };
  } else if (publicProfile && publicProfile.username) {
    page.about = undefined;
  }

  graph.push(page);
  if (routeInfo.logicalPath !== '/' && !isNoindexRoute(routeInfo)) {
    const breadcrumbId = `${canonical}#breadcrumb`;
    page.breadcrumb = { '@id': breadcrumbId };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Billie Eilish TV', item: localizedRouteUrl(origin, routeInfo.slug, '/') },
        { '@type': 'ListItem', position: 2, name: copy.title, item: canonical }
      ]
    });
  }
  const payload = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  const script = `<script type="application/ld+json" data-betv-seo="true">${payload}<\/script>`;
  return html.replace('</head>', `${script}\n</head>`);
}

function injectContentFacts(html, record, locale, fallbackDescription) {
  if (!record) return html;
  html = html.replace(/<section\b[^>]*\bid="(?:supportPage|legalPage)"[^>]*>/g,
    tag => tag.replace('<section ', '<section data-nosnippet '));
  if (record.collection === 'news') return html;
  const localized = localizedRecord(record, locale).data;
  // The normal detail view already shows the title and description.
  // SEO metadata and structured data remain in the document head without
  // an extra visible synopsis, technical sheet or setlist panel.
  const title = CONTENT_DETAILS.plain(localized.title || record.data.title);
  if (title) html = html.replace('id="contentDetailLogo">Selecione um vídeo',
    () => 'id="contentDetailLogo">' + CONTENT_DETAILS.escapeHtml(title.slice(0, 240)));
  const description = CONTENT_DETAILS.plain(localized.description) || fallbackDescription;
  if (description) html = html.replace('id="contentDetailDesc"></p>',
    () => 'id="contentDetailDesc">' + CONTENT_DETAILS.escapeHtml(description.slice(0, 2000)) + '</p>');
  // Server-rendered content must be visible even when client JS is unavailable.
  return html.replace('class="content-detail-wrap" id="contentDetailSection" hidden', 'class="content-detail-wrap" id="contentDetailSection"');
}

function profileShareVersion(profile) {
  if (!profile) return '';
  const source = JSON.stringify({
    previewLayoutVersion: 3,
    displayName: profile.displayName || '',
    username: profile.username || '',
    avatarUrl: profile.avatarUrl || '',
    bannerUrl: profile.bannerUrl || '',
    favorites: Array.isArray(profile.favorites)
      ? profile.favorites.slice(0, 4).map(item => ({
        title: item && item.title || '',
        imageUrl: item && (item.imageUrl || item.bannerUrl) || '',
        collection: item && item.collection || ''
      }))
      : []
  });
  return crypto.createHash('sha256').update(source).digest('hex').slice(0, 16);
}

function injectSocialMetadata(html, settings, origin, routeInfo, publicProfile, seoRecord) {
  const siteTitle = 'Billie Eilish TV';
  const fallbackImageAlt = {
    'pt-br': 'Billie Eilish TV — projeto de fãs sobre Billie Eilish',
    'en-us': 'Billie Eilish TV — a fan-made Billie Eilish project',
    es: 'Billie Eilish TV — proyecto de fans sobre Billie Eilish',
    fr: 'Billie Eilish TV — projet de fans consacré à Billie Eilish',
    it: 'Billie Eilish TV — progetto fan dedicato a Billie Eilish'
  }[routeInfo.contentSlug] || 'Billie Eilish TV';
  const profileDescription = {
    'pt-br': name => `Veja os quatro conteúdos favoritos de ${name} na Billie Eilish TV.`,
    'en-us': name => `See ${name}'s four favorite picks on Billie Eilish TV.`,
    es: name => `Mira los cuatro contenidos favoritos de ${name} en Billie Eilish TV.`,
    fr: name => `Découvre les quatre contenus préférés de ${name} sur Billie Eilish TV.`,
    it: name => `Scopri i quattro contenuti preferiti di ${name} su Billie Eilish TV.`
  }[routeInfo.contentSlug] || (name => `Perfil de ${name} na Billie Eilish TV.`);
  const profileImageAlt = {
    'pt-br': name => `Perfil de ${name} com seus conteúdos favoritos na Billie Eilish TV`,
    'en-us': name => `${name}'s profile with favorite picks on Billie Eilish TV`,
    es: name => `Perfil de ${name} con sus contenidos favoritos en Billie Eilish TV`,
    fr: name => `Profil de ${name} avec ses contenus préférés sur Billie Eilish TV`,
    it: name => `Profilo di ${name} con i suoi contenuti preferiti su Billie Eilish TV`
  }[routeInfo.contentSlug] || (name => `Perfil de ${name}`);

  const copy = pageCopy(routeInfo, settings, seoRecord);
  const canonicalPath = canonicalPathForRoute(routeInfo, seoRecord);
  const canonical = `${origin}${canonicalPath}`;
  const noindex = isNoindexRoute(routeInfo);

  let documentTitle = copy.title;
  let socialTitle = copy.title;
  let socialDescription = copy.description;
  let image = FIXED_SHARE_IMAGE_URL;
  let imageAlt = fallbackImageAlt;
  let ogType = 'website';
  if (seoRecord) {
    const data = localizedRecord(seoRecord, routeInfo.slug).data;
    image = absoluteHttpUrl(data.thumbnailUrl || data.imageUrl || data.bannerUrl, origin) || image;
    ogType = ({ videos: 'video.other', movies: 'video.movie', series: 'video.tv_show', news: 'music.album' })[seoRecord.collection] || ogType;
    imageAlt = String(data.title || '').trim() || imageAlt;
    const category = [data.type, data.category, data.sectionName, data.sourceSectionTitle].filter(Boolean).join(' ');
    const kind = /\bcovers?\b/i.test(category) ? 'cover' : /document[aá]r|documentaire|documentary/i.test(category) ? 'documentary' : '';
    if (kind && data.title) {
      const labels = {
        'pt-br': { cover: 'Cover', documentary: 'Documentário' },
        'en-us': { cover: 'Cover', documentary: 'Documentary' },
        es: { cover: 'Cover', documentary: 'Documental' },
        fr: { cover: 'Reprise', documentary: 'Documentaire' },
        it: { cover: 'Cover', documentary: 'Documentario' }
      }[routeInfo.contentSlug];
      const label = labels?.[kind];
      if (label && !String(data.title).toLowerCase().includes(label.toLowerCase())) {
        documentTitle = socialTitle = String(data.title).trim() + ' — ' + label + ' | Billie Eilish TV';
      }
    }

  }

  if (publicProfile && publicProfile.username) {
    const displayName = String(publicProfile.displayName || publicProfile.username).trim().slice(0, 80);
    const username = PUBLIC_PROFILE_API.normalizeUsername(publicProfile.username);
    socialTitle = `${displayName} (@${username})`;
    documentTitle = `${displayName} (@${username}) | ${siteTitle}`;
    socialDescription = profileDescription(displayName);
    imageAlt = profileImageAlt(displayName);
    image = `${origin}/api/profile-share-image?username=${encodeURIComponent(username)}`;
    ogType = 'profile';
  }

  html = html
    .replace(/<title>[^<]*<\/title>/i, () => `<title translate="no" data-i18n-ignore>${attr(documentTitle)}</title>`)
    .replace(/\s*<meta\s+(?:property=["']og:[^>]+|name=["']twitter:[^>]+)[^>]*>/gi, '')
    .replace(/\s*<link\s+rel=["']canonical["'][^>]*>/gi, '')
    .replace(/\s*<link\s+rel=["']alternate["'][^>]*hreflang=["'][^>]*>/gi, '')
    .replace(/\s*<meta\s+name=["']description["'][^>]*>/gi, '')
    .replace(/\s*<meta\s+name=["']robots["'][^>]*>/gi, '')
    .replace(/\s*<script\s+type=["']application\/ld\+json["'][^>]*data-betv-seo=["']true["'][^>]*>[\s\S]*?<\/script>/gi, '');

  const logical = seoRecord && seoRecord.collection !== 'news' ? CONTENT_PAGE.contentPath(seoRecord) : (seoRecord?.albumPath || routeInfo.logicalPath || '/');
  const alternates = languageLinks(slug => localizedRouteUrl(origin, slug, logical))
    .map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="${attr(href)}">`)
    .join('\n');

  const metadata = `
<meta name="description" content="${attr(socialDescription)}">
<meta name="robots" content="${noindex ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">
${process.env.GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${attr(process.env.GOOGLE_SITE_VERIFICATION)}">` : ''}
<meta property="og:type" content="${attr(ogType)}">
<meta property="og:locale" content="${attr(routeInfo.ogLocale)}">
${Object.values(LOCALE_PREFIXES).filter((value, index, list) => !value.alias && value.ogLocale !== routeInfo.ogLocale && list.findIndex(item => item.ogLocale === value.ogLocale) === index).map(value => `<meta property="og:locale:alternate" content="${attr(value.ogLocale)}">`).join('\n')}
<meta property="og:site_name" content="${attr(siteTitle)}">
<meta property="og:title" content="${attr(socialTitle)}">
<meta property="og:description" content="${attr(socialDescription)}">
<meta property="og:url" content="${attr(canonical)}">
<meta property="og:image" content="${attr(image)}">
<meta property="og:image:secure_url" content="${attr(image)}">
${image === FIXED_SHARE_IMAGE_URL || ogType === 'profile' ? '<meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ''}
<meta property="og:image:alt" content="${attr(imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${attr(socialTitle)}">
<meta name="twitter:description" content="${attr(socialDescription)}">
<meta name="twitter:image" content="${attr(image)}">
<meta name="twitter:image:alt" content="${attr(imageAlt)}">
<link rel="canonical" href="${attr(canonical)}">
${alternates}`;

  html = html.replace('</title>', () => `</title>${metadata}`);
  html = injectContentFacts(html, seoRecord, routeInfo.slug, copy.description);
  return injectStructuredData(html, origin, canonical, routeInfo, { ...copy, title: socialTitle, description: socialDescription }, seoRecord, publicProfile);
}

// The SPA consumes exactly the metadata rendered for direct visits. Keep this
// whitelist limited to SEO fields; scripts or page markup are never executed.
function extractPageMetadata(html) {
  const attribute = (tag, name) => decodeHtmlText((tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, 'i')) || [])[1] || '');
  const meta = (html.match(/<meta\s[^>]+>/gi) || []).flatMap(tag => {
    const kind = /\bproperty=/.test(tag) ? 'property' : 'name';
    const key = attribute(tag, kind);
    return /^(?:description$|robots$|og:|twitter:)/.test(key) ? [{ kind, key, content: attribute(tag, 'content') }] : [];
  });
  const links = (html.match(/<link\s[^>]+>/gi) || []).flatMap(tag => {
    const rel = attribute(tag, 'rel'), hreflang = attribute(tag, 'hreflang');
    return rel === 'canonical' || (rel === 'alternate' && hreflang) ? [{ rel, href: attribute(tag, 'href'), hreflang }] : [];
  });
  const structured = (html.match(/<script[^>]+data-betv-seo=["']true["'][^>]*>([\s\S]*?)<\/script>/i) || [])[1];
  const facts = (html.match(/<section class="detail-seo-facts" id="detailSeoFacts">([\s\S]*?)<\/section>/i) || [])[1] || '';
  return {
    title: decodeHtmlText((html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || ''),
    meta, links, structuredData: structured ? JSON.parse(structured) : null,
    publicFactsHtml: facts
  };
}

module.exports = async function sitePage(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }

  try {
    const metadataOnly = req.query?.format === 'seo';
    if (metadataOnly && (typeof req.query.path !== 'string' || !req.query.path.startsWith('/') || req.query.path.startsWith('//') || req.query.path.length > 2048 || /[\r\n\\]/.test(req.query.path))) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(400).send('Invalid metadata path');
    }
    const requestOrigin = publicOrigin(req);
    const origin = /^https?:\/\/(?:localhost|127\.)/i.test(requestOrigin) ? requestOrigin : OFFICIAL_SITE_ORIGIN;
    const routeInfo = routeLocaleInfo(req);
    const profileUsername = profileUsernameFromRoute(routeInfo);
    const legalRequest = isLegalRouteInfo(routeInfo);
    const recoveryRequest = routeInfo.logicalPath === '/reset-password' || routeInfo.logicalPath === '/reset-password/';
    const needsSeoCatalog = /^\/\d{6,12}$/.test(routeInfo.logicalPath) || CONTENT_PAGE.friendlyContentRoute(routeInfo.logicalPath) || /^\/(?:albuns|álbuns|albums)\/[^/]+$/i.test(routeInfo.logicalPath);
    const [settings, seoCatalog] = await Promise.all([
      (legalRequest || recoveryRequest || profileUsername || needsSeoCatalog) ? Promise.resolve(settingsCache.value || {}) : loadSettings(),
      needsSeoCatalog ? loadSeoCatalog(routeInfo) : Promise.resolve({ records: [], complete: true })
    ]);
    const seoRecord = needsSeoCatalog ? seoRecordFromRoute(routeInfo, seoCatalog.records) : null;
    const responseStatus = needsSeoCatalog && !seoRecord ? (seoCatalog.complete ? 404 : 503) : 200;
    if (responseStatus !== 200) routeInfo.contentUnavailable = responseStatus;
    if (responseStatus === 503) res.setHeader('Retry-After', '60');
    if (!metadataOnly && responseStatus === 200 && seoRecord && (seoRecord.albumPath || CONTENT_PAGE.friendlyContentRoute(routeInfo.logicalPath) || /^\/\d{6,12}$/.test(routeInfo.logicalPath))) {
      const friendly = seoRecord.albumPath || CONTENT_PAGE.contentPath(seoRecord);
      if (routeInfo.logicalPath !== friendly || !routeInfo.hasPrefix) {
        const destination = localizedRouteUrl(origin, routeInfo.slug, friendly);
        res.setHeader('Location', destination);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(301).end();
      }
    }
    let publicProfile = null;
    if (profileUsername) {
      try {
        publicProfile = await PUBLIC_PROFILE_API.fetchPublicProfile(profileUsername);
      } catch (_) {}
    }
    const html = injectDeploymentVersion(
      injectLocalePreload(
        localizeStaticText(
          injectSocialMetadata(injectLocaleDocument(readTemplate(), routeInfo, seoRecord), settings, origin, routeInfo, publicProfile, seoRecord),
          routeInfo
        ),
        routeInfo
      )
    );
    if (metadataOnly) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', responseStatus === 200 ? 'public, max-age=60, s-maxage=300' : 'no-store');
      if (req.method === 'HEAD') return res.status(responseStatus).end();
      return res.status(responseStatus).send(JSON.stringify(extractPageMetadata(html)));
    }
    const updateCandidates = [
      req.query && req.query.__betv_update,
      req && req.url,
      req && req.headers && req.headers['x-vercel-original-path'],
      req && req.headers && req.headers['x-original-url'],
      req && req.headers && req.headers['x-rewrite-url']
    ];
    const updateRequest = updateCandidates.some((candidate, index) => {
      if (index === 0) return Boolean(String(candidate || '').trim());
      try { return Boolean(new URL(String(candidate || ''), OFFICIAL_SITE_ORIGIN).searchParams.get('__betv_update')); }
      catch (_) { return false; }
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    // The HTML boot graph changes with every release. Do not serve stale
    // HTML with old SDK or app chunk references after a deployment.
    // Static media and versioned JS/CSS retain their independent edge caches.
    res.setHeader('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
    res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
    if (updateRequest) {
      res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const requestPath = routeInfo.logicalPath;
    if (isNoindexRoute(routeInfo)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    if (responseStatus !== 200) res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'HEAD') return res.status(responseStatus).end();
    return res.status(responseStatus).send(html);
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).send('Não foi possível carregar o site.');
  }
};
