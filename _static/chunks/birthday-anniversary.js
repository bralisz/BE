(function () {
  'use strict';

  var KEY = 'betv-billie-birthday-2026-dismissed';
  var VIDEO_URL = 'https://www.instagram.com/share/H_j8YLpdW';
  var IMAGE_URL = '/projetos/aniversario-billie/assets/billie-birthday.webp';
  var COPY = {
    pt: { title: 'Feliz Aniversário Billie 💙!', watch: 'Ver vídeo', close: 'Fechar' },
    en: { title: 'Happy Birthday Billie 💙!', watch: 'Watch video', close: 'Close' },
    es: { title: '¡Feliz cumpleaños, Billie 💙!', watch: 'Ver vídeo', close: 'Cerrar' },
    fr: { title: 'Joyeux anniversaire Billie 💙 !', watch: 'Voir la vidéo', close: 'Fermer' },
    it: { title: 'Buon compleanno Billie 💙!', watch: 'Guarda il video', close: 'Chiudi' }
  };

  function getLanguage() {
    var raw = String(document.documentElement.dataset.locale || document.documentElement.lang || 'pt').toLowerCase();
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
      '<div class="betv-birthday-confetti" aria-hidden="true"></div>' +
      '<section class="betv-birthday-modal" role="dialog" aria-modal="true" aria-labelledby="betvBirthdayTitle">' +
        '<button class="betv-birthday-close" type="button" aria-label="' + copy.close + '" title="' + copy.close + '">×</button>' +
        '<div class="betv-birthday-eyebrow" aria-hidden="true">✦ 18 · 12 · 2001 ✦</div>' +
        '<h2 id="betvBirthdayTitle">' + copy.title + '</h2>' +
        '<img class="betv-birthday-image" src="' + IMAGE_URL + '" alt="Billie Eilish — 18/12/2001 — Happy Birthday" fetchpriority="high">' +
        '<a class="betv-birthday-watch" href="' + VIDEO_URL + '" target="_blank" rel="noopener noreferrer"><span>' + copy.watch + '</span><span class="betv-birthday-arrow" aria-hidden="true">↗</span></a>' +
      '</section>';

    var style = document.createElement('style');
    style.id = 'betv-birthday-modal-style';
    style.textContent = [
      '.betv-birthday-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;isolation:isolate;overflow:hidden;padding:24px;background:rgba(3,8,20,.66);backdrop-filter:blur(24px) saturate(145%);-webkit-backdrop-filter:blur(24px) saturate(145%);animation:betvBirthdayFade .28s ease both}',
      '.betv-birthday-modal{position:relative;z-index:2;width:min(820px,100%);max-height:calc(100dvh - 48px);overflow:auto;text-align:center;padding:30px 30px 26px;border:1px solid rgba(255,255,255,.23);border-radius:30px;background:linear-gradient(145deg,rgba(255,255,255,.15),rgba(255,255,255,.055) 48%,rgba(128,177,255,.10)),rgba(12,25,46,.76);box-shadow:0 32px 100px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.16);backdrop-filter:blur(36px) saturate(160%);-webkit-backdrop-filter:blur(36px) saturate(160%);animation:betvBirthdayPop .42s cubic-bezier(.2,.8,.2,1) both}',
      '.betv-birthday-eyebrow{margin:0 0 9px;color:rgba(210,229,255,.78);font:650 10px/1.2 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:.22em;text-transform:uppercase}',
      '.betv-birthday-modal h2{margin:0 48px 22px;color:#f7faff;font:760 clamp(25px,4vw,39px)/1.12 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:-.045em;text-shadow:0 2px 24px rgba(142,190,255,.22)}',
      '.betv-birthday-image{display:block;width:100%;height:auto;aspect-ratio:1536/597;object-fit:cover;border-radius:17px;border:1px solid rgba(255,255,255,.23);box-shadow:0 14px 36px rgba(0,0,0,.24)}',
      '.betv-birthday-watch{position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:49px;margin-top:21px;padding:0 27px;overflow:hidden;border:1px solid rgba(255,255,255,.55);border-radius:999px;background:linear-gradient(135deg,#e5f2ff 0%,#a9d0ff 48%,#d5e7ff 100%);color:#102744;text-decoration:none;font:760 14px/1 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;box-shadow:0 8px 25px rgba(104,167,255,.25),inset 0 1px 0 rgba(255,255,255,.8);transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s ease,background .25s ease}',
      '.betv-birthday-watch:before{content:"";position:absolute;z-index:-1;inset:-60% -30%;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.8) 49%,transparent 63%);transform:translateX(-75%) rotate(8deg);transition:transform .55s ease}',
      '.betv-birthday-watch:after{content:"✦  ✧  ✦";position:absolute;top:-18px;right:13px;color:#fff;font-size:12px;letter-spacing:5px;opacity:0;transform:translateY(8px) scale(.8);transition:opacity .25s ease,transform .25s ease;pointer-events:none}',
      '.betv-birthday-arrow{font-size:17px;line-height:1;transition:transform .25s ease}',
      '@media(hover:hover) and (pointer:fine){.betv-birthday-watch:hover{transform:translateY(-3px) scale(1.035);background:linear-gradient(135deg,#fff0c7 0%,#c4ddff 48%,#e8d7ff 100%);box-shadow:0 12px 34px rgba(126,173,255,.4),0 0 0 5px rgba(255,255,255,.07),inset 0 1px 0 #fff}.betv-birthday-watch:hover:before{transform:translateX(75%) rotate(8deg)}.betv-birthday-watch:hover:after{opacity:1;transform:translateY(0) scale(1)}.betv-birthday-watch:hover .betv-birthday-arrow{transform:translate(2px,-2px)}}',
      '.betv-birthday-close{position:absolute;top:18px;right:18px;z-index:5;display:grid;place-items:center;width:36px;height:36px;margin:0;padding:0;border:1px solid rgba(255,255,255,.24);border-radius:50%;background:rgba(255,255,255,.13);color:#fff;font:300 25px/1 Arial,sans-serif;text-align:center;cursor:pointer;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 3px 12px rgba(0,0,0,.16);transition:background .2s ease,transform .2s ease}',
      '.betv-birthday-close:hover{background:rgba(255,255,255,.22);transform:rotate(90deg)}',
      '.betv-birthday-close:focus-visible,.betv-birthday-watch:focus-visible{outline:3px solid #fff;outline-offset:3px}',
      '.betv-birthday-confetti{display:none;position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none}',
      '.betv-birthday-confetti i{position:absolute;top:-14vh;left:var(--x);width:var(--w);height:var(--h);border-radius:var(--r);background:var(--c);opacity:.92;transform:rotate(var(--rot));animation:betvBirthdayFall var(--dur) linear var(--delay) infinite;box-shadow:0 0 8px rgba(255,255,255,.12)}',
      '@keyframes betvBirthdayFade{from{opacity:0}to{opacity:1}}',
      '@keyframes betvBirthdayPop{from{opacity:0;transform:translateY(15px) scale(.975)}to{opacity:1;transform:translateY(0) scale(1)}}',
      '@keyframes betvBirthdayFall{0%{transform:translate3d(0,-12vh,0) rotate(0deg)}100%{transform:translate3d(var(--drift),115vh,0) rotate(720deg)}}',
      '@media(max-width:600px){.betv-birthday-overlay{padding:14px}.betv-birthday-modal{width:100%;max-height:calc(100dvh - 28px);padding:27px 14px 19px;border-radius:25px}.betv-birthday-eyebrow{font-size:9px;margin-bottom:8px}.betv-birthday-close{top:12px;right:12px;width:34px;height:34px;font-size:24px}.betv-birthday-modal h2{font-size:clamp(22px,6vw,30px);margin:0 42px 16px}.betv-birthday-image{border-radius:13px}.betv-birthday-watch{margin-top:17px;min-height:46px;width:min(100%,260px)}.betv-birthday-confetti{display:block}.betv-birthday-confetti i{opacity:.82}}',
      '@media(prefers-reduced-motion:reduce){.betv-birthday-overlay,.betv-birthday-modal{animation:none}.betv-birthday-watch,.betv-birthday-watch:before,.betv-birthday-watch:after,.betv-birthday-arrow,.betv-birthday-close{transition:none}.betv-birthday-confetti i{animation:none;display:none}}'
      '.betv-birthday-modal{width:min(790px,100%);border:1px solid var(--glass-border-hi,rgba(140,190,255,.30));border-radius:var(--r-lg,32px);background:radial-gradient(ellipse 85% 55% at 50% -18%,rgba(45,127,249,.19),transparent 72%),linear-gradient(145deg,rgba(14,27,51,.92),rgba(5,10,22,.96));color:var(--ice,#EAF2FF);box-shadow:0 28px 90px rgba(0,0,0,.58),var(--glow-blue-soft,0 0 30px rgba(45,127,249,.14)),inset 0 1px 0 rgba(255,255,255,.07)}',
      '.betv-birthday-modal h2{color:var(--ice,#EAF2FF);font-family:var(--font-display,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif);text-shadow:0 0 28px rgba(45,127,249,.22)}',
      '.betv-birthday-eyebrow{color:var(--blue-light,#6EB4FF);font-family:var(--font-body,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif)}',
      '.betv-birthday-image{border-color:rgba(140,190,255,.20);border-radius:var(--r-md,24px);box-shadow:0 16px 42px rgba(0,0,0,.38),0 0 24px rgba(45,127,249,.09)}',
      '.betv-birthday-watch{border:1px solid rgba(140,190,255,.42);background:linear-gradient(135deg,#2D7FF9,#1B4A8C);color:#fff;font-family:var(--font-body,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif);box-shadow:0 8px 28px rgba(45,127,249,.28),inset 0 1px 0 rgba(255,255,255,.18)}',
      '@media(hover:hover) and (pointer:fine){.betv-birthday-watch:hover{background:linear-gradient(135deg,#6EB4FF,#2D7FF9 55%,#1B4A8C);box-shadow:0 12px 34px rgba(45,127,249,.42),0 0 0 5px rgba(110,180,255,.08)}}',
      '.betv-birthday-close{border-color:var(--glass-border-hi,rgba(140,190,255,.30));background:rgba(14,27,51,.78);color:var(--ice,#EAF2FF);box-shadow:0 4px 16px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.08)}',
      '.betv-birthday-close:hover{background:rgba(45,127,249,.24);border-color:var(--glass-border-hi)}'
    ].join('');
    document.head.appendChild(style);

    var confetti = overlay.querySelector('.betv-birthday-confetti');
    var colors = ['#a9d0ff', '#dbeafe', '#ffffff', '#c4b5fd', '#f8d98a', '#7dd3fc'];
    for (var i = 0; i < 34; i += 1) {
      var piece = document.createElement('i');
      piece.style.setProperty('--x', ((i * 37) % 100) + '%');
      piece.style.setProperty('--w', (4 + (i % 4) * 2) + 'px');
      piece.style.setProperty('--h', (7 + (i % 5) * 3) + 'px');
      piece.style.setProperty('--r', i % 3 === 0 ? '50%' : '2px');
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--rot', (i * 29) + 'deg');
      piece.style.setProperty('--dur', (6 + (i % 7) * 1.15) + 's');
      piece.style.setProperty('--delay', (-((i * 0.63) % 12)) + 's');
      piece.style.setProperty('--drift', (((i % 2) ? 1 : -1) * (18 + (i % 5) * 11)) + 'px');
      confetti.appendChild(piece);
    }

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
