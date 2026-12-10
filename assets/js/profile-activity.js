/* BETV profile watch activity: server-backed, opt-out and public-view privacy. */
(()=>{
 'use strict';
 if(window.BETVProfileActivity)return;
 const $=id=>document.getElementById(id);
 const client=()=>window.beBackend?.client;
 const user=()=>window.beBackend?.auth?.currentUser;
 const locale=()=>String(window.BETVLocale?.slug||'pt-br').toLowerCase();
 const words={
  'pt-br':['Último conteúdo assistido','Privacidade','Mostrar meu último conteúdo reproduzido','Outras pessoas poderão ver seu último conteúdo reproduzido, inclusive álbuns e singles. Desative para manter isso privado.','Salvando…','Preferência salva.','Não foi possível salvar sua preferência.','Filme','Série','Vídeo','Visto por último','Álbum','Single'],
  'en-us':['Last watched','Privacy','Show my last played content','Others can see your last played content, including albums and singles. Turn this off to keep it private.','Saving…','Preference saved.','Could not save your preference.','Movie','Series','Video','Last watched','Album','Single'],
  es:['Último contenido visto','Privacidad','Mostrar mi último contenido reproducido','Otras personas podrán ver tu último contenido reproducido, incluidos álbumes y singles. Desactívalo para mantenerlo privado.','Guardando…','Preferencia guardada.','No se pudo guardar.','Película','Serie','Vídeo','Visto por última vez','Álbum','Single'],
  fr:['Dernier contenu regardé','Confidentialité','Afficher mon dernier contenu lu','Les autres peuvent voir votre dernier contenu lancé, y compris les albums et singles. Désactivez pour garder cette activité privée.','Enregistrement…','Préférence enregistrée.','Enregistrement impossible.','Film','Série','Vidéo','Dernier visionnage','Album','Single'],
  it:['Ultimo contenuto visto','Privacy','Mostra il mio ultimo contenuto riprodotto','Gli altri possono vedere il tuo ultimo contenuto riprodotto, inclusi album e singoli. Disattiva per mantenere privata l’attività.','Salvataggio…','Preferenza salvata.','Impossibile salvare.','Film','Serie','Video','Ultima visualizzazione','Album','Singolo']
 };
 const t=i=>(words[locale()]||words[locale().split('-')[0]]||words['pt-br'])[i];
 let card=null,displayed=null,request=0,queued=false,settingsRequest=0,displayedKey='',renderedKey='';
 const cache=new Map(),TTL=90000;
 let watchWrites=Promise.resolve();
 let lastPlay=null;
 const cacheKey=state=>state.key;
 function remember(key,value){cache.delete(key);cache.set(key,{value,time:Date.now()});if(cache.size>80)cache.delete(cache.keys().next().value);}
 const cleanUrl=value=>{try{const url=new URL(String(value||''),location.origin);return url.protocol==='https:'&&url.origin===location.origin||url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}catch(_){return '';}};
 function close(){if(card)card.hidden=true;}
 // The card uses the viewed profile's banner as its background.
 function syncBanner(){
  if(!card)return;
  const wrap=$('profilePageBanner'),img=$('profilePageBannerImg');
  const raw=img&&wrap&&!wrap.hidden?String(img.getAttribute('src')?img.currentSrc||img.src:''):'';
  const src=(raw?cleanUrl(raw):'').replace(/[\\"\r\n]/g,'');
  if(src){card.style.setProperty('--recent-watch-banner','url(\"'+src+'\")');card.classList.add('has-banner');}
  else{card.style.removeProperty('--recent-watch-banner');card.classList.remove('has-banner');}
 }
 // The whole block opens the content, not only the thumbnail.
 function openFromCard(event){
  if(event.defaultPrevented||event.button>0)return;
  const link=card&&card.querySelector('a.profile-recent-watch-media');
  if(!link||event.target.closest('a'))return;
  event.preventDefault();
  link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window,ctrlKey:event.ctrlKey,metaKey:event.metaKey,shiftKey:event.shiftKey,altKey:event.altKey}));
 }
 function attach(){
  const favorites=$('profileFavoritesSection');
  const hero=document.querySelector('#profilePage .profile-page-hero');
  if(!favorites)return;
  const desktop=window.matchMedia('(min-width:761px)').matches&&Boolean(hero);
  const copy=desktop?null:document.querySelector('#profilePage .profile-page-copy');
  const row=desktop||copy?null:$('profilePageActionsRow');
  const parent=desktop?hero:favorites.parentElement;
  if(!card||!card.isConnected){
   card=document.createElement('section');card.id='profileRecentWatchCard';card.className='profile-recent-watch-card';
   card.hidden=true;renderedKey='';card.setAttribute('aria-label',t(0));
   card.addEventListener('click',openFromCard);
  }
  card.setAttribute('aria-label',t(0));
  if(desktop){
   if(card.parentElement!==parent)parent.appendChild(card);
  }else if(copy){
   // Mobile: compact card on the right of the "likes received" line, label above it.
   if(card.parentElement!==copy||copy.lastElementChild!==card)copy.appendChild(card);
  }else if(row){
   // Fallback: compact pill at the start of the action row, beside Share.
   if(card.parentElement!==row||row.firstElementChild!==card)row.prepend(card);
  }else if(card.nextElementSibling!==favorites||card.parentElement!==parent){
   favorites.before(card);
  }
  syncBanner();
 }
 function renderCard(item){
  if(!card)return;
  const signature=JSON.stringify([locale(),item.content_id,item.title,item.collection,item.image_url]);
  if(renderedKey===signature)return;
  renderedKey=signature;
  card.replaceChildren();
  const heading=document.createElement('h2');heading.className='profile-recent-watch-heading';heading.textContent=t(10);
  const body=document.createElement('div');body.className='profile-recent-watch-body';
  const id=String(item.content_id||'').trim();
  const media=document.createElement(id?'a':'div');media.className='profile-recent-watch-media';
  if(id){
   const albumId=id.startsWith('album:')?id.slice('album:'.length):'';
   media.href=albumId&&['albums','singles'].includes(item.collection)
    ?'/'+locale()+window.BETVAlbumRoutes.path(albumId)
    :/^\d{6,12}$/.test(id)?'/'+locale()+'/'+encodeURIComponent(id):'/'+locale()+'/#/video/'+encodeURIComponent(id);
   media.setAttribute('aria-label',String(item.title||'').slice(0,180));
  }
  const image=cleanUrl(item.image_url);
  if(image){
   const cover=document.createElement('img');cover.className='profile-recent-watch-cover';
   cover.src=image;cover.loading='lazy';cover.alt='';cover.referrerPolicy='no-referrer';
   media.append(cover);
  }
  const info=document.createElement('div');info.className='profile-recent-watch-info';
  const title=document.createElement('strong');title.className='profile-recent-watch-title notranslate';title.setAttribute('translate','no');title.textContent=String(item.title||'').slice(0,180);
  const tag=document.createElement('span');tag.className='profile-recent-watch-tag';tag.textContent=item.collection==='movies'?t(7):item.collection==='series'?t(8):item.collection==='albums'?t(11):item.collection==='singles'?t(12):t(9);
  info.append(title,tag);body.append(media,info);card.append(heading,body);
 }
 function profileState(){
  const handle=String($('profilePageHandle')?.textContent||'').trim().replace(/^@/,'');
  const active=Boolean(document.body.classList.contains('profile-page-active')&&handle&&$('profilePage')?.hidden===false);
  return {handle,active,key:handle.toLowerCase()+'|'+String(user()?.uid||'guest')};
 }
 async function refreshProfile(){
  attach();
  const state=profileState(),serial=++request;
  if(state.key!==displayedKey){displayedKey=state.key;displayed=cache.get(cacheKey(state))?.value||null;renderedKey='';if(!displayed)close();}
  if(!state.active){close();return;}
  // Keep the current profile visible while revalidating, including Back navigation.
  if(displayed&&card){renderCard(displayed);card.hidden=false;}
  const saved=cache.get(cacheKey(state));
  if(saved&&Date.now()-saved.time<TTL)return;
  try{
   await Promise.resolve(window.beBackend?.ready);
   if(serial!==request||profileState().key!==state.key)return;
   const owner=user(),own=Boolean(owner&&String(owner.username||'').toLowerCase()===state.handle.toLowerCase());
   let result;
   if(own){
    await watchWrites;
    if(serial!==request||user()?.uid!==owner.uid)return;
    result=await client()?.from('profile_watch_activity').select('content_id,title,collection,image_url,watched_at').eq('user_id',owner.uid).maybeSingle();
   }
   else result=await client()?.rpc('get_public_last_watch',{p_username:state.handle});
   const current=profileState();
   if(serial!==request||current.key!==state.key||!current.active)return;
   // A transient network error must not collapse an already loaded card.
   if(!result||result.error)return;
   const value=Array.isArray(result.data)?result.data[0]:result.data;
   displayed=value?.watched_at&&value?.title?value:null;
   remember(cacheKey(state),displayed);
   if(displayed&&card){renderCard(displayed);card.hidden=false;}
   else{renderedKey='';close();}
  }catch(_){/* Retain only the current profile's previously loaded activity. */}
 }
 function scheduleRefresh(){
  if(queued)return;queued=true;
  queueMicrotask(()=>{queued=false;refreshProfile();});
 }
 function injectSettings(){
  const panel=document.querySelector('#settingsPageBody [data-settings-panel="data"]');
  if(!panel||!user()?.uid||panel.querySelector('#profileWatchPrivacy'))return;
  const section=document.createElement('section');
  section.id='profileWatchPrivacy';section.className='settings-panel-card profile-watch-privacy';
  section.innerHTML='<h2></h2><label class="profile-watch-privacy-row"><span class="profile-watch-privacy-copy"><strong></strong><small></small></span><span class="community-privacy-switch"><input type="checkbox" id="profileWatchVisibility" checked><i aria-hidden="true"></i></span></label><p class="profile-watch-privacy-feedback" role="status" aria-live="polite"></p>';
  section.querySelector('h2').textContent=t(1);
  section.querySelector('strong').textContent=t(2);
  section.querySelector('small').textContent=t(3);
  const input=section.querySelector('input'),notice=section.querySelector('.profile-watch-privacy-feedback');
  const exportControls=panel.querySelector('.settings-data-status')||panel.querySelector('.settings-data-actions');
  if(exportControls)exportControls.insertAdjacentElement('afterend',section);
  else panel.insertBefore(section,panel.querySelector('.community-privacy-card'));

  const current=user().uid,serial=++settingsRequest;
  Promise.resolve(window.beBackend?.ready).then(async()=>{
   const result=await client()?.from('profile_watch_activity').select('public_visible').eq('user_id',current).maybeSingle();
   if(serial!==settingsRequest||!section.isConnected)return;
   if(!result?.error)input.checked=result?.data?.public_visible!==false;
  }).catch(()=>{});
  input.addEventListener('change',async()=>{
   const enabled=input.checked;input.disabled=true;notice.textContent=t(4);
   try{
    const {data,error}=await client().rpc('set_profile_watch_visibility',{p_visible:enabled});
    if(error||data!==true)throw Error('privacy_save_failed');
    notice.textContent=t(5);
    cache.delete(profileState().key);scheduleRefresh();
   }catch(_){input.checked=!enabled;notice.textContent=t(6);}
   finally{input.disabled=false;}
  });
 }
 function recordFromPlay(event){
  const play=event.target?.closest?.('#contentDetailPlay, #albumDetailPlayer');
  if(!play||!user()?.uid||play.hidden||play.getAttribute('aria-disabled')==='true'||!play.getAttribute('href'))return;
  // Snapshot the clicked content: episode playback temporarily changes this dataset.
  const d={...play.dataset};
  const href=String(play.getAttribute('href')||'').trim();
  if(d.seriesEpisodeMode||!href||href.startsWith('#'))return;
  try{if(!['http:','https:'].includes(new URL(href,location.origin).protocol))return;}catch(_){return;}
  const title=String(d.title||'').trim(),contentId=String(d.itemId||d.recordId||'').trim();
  if(!title||!contentId)return;
  const img=cleanUrl(d.imageUrl||d.bannerUrl||'');
  const current=user()?.uid;
  const ownerKey=String(user()?.username||'').toLowerCase()+'|'+current;
  const now=Date.now();
  const signature=JSON.stringify([current,contentId,title,d.collection,href]);
  if(lastPlay?.signature===signature&&now-lastPlay.time<1500)return;
  const activity={content_id:contentId,title,collection:String(d.collection||'videos'),image_url:img,watched_at:new Date(now).toISOString()};
  lastPlay={signature,time:now};
  // Update the owner's card immediately without reading the database again.
  remember(ownerKey,activity);
  request++;
  if(profileState().key===ownerKey){displayed=activity;displayedKey=ownerKey;}
  scheduleRefresh();
  // Preserve playback order even when an earlier network write is slow.
  watchWrites=watchWrites.catch(()=>{}).then(async()=>{
   await Promise.resolve(window.beBackend?.ready);
   if(!client()||user()?.uid!==current)return;
   const {data,error}=await client().rpc('record_profile_watch',{
    p_content_id:contentId.slice(0,128),p_title:title.slice(0,180),
    p_collection:String(d.collection||'videos'),p_image_url:img
   });
   if(error||data!==true)throw Error('watch_save_failed');
  }).catch(()=>{
   // Do not treat an unsaved optimistic entry as a confirmed server result.
   if(cache.get(ownerKey)?.value===activity)cache.delete(ownerKey);
  });
 }
 function boot(){
  attach();injectSettings();
  // Window capture runs before document player handlers stop propagation.
  window.addEventListener('click',recordFromPlay,true);
  window.addEventListener('be:open-profile-route',scheduleRefresh);
  window.addEventListener('be:route-change',scheduleRefresh);
  window.addEventListener('be:profile-refreshed',()=>{cache.delete(profileState().key);scheduleRefresh();});
  window.addEventListener('be:i18n-ready',()=>{attach();if(displayed)renderCard(displayed);injectSettings();});
  const bannerImg=$('profilePageBannerImg'),bannerWrap=$('profilePageBanner');
  if(bannerImg){new MutationObserver(syncBanner).observe(bannerImg,{attributes:true,attributeFilter:['src']});bannerImg.addEventListener('load',syncBanner);}
  if(bannerWrap)new MutationObserver(syncBanner).observe(bannerWrap,{attributes:true,attributeFilter:['hidden','style']});
  const handle=$('profilePageHandle');if(handle)new MutationObserver(scheduleRefresh).observe(handle,{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{injectSettings();}).observe($('settingsPageBody')||document.body,{childList:true,subtree:false});
  let previousState=JSON.stringify(profileState());
  const refreshWhenProfileChanges=()=>{
   const nextState=JSON.stringify(profileState());
   if(nextState===previousState)return;
   previousState=nextState;scheduleRefresh();
  };
  new MutationObserver(refreshWhenProfileChanges).observe(document.body,{attributes:true,attributeFilter:['class']});
  const profile=$('profilePage');
  if(profile)new MutationObserver(refreshWhenProfileChanges).observe(profile,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('pageshow',scheduleRefresh);
  window.addEventListener('resize',scheduleRefresh);
  window.beBackend?.auth?.onChange?.(()=>{settingsRequest++;lastPlay=null;cache.clear();scheduleRefresh();injectSettings();});
  scheduleRefresh();
 }
 window.BETVProfileActivity=Object.freeze({refresh:scheduleRefresh});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
