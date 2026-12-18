(function () {
  'use strict';

  var KEY = 'betv-billie-birthday-2026-dismissed';
  var VIDEO_URL = 'https://www.instagram.com/share/H_j8YLpdW';
  var IMAGE_URL = '/projetos/aniversario-billie/assets/billie-birthday.webp';
  var COPY = {
    'pt': { title: 'Feliz Aniversário Billie 💙!', watch: 'Ver vídeo', close: 'Fechar' },
    'en': { title: 'Happy Birthday Billie 💙!', watch: 'Watch video', close: 'Close' },
    'es': { title: '¡Feliz cumpleaños, Billie 💙!', watch: 'Ver vídeo', close: 'Cerrar' },
    'fr': { title: 'Joyeux anniversaire Billie 💙 !', watch: 'Voir la vidéo', close: 'Fermer' },
    'it': { title: 'Buon compleanno Billie 💙!', watch: 'Guarda il video', close: 'Chiudi' }
  };

  function getLanguage() {
    var raw = String(
      document.documentElement.dataset.locale ||
      document.documentElement.lang ||
      'pt'
    ).toLowerCase();
    if (raw.indexOf('en') === 0) return 'en';
    if (raw.indexOf('es') === 0) return 'es';
    if (raw.indexOf('fr') === 0) return 'fr';
    if (raw.indexOf('it') === 0) return 'it';
    return 'pt';
  }

  function isHome() {
    var path = window.BETVLocalePath
      ? window.BETVLocalePath()
      : location.pathname.replace(/^\/(pt-br|en-us|es-419|es|fr|it)(?=\/|$)/i, '') || '/';
    return path === '/' || path === '';
  }

  function init() {
    if (!isHome()) return;
    try { if (sessionStorage.getItem(KEY) === '1') return; } catch (_) {}

    var copy = COPY[getLanguage()];
    var overlay = document.createElement('div');
    overlay.className = 'betv-birthday-overlay';
    overlay.id = 'betvBirthdayOverlay';
    overlay.innerHTML =
      '<section class="betv-birthday-modal" role="dialog" aria-modal="true" aria-labelledby="betvBirthdayTitle">' +
        '<button class="betv-birthday-close" type="button" aria-label="' + copy.close + '" title="' + copy.close + '">×</button>' +
        '<h2 id="betvBirthdayTitle">' + copy.title + '</h2>' +
        '<img class="betv-birthday-image" src="' + IMAGE_URL + '" alt="Billie Eilish — 18/12/2001 — Happy Birthday" fetchpriority="high">' +
        '<a class="betv-birthday-watch" href="' + VIDEO_URL + '" target="_blank" rel="noopener noreferrer">' + copy.watch + '<span aria-hidden="true">↗</span></a>' +
      '</section>';

    var style = document.createElement('style');
    style.id = 'betv-birthday-modal-style';
    style.textContent = [
      '.betv-birthday-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(2,6,15,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);animation:betvBirthdayFade .24s ease both}',
      '.betv-birthday-modal{position:relative;width:min(820px,100%);max-height:calc(100dvh - 48px);overflow:auto;text-align:center;padding:28px 28px 24px;border:1px solid rgba(255,255,255,.15);border-radius:24px;background:linear-gradient(150deg,rgba(18,34,57,.98),rgba(7,14,27,.98));box-shadow:0 28px 100px rgba(0,0,0,.58);animation:betvBirthdayPop .3s cubic-bezier(.2,.8,.2,1) both}',
      '.betv-birthday-modal h2{margin:0 42px 20px;color:#f7faff;font:750 clamp(24px,4vw,38px)/1.15 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:-.04em}',
      '.betv-birthday-image{display:block;width:100%;height:auto;aspect-ratio:1536/597;object-fit:cover;border-radius:14px;border:1px solid rgba(255,255,255,.12)}',
      '.betv-birthday-watch{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:46px;margin-top:20px;padding:0 24px;border-radius:999px;background:#b9d8ff;color:#07111f;text-decoration:none;font:750 14px/1 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;transition:transform .18s ease,background .18s ease}',
      '.betv-birthday-watch:hover{transform:translateY(-2px);background:#d4e6ff}',
      '.betv-birthday-close{position:absolute;top:14px;right:14px;z-index:1;width:36px;height:36px;border:1px solid rgba(255,255,255,.16);border-radius:50%;background:rgba(255,255,255,.09);color:#fff;font:300 27px/1 Arial,sans-serif;cursor:pointer}',
      '.betv-birthday-close:hover{background:rgba(255,255,255,.18)}',
      '.betv-birthday-close:focus-visible,.betv-birthday-watch:focus-visible{outline:3px solid #fff;outline-offset:3px}',
      '@keyframes betvBirthdayFade{from{opacity:0}to{opacity:1}}',
      '@keyframes betvBirthdayPop{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}',
      '@media(max-width:600px){.betv-birthday-overlay{padding:14px}.betv-birthday-modal{width:100%;max-height:calc(100dvh - 28px);padding:25px 14px 18px;border-radius:19px}.betv-birthday-modal h2{font-size:clamp(21px,6vw,29px);margin:0 34px 16px}.betv-birthday-image{border-radius:11px}.betv-birthday-watch{margin-top:16px;min-height:44px;width:min(100%,260px)}}',
      '@media(prefers-reduced-motion:reduce){.betv-birthday-overlay,.betv-birthday-modal{animation:none}.betv-birthday-watch{transition:none}}'
    ].join('');
    document.head.appendChild(style);
    document.body.appendChild(overlay);
    document.documentElement.style.overflow = 'hidden';

    function close() {
      try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
      overlay.remove();
      document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', onKeydown);
    }
    function onKeydown(event) {
      if (event.key === 'Escape') close();
    }
    overlay.querySelector('.betv-birthday-close').addEventListener('click', close);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) close();
    });
    document.addEventListener('keydown', onKeydown);
    overlay.querySelector('.betv-birthday-close').focus();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
