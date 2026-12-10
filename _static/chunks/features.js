/* Load account and community code when a visitor asks for those areas. */
(() => {
  'use strict';
  // Build-generated content revision prevents long-lived caches from serving outdated modules.
  const buildRevision=String(window.__BETV_ASSET_REV__||window.__BETV_DEPLOYMENT_VERSION__||'betv-xp-medal-border-v22')+'-xp-featured-20261210';
  const revisions = {account:buildRevision,community:buildRevision};
  const pending = new Map();
  const ready = new Set();
  let actionVersion = 0;
  function withTimeout(task, ms = 10000) {
    let timer;
    const deadline = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('area_timeout')), ms); });
    return Promise.race([Promise.resolve(task), deadline]).finally(() => clearTimeout(timer));
  }
  function ensure(name) {
    if (!['account', 'community'].includes(name)) return Promise.reject(new Error('unknown_area'));
    if (ready.has(name)) return Promise.resolve();
    if (pending.has(name)) return pending.get(name);
    const script = document.createElement('script');
    script.src = `/_static/chunks/${name}.js?rev=${revisions[name]}`;
    const task = new Promise((resolve, reject) => {
      script.onload = () => Promise.resolve(name === 'account' ? window.BETVAccountReady : undefined).then(resolve, reject);
      script.onerror = () => reject(new Error('area_download_failed'));
      document.head.appendChild(script);
    });
    const request = withTimeout(task).then(() => { ready.add(name); }).catch(error => { script.remove(); throw error; }).finally(() => pending.delete(name));
    pending.set(name, request);
    return request;
  }
  function dismiss() { document.getElementById('featureLoadStatus')?.remove(); }
  function showStatus(message, retry) {
    dismiss();
    const panel = document.createElement('div');
    panel.id = 'featureLoadStatus';panel.setAttribute('role', 'status');
    panel.style.cssText = 'position:fixed;bottom:24px;left:16px;right:16px;z-index:2147483647;padding:16px;background:#15171d;color:#fff;border:1px solid #666;border-radius:14px;max-width:520px;margin:auto;font:16px system-ui;box-shadow:0 4px 20px #0008';
    const label = document.createElement('p');label.textContent = message;panel.appendChild(label);
    if (retry) { const button = document.createElement('button');button.type = 'button';button.textContent = 'Tentar novamente';button.onclick = retry;panel.appendChild(button); }
    const close = document.createElement('button');close.type = 'button';close.textContent = 'Fechar';close.onclick = () => { actionVersion++;dismiss(); };panel.appendChild(close);
    document.body.appendChild(panel);
  }
  function run(names, action) {
    const version = ++actionVersion;
    const routeAtStart = location.pathname + location.search + location.hash;
    // Load requested areas without a transient popup; display only real errors.
    dismiss();
    Promise.all(names.map(ensure)).then(() => {
      if (version !== actionVersion || routeAtStart !== location.pathname + location.search + location.hash) { dismiss(); return; }
      dismiss();action();
    }).catch(() => { if (version === actionVersion) showStatus('Não foi possível abrir esta área. Verifique sua conexão.', () => run(names, action)); });
  }
  const events = {'be:open-profile-route':['account'],'be:open-config':['account','community'],'be:open-community':['community'],'be:toggle-mobile-account-menu':['community']};
  Object.entries(events).forEach(([type, names]) => window.addEventListener(type, event => {
    if (names.every(name => ready.has(name))) return;
    event.stopImmediatePropagation();
    const detail = event.detail;
    run(names, () => window.dispatchEvent(new CustomEvent(type, {detail})));
  }, true));
  document.addEventListener('click', event => {
    const target = event.target.closest?.('[data-public-action="profile"],[data-public-action="settings"],[data-public-action="avatar"],[data-public-action="auth"],[data-public-action="fans"],[data-community-tab],#profilePageSettings');
    if (!target) {
      if(event.target.closest?.('#logoBtn,[data-home-view],a[href]')){actionVersion++;dismiss();}
      return;
    }
    const names = target.matches('[data-community-tab]') ? ['community'] : target.matches('[data-public-action="settings"],#profilePageSettings') ? ['account','community'] : ['account'];
    if (names.every(name => ready.has(name))) return;
    event.preventDefault();event.stopImmediatePropagation();
    run(names, () => target.isConnected && target.click());
  }, true);
  // Download the Community module on navigation intent, never on every page load.
  function warmCommunityFromIntent(event){
    if(!event.target||!event.target.closest||!event.target.closest('[data-community-tab]'))return;
    if(ready.has('community')||pending.has('community'))return;
    ensure('community').catch(()=>{});
  }
  document.addEventListener('pointerover',warmCommunityFromIntent,{passive:true});
  document.addEventListener('focusin',warmCommunityFromIntent);
  window.addEventListener('popstate', () => { actionVersion++; dismiss(); });
  window.addEventListener('hashchange', () => { actionVersion++; dismiss(); });
  // On direct /avocados requests the social module is needed before a user clicks anything.
  function isAvocadosPath(){
    const path=window.BETVLocalePath?window.BETVLocalePath():location.pathname.replace(/^\/(?:pt-br|en-us|es-419|es|fr|it)(?=\/|$)/i,'');
    return String(path||'').replace(/\/+$/,'').toLowerCase()==='/avocados';
  }
  if(isAvocadosPath())ensure('community').catch(()=>{});
  // Keep history recording available even before Community has been opened.
  function recordPlay(event) {
    const play = event.target.closest?.('#contentDetailPlay');
    if (play && !ready.has('community')) ensure('community').then(() => window.BETVCommunity?.record(play)).catch(() => {});
  }
  document.addEventListener('pointerup',recordPlay,true);
  document.addEventListener('keydown',event=>{if(event.key==='Enter')recordPlay(event);},true);
  window.BETVFeatures = {ensure, withTimeout};
})();

/* Preserve the outgoing page, search and horizontal rails in each history entry. */
(() => {
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  let restoreVersion = 0;
  let outgoing = null;
  function snapshot() {
    return {x:window.scrollX,y:window.scrollY,query:document.getElementById('homeSearchInput')?.value||'',view:document.body.dataset.homeView||'home',rails:Array.from(document.querySelectorAll('.video-rail,.video-row')).map((node,index)=>[index,node.scrollLeft]).filter(item=>item[1])};
  }
  function capture(){outgoing={url:location.href,data:snapshot()};}
  window.BETVNavigationState={capture};
  document.addEventListener('click',event=>{
    if(event.target.closest?.('a,button,.video-card'))capture();
  },true);
  history.pushState = function(state, title, url) {
    const saved=outgoing?.url===location.href?outgoing.data:snapshot();
    outgoing=null;
    const catalog=!Array.from(document.body.classList).some(name=>name.endsWith('-page-active'))&&!document.body.classList.contains('login-mode');
    replace({...history.state,...(catalog?{beRoute:'catalog',homeView:saved.view}:{}),betvReturn:saved}, '', location.href);
    return push(state, title, url);
  };
  window.addEventListener('popstate', event => {
    const saved = event.state?.betvReturn;
    if (!saved) return;
    const version = ++restoreVersion;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (version !== restoreVersion) return;
      const desktop = document.getElementById('homeSearchInput');
      const mobile = document.getElementById('mobileSearchInput');
      if (event.state.beRoute==='catalog' && desktop && desktop.value !== saved.query) { desktop.value = saved.query;desktop.dispatchEvent(new Event('input',{bubbles:true})); }
      if (mobile) mobile.value = saved.query;
      const restore = () => {
        if (version !== restoreVersion) return;
        const rails = document.querySelectorAll('.video-rail,.video-row');
        for (const [index,left] of saved.rails||[]) if (rails[index]) rails[index].scrollLeft = left;
        window.scrollTo({left:saved.x||0,top:saved.y||0,behavior:'auto'});
      };
      restore();setTimeout(restore,300);
    }));
  });
  ['pointerdown','wheel','touchstart','keydown'].forEach(type => window.addEventListener(type,()=>{restoreVersion++;},{passive:true}));
})();


/* BETV XP: missões diárias automáticas, XP, nível e tags da loja.
   Carrega em todas as páginas; só fala com o servidor para quem está logado. */
(() => {
  'use strict';
  if (window.BETVXP) return;

  const TAGS = [
    {key:'ocean_eyes', label:'Ocean Eyes', xp:250, days:2},
    {key:'bellyache', label:'Bellyache', xp:700, days:4},
    {key:'bad_guy', label:'Bad Guy', xp:1500, days:7},
    {key:'lovely', label:'Lovely', xp:2600, days:11},
    {key:'lunch', label:'Lunch', xp:4000, days:16},
    {key:'chihiro', label:'Chihiro', xp:5800, days:22},
    {key:'what_was_i_made_for', label:'What Was I Made For?', xp:8000, days:30},
    {key:'lamour_de_ma_vie', label:"L'Amour de Ma Vie", xp:11000, days:40},
    {key:'nda', label:'NDA', xp:12500, days:16},
    {key:'the_diner', label:'The Diner', xp:14500, days:18},
    {key:'your_power', label:'Your Power', xp:16500, days:20},
    {key:'everything_i_wanted', label:'everything i wanted', xp:18500, days:22}
  ];
  const TAG_MAP = {};
  TAGS.forEach(tag => { TAG_MAP[tag.key] = tag; });
  function isTag(value) { return Object.prototype.hasOwnProperty.call(TAG_MAP, String(value || '').trim().toLowerCase()); }
  function tagMeta(value) {
    const key = String(value || '').trim().toLowerCase();
    if (!isTag(key)) return null;
    return {key, label: TAG_MAP[key].label, className: 'is-' + key.replace(/_/g, '-')};
  }


  // ------------------------------------------------- estilos das tags da loja
  function ensureTagStyle() {
    if (document.getElementById('betvXpTagStyle')) return;
    const sel = key => ['.community-award-tag', '.profile-award-tag', '.detail-comment-award-tag'].map(base => base + '.is-' + key).join(',');
    const rules = [
      ['ocean-eyes', '#7fd6ff', 'linear-gradient(135deg,#06283f,#0b4a73)', 'rgba(127,214,255,.38)'],
      ['bellyache', '#c8f58a', 'linear-gradient(135deg,#14290f,#2a4a17)', 'rgba(200,245,138,.34)'],
      ['bad-guy', '#c6ff1a', 'linear-gradient(135deg,#050505,#1c2205)', 'rgba(198,255,26,.55)'],
      ['lovely', '#f7bdff', 'linear-gradient(135deg,#2a1233,#4b2159)', 'rgba(247,189,255,.4)'],
      ['lunch', '#ffbb74', 'linear-gradient(135deg,#3a1604,#6a2d08)', 'rgba(255,187,116,.42)'],
      ['chihiro', '#78f5e3', 'linear-gradient(135deg,#052a30,#0a4a50)', 'rgba(120,245,227,.42)'],
      ['what-was-i-made-for', '#ffb0d1', 'linear-gradient(135deg,#3d0f26,#7a1c4b)', 'rgba(255,176,209,.48)'],
      ['lamour-de-ma-vie', '#ffe2c4', 'linear-gradient(135deg,#3a0610,#7d1022 55%,#b3541f)', 'rgba(255,226,196,.55)'],
      ['nda', '#c7d6ff', 'linear-gradient(135deg,#101a38,#263d78)', 'rgba(160,184,255,.48)'],
      ['the-diner', '#d5e5ff', 'linear-gradient(135deg,#101c32,#29476b)', 'rgba(170,205,255,.48)'],
      ['your-power', '#b8e6ff', 'linear-gradient(135deg,#102b3c,#1c5870)', 'rgba(184,230,255,.48)'],
      ['everything-i-wanted', '#e2c8ff', 'linear-gradient(135deg,#25143e,#513178)', 'rgba(226,200,255,.48)']
    ];
    const style = document.createElement('style');
    style.id = 'betvXpTagStyle';
    style.textContent = rules.map(([key, color, bg, border]) =>
      sel(key) + '{color:' + color + '!important;background:' + bg + '!important;border-color:' + border + '!important;text-shadow:0 1px 0 rgba(0,0,0,.35)}'
    ).join('\n');
    (document.head || document.documentElement).appendChild(style);
  }
  ensureTagStyle();

  function slug() {
    const raw = String(window.BETVI18n && window.BETVI18n.slug || window.BETVLocale && (window.BETVLocale.contentSlug || window.BETVLocale.slug) || document.documentElement.lang || 'pt-br').toLowerCase();
    return raw.indexOf('en') === 0 ? 'en-us' : raw.indexOf('es') === 0 ? 'es' : raw.indexOf('fr') === 0 ? 'fr' : raw.indexOf('it') === 0 ? 'it' : 'pt-br';
  }
  const L = ['pt-br', 'en-us', 'es', 'fr', 'it'];
  function pick(list) { const i = L.indexOf(slug()); return list[i < 0 ? 0 : i]; }

  // Títulos das missões: [singular, plural] por idioma (pt-br, en-us, es, fr, it).
  const MISSION_TITLES = {
    play: [['Dê play em {n} conteúdo', 'Dê play em {n} conteúdos'], ['Play {n} title', 'Play {n} titles'], ['Dale play a {n} contenido', 'Dale play a {n} contenidos'], ['Lancez {n} contenu', 'Lancez {n} contenus'], ['Avvia {n} contenuto', 'Avvia {n} contenuti']],
    play_featured: ['Assista ao vídeo em destaque', 'Play the featured video', 'Reproduce el video destacado', 'Lancez la vidéo à la une', 'Avvia il video in evidenza'],
    view: [['Abra {n} título do catálogo', 'Abra {n} títulos do catálogo'], ['Open {n} title from the catalog', 'Open {n} titles from the catalog'], ['Abre {n} título del catálogo', 'Abre {n} títulos del catálogo'], ['Ouvrez {n} titre du catalogue', 'Ouvrez {n} titres du catalogue'], ['Apri {n} titolo del catalogo', 'Apri {n} titoli del catalogo']],
    save: [['Salve {n} conteúdo nos favoritos', 'Salve {n} conteúdos nos favoritos'], ['Save {n} title to favorites', 'Save {n} titles to favorites'], ['Guarda {n} contenido en favoritos', 'Guarda {n} contenidos en favoritos'], ['Ajoutez {n} contenu aux favoris', 'Ajoutez {n} contenus aux favoris'], ['Salva {n} contenuto nei preferiti', 'Salva {n} contenuti nei preferiti']],
    comment: [['Comente em {n} vídeo', 'Comente em {n} vídeos'], ['Comment on {n} video', 'Comment on {n} videos'], ['Comenta en {n} video', 'Comenta en {n} videos'], ['Commentez {n} vidéo', 'Commentez {n} vidéos'], ['Commenta {n} video', 'Commenta {n} video']],
    comment_like: [['Curta {n} comentário', 'Curta {n} comentários'], ['Like {n} comment', 'Like {n} comments'], ['Dale me gusta a {n} comentario', 'Dale me gusta a {n} comentarios'], ['Aimez {n} commentaire', 'Aimez {n} commentaires'], ['Metti mi piace a {n} commento', 'Metti mi piace a {n} commenti']],
    profile_like: [['Curta {n} perfil de fã', 'Curta {n} perfis de fãs'], ['Like {n} fan profile', 'Like {n} fan profiles'], ['Dale me gusta a {n} perfil de fan', 'Dale me gusta a {n} perfiles de fans'], ['Aimez {n} profil de fan', 'Aimez {n} profils de fans'], ['Metti mi piace a {n} profilo di fan', 'Metti mi piace a {n} profili di fan']],
    follow: [['Siga {n} fã', 'Siga {n} fãs'], ['Follow {n} fan', 'Follow {n} fans'], ['Sigue a {n} fan', 'Sigue a {n} fans'], ['Suivez {n} fan', 'Suivez {n} fans'], ['Segui {n} fan', 'Segui {n} fan']],
    community: ['Visite a aba Comunidade', 'Visit the Community tab', 'Visita la pestaña Comunidad', 'Visitez l’onglet Communauté', 'Visita la scheda Community'],
    ranking: ['Confira o ranking da Comunidade', 'Check the Community ranking', 'Mira la clasificación de la comunidad', 'Consultez le classement de la communauté', 'Guarda la classifica della community'],
    store: ['Passe pela loja de tags', 'Stop by the tag store', 'Pasa por la tienda de etiquetas', 'Passez par la boutique de tags', 'Passa dal negozio di tag'],
    share: ['Compartilhe seu perfil', 'Share your profile', 'Comparte tu perfil', 'Partagez votre profil', 'Condividi il tuo profilo']
  };
  function missionTitle(kind, target) {
    const entry = MISSION_TITLES[kind];
    if (!entry) return String(kind || '');
    const i = Math.max(0, L.indexOf(slug()));
    const value = entry[i];
    if (Array.isArray(value)) return value[Number(target) === 1 ? 0 : 1].replace('{n}', String(target));
    return value;
  }
  function text(key, vars) {
    const copy = {
      toastDone: ['Missão concluída', 'Mission complete', 'Misión completada', 'Mission accomplie', 'Missione completata'],
      toastBonus: ['Bônus do dia', 'Daily bonus', 'Bono del día', 'Bonus du jour', 'Bonus del giorno'],
      toastBonusSub: ['Todas as missões de hoje concluídas', 'All of today’s missions done', 'Todas las misiones de hoy completadas', 'Toutes les missions du jour accomplies', 'Tutte le missioni di oggi completate'],
      toastLevel: ['Você chegou ao nível {n}', 'You reached level {n}', 'Llegaste al nivel {n}', 'Vous avez atteint le niveau {n}', 'Sei arrivato al livello {n}'],
      missionPending: ['Missão em andamento', 'Mission in progress', 'Misión en curso', 'Mission en cours', 'Missione in corso'],
      missionDone: ['Missão concluída', 'Mission completed', 'Misión completada', 'Mission terminée', 'Missione completata']
    };
    let value = copy[key] ? pick(copy[key]) : String(key || '');
    Object.keys(vars || {}).forEach(name => { value = value.replace('{' + name + '}', String(vars[name])); });
    return value;
  }
  function level(xp) { return Math.floor((1 + Math.sqrt(1 + 0.08 * Math.max(0, Number(xp) || 0))) / 2); }
  function levelBase(lv) { return 50 * lv * (lv - 1); }
  function levelNext(lv) { return 50 * lv * (lv + 1); }

  // ---------------------------------------------------------------- backend
  function currentUser() { return window.beBackend && window.beBackend.auth ? window.beBackend.auth.currentUser : null; }
  function userTimezone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'; } catch (_) { return 'America/Sao_Paulo'; } }
  async function getClient() {
    try { if (window.beBackend && window.beBackend.ready) await window.beBackend.ready; } catch (_) {}
    const client = window.beBackend && window.beBackend.client;
    return client && typeof client.rpc === 'function' ? client : null;
  }
  async function rpc(name, args) {
    const client = await getClient();
    if (!client) throw new Error('backend_unavailable');
    const result = await client.rpc(name, args || {});
    if (result && result.error) throw result.error;
    return result ? result.data : null;
  }

  // ------------------------------------------------------------------ toasts
  let toastHost = null;
  function ensureToastStyle() {
    if (document.getElementById('betvXpToastStyle')) return;
    const style = document.createElement('style');
    style.id = 'betvXpToastStyle';
    style.textContent = '.betv-xp-toasts{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;display:flex;flex-direction:column;gap:8px;width:min(92vw,420px);pointer-events:none}'
      + '@media(max-width:760px){.betv-xp-toasts{bottom:calc(92px + env(safe-area-inset-bottom,0px));width:min(94vw,420px)}}'
      + '.betv-xp-toast{width:100%;min-height:82px;padding:11px 10px;border-radius:18px;display:grid;grid-template-columns:40px minmax(0,1fr) 24px;align-items:center;gap:11px;background:rgba(22,24,30,.96);-webkit-backdrop-filter:blur(22px) saturate(1.5);backdrop-filter:blur(22px) saturate(1.5);border:1px solid rgba(255,255,255,.12);color:#fff;box-shadow:0 14px 40px rgba(0,0,0,.45);animation:betvXpToastIn .34s cubic-bezier(.2,.9,.3,1.15) both}'
      + '.betv-xp-toast.is-out{animation:betvXpToastOut .24s ease both}'
      + '.betv-xp-toast-icon{width:40px;height:40px;display:grid;place-items:center;border-radius:13px;background:rgba(41,151,255,.14);color:#5eacff}'
      + '.betv-xp-toast.is-bonus .betv-xp-toast-icon{background:rgba(255,204,0,.14);color:#ffcc33}'
      + '.betv-xp-toast.is-level .betv-xp-toast-icon{background:rgba(10,132,255,.18);color:#4aa3ff}'
      + '.betv-xp-toast-icon svg{width:23px;height:23px}'
      + '.betv-xp-toast-copy{min-width:0;display:grid;gap:3px}'
      + '.betv-xp-toast-copy strong{overflow:hidden;color:#f5f5f7;font-size:14px;font-weight:800;line-height:1.25;text-overflow:ellipsis;white-space:nowrap}'
      + '.betv-xp-toast-copy small{display:-webkit-box;overflow:hidden;color:#a1a1a6;font-size:12px;line-height:1.35;-webkit-box-orient:vertical;-webkit-line-clamp:2}'
      + '.betv-xp-toast-arrow{width:24px;height:24px;display:grid;place-items:center;color:#636366}'
      + '.betv-xp-toast-arrow svg{width:16px;height:16px}'
      + '@keyframes betvXpToastIn{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}'
      + '@keyframes betvXpToastOut{to{opacity:0;transform:translateY(8px) scale(.97)}}'
      + '@media(prefers-reduced-motion:reduce){.betv-xp-toast,.betv-xp-toast.is-out{animation:none}}';
    document.head.appendChild(style);
  }
  const TOAST_ICONS = {
    done: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    bonus: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.7 5.7 6.2.8-4.5 4.3 1.1 6.2L12 16.8 6.5 19.8l1.1-6.2L3.1 9.3l6.2-.8L12 2.8Z"/></svg>',
    level: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 6-6 6 6"/><path d="m6 19 6-6 6 6"/></svg>'
  };
  function toast(title, sub, xpLabel, tone) {
    if (!document.body) return;
    ensureToastStyle();
    if (!toastHost || !toastHost.isConnected) {
      toastHost = document.createElement('div');
      toastHost.className = 'betv-xp-toasts';
      toastHost.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastHost);
    }
    while (toastHost.children.length >= 3) toastHost.firstElementChild.remove();
    const node = document.createElement('div');
    node.className = 'betv-xp-toast' + (tone ? ' is-' + tone : '');
    node.setAttribute('role', 'status');
    const icon = document.createElement('span'); icon.className = 'betv-xp-toast-icon'; icon.innerHTML = TOAST_ICONS[tone || 'done'] || TOAST_ICONS.done;
    const copy = document.createElement('span'); copy.className = 'betv-xp-toast-copy';
    const strong = document.createElement('strong'); strong.textContent = title; copy.appendChild(strong);
    const detail = [sub, xpLabel].filter(Boolean).join(' · ');
    if (detail) { const small = document.createElement('small'); small.textContent = detail; copy.appendChild(small); }
    const arrow = document.createElement('span'); arrow.className = 'betv-xp-toast-arrow'; arrow.setAttribute('aria-hidden','true');
    arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
    node.appendChild(icon); node.appendChild(copy); node.appendChild(arrow);
    toastHost.appendChild(node);
    setTimeout(() => { node.classList.add('is-out'); setTimeout(() => node.remove(), 260); }, 4600);
  }

  // ------------------------------------------------------------------- estado
  let state = null;
  let syncing = null;
  let syncAgain = false;
  let syncTimer = 0;
  let lastSyncAt = 0;
  const reported = new Set();

  function emit(newly) {
    try { window.dispatchEvent(new CustomEvent('betv:xp', {detail: {state, newly: newly || []}})); } catch (_) {}
  }
  function announce(newly, next) {
    if (!newly.length) return;
    let gained = 0;
    newly.forEach((item, index) => {
      gained += Number(item.xp) || 0;
      setTimeout(() => {
        if (item.kind === 'bonus') toast(text('toastBonus'), text('toastBonusSub'), '+' + item.xp + ' XP', 'bonus');
        else {
          const mission = (next.missions || []).find(entry => entry.key === item.key);
          toast(text('toastDone'), mission ? missionTitle(mission.kind, mission.target) : '', '+' + item.xp + ' XP');
        }
      }, index * 500);
    });
    const before = level(Math.max(0, (Number(next.xp) || 0) - gained));
    if (Number(next.level) > before) setTimeout(() => toast(text('toastLevel', {n: next.level}), '', '', 'level'), newly.length * 500 + 200);
  }
  function sync() {
    if (!currentUser()) { state = null; emit(); return Promise.resolve(null); }
    if (syncing) { syncAgain = true; return syncing; }
    syncing = rpc('betv_xp_sync', {p_timezone: userTimezone()}).then(data => {
      if (!data || typeof data !== 'object') return state;
      state = data;
      lastSyncAt = Date.now();
      const newly = Array.isArray(data.new) ? data.new : [];
      emit(newly);
      announce(newly, data);
      return state;
    }).catch(() => state).finally(() => {
      syncing = null;
      if (syncAgain) { syncAgain = false; schedule(600); }
    });
    return syncing;
  }
  function schedule(delay) {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncTimer = 0; sync(); }, Math.max(0, Number(delay) || 0));
  }
  function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function report(kind, ref) {
    if (!currentUser()) return Promise.resolve(false);
    const cacheKey = dayKey() + ':' + kind + ':' + String(ref || '');
    if (reported.has(cacheKey)) return Promise.resolve(false);
    reported.add(cacheKey);
    if (reported.size > 400) reported.clear();
    return rpc('betv_xp_report', {p_kind: kind, p_ref: String(ref || ''), p_timezone: userTimezone()}).then(() => { schedule(500); return true; }).catch(() => { reported.delete(cacheKey); return false; });
  }
  async function unlockTag(tag) {
    const data = await rpc('betv_xp_unlock_tag', {p_tag: tag});
    refreshProfile();
    schedule(100);
    return data;
  }
  async function setTag(tag) {
    const next = String(tag || '').trim().toLowerCase();
    await rpc('set_my_community_tag', {p_tag: next});
    const user = currentUser();
    const uid = String(user && (user.uid || user.id) || '');
    try { const key = 'beCommunityTag:' + uid; if (next) localStorage.setItem(key, next); else localStorage.removeItem(key); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('be:community-tag-updated', {detail: {userId: uid, tag: next}})); } catch (_) {}
    refreshProfile();
    if (state) { state = Object.assign({}, state, {activeTag: next}); emit(); }
    return next;
  }
  function refreshProfile() {
    try {
      const user = currentUser();
      const profiles = window.beBackend && window.beBackend.profiles;
      if (user && profiles && typeof profiles.get === 'function') {
        Promise.resolve(profiles.get(user.uid, {force: true})).then(profile => {
          if (profile) window.dispatchEvent(new CustomEvent('be:profile-refreshed', {detail: {profile}}));
        }).catch(() => {});
      }
    } catch (_) {}
  }
  function ranking(limit) { return rpc('get_betv_xp_ranking', {p_limit: Math.min(50, Math.max(1, Number(limit) || 50))}); }

  // --------------------------------------------- detecção automática de ações
  // Observa respostas OK das chamadas já existentes do site (comentar, curtir, seguir,
  // favoritar, assistir). Nada disso altera o comportamento original das requisições.
  const WATCHED = {
    post_video_comment: 1, toggle_video_comment_like: 1, toggle_profile_like: 1, set_profile_follow: 1,
    track_content_interactions_batch: 1, track_content_interaction: 1, record_community_watch: 1, record_profile_watch: 1
  };
  const FEATURED_MISSION_CONTENT_ID = 'b007c6f9-899e-4968-bb1b-cb9b24e40ad0';
  function reportPlay(id) {
    report('play', id);
    if (String(id || '').toLowerCase() === FEATURED_MISSION_CONTENT_ID) report('play_featured', id);
  }
  function onRpc(name, body) {
    let payload = null;
    try { payload = body ? JSON.parse(body) : null; } catch (_) {}
    if (name === 'record_community_watch' || name === 'record_profile_watch') {
      const id = payload && payload.p_content_id;
      if (id) reportPlay(id);
    } else if (name === 'track_content_interactions_batch') {
      const events = payload && Array.isArray(payload.p_events) ? payload.p_events : [];
      events.forEach(event => {
        const type = String(event && event.eventType || '').toLowerCase();
        const id = event && event.contentId;
        if (!id) return;
        if (type === 'view') report('view', id);
        else if (type === 'click') reportPlay(id);
        else if (type === 'save' && event.active) report('save', id);
      });
    } else if (name === 'track_content_interaction') {
      const type = String(payload && payload.p_event_type || '').toLowerCase();
      const id = payload && payload.p_content_id;
      if (id && type === 'view') report('view', id);
      else if (id && type === 'click') reportPlay(id);
      else if (id && type === 'save' && payload.p_active) report('save', id);
    }
    schedule(1200);
  }
  try {
    const nativeFetch = window.fetch;
    if (typeof nativeFetch === 'function' && !nativeFetch.__betvXp) {
      const wrapped = function (input) {
        const promise = nativeFetch.apply(this, arguments);
        try {
          const url = typeof input === 'string' ? input : (input && input.url) || '';
          const match = /\/rest\/v1\/rpc\/([a-z0-9_]+)/i.exec(String(url));
          const name = match && match[1].toLowerCase();
          if (name && WATCHED[name]) {
            const init = arguments[1];
            const body = init && typeof init.body === 'string' ? init.body : '';
            promise.then(response => { if (response && response.ok) onRpc(name, body); }).catch(() => {});
          }
        } catch (_) {}
        return promise;
      };
      wrapped.__betvXp = true;
      window.fetch = wrapped;
    }
  } catch (_) {}

  window.BETVXP = {
    TAGS, isTag, tagMeta, text, missionTitle, level, levelBase, levelNext,
    sync, report, unlockTag, setTag, ranking,
    get state() { return state; }
  };

  // -------------------------------------------------------------------- boot
  let attempts = 0;
  (function boot() {
    const backend = window.beBackend;
    if (!backend || !backend.ready || !backend.auth) { if (++attempts < 80) setTimeout(boot, 250); return; }
    Promise.resolve(backend.ready).then(() => {
      if (typeof backend.auth.onChange === 'function') {
        backend.auth.onChange(user => { state = null; reported.clear(); emit(); if (user) schedule(1500); });
      }
      if (currentUser()) schedule(2500);
    }).catch(() => {});
  })();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && currentUser() && Date.now() - lastSyncAt > 10 * 60 * 1000) schedule(600);
  });
})();
