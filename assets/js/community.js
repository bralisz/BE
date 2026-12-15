;(function(){
  'use strict';
  if(window.BETVCommunity)return;
  if(String(location.hash||'').startsWith('#/admin')) return;

  var state={loading:false,loadingForUserId:'',lastPayload:null,requestId:0,detailReturnToCommunity:false,catalogHomeView:'home',watchedContentIds:Object.create(null),similarRequestId:0,similarSeen:Object.create(null),similarHasMore:false,similarLoadingMore:false,lastPayloadAt:0,lastPayloadUserId:'',similarLoadedAt:0,similarLoadedUserId:'',similarObserver:null,shareProfileUserId:'',shareProfile:null,shareProfilePending:null,communityScrollY:0,restoreCommunityScrollOnNextOpen:false};
  var page=null;
  var mobileMenu=null;
  var preferenceRequest=0;

  var similarFanTranslations={
    'pt-br':{instagramAction:"Confira agora",instagramActionLabel:"Confira agora: abrir publicação no Instagram",instagramTitle:'Últimos posts feitos no Instagram',title:'Encontre outros fãs da Billie',subtitle:'Encontre fãs com vídeos, álbuns e conteúdos salvos em comum com você.',loading:'Buscando fãs com gostos parecidos…',login:'Entre na sua conta para encontrar fãs com favoritos em comum.',loginAction:'Entrar',add:'Salve vídeos ou escolha seus álbuns favoritos para encontrar fãs parecidos.',addAction:'Abrir meu perfil',empty:'Ainda não encontramos fãs com os mesmos favoritos. Volte depois para ver novas combinações.',error:'Não foi possível encontrar fãs agora.',retry:'Tentar novamente',one:'1 favorito em comum',many:'{count} favoritos em comum',view:'Ver perfil',follow:'Seguir',following:'Seguindo…',retryFollow:'Tentar novamente',followError:'Não foi possível seguir este fã.',more:'Ver mais fãs',loadingMore:'Carregando…',retryMore:'Tentar novamente'},
    'en-us':{instagramAction:"Check it out",instagramActionLabel:"Check it out: open post on Instagram",instagramTitle:'Latest Instagram posts',title:'Meet other Billie fans',subtitle:'Find fans who share your favorite videos, albums and saved content.',loading:'Finding fans with similar taste…',login:'Sign in to find fans who share your favorites.',loginAction:'Sign in',add:'Save videos or pick favorite albums to find fans with similar taste.',addAction:'Open my profile',empty:'No fans share your favorites yet. Check back for new matches.',error:'We could not find fans right now.',retry:'Try again',one:'1 shared favorite',many:'{count} shared favorites',view:'View profile',follow:'Follow',following:'Following…',retryFollow:'Try again',followError:'Could not follow this fan.',more:'More fans',loadingMore:'Loading…',retryMore:'Try again'},
    es:{instagramAction:"Ver ahora",instagramActionLabel:"Ver ahora: abrir la publicación en Instagram",instagramTitle:'Últimas publicaciones en Instagram',title:'Encuentra otros fans de Billie',subtitle:'Encuentra fans con vídeos, álbumes y contenidos guardados en común.',loading:'Buscando fans con gustos similares…',login:'Inicia sesión para encontrar fans con favoritos en común.',loginAction:'Iniciar sesión',add:'Guarda vídeos o elige tus álbumes favoritos para descubrir fans similares.',addAction:'Abrir mi perfil',empty:'Todavía no hay fans con los mismos favoritos. Vuelve más tarde.',error:'No pudimos encontrar fans ahora.',retry:'Reintentar',one:'1 favorito en común',many:'{count} favoritos en común',view:'Ver perfil',follow:'Seguir',following:'Siguiendo…',retryFollow:'Reintentar',followError:'No fue posible seguir a este fan.',more:'Ver más fans',loadingMore:'Cargando…',retryMore:'Reintentar'},
    fr:{instagramAction:"Voir maintenant",instagramActionLabel:"Voir maintenant : ouvrir la publication sur Instagram",instagramTitle:'Dernières publications sur Instagram',title:'Rencontrez d’autres fans de Billie',subtitle:'Trouvez des fans qui partagent vos vidéos, albums et contenus enregistrés.',loading:'Recherche de fans aux goûts similaires…',login:'Connectez-vous pour trouver des fans partageant vos favoris.',loginAction:'Se connecter',add:'Enregistrez des vidéos ou choisissez des albums favoris pour trouver des fans similaires.',addAction:'Ouvrir mon profil',empty:'Aucun fan ne partage encore vos favoris. Revenez plus tard.',error:'Impossible de trouver des fans pour le moment.',retry:'Réessayer',one:'1 favori en commun',many:'{count} favoris en commun',view:'Voir le profil',follow:'Suivre',following:'Abonnement…',retryFollow:'Réessayer',followError:'Impossible de suivre ce fan.',more:'Voir plus de fans',loadingMore:'Chargement…',retryMore:'Réessayer'},
    it:{instagramAction:"Guarda ora",instagramActionLabel:"Guarda ora: apri il post su Instagram",instagramTitle:'Ultimi post su Instagram',title:'Trova altri fan di Billie',subtitle:'Trova fan con video, album e contenuti salvati in comune.',loading:'Ricerca di fan con gusti simili…',login:'Accedi per trovare fan con preferiti in comune.',loginAction:'Accedi',add:'Salva video o scegli album preferiti per trovare fan simili.',addAction:'Apri il mio profilo',empty:'Non ci sono ancora fan con gli stessi preferiti. Riprova più tardi.',error:'Impossibile trovare fan al momento.',retry:'Riprova',one:'1 preferito in comune',many:'{count} preferiti in comune',view:'Apri profilo',follow:'Segui',following:'Seguendo…',retryFollow:'Riprova',followError:'Impossibile seguire questo fan.',more:'Altri fan',loadingMore:'Caricamento…',retryMore:'Riprova'}
  };
  function similarCopy(key,count){
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var slug=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    var message=(similarFanTranslations[slug]||similarFanTranslations['pt-br'])[key]||key;
    return message.replace('{count}',String(count||0));
  }



  var albumCommunityCopy={
    'pt-br':{title:'Álbuns mais curtidos',loading:'Carregando álbuns…',empty:'Nenhum álbum escolhido pelos fãs ainda.',error:'Não foi possível carregar os álbuns.',retry:'Tentar novamente',open:'Abrir álbum'},
    'en-us':{title:'Most loved albums',loading:'Loading albums…',empty:'No albums picked by fans yet.',error:'Albums could not be loaded.',retry:'Try again',open:'Open album'},
    es:{title:'Álbumes más queridos',loading:'Cargando álbumes…',empty:'Los fans todavía no han elegido álbumes.',error:'No se pudieron cargar los álbumes.',retry:'Reintentar',open:'Abrir álbum'},
    fr:{title:'Albums les plus aimés',loading:'Chargement des albums…',empty:'Aucun album choisi par les fans.',error:'Impossible de charger les albums.',retry:'Réessayer',open:'Ouvrir l’album'},
    it:{title:'Album più amati',loading:'Caricamento album…',empty:'Nessun album scelto dai fan.',error:'Impossibile caricare gli album.',retry:'Riprova',open:'Apri album'}
  };
  function albumCopy(key){
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var slug=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    return (albumCommunityCopy[slug]||albumCommunityCopy['pt-br'])[key]||key;
  }
  // The badge shows the total number of saves, including avatar previews.
  function communitySaveLabel(value){
    var saves=Math.max(0,Math.floor(Number(value)||0));
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var slug=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    var formatted;
    try{formatted=new Intl.NumberFormat(slug).format(saves);}catch(_){formatted=String(saves);}
    var labels={
      'pt-br':saves===1?'1 salvamento':formatted+' salvamentos',
      'en-us':saves===1?'1 save':formatted+' saves',
      es:saves===1?'1 guardado':formatted+' guardados',
      fr:saves===1?'1 enregistrement':formatted+' enregistrements',
      it:saves===1?'1 salvataggio':formatted+' salvataggi'
    };
    return {number:formatted,label:labels[slug]||labels['pt-br']};
  }
  var popularAlbumsCache=null,popularAlbumsLoadedAt=0,popularAlbumsLoading=false,popularAlbumsObserver=null;
  var saveCountsRefreshTimer=0;
  var countsRevision=0;

  var communityShareTranslations={
    'pt-br':{member:'Compartilhe seu perfil com seus amigos e ganhe uma tag',guest:'Compartilhe o site e crie uma conta para ganhar uma tag',tag:'Fã da Billie',share:'Compartilhar',signup:'Criar conta',missing:'Conclua seu perfil para compartilhar.',copied:'Link do perfil copiado e tag recebida!',success:'Sua tag Fã da Billie foi adicionada ao perfil!',error:'Não foi possível compartilhar agora. Tente novamente.',awardError:'Link compartilhado, mas não foi possível liberar a tag. Tente novamente.'},
    'en-us':{member:'Share your profile with friends and earn a badge',guest:'Share the site and create an account to earn a badge',tag:'Billie Fan',share:'Share',signup:'Create account',missing:'Complete your profile to share it.',copied:'Profile link copied and badge earned!',success:'Your Billie Fan badge has been added to your profile!',error:'Could not share right now. Please try again.',awardError:'Profile shared, but the badge could not be unlocked. Please try again.'},
    es:{member:'Comparte tu perfil con tus amigos y gana una insignia',guest:'Comparte el sitio y crea una cuenta para ganar una insignia',tag:'Fan de Billie',share:'Compartir',signup:'Crear cuenta',missing:'Completa tu perfil para compartirlo.',copied:'¡Enlace del perfil copiado e insignia obtenida!',success:'¡Tu insignia Fan de Billie se añadió a tu perfil!',error:'No se pudo compartir. Inténtalo de nuevo.',awardError:'Perfil compartido, pero no se pudo desbloquear la insignia. Inténtalo de nuevo.'},
    fr:{member:'Partagez votre profil avec vos amis et gagnez un badge',guest:'Partagez le site et créez un compte pour gagner un badge',tag:'Fan de Billie',share:'Partager',signup:'Créer un compte',missing:'Complétez votre profil pour le partager.',copied:'Lien du profil copié et badge obtenu !',success:'Votre badge Fan de Billie a été ajouté à votre profil !',error:'Impossible de partager pour le moment. Réessayez.',awardError:'Profil partagé, mais le badge n’a pas pu être attribué. Réessayez.'},
    it:{member:'Condividi il tuo profilo con gli amici e ottieni un badge',guest:'Condividi il sito e crea un account per ottenere un badge',tag:'Fan di Billie',share:'Condividi',signup:'Crea account',missing:'Completa il profilo per condividerlo.',copied:'Link del profilo copiato e badge ottenuto!',success:'Il badge Fan di Billie è stato aggiunto al tuo profilo!',error:'Impossibile condividere ora. Riprova.',awardError:'Profilo condiviso, ma non è stato possibile sbloccare il badge. Riprova.'}
  };
  function shareCopy(key){
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var lang=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    return (communityShareTranslations[lang]||communityShareTranslations['pt-br'])[key]||key;
  }
  function ownsBillieFanTag(profile){
    if(!profile||typeof profile!=='object')return false;
    var active=String(profile.communityTag||profile.community_tag||'').trim().toLowerCase();
    if(active==='billie_fan')return true;
    var owned=profile.communityTags||profile.community_tags;
    return Array.isArray(owned)&&owned.some(function(tag){
      return String(tag||'').trim().toLowerCase()==='billie_fan';
    });
  }
  function hasClaimedBillieFanTagLocally(uid){
    try{return localStorage.getItem('beCommunityTag:'+uid)==='billie_fan';}
    catch(_){return false;}
  }
  function renderSharePromotion(){
    if(!page)return;
    var section=page.querySelector('#communityShareSection');
    var title=page.querySelector('#communityShareTitle');
    var tag=page.querySelector('#communityShareTag');
    var action=page.querySelector('#communityShareAction');
    if(!section||!title||!tag||!action)return;
    var user=currentUser();
    var uid=String(user&&user.uid||'');
    var signedIn=Boolean(uid);
    title.textContent=shareCopy(signedIn?'member':'guest');
    tag.textContent=shareCopy('tag');
    action.textContent=shareCopy(signedIn?'share':'signup');
    action.setAttribute('aria-label',action.textContent);
    section.dataset.signedIn=signedIn?'true':'false';
    if(!signedIn){
      section.hidden=false;
      return;
    }
    // Do not flash a reward promotion before the user's existing badges load.
    if(hasClaimedBillieFanTagLocally(uid)){
      section.hidden=true;
      return;
    }
    if(state.shareProfileUserId===uid&&state.shareProfile){
      section.hidden=ownsBillieFanTag(state.shareProfile);
      return;
    }
    section.hidden=true;
    loadShareProfile(user).then(function(profile){
      if(!page||page.querySelector('#communityShareSection')!==section
        ||String(currentUser()&&currentUser().uid||'')!==uid)return;
      section.hidden=ownsBillieFanTag(profile)||hasClaimedBillieFanTagLocally(uid);
    }).catch(function(){
      if(page&&page.querySelector('#communityShareSection')===section
        &&String(currentUser()&&currentUser().uid||'')===uid)section.hidden=false;
    });
  }
  function sharePromotionStatus(key){
    var status=page&&page.querySelector('#communityShareStatus');
    if(!status)return;
    status.hidden=!key;
    status.textContent=key?shareCopy(key):'';
    status.dataset.status=key&&key.indexOf('Error')>=0||key==='error'||key==='missing'?'error':'success';
  }
  async function loadShareProfile(user){
    var uid=user&&String(user.uid||'');
    if(!uid)return null;
    if(state.shareProfileUserId===uid&&state.shareProfile)return state.shareProfile;
    if(state.shareProfileUserId===uid&&state.shareProfilePending)return state.shareProfilePending;
    state.shareProfileUserId=uid;state.shareProfile=null;
    var backend=window.beBackend;
    state.shareProfilePending=Promise.resolve(backend&&backend.ready).then(function(){
      return backend&&backend.profiles&&typeof backend.profiles.get==='function'?backend.profiles.get(uid,{force:true}):null;
    }).then(function(profile){
      if(state.shareProfileUserId===uid)state.shareProfile=profile;
      return profile;
    }).catch(function(){return null;}).finally(function(){
      if(state.shareProfileUserId===uid)state.shareProfilePending=null;
    });
    return state.shareProfilePending;
  }
  async function shareFromCommunity(){
    var action=page&&page.querySelector('#communityShareAction');
    if(!action||action.disabled)return;
    var user=currentUser();
    if(!user||!user.uid){
      closeCommunity(false);
      if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go('/login');
      else location.assign(window.BETVLocaleURL?window.BETVLocaleURL('/login'):'/login');
      return;
    }
    action.disabled=true;
    sharePromotionStatus('');
    var shared=false,usedClipboard=false;
    try{
      var profile=await loadShareProfile(user);
      var username=String(profile&&profile.username||user.username||'').trim().replace(/^@/,'');
      if(!username){sharePromotionStatus('missing');return;}
      var path='/@'+encodeURIComponent(username);
      var url=new URL(window.BETVLocaleURL?window.BETVLocaleURL(path):path,location.origin).href;
      try{
        if(navigator.share){
          await navigator.share({title:String(profile&&profile.displayName||user.displayName||'Billie Eilish TV'),url:url});
          shared=true;
        }else if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
          await navigator.clipboard.writeText(url);shared=true;usedClipboard=true;
        }else{
          var field=document.createElement('textarea');
          field.value=url;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);
          field.select();shared=document.execCommand('copy');field.remove();usedClipboard=shared;
        }
      }catch(error){
        if(error&&error.name==='AbortError')return;
        if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
          await navigator.clipboard.writeText(url);shared=true;usedClipboard=true;
        }else throw error;
      }
      if(!shared){sharePromotionStatus('error');return;}
      try{if(window.BETVXP)window.BETVXP.report('share');}catch(_){}
      var ownedTag=String(profile&&((profile.communityTag||profile.community_tag))||'').toLowerCase()==='billie_fan'
        ||(Array.isArray(profile&&(profile.communityTags||profile.community_tags))&&(profile.communityTags||profile.community_tags).some(function(tag){return String(tag).toLowerCase()==='billie_fan';}));
      if(!ownedTag){
        var client=window.beBackend&&window.beBackend.client;
        if(!client||typeof client.rpc!=='function')throw new Error('community_tag_backend_unavailable');
        var result=await client.rpc('claim_billie_fan_tag');
        if(result&&result.error)throw result.error;
      }
      try{localStorage.setItem('beCommunityTag:'+String(user.uid),'billie_fan');}catch(_){}
      window.dispatchEvent(new CustomEvent('be:community-tag-updated',{detail:{userId:String(user.uid),tag:'billie_fan'}}));
      if(window.beBackend&&window.beBackend.profiles&&typeof window.beBackend.profiles.get==='function'){
        Promise.resolve(window.beBackend.profiles.get(user.uid,{force:true})).then(function(refreshed){
          if(refreshed)window.dispatchEvent(new CustomEvent('be:profile-refreshed',{detail:{profile:refreshed}}));
        }).catch(function(){});
      }
      sharePromotionStatus(usedClipboard?'copied':'success');
    }catch(error){sharePromotionStatus(shared?'awardError':'error');}
    finally{action.disabled=false;}
  }

  function t(source,vars){
    if(window.BETVI18n&&typeof window.BETVI18n.t==='function')return window.BETVI18n.t(source,vars||{});
    return String(source||'').replace(/\{([a-zA-Z0-9_]+)\}/g,function(_,key){return Object.prototype.hasOwnProperty.call(vars||{},key)?String(vars[key]):_;});
  }
  function applyI18n(root){if(window.BETVI18n&&typeof window.BETVI18n.apply==='function')window.BETVI18n.apply(root||document);}
  function currentUser(){return window.beBackend&&window.beBackend.auth?window.beBackend.auth.currentUser:null;}
  function mediaUrl(value){var raw=String(value||'').trim();return raw&&window.beMediaUrl?window.beMediaUrl(raw):raw;}
  function validUuid(value){return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value||''));}
  function numericPublicId(value){
    var text=String(value||'video').trim();
    if(/^\d{8}$/.test(text))return text;
    var hash=2166136261;
    for(var index=0;index<text.length;index+=1){hash^=text.charCodeAt(index);hash=Math.imul(hash,16777619);}
    return String(10000000+((hash>>>0)%90000000));
  }
  function rankingPreferenceKey(userId){return 'beCommunityRankingsPublic:'+String(userId||'guest');}
  function readRankingPreference(userId){
    try{var value=localStorage.getItem(rankingPreferenceKey(userId));if(value==='false')return false;if(value==='true')return true;}catch(_){ }
    return true;
  }
  function writeRankingPreference(userId,value){try{localStorage.setItem(rankingPreferenceKey(userId),value?'true':'false');}catch(_){ }}
  function setHomeTab(tab){try{window.dispatchEvent(new CustomEvent('be:set-home-tab',{detail:{tab:String(tab||'home')}}));}catch(_){ }}

  function normalizeCommunityTag(value){
    var normalized=String(value||'').trim().toLowerCase();
    return normalized==='avocado'||normalized==='eyelash'||normalized==='blohsh'||normalized==='billie_fan'||normalized==='boaf'||normalized==='happier_than_ever'||(window.BETVXP&&window.BETVXP.isTag&&window.BETVXP.isTag(normalized))?normalized:'';
  }
  function communityTagMeta(value){
    var tag=normalizeCommunityTag(value);
    if(tag==='avocado')return {key:'avocado',label:'Avocado',className:'is-avocado'};
    if(tag==='eyelash')return {key:'eyelash',label:'Eyelash',className:'is-eyelash'};
    if(tag==='blohsh')return {key:'blohsh',label:'Blohsh',className:'is-blohsh'};
    if(tag==='billie_fan')return {key:'billie_fan',label:t('Fã da Billie'),className:'is-billie-fan'};
    if(tag==='boaf')return {key:'boaf',label:'BOAF',className:'is-boaf'};
    if(tag==='happier_than_ever')return {key:'happier_than_ever',label:'Happier Than Ever',className:'is-happier-than-ever'};
    if(window.BETVXP&&window.BETVXP.tagMeta){var xpMeta=window.BETVXP.tagMeta(tag);if(xpMeta)return xpMeta;}
    return null;
  }
  function communityTagMarkup(value){
    var meta=communityTagMeta(value);
    if(!meta)return '';
    return '<span class="community-award-tag '+meta.className+' notranslate" data-i18n-ignore translate="no">'+meta.label+'</span>';
  }


  var BOAF_STREAM_URL='https://open.spotify.com/playlist/7GsA1b3dcISozmOc9G0tcT?si=d0qmzIyJSxiFLUx0flAsng';
  var BOAF_STREAM_MESSAGE='BIRDS OF A FEATHER, de Billie Eilish, está prestes a fazer história ABSOLUTA como a música solo mais rápida da história do Spotify atingir a marca de 4 BILHÕES de Streams e a PRIMEIRA canção de uma artista feminina a conseguir o feito.';
  var BOAF_CAMPAIGN_ENDED=true; // O marco de 4 bilhões substituiu a campanha de ouvir.
  var BOAF_STREAM_NOTICE_KEY='betvBoafStreamNotice:4bi:v2';
  var boafNoticeOpenedForUser='';
  var boafNoticeTimer=0;
  var boafOwnedTagCache=Object.create(null);

  function profileOwnsBoafTag(profile){
    if(!profile||typeof profile!=='object')return false;
    var active=String(profile.communityTag||profile.community_tag||'').trim().toLowerCase();
    if(active==='boaf')return true;
    var owned=profile.communityTags||profile.community_tags;
    return Array.isArray(owned)&&owned.some(function(tag){return String(tag||'').trim().toLowerCase()==='boaf';});
  }
  async function boafUserOwnsReward(userId){
    var uid=String(userId||'').trim();
    if(!uid)return false;
    if(boafOwnedTagCache[uid]===true)return true;
    try{
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var profiles=window.beBackend&&window.beBackend.profiles;
      if(!profiles||typeof profiles.get!=='function')return false;
      var profile=await profiles.get(uid);
      var owned=profileOwnsBoafTag(profile);
      boafOwnedTagCache[uid]=owned;
      return owned;
    }catch(_){return false;}
  }

  function boafNoticeUser(){
    var user=currentUser();
    return user&&user.uid?user:null;
  }
  function boafNoticeStorageKey(userId){
    return BOAF_STREAM_NOTICE_KEY+':'+String(userId||'').trim();
  }
  function boafNoticeDismissed(userId){
    var uid=String(userId||(boafNoticeUser()&&boafNoticeUser().uid)||'').trim();
    if(!uid)return true;
    try{return localStorage.getItem(boafNoticeStorageKey(uid))==='seen';}catch(_){return false;}
  }
  function dismissBoafNotice(){
    var user=boafNoticeUser();
    if(!user||!user.uid)return;
    try{localStorage.setItem(boafNoticeStorageKey(user.uid),'seen');}catch(_){ }
    try{window.dispatchEvent(new CustomEvent('be:boaf-stream-notice-dismissed',{detail:{userId:String(user.uid)}}));}catch(_){ }
  }
  function isBoafLoginSurface(){
    var path=String(location.pathname||'').replace(/\/+$/,'').toLowerCase();
    var hash=String(location.hash||'').toLowerCase();
    return document.body.classList.contains('login-mode')||path==='/login'||/\/(?:pt-br|en-us|es-419|es|fr|it)\/login$/.test(path)||hash==='#login'||hash==='#/login';
  }
  function canShowBoafNotice(){
    var user=boafNoticeUser();
    if(!user||!user.uid)return false;
    if(isBoafLoginSurface())return false;
    if(window.BETVGuestAccess&&typeof window.BETVGuestAccess.isActive==='function'&&window.BETVGuestAccess.isActive())return false;
    if(boafOwnedTagCache[String(user.uid)]===true)return false;
    return !boafNoticeDismissed(user.uid);
  }
  function boafNewAccountFlowKey(userId){
    return 'betvNewAccountFlowPending:'+String(userId||'').trim();
  }
  function boafNewAccountFlowPending(userId){
    var uid=String(userId||'').trim();
    if(!uid)return false;
    try{return localStorage.getItem(boafNewAccountFlowKey(uid))==='1';}catch(_){return false;}
  }
  function boafNewAccountFavoritesReady(userId){
    var uid=String(userId||'').trim();
    if(!uid)return false;
    try{
      var favorites=JSON.parse(localStorage.getItem('beProfileTopFavorites:'+uid)||'[]');
      return Array.isArray(favorites)&&favorites.length>=4;
    }catch(_){return false;}
  }
  function boafNewAccountShareReady(userId){
    var uid=String(userId||'').trim();
    if(!uid)return false;
    try{
      if(String(localStorage.getItem('beProfileShareCampaignSeen:'+uid)||'').trim())return true;
      return String(localStorage.getItem('beCommunityTag:'+uid)||'').trim().toLowerCase()==='billie_fan';
    }catch(_){return false;}
  }
  function boafNoticeBlockedBySetup(){
    var body=document.body;
    if(!body)return true;
    if(body.classList.contains('profile-onboarding-active')||body.classList.contains('profile-share-campaign-open')||body.classList.contains('profile-favorites-picker-active'))return true;
    var sharePrompt=document.getElementById('profileShareCampaignPrompt');
    if(sharePrompt&&sharePrompt.offsetParent!==null)return true;
    var favoritesPicker=document.getElementById('profileFavoritesPicker');
    if(favoritesPicker&&!favoritesPicker.hidden)return true;
    return false;
  }
  function boafNewAccountFlowReady(userId){
    if(!boafNewAccountFlowPending(userId))return true;
    return boafNewAccountShareReady(userId)&&!boafNoticeBlockedBySetup();
  }
  function completeBoafNewAccountFlow(userId){
    try{localStorage.removeItem(boafNewAccountFlowKey(userId));}catch(_){ }
  }
  function hideBoafStreamPanelWithoutDismiss(){
    var modal=document.getElementById('boafStreamPanel');
    if(modal)modal.hidden=true;
    document.body.classList.remove('boaf-stream-panel-open');
  }

  function boafPendingClaimKey(userId){
    return 'betvBoafPendingClaim:4bi:'+String(userId||'').trim();
  }
  function setBoafPendingClaim(userId,pending){
    var uid=String(userId||'').trim();
    if(!uid)return;
    try{
      if(pending)localStorage.setItem(boafPendingClaimKey(uid),'1');
      else localStorage.removeItem(boafPendingClaimKey(uid));
    }catch(_){ }
  }
  function hasBoafPendingClaim(userId){
    var uid=String(userId||'').trim();
    if(!uid)return false;
    try{return localStorage.getItem(boafPendingClaimKey(uid))==='1';}catch(_){return false;}
  }
  async function waitForBoafAuthenticatedUser(timeoutMs){
    var deadline=Date.now()+Math.max(800,Number(timeoutMs)||4500);
    try{await Promise.resolve(window.beBackend&&window.beBackend.ready);}catch(_){ }
    while(Date.now()<deadline){
      var user=currentUser();
      if(user&&user.uid)return user;
      await new Promise(function(resolve){window.setTimeout(resolve,90);});
    }
    return currentUser();
  }
  async function claimBoafStreamTag(statusNode,options){
    options=options||{};
    var user=await waitForBoafAuthenticatedUser(options.waitMs||4500);
    if(!user||!user.uid){
      if(statusNode){statusNode.textContent=t('Entre na sua conta para receber a tag BOAF.');statusNode.classList.add('is-visible','is-warning');}
      return false;
    }
    var uid=String(user.uid);
    setBoafPendingClaim(uid,true);
    try{
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var client=window.beBackend&&window.beBackend.client;
      if(!client||typeof client.rpc!=='function')throw new Error('boaf_rpc_unavailable');

      /* A conta pode ter acabado de entrar e o perfil ainda estar sendo criado. */
      try{
        if(window.beBackend&&window.beBackend.profiles&&typeof window.beBackend.profiles.ensure==='function'){
          await window.beBackend.profiles.ensure(user);
        }
      }catch(_){ }

      var lastError=null;
      for(var attempt=0;attempt<3;attempt+=1){
        var result=await client.rpc('claim_boaf_stream_tag');
        if(!result||!result.error){lastError=null;break;}
        lastError=result.error;
        if(attempt<2){
          try{
            if(window.beBackend&&window.beBackend.profiles&&typeof window.beBackend.profiles.ensure==='function')await window.beBackend.profiles.ensure(user);
          }catch(_){ }
          await new Promise(function(resolve){window.setTimeout(resolve,180+(attempt*180));});
        }
      }
      if(lastError)throw lastError;
      setBoafPendingClaim(uid,false);
      boafOwnedTagCache[uid]=true;
      dismissBoafNotice();
      try{
        if(window.beBackend&&window.beBackend.profiles&&typeof window.beBackend.profiles.get==='function'){
          var refreshed=await window.beBackend.profiles.get(uid,{force:true});
          if(refreshed&&typeof refreshed==='object')window.dispatchEvent(new CustomEvent('be:profile-refreshed',{detail:{profile:refreshed}}));
        }
      }catch(_){ }
      try{window.dispatchEvent(new CustomEvent('be:community-tag-updated',{detail:{userId:uid,tag:'boaf'}}));}catch(_){ }
      if(statusNode){statusNode.textContent=t('Tag BOAF adicionada ao seu perfil.');statusNode.classList.remove('is-warning');statusNode.classList.add('is-visible','is-success');}
      return true;
    }catch(_){
      /* Mantém a concessão pendente para repetir quando a sessão/perfil terminar de inicializar. */
      setBoafPendingClaim(uid,true);
      return false;
    }
  }

  async function retryPendingBoafClaim(){
    var user=await waitForBoafAuthenticatedUser(1800);
    if(!user||!user.uid||!hasBoafPendingClaim(user.uid))return false;
    return claimBoafStreamTag(null,{waitMs:1800});
  }

  function bindBoafListenLinks(root){
    (root||document).querySelectorAll('[data-boaf-listen]').forEach(function(link){
      if(link.dataset.boafBound==='true')return;
      link.dataset.boafBound='true';
      link.addEventListener('click',async function(event){
        event.preventDefault();
        var destination=String(link.href||BOAF_STREAM_URL);
        var popup=null;
        try{
          popup=window.open('about:blank','_blank');
          if(popup)popup.opener=null;
        }catch(_){popup=null;}
        var scope=link.closest('.community-boaf-card,.boaf-stream-panel');
        var status=scope&&scope.querySelector?scope.querySelector('.boaf-stream-status'):null;
        link.setAttribute('aria-busy','true');
        await claimBoafStreamTag(status,{waitMs:5000});
        dismissBoafNotice();
        if(scope&&scope.classList.contains('boaf-stream-panel'))closeBoafStreamPanel();
        link.removeAttribute('aria-busy');
        try{
          if(popup&&!popup.closed)popup.location.replace(destination);
          else window.open(destination,'_blank','noopener,noreferrer');
        }catch(_){location.href=destination;}
      });
    });
  }

  function closeBoafStreamPanel(){
    var modal=document.getElementById('boafStreamPanel');
    if(!modal)return;
    modal.hidden=true;
    document.body.classList.remove('boaf-stream-panel-open');
    dismissBoafNotice();
  }

  function openBoafStreamPanel(options){
    if(BOAF_CAMPAIGN_ENDED)return;
    options=options&&typeof options==='object'?options:{};
    if(options.auto===true&&!canShowBoafNotice())return;
    if(!boafNoticeUser()||isBoafLoginSurface())return;
    var modal=document.getElementById('boafStreamPanel');
    if(!modal){
      modal=document.createElement('div');
      modal.id='boafStreamPanel';
      modal.className='boaf-stream-panel-backdrop';
      modal.hidden=true;
      modal.innerHTML='<section class="boaf-stream-panel" role="dialog" aria-modal="true" aria-labelledby="boafStreamPanelTitle">'
        +'<button class="boaf-stream-panel-close" type="button" aria-label="'+t('Fechar')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>'
        +'<div class="boaf-stream-panel-copy"><h2 id="boafStreamPanelTitle">Stream Bird of a Feather</h2><p>'+t(BOAF_STREAM_MESSAGE)+'</p>'
        +'<div class="boaf-stream-reward"><strong>'+t('Quem ouvir ganha a tag {tag}.',{tag:'<span class="profile-award-tag is-boaf notranslate boaf-stream-inline-tag" data-i18n-ignore translate="no">BOAF</span>'})+'</strong></div>'
        +'<a class="boaf-stream-listen" data-boaf-listen href="'+BOAF_STREAM_URL+'" target="_blank" rel="noopener noreferrer">'+t('Ouvir')+'</a><p class="boaf-stream-status" aria-live="polite"></p></div></section>';
      document.body.appendChild(modal);
      var close=modal.querySelector('.boaf-stream-panel-close');if(close)close.addEventListener('click',closeBoafStreamPanel);
      modal.addEventListener('click',function(event){if(event.target===modal)closeBoafStreamPanel();});
      bindBoafListenLinks(modal);
    }
    modal.hidden=false;
    document.body.classList.add('boaf-stream-panel-open');
    applyI18n(modal);
  }

  function scheduleBoafStreamNotice(delay){
    if(BOAF_CAMPAIGN_ENDED){hideBoafStreamPanelWithoutDismiss();return;}
    var user=boafNoticeUser();
    if(!user||!user.uid){hideBoafStreamPanelWithoutDismiss();return;}
    var uid=String(user.uid);
    if(boafNoticeOpenedForUser===uid||boafNoticeDismissed(uid))return;
    if(boafNoticeTimer)window.clearTimeout(boafNoticeTimer);
    boafNoticeTimer=window.setTimeout(async function(){
      boafNoticeTimer=0;
      var active=boafNoticeUser();
      if(!active||String(active.uid)!==uid){hideBoafStreamPanelWithoutDismiss();return;}
      if(await boafUserOwnsReward(uid)){
        dismissBoafNotice();
        hideBoafStreamPanelWithoutDismiss();
        return;
      }
      if(boafNoticeBlockedBySetup()||!boafNewAccountFlowReady(uid)){
        scheduleBoafStreamNotice(700);
        return;
      }
      if(!canShowBoafNotice()){
        if(isBoafLoginSurface())scheduleBoafStreamNotice(700);
        return;
      }
      if(boafNewAccountFlowPending(uid))completeBoafNewAccountFlow(uid);
      boafNoticeOpenedForUser=uid;
      openBoafStreamPanel({auto:true});
    },Math.max(250,Number(delay)||900));
  }

  async function loadCommunityOngBanner(){
    var spotlight=document.getElementById('communityOngSpotlight');
    var image=document.getElementById('communityOngSpotlightImage');
    if(!spotlight||!image)return;
    try{
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var dataApi=window.beBackend&&window.beBackend.data;
      if(!dataApi||typeof dataApi.get!=='function')return;
      var settings=await dataApi.get('settings','ong');
      var raw=String(settings&&settings.bannerUrl||'').trim();
      if(!raw)return;
      var banner=mediaUrl(raw);
      if(!banner||banner==='#')return;
      image.src=banner;
      image.addEventListener('load',function(){spotlight.hidden=false;},{once:true});
      image.addEventListener('error',function(){spotlight.hidden=true;image.removeAttribute('src');},{once:true});
      if(image.complete&&image.naturalWidth>0)spotlight.hidden=false;
    }catch(_){spotlight.hidden=true;}
  }


  // The Community hero uses the same active banner gallery as the profile banner picker.
  var communityBannerPool=null;
  var communityBannerPromise=null;
  var communityBannerLoadedAt=0;
  var communityBannerRequest=0;
  var lastCommunityBannerUrl='';
  // Remember the previous image even if Community is reloaded in this tab.
  try{lastCommunityBannerUrl=String(window.sessionStorage&&window.sessionStorage.getItem('betvCommunityLastBanner')||'');}catch(_){ }

  function loadCommunityBannerPool(){
    if(communityBannerPool&&Date.now()-communityBannerLoadedAt<300000)return Promise.resolve(communityBannerPool);
    if(communityBannerPromise)return communityBannerPromise;
    communityBannerPromise=(async function(){
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var data=window.beBackend&&window.beBackend.data;
      if(!data||typeof data.list!=='function')return [];
      var items=await data.list('gallery',{orderBy:'order',direction:'asc'});
      var seenUrls=Object.create(null);
      var banners=(Array.isArray(items)?items:[]).filter(function(item){
        if(!item||item.active===false)return false;
        // Use the same gallery items the profile banner picker shows, including older records.
        var type=String(item.itemType||item.mediaType||'').trim().toLowerCase();
        if(type!=='banner'&&!/banner/i.test(String(item.category||'')))return false;
        var src=String(item.imageUrl||'').trim();
        if(!(/^https?:\/\//i.test(src)||/^\/(?!\/)/.test(src))||seenUrls[src])return false;
        seenUrls[src]=true;
        return true;
      });
      communityBannerPool=banners;
      communityBannerLoadedAt=Date.now();
      return banners;
    })().finally(function(){communityBannerPromise=null;});
    return communityBannerPromise;
  }


  // Align the selected artwork with the top of the viewport, underneath
  // the fixed transparent mobile controls. Compensate the image height in
  // CSS so the rest of the Community stays in the same vertical position.
  function alignCommunityHeroWithMobileHeader(){
    if(!page||!window.matchMedia)return;
    var hero=page.querySelector('.community-hero-banner');
    var inner=page.querySelector('.community-page-inner');
    if(!hero||!hero.style)return;
    if(!window.matchMedia('(max-width:760px)').matches){
      hero.style.removeProperty('--community-hero-header-gap');
      return;
    }
    if(hero.hidden||page.hidden||!inner||!inner.classList.contains('has-community-banner')||!document.body.classList.contains('community-page-active'))return;
    var measure=function(){
      if(hero.hidden||page.hidden||!document.body.classList.contains('community-page-active'))return;
      hero.style.removeProperty('--community-hero-header-gap');
      var bar=document.getElementById('mobileAppBar');
      var barTop=bar&&typeof bar.getBoundingClientRect==='function'?bar.getBoundingClientRect().top:0;
      var imageTop=hero.getBoundingClientRect().top;
      var scrollTop=Math.max(0,Number(window.scrollY)||0);
      var gap=Math.min(280,Math.max(0,Math.ceil(imageTop+scrollTop-barTop)));
      hero.style.setProperty('--community-hero-header-gap',gap+'px');
    };
    if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(measure);
    else measure();
  }

  function chooseCommunityBanner(){
    var request=++communityBannerRequest;
    if(!page)return;
    var hero=page.querySelector('.community-hero-banner');
    var image=hero&&hero.querySelector('img');
    var inner=page.querySelector('.community-page-inner');
    if(!hero||!image||!inner)return;
    var hadBanner=!hero.hidden&&image.complete&&image.naturalWidth>0;
    image.onload=null;
    image.onerror=null;
    // Keep the old hero visible while the next random banner downloads.
    if(!hadBanner){
      image.removeAttribute('src');
      hero.hidden=true;
      inner.classList.remove('has-community-banner');
    }
    loadCommunityBannerPool().then(function(items){
      if(request!==communityBannerRequest||page.hidden||!document.body.classList.contains('community-page-active'))return;
      var options=items.slice();
      // Avoid repeating the same banner across consecutive visits when possible.
      if(options.length>1)options=options.filter(function(item){return String(item.imageUrl).trim()!==lastCommunityBannerUrl;});
      function tryNext(){
        if(request!==communityBannerRequest||page.hidden||!document.body.classList.contains('community-page-active'))return;
        if(!options.length)return; // Gallery empty or every banner failed: no hero.
        var index=Math.floor(Math.random()*options.length);
        var chosen=options.splice(index,1)[0];
        var raw=String(chosen.imageUrl||'').trim();
        image.onload=function(){
          if(request!==communityBannerRequest||page.hidden||!document.body.classList.contains('community-page-active'))return;
          lastCommunityBannerUrl=raw;
          try{if(window.sessionStorage)window.sessionStorage.setItem('betvCommunityLastBanner',raw);}catch(_){ }
          image.alt='Banner da comunidade';
          inner.classList.add('has-community-banner');
          hero.hidden=false;
          alignCommunityHeroWithMobileHeader();
        };
        image.onerror=function(){image.onload=null;image.onerror=null;tryNext();};
        image.src=mediaUrl(raw);
        if(image.complete&&image.naturalWidth>0)image.onload();
      }
      tryNext();
    }).catch(function(){
      // A failed gallery request must not break the rest of Community.
      if(request===communityBannerRequest){hero.hidden=true;inner.classList.remove('has-community-banner');}
    });
  }

  var communityTabsCopy={
    'pt-br':{fans:'Fãs',community:'Comunidade',ranking:'Ranking',store:'Missões',aria:'Seções da comunidade',introTitle:'Seu universo Billie',introText:'Continue assistindo e descubra o que os fãs estão salvando e amando.',continue:'Continue assistindo',favorites:'Favoritos dos fãs',rankingPosition:'Sua posição',likedRanking:'Ranking de perfis mais curtidos',xp:'Seu XP',xpDetail:'Experiência acumulada',progress:'PROGRESSÃO',level:'Ranking de nível',levelText:'Em breve, acompanhe seu nível e sua experiência na comunidade.',soon:'Em breve',storeTitle:'Loja BETV',storeText:'Novidades, itens especiais e recompensas para a comunidade.'},
    'en-us':{fans:'Fans',community:'Community',ranking:'Ranking',store:'Missions',aria:'Community sections',introTitle:'Your Billie world',introText:'Pick up where you left off and see what fans are saving and loving.',continue:'Continue watching',favorites:'Fan favorites',rankingPosition:'Your position',likedRanking:'Most-liked profiles',xp:'Your XP',xpDetail:'Earned experience',progress:'PROGRESSION',level:'Level ranking',levelText:'Track your level and community experience here soon.',soon:'Coming soon',storeTitle:'BETV Store',storeText:'News, special items and rewards for the community.'},
    es:{fans:'Fans',community:'Comunidad',ranking:'Clasificación',store:'Misiones',aria:'Secciones de la comunidad',introTitle:'Tu mundo Billie',introText:'Retoma lo que estabas viendo y descubre lo que los fans guardan y más les gusta.',continue:'Seguir viendo',favorites:'Favoritos de los fans',rankingPosition:'Tu posición',likedRanking:'Perfiles con más Me gusta',xp:'Tu XP',xpDetail:'Experiencia acumulada',progress:'PROGRESO',level:'Clasificación por nivel',levelText:'Muy pronto podrás seguir tu nivel y tu experiencia en la comunidad.',soon:'Próximamente',storeTitle:'Tienda BETV',storeText:'Novedades, artículos especiales y recompensas para la comunidad.'},
    fr:{fans:'Fans',community:'Communauté',ranking:'Classement',store:'Missions',aria:'Sections de la communauté',introTitle:'Votre univers Billie',introText:'Reprenez votre visionnage et découvrez les contenus que les fans enregistrent et préfèrent.',continue:'Reprendre le visionnage',favorites:'Favoris des fans',rankingPosition:'Votre position',likedRanking:'Profils les plus aimés',xp:'Votre XP',xpDetail:'Expérience cumulée',progress:'PROGRESSION',level:'Classement par niveau',levelText:'Suivez bientôt votre niveau et votre expérience au sein de la communauté.',soon:'Bientôt disponible',storeTitle:'Boutique BETV',storeText:'Actualités, articles exclusifs et récompenses pour la communauté.'},
    it:{fans:'Fan',community:'Community',ranking:'Classifica',store:'Missioni',aria:'Sezioni della community',introTitle:'Il tuo mondo Billie',introText:'Riprendi da dove avevi lasciato e scopri cosa i fan salvano e apprezzano di più.',continue:'Continua a guardare',favorites:'Preferiti dei fan',rankingPosition:'La tua posizione',likedRanking:'Profili con più Mi piace',xp:'I tuoi XP',xpDetail:'Esperienza accumulata',progress:'PROGRESSIONE',level:'Classifica per livello',levelText:'Presto potrai seguire il tuo livello e l’esperienza nella community.',soon:'Prossimamente',storeTitle:'Negozio BETV',storeText:'Novità, articoli speciali e premi per la community.'}
  };
  function communityTabsText(key){
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var slug=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    return (communityTabsCopy[slug]||communityTabsCopy['pt-br'])[key]||communityTabsCopy['pt-br'][key]||key;
  }

  function setupCommunitySupporterMarquee(supporters){
    if(!supporters||supporters.querySelector('.community-supporter-marquee'))return;
    var section=document.createElement('section');
    section.className='community-supporter-marquee';
    section.setAttribute('aria-label','Comunidades e criadores de conteúdo');
    var viewport=document.createElement('div');
    viewport.className='community-supporter-marquee-viewport';
    var rail=document.createElement('div');
    rail.className='community-supporter-marquee-track';
    viewport.appendChild(rail);section.appendChild(viewport);
    supporters.insertAdjacentElement('afterend',section);
    if(!document.getElementById('communitySupporterMarqueeStyles')){
      var style=document.createElement('style');style.id='communitySupporterMarqueeStyles';
      style.textContent='.community-supporter-marquee{width:100%;margin:12px 0 0;overflow:hidden}.community-supporter-marquee-viewport{width:100%;overflow:hidden;mask-image:linear-gradient(90deg,transparent 0,#000 5%,#000 95%,transparent 100%);-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 5%,#000 95%,transparent 100%)}.community-supporter-marquee-track{display:flex;gap:12px;width:max-content;will-change:transform;animation:communitySupportersMove 90s linear infinite reverse}.community-supporter-marquee:hover .community-supporter-marquee-track,.community-supporter-marquee:focus-within .community-supporter-marquee-track{animation-play-state:paused}.community-supporter-marquee-card{position:relative;display:block;flex:0 0 260px;width:260px;height:112px;overflow:hidden;border:1px solid rgba(255,255,255,.14);border-radius:16px;background:#111318;color:#fff;text-decoration:none;isolation:isolate}.community-supporter-marquee-banner{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.community-supporter-marquee-card:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.74),rgba(0,0,0,.24));z-index:-1}.community-supporter-marquee-person{position:absolute;left:14px;right:12px;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:12px;min-width:0}.community-supporter-marquee-avatar{width:66px;height:66px;flex:none;border-radius:50%;object-fit:cover;border:2px solid #3b91ff;background:#303137}.community-supporter-marquee-copy{display:flex;flex-direction:column;align-items:flex-start;min-width:0;gap:5px}.community-supporter-marquee-name{display:block;min-width:0;font-size:14px;line-height:1.2;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 4px #000}.community-supporter-marquee-tag{display:inline-flex;align-items:center;min-height:20px;padding:2px 9px;border-radius:999px;background:#d9bd62;color:#17130a;font-size:10px;line-height:1;font-weight:800;white-space:nowrap}.community-supporter-marquee-empty{padding:12px;color:var(--text-muted,#999);font-size:13px}@keyframes communitySupportersMove{from{transform:translateX(0)}to{transform:translateX(-50%)}}@media(prefers-reduced-motion:reduce){.community-supporter-marquee-track{animation:none}}@media(max-width:700px){.community-supporter-marquee{margin:12px 0 0}.community-supporter-marquee-track{gap:9px;animation-duration:75s}.community-supporter-marquee-card{flex-basis:218px;width:218px;height:96px;border-radius:15px}.community-supporter-marquee-avatar{width:54px;height:54px}.community-supporter-marquee-person{left:10px;gap:9px}.community-supporter-marquee-name{font-size:12px}.community-supporter-marquee-tag{font-size:9px;min-height:18px;padding:2px 7px}}';
      document.head.appendChild(style);
    }
    var loaded=false;
    function safe(value){return String(value==null?'':value).replace(/[&<>"']/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});}
    function media(value){var raw=String(value||'').trim();return raw&&typeof window.beMediaUrl==='function'?window.beMediaUrl(raw):raw;}
    async function load(){
      if(loaded)return;loaded=true;
      try{
        if(window.beBackend&&window.beBackend.ready)await window.beBackend.ready;
        var client=window.beBackend&&window.beBackend.client;
        if(!client||typeof client.rpc!=='function')throw new Error('backend_unavailable');
        var result=await client.rpc('get_public_fan_wall',{p_limit:100,p_offset:0});
        if(result&&result.error)throw result.error;
        var rows=(Array.isArray(result&&result.data)?result.data:[]).filter(function(item){
          var type=String(item&&(item.entry_type||item.entryType)||'').toLowerCase();
          var target=String(item&&(item.target_url||item.targetUrl)||'').trim();
          return (type==='community'||type==='creator')&&target;
        });
        if(!rows.length){section.hidden=true;return;}
        var cards=rows.map(function(item){
          var type=String(item.entry_type||item.entryType||'').toLowerCase();
          var name=String(item.display_name||item.displayName||(type==='creator'?'Criador de conteúdo':'Comunidade')).trim();
          var banner=media(item.banner_url||item.bannerUrl);
          var avatar=media(item.avatar_url||item.avatarUrl);
          var target=String(item.target_url||item.targetUrl||'').trim();
          var tag=type==='creator'?'Criador de conteúdo':'Comunidade';
          return '<a class="community-supporter-marquee-card" href="'+safe(target)+'" target="_blank" rel="noopener noreferrer" aria-label="Abrir '+safe(tag)+': '+safe(name)+'">'+
            (banner?'<img class="community-supporter-marquee-banner" src="'+safe(banner)+'" alt="" loading="lazy" decoding="async">':'')+
            '<span class="community-supporter-marquee-person">'+(avatar?'<img class="community-supporter-marquee-avatar" src="'+safe(avatar)+'" alt="" loading="lazy" decoding="async">':'')+
            '<span class="community-supporter-marquee-copy"><span class="community-supporter-marquee-name">'+safe(name)+'</span><small class="community-supporter-marquee-tag">'+safe(tag)+'</small></span></span></a>';
        }).join('');
        rail.innerHTML=cards+cards;
        if(rows.length<2)rail.style.animation='none';
        rail.querySelectorAll('img').forEach(function(img){img.addEventListener('error',function(){img.remove();},{once:true});});
      }catch(error){section.hidden=true;}
    }
    load();
  }

  /* ===== BETV XP: aba Missões (missões diárias + loja de tags) e ranking de XP ===== */
  var xpCopy={
    'pt-br':{missions:'Missões',level:'Nível {n}',levelShort:'Nv {n}',xpAmount:'{n} XP',toNext:'{n} XP para o nível {m}',streakOne:'{n} dia seguido',streakMany:'{n} dias seguidos',resets:'Novas missões em {t}',
      missionsTitle:'Missões diárias',missionsSub:'5 missões variáveis todos os dias, renovadas à meia-noite no seu horário local.',doneCount:'{a}/{b} concluídas',bonusTitle:'Bônus do dia',bonusSub:'Conclua as 5 missões de hoje',bonusDone:'Recebido',
      storeTitle:'Loja de tags',storeSub:'Tags exclusivas inspiradas na Billie. Cada uma pede XP e dias ativos, então volte todo dia para desbloquear.',storeNext:'Próxima rotação em',
      owned:'Desbloqueada',inUse:'Em uso',use:'Usar no perfil',unlock:'Desbloquear',locked:'Bloqueada',needXp:'Faltam {n} XP',needDays:'Faltam {n} dias ativos',needDay:'Falta 1 dia ativo',xpReq:'{a}/{b} XP',daysReq:'{a}/{b} dias ativos',
      guestTitle:'Entre para ganhar XP',guestText:'Faça login para receber 5 missões por dia, subir de nível e desbloquear tags da Billie.',login:'Entrar',loading:'Carregando missões…',error:'Não foi possível carregar suas missões agora.',retry:'Tentar novamente',
      rankTitle:'Ranking de XP',rulesTitle:'Regras',rulesIntro:'O ranking reúne os fãs de acordo com a quantidade total de XP acumulada.',rulesMissions:'Ganhe XP concluindo as missões diárias. São 5 missões por dia, renovadas à meia-noite no seu horário local.',rulesBonus:'Ao concluir as 5 missões do dia, você recebe o bônus diário.',rulesLevels:'Seu XP também contribui para subir de nível e desbloquear tags na loja. Algumas tags exigem XP e dias ativos.',rulesRanking:'A classificação considera o XP acumulado. O ranking público exibe até 50 posições; se você estiver fora do top 50, sua posição continua indicada no widget Seu XP.',rulesVisibility:'Para aparecer no ranking público, sua participação nos rankings precisa estar ativada.',rankSub:'Os fãs mais ativos da comunidade. Complete missões para subir.',rankEmpty:'Ainda não há fãs com XP neste ranking.',rankHidden:'Você não está participando dos rankings públicos.',rankNone:'Complete uma missão para entrar no ranking.',yourXp:'Seu XP',guestXp:'Entre para ganhar XP',
      go:'Ir',share:'Compartilhar',copied:'Link do perfil copiado',tagLocked:'Essa tag ainda está bloqueada.',tagError:'Não foi possível concluir agora. Tente novamente.',tagUnlocked:'Tag desbloqueada!',tagEquipped:'Tag aplicada ao seu perfil.',tagRemoved:'Tag removida do perfil.'},
    'en-us':{missions:'Missions',level:'Level {n}',levelShort:'Lv {n}',xpAmount:'{n} XP',toNext:'{n} XP to level {m}',streakOne:'{n} day streak',streakMany:'{n} day streak',resets:'New missions in {t}',
      missionsTitle:'Daily missions',missionsSub:'5 rotating missions every day, refreshed at midnight in your local time zone.',doneCount:'{a}/{b} done',bonusTitle:'Daily bonus',bonusSub:'Finish all 5 missions today',bonusDone:'Received',
      storeTitle:'Tag store',storeSub:'Exclusive Billie-inspired tags. Each one needs XP and active days, so come back every day to unlock them.',storeNext:'Next rotation in',
      owned:'Unlocked',inUse:'In use',use:'Use on profile',unlock:'Unlock',locked:'Locked',needXp:'{n} XP to go',needDays:'{n} active days to go',needDay:'1 active day to go',xpReq:'{a}/{b} XP',daysReq:'{a}/{b} active days',
      guestTitle:'Sign in to earn XP',guestText:'Log in to get 5 missions a day, level up and unlock Billie tags.',login:'Sign in',loading:'Loading missions…',error:'We couldn’t load your missions right now.',retry:'Try again',
      rankTitle:'XP ranking',rulesTitle:'Rules',rulesIntro:'The ranking lists fans by their total accumulated XP.',rulesMissions:'Earn XP by completing daily missions. There are 5 missions per day, refreshed at midnight in your local time zone.',rulesBonus:'Complete all 5 missions of the day to receive the daily bonus.',rulesLevels:'Your XP also helps you level up and unlock tags in the store. Some tags require XP and active days.',rulesRanking:'The ranking is based on accumulated XP. The public leaderboard shows up to 50 places; if you are outside the top 50, your position remains shown in the Your XP widget.',rulesVisibility:'To appear in the public ranking, participation in public rankings must be enabled.',rankSub:'The most active fans in the community. Complete missions to climb.',rankEmpty:'There are no fans with XP in this ranking yet.',rankHidden:'You are not taking part in the public rankings.',rankNone:'Complete a mission to join the ranking.',yourXp:'Your XP',guestXp:'Sign in to earn XP',
      go:'Go',share:'Share',copied:'Profile link copied',tagLocked:'This tag is still locked.',tagError:'We couldn’t finish that right now. Try again.',tagUnlocked:'Tag unlocked!',tagEquipped:'Tag applied to your profile.',tagRemoved:'Tag removed from your profile.'},
    es:{missions:'Misiones',level:'Nivel {n}',levelShort:'Nv {n}',xpAmount:'{n} XP',toNext:'{n} XP para el nivel {m}',streakOne:'{n} día seguido',streakMany:'{n} días seguidos',resets:'Nuevas misiones en {t}',
      missionsTitle:'Misiones diarias',missionsSub:'5 misiones variables cada día, renovadas a medianoche en tu hora local.',doneCount:'{a}/{b} completadas',bonusTitle:'Bono del día',bonusSub:'Completa las 5 misiones de hoy',bonusDone:'Recibido',
      storeTitle:'Tienda de etiquetas',storeSub:'Etiquetas exclusivas inspiradas en Billie. Cada una pide XP y días activos, así que vuelve cada día para desbloquearlas.',storeNext:'Próxima rotación en',
      owned:'Desbloqueada',inUse:'En uso',use:'Usar en el perfil',unlock:'Desbloquear',locked:'Bloqueada',needXp:'Faltan {n} XP',needDays:'Faltan {n} días activos',needDay:'Falta 1 día activo',xpReq:'{a}/{b} XP',daysReq:'{a}/{b} días activos',
      guestTitle:'Inicia sesión para ganar XP',guestText:'Entra para recibir 5 misiones al día, subir de nivel y desbloquear etiquetas de Billie.',login:'Entrar',loading:'Cargando misiones…',error:'No pudimos cargar tus misiones ahora.',retry:'Reintentar',
      rankTitle:'Clasificación de XP',rulesTitle:'Reglas',rulesIntro:'La clasificación reúne a los fans según la cantidad total de XP acumulada.',rulesMissions:'Gana XP completando las misiones diarias. Hay 5 misiones al día, renovadas a medianoche según tu hora local.',rulesBonus:'Completa las 5 misiones del día para recibir el bono diario.',rulesLevels:'Tu XP también te ayuda a subir de nivel y desbloquear etiquetas en la tienda. Algunas etiquetas requieren XP y días activos.',rulesRanking:'La clasificación se basa en el XP acumulado. El ranking público muestra hasta 50 puestos; si estás fuera del top 50, tu posición seguirá apareciendo en el widget Tu XP.',rulesVisibility:'Para aparecer en la clasificación pública, debes tener activada tu participación en los rankings públicos.',rankSub:'Los fans más activos de la comunidad. Completa misiones para subir.',rankEmpty:'Aún no hay fans con XP en esta clasificación.',rankHidden:'No participas en las clasificaciones públicas.',rankNone:'Completa una misión para entrar en la clasificación.',yourXp:'Tu XP',guestXp:'Inicia sesión para ganar XP',
      go:'Ir',share:'Compartir',copied:'Enlace del perfil copiado',tagLocked:'Esta etiqueta aún está bloqueada.',tagError:'No pudimos completarlo ahora. Inténtalo de nuevo.',tagUnlocked:'¡Etiqueta desbloqueada!',tagEquipped:'Etiqueta aplicada a tu perfil.',tagRemoved:'Etiqueta quitada de tu perfil.'},
    fr:{missions:'Missions',level:'Niveau {n}',levelShort:'Niv {n}',xpAmount:'{n} XP',toNext:'{n} XP pour le niveau {m}',streakOne:'{n} jour d’affilée',streakMany:'{n} jours d’affilée',resets:'Nouvelles missions dans {t}',
      missionsTitle:'Missions du jour',missionsSub:'5 missions variables chaque jour, renouvelées à minuit selon votre heure locale.',doneCount:'{a}/{b} terminées',bonusTitle:'Bonus du jour',bonusSub:'Terminez les 5 missions du jour',bonusDone:'Reçu',
      storeTitle:'Boutique de tags',storeSub:'Des tags exclusifs inspirés de Billie. Chacun demande de l’XP et des jours actifs : revenez chaque jour pour les débloquer.',storeNext:'Prochaine rotation dans',
      owned:'Débloqué',inUse:'Utilisé',use:'Utiliser sur le profil',unlock:'Débloquer',locked:'Verrouillé',needXp:'Encore {n} XP',needDays:'Encore {n} jours actifs',needDay:'Encore 1 jour actif',xpReq:'{a}/{b} XP',daysReq:'{a}/{b} jours actifs',
      guestTitle:'Connectez-vous pour gagner de l’XP',guestText:'Connectez-vous pour recevoir 5 missions par jour, monter de niveau et débloquer les tags de Billie.',login:'Se connecter',loading:'Chargement des missions…',error:'Impossible de charger vos missions pour le moment.',retry:'Réessayer',
      rankTitle:'Classement XP',rulesTitle:'Règles',rulesIntro:'Le classement réunit les fans selon leur total de XP accumulé.',rulesMissions:'Gagnez de l’XP en terminant les missions quotidiennes. Il y a 5 missions par jour, renouvelées à minuit selon votre heure locale.',rulesBonus:'Terminez les 5 missions du jour pour recevoir le bonus quotidien.',rulesLevels:'Votre XP vous aide également à monter de niveau et à débloquer des tags dans la boutique. Certains tags exigent de l’XP et des jours actifs.',rulesRanking:'Le classement repose sur le total d’XP accumulé. Le classement public affiche jusqu’à 50 places ; si vous êtes au-delà du top 50, votre position reste indiquée dans le widget Votre XP.',rulesVisibility:'Pour apparaître dans le classement public, votre participation aux classements publics doit être activée.',rankSub:'Les fans les plus actifs de la communauté. Terminez des missions pour monter.',rankEmpty:'Aucun fan avec de l’XP dans ce classement pour l’instant.',rankHidden:'Vous ne participez pas aux classements publics.',rankNone:'Terminez une mission pour entrer au classement.',yourXp:'Votre XP',guestXp:'Connectez-vous pour gagner de l’XP',
      go:'Aller',share:'Partager',copied:'Lien du profil copié',tagLocked:'Ce tag est encore verrouillé.',tagError:'Impossible de terminer pour le moment. Réessayez.',tagUnlocked:'Tag débloqué !',tagEquipped:'Tag appliqué à votre profil.',tagRemoved:'Tag retiré de votre profil.'},
    it:{missions:'Missioni',level:'Livello {n}',levelShort:'Liv {n}',xpAmount:'{n} XP',toNext:'{n} XP al livello {m}',streakOne:'{n} giorno di fila',streakMany:'{n} giorni di fila',resets:'Nuove missioni tra {t}',
      missionsTitle:'Missioni giornaliere',missionsSub:'5 missioni al giorno, rinnovate ogni giorno a mezzanotte secondo il tuo fuso orario locale.',doneCount:'{a}/{b} completate',bonusTitle:'Bonus del giorno',bonusSub:'Completa le 5 missioni di oggi',bonusDone:'Ricevuto',
      storeTitle:'Negozio di tag',storeSub:'Tag esclusivi ispirati a Billie. Ognuno richiede XP e giorni attivi, quindi torna ogni giorno per sbloccarli.',storeNext:'Prossima rotazione tra',
      owned:'Sbloccato',inUse:'In uso',use:'Usa nel profilo',unlock:'Sblocca',locked:'Bloccato',needXp:'Mancano {n} XP',needDays:'Mancano {n} giorni attivi',needDay:'Manca 1 giorno attivo',xpReq:'{a}/{b} XP',daysReq:'{a}/{b} giorni attivi',
      guestTitle:'Accedi per guadagnare XP',guestText:'Accedi per ricevere 5 missioni al giorno, salire di livello e sbloccare i tag di Billie.',login:'Accedi',loading:'Caricamento missioni…',error:'Non siamo riusciti a caricare le tue missioni.',retry:'Riprova',
      rankTitle:'Classifica XP',rulesTitle:'Regole',rulesIntro:'La classifica raccoglie i fan in base alla quantità totale di XP accumulati.',rulesMissions:'Ottieni XP completando le missioni giornaliere. Ci sono 5 missioni al giorno, rinnovate a mezzanotte nel tuo fuso orario locale.',rulesBonus:'Completa tutte e 5 le missioni del giorno per ricevere il bonus giornaliero.',rulesLevels:'Gli XP ti aiutano anche a salire di livello e a sbloccare tag nel negozio. Alcuni tag richiedono XP e giorni attivi.',rulesRanking:'La classifica si basa sugli XP accumulati. La classifica pubblica mostra fino a 50 posizioni; se sei fuori dalla top 50, la tua posizione resta visibile nel widget I tuoi XP.',rulesVisibility:'Per apparire nella classifica pubblica, la partecipazione alle classifiche pubbliche deve essere attiva.',rankSub:'I fan più attivi della community. Completa missioni per salire.',rankEmpty:'Non ci sono ancora fan con XP in questa classifica.',rankHidden:'Non partecipi alle classifiche pubbliche.',rankNone:'Completa una missione per entrare in classifica.',yourXp:'I tuoi XP',guestXp:'Accedi per guadagnare XP',
      go:'Vai',share:'Condividi',copied:'Link del profilo copiato',tagLocked:'Questo tag è ancora bloccato.',tagError:'Non è stato possibile completare ora. Riprova.',tagUnlocked:'Tag sbloccato!',tagEquipped:'Tag applicato al tuo profilo.',tagRemoved:'Tag rimosso dal tuo profilo.'}
  };
  function xpSlug(){
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    return raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
  }
  function xpText(key,vars){
    var table=xpCopy[xpSlug()]||xpCopy['pt-br'];
    var value=table[key]!=null?table[key]:(xpCopy['pt-br'][key]!=null?xpCopy['pt-br'][key]:key);
    Object.keys(vars||{}).forEach(function(name){value=value.split('{'+name+'}').join(String(vars[name]));});
    return value;
  }
  function xpNumber(value){
    try{return new Intl.NumberFormat(String(window.BETVI18n&&window.BETVI18n.locale||document.documentElement.lang||'pt-BR')).format(Number(value)||0);}catch(_){return String(Number(value)||0);}
  }
  function xpEscape(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  var XP_ICONS={
    play:'<path d="M8 5.6v12.8a.6.6 0 0 0 .9.5l10.4-6.4a.6.6 0 0 0 0-1L8.900 5.100a.6.6 0 0 0-.9.500Z" fill="currentColor" stroke="none"/>',
    view:'<path d="M2.5 12S6 5.5 12 5.5 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>',
    save:'<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z"/>',
    comment:'<path d="M4 5.500A1.500 1.500 0 0 1 5.500 4h13A1.500 1.500 0 0 1 20 5.500v9a1.500 1.500 0 0 1-1.500 1.500H10l-4.500 4v-4h0A1.500 1.500 0 0 1 4 14.500v-9Z"/>',
    comment_like:'<path d="M7 11v8H4.500a.5.500 0 0 1-.5-.5v-7a.5.500 0 0 1 .5-.5H7Zm0 0 3.200-6.200a1.600 1.600 0 0 1 3 .900L12.500 9H18a2 2 0 0 1 2 2.300l-.9 6A2 2 0 0 1 17.100 19H7"/>',
    profile_like:'<path d="M20.500 8.600c0 5-8.500 10.400-8.500 10.400S3.500 13.600 3.500 8.600A4.500 4.500 0 0 1 12 6.700a4.500 4.500 0 0 1 8.500 1.900Z"/>',
    follow:'<circle cx="10" cy="8.500" r="3.500"/><path d="M3.500 19.500a6.500 6.500 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>',
    community:'<circle cx="9" cy="8.500" r="3"/><path d="M3.500 19v-1a4.800 4.800 0 0 1 4.800-4.800h1.400A4.800 4.800 0 0 1 14.500 18v1"/><path d="M16 5.800a3 3 0 0 1 0 5.400M18.500 14.200A4.800 4.800 0 0 1 20.500 18v1"/>',
    ranking:'<path d="M4 20v-9h4v9M10 20V5h4v15M16 20v-7h4v7"/>',
    store:'<path d="m3.500 12.500 1.600 1.600 3-3.400"/><path d="m3.500 18.500 1.600 1.600 3-3.400"/><path d="M12 8h8.500M12 14h8.500M12 20h8.500"/><path d="m3.500 6.500 1.600 1.600 3-3.400"/>',
    share:'<path d="M12 15V4.500M8 8l4-4 4 4"/><path d="M6 12.500H5.500A1.500 1.500 0 0 0 4 14v4.500A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500V14a1.500 1.500 0 0 0-1.500-1.500H18"/>',
    check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    flame:'<path d="M12 21c-3.600 0-6-2.400-6-5.600 0-2.600 1.700-4.100 2.900-5.600.7-.9 1.100-1.800 1.100-3 2.700 1.200 4.500 3.600 4.600 6.100.9-.6 1.300-1.600 1.300-2.700 1.300 1.500 2.100 3.200 2.100 5.200 0 3.200-2.400 5.600-6 5.600Z"/>',
    clock:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    lock:'<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
    bonus:'<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900 6.800 19.700l1-5.900L3.500 9.700l5.900-.8L12 3.500Z"/>',
    chevron:'<path d="m9 5.500 6.500 6.500L9 18.500"/>'
  };
  function xpIcon(name,size){
    return '<svg viewBox="0 0 24 24" width="'+(size||20)+'" height="'+(size||20)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(XP_ICONS[name]||XP_ICONS.check)+'</svg>';
  }

  var xpUi={resetAt:0,timer:0,message:'',messageTone:'',busyTag:'',rankingToken:0,rankingData:null,hostCache:null,loadError:false,syncRequested:0};

  function ensureXpStyle(){
    if(document.getElementById('betvXpHubStyle'))return;
    var style=document.createElement('style');style.id='betvXpHubStyle';
    style.textContent=[
      '.xp-hub{display:flex;flex-direction:column;gap:22px;margin:0 clamp(0px,2vw,34px) 34px;color:#fff}',
      '.xp-card{border:1px solid rgba(255,255,255,.105);border-radius:24px;background:linear-gradient(155deg,rgba(35,39,48,.82),rgba(19,22,29,.78));box-shadow:0 12px 34px rgba(0,0,0,.16);-webkit-backdrop-filter:blur(24px) saturate(1.35);backdrop-filter:blur(24px) saturate(1.35)}',
      '.xp-summary{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;padding:20px 22px}',
      '.xp-level-badge{display:grid;place-items:center;width:68px;height:68px;border:1px solid rgba(10,132,255,.28);border-radius:21px;background:linear-gradient(145deg,rgba(10,132,255,.25),rgba(10,132,255,.10));color:#8fc7ff;font-size:11px;font-weight:800;letter-spacing:.035em;text-transform:uppercase;line-height:1.05;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.10),0 8px 24px rgba(0,0,0,.12)}',
      '.xp-level-badge b{display:block;font-size:26px;letter-spacing:-.03em}',
      '.xp-level-badge{position:relative;isolation:isolate;overflow:hidden;border-color:rgba(255,255,255,.24);background:linear-gradient(145deg,rgba(255,255,255,.22),rgba(10,132,255,.18) 48%,rgba(255,255,255,.055));-webkit-backdrop-filter:blur(22px) saturate(1.7);backdrop-filter:blur(22px) saturate(1.7);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -12px 22px rgba(10,132,255,.08),0 10px 28px rgba(0,0,0,.18)}.xp-level-badge:before{content:"";position:absolute;inset:0 0 52%;z-index:-1;background:linear-gradient(180deg,rgba(255,255,255,.18),transparent);pointer-events:none}',
      '.xp-tags{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:stretch}',
      '.xp-store-countdown{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:7px!important;color:rgba(255,255,255,.58)!important;font-size:12px!important}.xp-store-countdown strong{color:#9bcfff;font-variant-numeric:tabular-nums;letter-spacing:.02em}',
      '.xp-tag-card{min-width:0;min-height:100%;gap:15px;padding:18px;border-radius:21px;border-color:rgba(255,255,255,.105);background:linear-gradient(155deg,rgba(255,255,255,.075),rgba(255,255,255,.025) 55%,rgba(10,132,255,.035));-webkit-backdrop-filter:blur(18px) saturate(1.25);backdrop-filter:blur(18px) saturate(1.25);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 12px 30px rgba(0,0,0,.13)}.xp-tag-card:before{content:"";position:absolute;top:0;left:18px;right:18px;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.22),transparent)}',
      '.xp-tag-card.is-owned{border-color:rgba(48,209,88,.3);background:linear-gradient(155deg,rgba(48,209,88,.09),rgba(255,255,255,.025))}.xp-tag-card.is-ready{border-color:rgba(10,132,255,.42);box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 0 0 1px rgba(10,132,255,.1),0 14px 32px rgba(10,132,255,.08)}',
      '.xp-tag-top{align-items:flex-start;flex-wrap:wrap;min-height:34px}.xp-tag-chip{min-height:30px!important;padding:0 12px!important;border-radius:999px!important;font-size:12px!important;box-shadow:0 4px 14px rgba(0,0,0,.12)}.xp-tag-state{padding:6px 9px;border:1px solid rgba(255,255,255,.09);border-radius:999px;background:rgba(255,255,255,.055);font-size:9px;letter-spacing:.055em}',
      '.xp-tag-reqs{gap:12px}.xp-req-top{font-size:11px}.xp-req .xp-bar{height:7px;border:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.075)}.xp-tag-need{min-height:30px;line-height:1.45}.xp-tag-btn{min-height:42px;border-radius:14px;background:rgba(255,255,255,.075);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}.xp-tag-btn.is-primary{background:linear-gradient(135deg,#0a84ff,#4aa3ff);color:#fff;box-shadow:0 7px 18px rgba(10,132,255,.22)}.xp-tag-btn.is-active{border-color:rgba(48,209,88,.3);background:rgba(48,209,88,.12)}',
      '@media(max-width:980px){.xp-tags{grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}}',
      '@media(max-width:560px){.xp-tags{grid-template-columns:minmax(0,1fr);gap:10px}.xp-tag-card{padding:15px;border-radius:18px;gap:12px}.xp-tag-top{align-items:center}.xp-tag-need{min-height:0}.xp-tag-btn{min-height:44px}}',
      '.community-xp-stat .community-xp-stat-value{display:flex;align-items:center;gap:9px;margin-top:12px;flex-wrap:wrap}.community-xp-stat .community-xp-stat-level{display:inline-flex;align-items:center;justify-content:center;min-height:29px;padding:5px 10px;border:1px solid rgba(255,255,255,.2);border-radius:999px;background:linear-gradient(135deg,rgba(255,255,255,.2),rgba(255,255,255,.055));-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.2);color:#d5eaff;font-size:11px;font-weight:850;white-space:nowrap}.community-xp-stat strong.is-xp{font-size:20px;font-weight:900;color:#9bcfff;font-variant-numeric:tabular-nums}.community-xp-stat .community-xp-stat-position{display:block;flex-basis:100%;margin-top:1px;color:rgba(255,255,255,.62);font-size:11px;font-weight:750;font-variant-numeric:tabular-nums}.community-xp-stat .xp-stat-bar,.community-xp-stat small{display:none!important}',
      '@media(max-width:760px){.community-xp-stat .community-xp-stat-value{gap:6px}.community-xp-stat .community-xp-stat-level{min-height:25px;padding:4px 7px;font-size:9px}.community-xp-stat strong.is-xp{font-size:16px}}',
      '.xp-summary-copy{min-width:0;display:flex;flex-direction:column;gap:7px}',
      '.xp-summary-copy strong{font-size:24px;font-weight:900;letter-spacing:-.03em;font-variant-numeric:tabular-nums}',
      '.xp-summary-copy span{font-size:12.500px;color:rgba(255,255,255,.62)}',
      '.xp-bar{height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}',
      '.xp-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#0a84ff,#64b5ff);transition:width .5s cubic-bezier(.2,.8,.2,1)}',
      '.xp-chips{display:flex;flex-direction:column;gap:8px;align-items:flex-end}',
      '.xp-chip{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.06);font-size:12px;font-weight:750;white-space:nowrap;color:rgba(255,255,255,.86)}',
      '.xp-chip.is-streak{color:#ffb454;border-color:rgba(255,180,84,.3);background:rgba(255,180,84,.1)}',
      '.xp-section{padding:20px 22px 22px}',
      '.xp-section-head{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-bottom:14px}',
      '.xp-section-head h2{margin:0;font-size:19px;font-weight:850;letter-spacing:-.02em}',
      '.xp-section-head p{margin:5px 0 0;font-size:12.500px;line-height:1.4;color:rgba(255,255,255,.6);max-width:62ch}',
      '.xp-count{flex:none;padding:7px 11px;border:1px solid rgba(10,132,255,.22);border-radius:999px;background:rgba(10,132,255,.12);color:#8fc7ff;font-size:12px;font-weight:750;font-variant-numeric:tabular-nums}',
      '.xp-missions{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px;border:0;border-radius:0;overflow:visible;background:transparent}',
      '.xp-mission{position:relative;display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:13px;padding:13px 14px;border:1px solid rgba(255,255,255,.075);border-radius:17px;background:rgba(255,255,255,.035);transition:background .2s,border-color .2s,transform .2s}',
      '.xp-mission:hover{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.13)}.xp-mission:active{transform:scale(.995)}',
      '.xp-mission-icon{position:relative;isolation:isolate;display:grid;place-items:center;width:44px;height:44px;overflow:hidden;border:1px solid rgba(255,255,255,.16);border-radius:14px;background:linear-gradient(145deg,rgba(255,255,255,.13),rgba(10,132,255,.075) 58%,rgba(255,255,255,.035));color:rgba(220,232,246,.78);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 5px 14px rgba(0,0,0,.12);-webkit-backdrop-filter:blur(14px) saturate(1.25);backdrop-filter:blur(14px) saturate(1.25)}.xp-mission-icon:before{content:"";position:absolute;inset:0 0 55%;z-index:-1;background:linear-gradient(180deg,rgba(255,255,255,.14),transparent);pointer-events:none}.xp-mission-icon svg{display:block;width:21px;height:21px;stroke-width:1.9;flex:none}.xp-mission:not(.is-done) .xp-mission-icon{filter:saturate(.72)}.xp-mission.is-done .xp-mission-icon{border-color:rgba(48,209,88,.3);background:linear-gradient(145deg,rgba(48,209,88,.23),rgba(48,209,88,.09));color:#75e69a;box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 5px 16px rgba(48,209,88,.08)}',
      '.xp-mission:not(.is-done) .xp-mission-icon{background:linear-gradient(145deg,rgba(255,255,255,.13),rgba(10,132,255,.075) 58%,rgba(255,255,255,.035));color:rgba(220,232,246,.78)}.xp-mission.is-done .xp-mission-icon{background:linear-gradient(145deg,rgba(48,209,88,.23),rgba(48,209,88,.09));color:#75e69a;border-color:rgba(48,209,88,.3)}',
      '.xp-mission-copy{min-width:0;display:flex;flex-direction:column;gap:7px}',
      '.xp-mission-title{font-size:14px;font-weight:680;letter-spacing:-.012em;line-height:1.3;overflow-wrap:anywhere;color:rgba(255,255,255,.94)}',
      '.xp-mission.is-done .xp-mission-title{color:rgba(255,255,255,.56);text-decoration:none}',
      '.xp-mission-progress{display:flex;align-items:center;gap:9px}',
      '.xp-mission-progress .xp-bar{flex:1;height:4px;background:rgba(255,255,255,.10)}',
      '.xp-mission-progress small{font-size:11px;font-weight:800;color:rgba(255,255,255,.62);font-variant-numeric:tabular-nums;min-width:30px;text-align:right}',
      '.xp-mission-side{display:flex;align-items:center;gap:9px}',
      '.xp-reward{padding:6px 9px;border:1px solid rgba(255,255,255,.075);border-radius:10px;background:rgba(255,255,255,.055);color:#f4c96b;font-size:11px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.xp-mission.is-done .xp-reward{border-color:rgba(48,209,88,.16);background:rgba(48,209,88,.10);color:#75df91}',
      '.xp-go{display:inline-flex;align-items:center;gap:3px;padding:7px 9px;border:1px solid rgba(10,132,255,.25);border-radius:999px;background:rgba(10,132,255,.12);color:#9acbff;font:inherit;font-size:11px;font-weight:750;cursor:pointer;transition:background .15s,transform .15s}',
      '.xp-go:hover{background:rgba(255,255,255,.14)}.xp-go:active{transform:scale(.96)}',
      '.xp-check{display:grid;place-items:center;width:28px;height:28px;border:1px solid rgba(48,209,88,.2);border-radius:50%;background:rgba(48,209,88,.16);color:#63df8b}',
      '.xp-bonus{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:13px;margin-top:12px;padding:13px 14px;border:1px solid rgba(255,159,10,.18);border-radius:17px;background:linear-gradient(110deg,rgba(255,159,10,.085),rgba(255,255,255,.025))}',
      '.xp-bonus.is-done{border-style:solid;border-color:rgba(52,199,89,.4);background:rgba(52,199,89,.08)}',
      '.xp-bonus .xp-mission-icon{border-color:rgba(255,159,10,.16);background:rgba(255,159,10,.15);color:#ffc46b}',
      '.xp-bonus.is-done .xp-mission-icon{background:rgba(48,209,88,.15);color:#63df8b}',
      '.xp-bonus strong{display:block;font-size:14px;font-weight:750;letter-spacing:-.01em}.xp-bonus span.xp-sub{display:block;margin-top:3px;font-size:12px;color:rgba(255,255,255,.58)}',
      '.xp-tags{display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:12px}',
      '.xp-tags{grid-template-columns:repeat(4,minmax(0,1fr));max-width:1320px;width:100%;margin-inline:auto;justify-content:center}',
      '.xp-tag-card{position:relative;display:flex;flex-direction:column;gap:13px;padding:16px;border:1px solid rgba(255,255,255,.11);border-radius:18px;background:rgba(8,10,16,.45);overflow:hidden;transition:border-color .2s,transform .2s}',
      '.xp-tag-card.is-owned{border-color:rgba(52,199,89,.35)}',
      '.xp-tag-card.is-ready{border-color:rgba(255,204,0,.55);box-shadow:0 0 0 1px rgba(255,204,0,.15),0 12px 30px rgba(255,204,0,.08)}',
      '.xp-tag-card.is-just-unlocked{animation:xpPop .6s cubic-bezier(.2,.9,.3,1.2)}',
      '.xp-tag-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:30px}',
      '.xp-tag-state{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:850;letter-spacing:.04em;text-transform:uppercase;color:rgba(255,255,255,.5)}',
      '.xp-tag-card.is-owned .xp-tag-state{color:#4ddc78}.xp-tag-card.is-ready .xp-tag-state{color:#ffd45e}',
      '.xp-tag-chip{display:inline-flex!important;min-height:28px!important;padding:0 13px!important;font-size:13px!important;border-radius:8px!important}',
      '.xp-tag-reqs{display:flex;flex-direction:column;gap:9px}',
      '.xp-req{display:flex;flex-direction:column;gap:5px}',
      '.xp-req-top{display:flex;justify-content:space-between;gap:8px;font-size:11.500px;font-weight:750;color:rgba(255,255,255,.66)}',
      '.xp-req.is-met .xp-req-top{color:#4ddc78}',
      '.xp-req .xp-bar{height:6px}',
      '.xp-req.is-met .xp-bar i{background:#34c759}',
      '.xp-req:not(.is-met) .xp-bar i{background:linear-gradient(90deg,#3a7dff,#7aa9ff)}',
      '.xp-tag-need{margin:0;font-size:11.500px;color:rgba(255,255,255,.55);min-height:15px}',
      '.xp-tag-btn{width:100%;padding:11px 14px;border:1px solid rgba(255,255,255,.2);border-radius:12px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:13px;font-weight:850;cursor:pointer;transition:background .15s,transform .15s,opacity .15s}',
      '.xp-tag-btn:hover:not(:disabled){background:rgba(255,255,255,.16)}.xp-tag-btn:active:not(:disabled){transform:scale(.98)}',
      '.xp-tag-btn:disabled{opacity:.45;cursor:not-allowed}',
      '.xp-tag-btn.is-primary{border-color:transparent;background:linear-gradient(135deg,#ffcc33,#ff9f1a);color:#2b1700}',
      '.xp-tag-btn.is-primary:hover:not(:disabled){background:linear-gradient(135deg,#ffd75c,#ffae3a)}',
      '.xp-tag-btn.is-active{border-color:rgba(52,199,89,.5);background:rgba(52,199,89,.16);color:#4ddc78}',
      '.xp-note{display:none;margin-top:12px;padding:10px 13px;border-radius:12px;font-size:12.500px;font-weight:700}',
      '.xp-note.is-visible{display:block}.xp-note.is-success{background:rgba(52,199,89,.14);color:#4ddc78}.xp-note.is-error{background:rgba(255,69,58,.14);color:#ff7a70}',
      '.xp-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:26px 22px;text-align:center;border:1px solid rgba(255,255,255,.12);border-radius:24px;background:linear-gradient(155deg,rgba(35,39,48,.88),rgba(19,22,29,.9));box-shadow:0 14px 36px rgba(0,0,0,.18)}',
      '.xp-empty-icon{display:grid;place-items:center;width:54px;height:54px;border:1px solid rgba(10,132,255,.32);border-radius:18px;background:linear-gradient(145deg,rgba(10,132,255,.25),rgba(10,132,255,.08));color:#8fc7ff;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 8px 20px rgba(0,0,0,.14)}',
      '.xp-empty h2{margin:0;font-size:20px;font-weight:850}.xp-empty p{margin:0;max-width:46ch;font-size:13px;line-height:1.5;color:rgba(255,255,255,.64)}',
      '.xp-empty .xp-tag-btn{width:auto;min-width:150px}',
      '.xp-skeleton{height:170px;border-radius:22px;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:300% 100%;animation:xpShimmer 1.4s linear infinite}',
      '.community-xp-stat .xp-stat-bar{height:6px;margin-top:6px}',
      '.community-xp-stat strong.is-xp{font-variant-numeric:tabular-nums}',
      '@keyframes xpPop{0%{transform:scale(.94)}60%{transform:scale(1.03)}100%{transform:none}}',
      '@keyframes xpShimmer{to{background-position:-300% 0}}',
      '@media(max-width:760px){.xp-hub{margin:0 0 28px;gap:14px}.xp-summary{grid-template-columns:auto minmax(0,1fr);padding:15px;gap:13px}.xp-chips{grid-column:1/-1;flex-direction:row;flex-wrap:wrap;align-items:flex-start}.xp-level-badge{width:56px;height:56px;border-radius:17px}.xp-level-badge b{font-size:21px}.xp-summary-copy strong{font-size:20px}.xp-section{padding:14px}.xp-section-head{align-items:center;gap:9px}.xp-section-head h2{font-size:17px}.xp-section-head p{font-size:11.5px}.xp-mission{grid-template-columns:38px minmax(0,1fr) auto;gap:10px;padding:11px;border-radius:15px}.xp-mission-icon{width:38px;height:38px;border-radius:12px}.xp-mission-side{grid-column:auto;justify-content:flex-end;gap:6px}.xp-reward{padding:5px 7px;font-size:10px}.xp-go{padding:6px 7px;font-size:10px}.xp-bonus{grid-template-columns:38px minmax(0,1fr) auto;gap:10px;padding:11px}.xp-bonus .xp-mission-icon{width:38px;height:38px}.xp-bonus .xp-reward{grid-column:auto;justify-self:end}.xp-tags{grid-template-columns:1fr 1fr;gap:10px}.xp-tag-card{padding:13px}}',
      '@media(max-width:430px){.xp-tags{grid-template-columns:1fr}}',
      /* ---- Ranking de XP: mesmo layout de "Perfis em destaque" + medalhas ---- */
      '.community-xp-ranking .xp-rank-row{position:relative;isolation:isolate}',
      '.community-xp-ranking .xp-rank-value{display:flex;flex-direction:column;align-items:flex-end;gap:2px;max-width:none!important;text-align:right}',
      '.community-xp-ranking .xp-rank-xp{font-size:13px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.community-xp-ranking .xp-rank-level{font-size:11px;font-weight:600;color:rgba(235,235,245,.55);white-space:nowrap}',
      '.community-xp-ranking .xp-rank-row.rank-first:after,.community-xp-ranking .xp-rank-row.rank-second:after,.community-xp-ranking .xp-rank-row.rank-third:after{content:"";position:absolute;inset:0;z-index:2;border:1.5px solid var(--xp-medal);border-radius:inherit;box-shadow:inset 0 0 16px -8px var(--xp-medal);pointer-events:none}',
      '.community-xp-ranking .community-ranking-card>.xp-rank-row:first-child{border-top-left-radius:inherit;border-top-right-radius:inherit}.community-xp-ranking .community-ranking-card>.xp-rank-row:last-child{border-bottom-left-radius:inherit;border-bottom-right-radius:inherit}',
      '.community-xp-ranking .xp-rank-row.rank-first{--xp-medal:#e3b84f}.community-xp-ranking .xp-rank-row.rank-second{--xp-medal:#c9ced8}.community-xp-ranking .xp-rank-row.rank-third{--xp-medal:#b4744a}',
      '.community-xp-ranking .xp-rank-row.rank-first .community-rank-number{color:#e3b84f}.community-xp-ranking .xp-rank-row.rank-second .community-rank-number{color:#c9ced8}.community-xp-ranking .xp-rank-row.rank-third .community-rank-number{color:#b4744a}',
      '.community-xp-ranking .xp-rank-row.rank-first,.community-xp-ranking .xp-rank-row.rank-second,.community-xp-ranking .xp-rank-row.rank-third{border-bottom-color:transparent}',

      /* ---- Missões e loja: estilo iOS, minimalista, sobre o fundo preto ---- */
      '.xp-hub{--ios-bg:#000;--ios-card:#1c1c1e;--ios-fill:#2c2c2e;--ios-sep:rgba(84,84,88,.55);--ios-label:#fff;--ios-label2:rgba(235,235,245,.6);--ios-label3:rgba(235,235,245,.3);--ios-blue:#0a84ff;--ios-green:#30d158;--ios-orange:#ff9f0a;gap:30px;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Helvetica Neue",Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--ios-label)}',
      '.xp-hub .xp-card{border:0;border-radius:0;background:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}',
      '.xp-hub .xp-summary{grid-template-columns:auto minmax(0,1fr) auto;gap:16px;padding:18px 20px;border-radius:22px;background:var(--ios-card)}',
      '.xp-hub .xp-level-badge{width:60px;height:60px;border:0;border-radius:16px;background:linear-gradient(180deg,#3d9bff,#0a84ff);color:rgba(255,255,255,.8);font-size:9.5px;font-weight:600;letter-spacing:.06em;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}',
      '.xp-hub .xp-level-badge:before{display:none}.xp-hub .xp-level-badge b{margin-top:1px;color:#fff;font-size:25px;font-weight:700;letter-spacing:-.02em}',
      '.xp-hub .xp-summary-copy{gap:8px}.xp-hub .xp-summary-copy strong{font-size:26px;font-weight:700;letter-spacing:-.025em}.xp-hub .xp-summary-copy span{font-size:13px;color:var(--ios-label2)}',
      '.xp-hub .xp-bar{height:6px;border:0;background:var(--ios-fill)}.xp-hub .xp-bar i{background:var(--ios-blue)}',
      '.xp-hub .xp-chips{gap:6px}.xp-hub .xp-chip{gap:5px;padding:6px 11px;border:0;background:var(--ios-fill);color:var(--ios-label2);font-size:12.5px;font-weight:600}.xp-hub .xp-chip svg{width:14px;height:14px}.xp-hub .xp-chip [data-xp-reset]{font-variant-numeric:tabular-nums}',
      '.xp-hub .xp-chip.is-streak{background:rgba(255,159,10,.16);color:var(--ios-orange)}',
      '.xp-hub .xp-section{padding:0}',
      '.xp-hub .xp-section-head{align-items:flex-end;margin:0 4px 12px}',
      '.xp-hub .xp-section-head h2{font-size:24px;font-weight:700;letter-spacing:-.025em}',
      '.xp-hub .xp-section-head p{margin-top:4px;font-size:13px;color:var(--ios-label2)}',
      '.xp-hub .xp-count{padding:5px 11px;border:0;background:var(--ios-card);color:var(--ios-label2);font-size:13px;font-weight:600}',
      '.xp-hub .xp-missions{gap:0;border-radius:18px;background:var(--ios-card);overflow:hidden}',
      '.xp-hub .xp-mission{grid-template-columns:32px minmax(0,1fr) auto;gap:14px;padding:13px 16px;border:0;border-radius:0;background:transparent}',
      '.xp-hub .xp-mission+.xp-mission:before{content:"";position:absolute;top:0;left:62px;right:0;height:1px;transform:scaleY(.5);transform-origin:top;background:var(--ios-sep)}',
      '.xp-hub .xp-mission:hover{background:rgba(255,255,255,.035)}.xp-hub .xp-mission:active{transform:none;background:rgba(255,255,255,.06)}',
      '.xp-hub .xp-mission-icon,.xp-hub .xp-mission:not(.is-done) .xp-mission-icon,.xp-hub .xp-mission.is-done .xp-mission-icon{width:32px;height:32px;border:0;border-radius:9px;background:var(--xp-tint,#8e8e93);color:#fff;box-shadow:none;filter:none;-webkit-backdrop-filter:none;backdrop-filter:none}',
      '.xp-hub .xp-mission-icon:before{display:none}.xp-hub .xp-mission-icon svg{width:18px!important;height:18px!important;stroke-width:2.1!important}',
      '.xp-hub [data-kind="play"]{--xp-tint:#ff375f}.xp-hub [data-kind="view"]{--xp-tint:#5e5ce6}.xp-hub [data-kind="save"]{--xp-tint:#ff9f0a}.xp-hub [data-kind="comment"]{--xp-tint:#30d158}.xp-hub [data-kind="comment_like"]{--xp-tint:#64d2ff}.xp-hub [data-kind="profile_like"]{--xp-tint:#ff453a}.xp-hub [data-kind="follow"]{--xp-tint:#0a84ff}.xp-hub [data-kind="community"]{--xp-tint:#bf5af2}.xp-hub [data-kind="ranking"]{--xp-tint:#5856d6}.xp-hub [data-kind="store"]{--xp-tint:#ac8e68}.xp-hub [data-kind="share"]{--xp-tint:#32ade6}',
      '.xp-hub .xp-mission-copy{gap:8px}',
      '.xp-hub .xp-mission-title{font-size:15px;font-weight:500;letter-spacing:-.015em;color:var(--ios-label)}',
      '.xp-hub .xp-mission.is-done .xp-mission-title{color:var(--ios-label2)}',
      '.xp-hub .xp-mission-progress{gap:10px}.xp-hub .xp-mission-progress .xp-bar{height:3px}.xp-hub .xp-mission.is-done .xp-mission-progress .xp-bar i{background:var(--ios-green)}',
      '.xp-hub .xp-mission-progress small{font-size:12px;font-weight:500;color:var(--ios-label2)}',
      '.xp-hub .xp-mission-side{gap:10px}',
      '.xp-hub .xp-reward,.xp-hub .xp-mission.is-done .xp-reward{padding:0;border:0;background:transparent;color:var(--ios-label2);font-size:13px;font-weight:600}',
      '.xp-hub .xp-mission:not(.is-done) .xp-reward{color:var(--ios-orange)}',
      '.xp-hub .xp-check{width:22px;height:22px;border:0;background:var(--ios-green);color:#fff}.xp-hub .xp-check svg{width:13px;height:13px;stroke-width:3}',
      '.xp-hub .xp-go{gap:1px;padding:4px 0 4px 2px;border:0;background:transparent;color:var(--ios-blue);font-size:15px;font-weight:400}.xp-hub .xp-go:hover{background:transparent;opacity:.75}.xp-hub .xp-go svg{width:15px;height:15px;stroke-width:2.4;opacity:.55}',
      '.xp-hub .xp-bonus{grid-template-columns:32px minmax(0,1fr) auto;gap:14px;margin-top:12px;padding:13px 16px;border:0;border-radius:18px;background:var(--ios-card)}',
      '.xp-hub .xp-bonus .xp-mission-icon,.xp-hub .xp-bonus.is-done .xp-mission-icon{background:var(--ios-orange);color:#fff}',
      '.xp-hub .xp-bonus.is-done{background:var(--ios-card)}.xp-hub .xp-bonus.is-done .xp-reward{color:var(--ios-green)}',
      '.xp-hub .xp-bonus .xp-reward{color:var(--ios-orange)}',
      '.xp-hub .xp-bonus strong{font-size:15px;font-weight:600}.xp-hub .xp-bonus span.xp-sub{font-size:13px;color:var(--ios-label2)}',
      '.xp-hub .xp-note{border-radius:14px;font-weight:600}',
      '.xp-hub .xp-store-countdown{margin-top:6px!important;color:var(--ios-label2)!important;font-size:13px!important}.xp-hub .xp-store-countdown strong{color:var(--ios-label);font-weight:600}',
      '.xp-hub .xp-tags{gap:12px}',
      '.xp-hub .xp-tag-card{gap:14px;padding:16px;border:0;border-radius:20px;background:var(--ios-card);box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}',
      '.xp-hub .xp-tag-card:before{display:none}',
      '.xp-hub .xp-tag-card.is-owned{background:var(--ios-card)}',
      '.xp-hub .xp-tag-card.is-ready{box-shadow:inset 0 0 0 1.5px var(--ios-blue)}',
      '.xp-hub .xp-tag-top{align-items:center;min-height:30px}.xp-hub .xp-tag-chip{box-shadow:none}',
      '.xp-hub .xp-tag-state{gap:4px;padding:0;border:0;background:transparent;color:var(--ios-label3);font-size:12px;font-weight:600;letter-spacing:0;text-transform:none}.xp-hub .xp-tag-state svg{width:13px;height:13px}',
      '.xp-hub .xp-tag-card.is-owned .xp-tag-state{color:var(--ios-green)}.xp-hub .xp-tag-card.is-ready .xp-tag-state{color:var(--ios-blue)}',
      '.xp-hub .xp-tag-reqs{gap:11px}.xp-hub .xp-req{gap:6px}.xp-hub .xp-req-top{font-size:12px;font-weight:500;color:var(--ios-label2)}.xp-hub .xp-req.is-met .xp-req-top{color:var(--ios-green)}',
      '.xp-hub .xp-req .xp-bar{height:4px;border:0;background:var(--ios-fill)}.xp-hub .xp-req:not(.is-met) .xp-bar i{background:var(--ios-blue)}.xp-hub .xp-req.is-met .xp-bar i{background:var(--ios-green)}',
      '.xp-hub .xp-tag-need{min-height:0;font-size:12px;color:var(--ios-label3)}',
      '.xp-hub .xp-tag-btn{min-height:42px;margin-top:auto;border:0;border-radius:12px;background:var(--ios-fill);color:var(--ios-label);font-size:15px;font-weight:600;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:none}',
      '.xp-hub .xp-tag-btn:hover:not(:disabled){background:#3a3a3c}',
      '.xp-hub .xp-tag-btn.is-primary{background:var(--ios-blue);color:#fff;box-shadow:none}.xp-hub .xp-tag-btn.is-primary:hover:not(:disabled){background:#409cff}',
      '.xp-hub .xp-tag-btn.is-active{background:rgba(48,209,88,.16);color:var(--ios-green)}',
      '.xp-hub .xp-tag-btn:disabled{opacity:1;color:var(--ios-label3);background:var(--ios-fill)}',
      '.xp-hub .xp-empty{border:0;border-radius:22px;background:var(--ios-card);box-shadow:none}',
      '.xp-hub .xp-empty-icon{border:0;border-radius:14px;background:var(--ios-blue);color:#fff;box-shadow:none}',
      '.xp-hub .xp-empty h2{font-weight:700;letter-spacing:-.02em}.xp-hub .xp-empty p{color:var(--ios-label2)}',
      '.xp-hub .xp-skeleton{border-radius:20px;background:linear-gradient(100deg,#1c1c1e 30%,#2c2c2e 50%,#1c1c1e 70%);background-size:300% 100%}',
      '@media(max-width:760px){.xp-hub{gap:24px}.xp-hub .xp-summary{padding:15px;gap:12px;border-radius:20px}.xp-hub .xp-level-badge{width:52px;height:52px;border-radius:14px}.xp-hub .xp-level-badge b{font-size:21px}.xp-hub .xp-summary-copy strong{font-size:22px}.xp-hub .xp-section-head{margin:0 2px 10px}.xp-hub .xp-section-head h2{font-size:21px}.xp-hub .xp-section-head p{font-size:12.5px}.xp-hub .xp-mission,.xp-hub .xp-bonus{grid-template-columns:30px minmax(0,1fr) auto;gap:12px;padding:12px 14px;border-radius:0}.xp-hub .xp-bonus{border-radius:16px}.xp-hub .xp-missions{border-radius:16px}.xp-hub .xp-mission+.xp-mission:before{left:56px}.xp-hub .xp-mission-icon,.xp-hub .xp-mission:not(.is-done) .xp-mission-icon,.xp-hub .xp-mission.is-done .xp-mission-icon,.xp-hub .xp-bonus .xp-mission-icon{width:30px;height:30px;border-radius:8px}.xp-hub .xp-mission-title{font-size:14.5px}.xp-hub .xp-reward{padding:0;font-size:12px}.xp-hub .xp-go{padding:4px 0;font-size:14px}.xp-hub .xp-tag-card{padding:14px;border-radius:18px}}',
      '@media(prefers-reduced-motion:reduce){.xp-tag-card.is-just-unlocked,.xp-skeleton{animation:none}.xp-bar i{transition:none}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function xpLevelPalette(level){
    // Cor do nível: começa azul e muda a cada faixa de níveis.
    var tiers=[[1,'#5eb1ff','#0a84ff'],[5,'#62e3e8','#0fa5b8'],[10,'#86e49a','#1fa855'],[15,'#ffe272','#d9a400'],[20,'#ffbb73','#ff7a00'],[25,'#ff9792','#ff3b30'],[30,'#ff8ccb','#e5337f'],[40,'#cda3ff','#7c3aed'],[50,'#fff0b3','#c9971c']];
    var pick=tiers[0],n=Number(level)||1;
    tiers.forEach(function(t){if(n>=t[0])pick=t;});
    return [pick[1],pick[2]];
  }
  function xpHost(){
    var host=document.getElementById('communityXpHub');
    return host&&host.isConnected?host:null;
  }
  function xpStoreLocalParts(){
    var parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Sao_Paulo',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date());
    var out={};parts.forEach(function(part){if(part.type!=='literal')out[part.type]=Number(part.value);});
    return out;
  }
  function xpStoreCycle(){
    var anchor=Date.parse('2027-01-11T00:00:00-03:00');
    return Math.max(0,Math.floor((Date.now()-anchor)/(11*86400000)));
  }
  function xpNextStoreReset(){
    var anchor=Date.parse('2027-01-11T00:00:00-03:00');
    if(Date.now()<anchor)return anchor;
    var cycle=Math.floor((Date.now()-anchor)/(11*86400000));
    return anchor+(cycle+1)*11*86400000;
  }
  function xpStoreCountdown(){
    var seconds=Math.max(0,Math.ceil((xpNextStoreReset()-Date.now())/1000));
    var days=Math.floor(seconds/86400);seconds%=86400;
    var hours=Math.floor(seconds/3600);seconds%=3600;
    var minutes=Math.floor(seconds/60);var secs=seconds%60;
    var pad=function(n){return String(n).padStart(2,'0');};
    return days+'d '+pad(hours)+':'+pad(minutes)+':'+pad(secs);
  }
  function xpCountdown(){
    if(!xpUi.resetAt)return '--:--';
    var secs=Math.max(0,Math.round((xpUi.resetAt-Date.now())/1000));
    var h=Math.floor(secs/3600),m=Math.floor((secs%3600)/60);
    var s=secs%60;
    return (h<10?'0':'')+h+':'+(m<10?'0':'')+m+':'+(s<10?'0':'')+s;
  }
  function xpTick(){
    var host=xpHost();
    if(!host||host.closest('[hidden]')){return;}
    var node=host.querySelector('[data-xp-reset]');
    if(node)node.textContent=xpText('resets',{t:xpCountdown()});
    var storeNode=host.querySelector('[data-xp-store-reset]');
    if(storeNode)storeNode.textContent=xpStoreCountdown();
  }
  function xpStartTimer(){
    if(xpUi.timer)return;
    xpUi.timer=setInterval(function(){
      if(!xpHost()){clearInterval(xpUi.timer);xpUi.timer=0;return;}
      xpTick();
      if(xpUi.resetAt&&Date.now()>xpUi.resetAt+2000){xpUi.resetAt=0;if(window.BETVXP)window.BETVXP.sync();}
    },1000);
  }

  function xpGuestMarkup(){
    return '<div class="xp-card xp-empty"><span class="xp-empty-icon" aria-hidden="true">'+xpIcon('bonus',24)+'</span><h2>'+xpEscape(xpText('guestTitle'))+'</h2><p>'+xpEscape(xpText('guestText'))+'</p><button type="button" class="xp-tag-btn is-primary" data-xp-login>'+xpEscape(xpText('login'))+'</button></div>';
  }
  function xpMissionRowMarkup(m){
    var X=window.BETVXP;
    var done=!!m.done;
    var pct=Math.max(0,Math.min(100,Math.round((Number(m.progress)||0)/Math.max(1,Number(m.target)||1)*100)));
    var title=X?X.missionTitle(m.kind,m.target):m.kind;
    var side='<span class="xp-reward">+'+xpEscape(xpText('xpAmount',{n:xpNumber(m.xp)}))+'</span>';
    if(done)side+='<span class="xp-check" aria-hidden="true">'+xpIcon('check',16)+'</span>';
    else if(m.kind!=='store')side+='<button type="button" class="xp-go" data-xp-go="'+xpEscape(m.kind)+'">'+xpEscape(m.kind==='share'?xpText('share'):xpText('go'))+xpIcon('chevron',14)+'</button>';
    return '<li class="xp-mission'+(done?' is-done':'')+'" data-kind="'+xpEscape(m.kind)+'" data-mission="'+xpEscape(m.key)+'">'
      +'<span class="xp-mission-icon" role="img" aria-label="'+xpEscape(X&&X.text?X.text(done?'missionDone':'missionPending'):(done?'Mission completed':'Mission in progress'))+'">'+xpIcon(m.kind==='bonus'?'bonus':m.kind==='play_featured'?'play':m.kind,21)+'</span>'
      +'<span class="xp-mission-copy"><span class="xp-mission-title notranslate" translate="no">'+xpEscape(title)+'</span>'
      +'<span class="xp-mission-progress"><span class="xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="'+(Number(m.target)||1)+'" aria-valuenow="'+(Number(m.progress)||0)+'"><i style="width:'+pct+'%"></i></span><small>'+(Number(m.progress)||0)+'/'+(Number(m.target)||1)+'</small></span></span>'
      +'<span class="xp-mission-side">'+side+'</span></li>';
  }
  function xpTagCardMarkup(item,state){
    var X=window.BETVXP;
    var meta=X&&X.tagMeta(item.tag);
    if(!meta)return '';
    var xp=Number(state.xp)||0,days=Number(state.activeDays)||0;
    var needXp=Math.max(0,(Number(item.xp)||0)-xp),needDays=Math.max(0,(Number(item.days)||0)-days);
    var owned=!!item.owned,ready=!owned&&needXp===0&&needDays===0;
    var active=String(state.activeTag||'').toLowerCase()===item.tag;
    var xpPct=Math.min(100,Math.round(Math.min(xp,item.xp)/Math.max(1,item.xp)*100));
    var dayPct=Math.min(100,Math.round(Math.min(days,item.days)/Math.max(1,item.days)*100));
    var stateLabel=owned?xpText('owned'):ready?xpText('unlock'):xpText('locked');
    var stateIcon=owned?xpIcon('check',13):ready?xpIcon('bonus',13):xpIcon('lock',13);
    var need='';
    if(!owned&&!ready){
      var parts=[];
      if(needXp>0)parts.push(xpText('needXp',{n:xpNumber(needXp)}));
      if(needDays>0)parts.push(needDays===1?xpText('needDay'):xpText('needDays',{n:needDays}));
      need=parts.join(' · ');
    }
    var button;
    if(owned)button='<button type="button" class="xp-tag-btn'+(active?' is-active':'')+'" data-xp-equip="'+xpEscape(item.tag)+'"'+(xpUi.busyTag===item.tag?' disabled':'')+'>'+xpEscape(active?xpText('inUse'):xpText('use'))+'</button>';
    else if(ready)button='<button type="button" class="xp-tag-btn is-primary" data-xp-unlock="'+xpEscape(item.tag)+'"'+(xpUi.busyTag===item.tag?' disabled':'')+'>'+xpEscape(xpText('unlock'))+'</button>';
    else button='<button type="button" class="xp-tag-btn" disabled>'+xpEscape(xpText('locked'))+'</button>';
    return '<article class="xp-tag-card'+(owned?' is-owned':'')+(ready?' is-ready':'')+'" data-xp-tag-card="'+xpEscape(item.tag)+'">'
      +'<div class="xp-tag-top"><span class="community-award-tag profile-award-tag '+xpEscape(meta.className)+' xp-tag-chip notranslate" data-i18n-ignore translate="no">'+xpEscape(meta.label)+'</span><span class="xp-tag-state">'+stateIcon+xpEscape(stateLabel)+'</span></div>'
      +(owned?'':'<div class="xp-tag-reqs">'
        +'<div class="xp-req'+(needXp===0?' is-met':'')+'"><div class="xp-req-top"><span>'+xpEscape(xpText('xpReq',{a:xpNumber(Math.min(xp,item.xp)),b:xpNumber(item.xp)}))+'</span></div><span class="xp-bar"><i style="width:'+xpPct+'%"></i></span></div>'
        +'<div class="xp-req'+(needDays===0?' is-met':'')+'"><div class="xp-req-top"><span>'+xpEscape(xpText('daysReq',{a:Math.min(days,item.days),b:item.days}))+'</span></div><span class="xp-bar"><i style="width:'+dayPct+'%"></i></span></div>'
        +'</div><p class="xp-tag-need">'+xpEscape(need)+'</p>')
      +button+'</article>';
  }

  function renderXpHub(justUnlocked){
    var host=xpHost();if(!host)return;
    ensureXpStyle();
    var X=window.BETVXP;
    var user=currentUser();
    if(!X){host.innerHTML='<div class="xp-card xp-empty"><p>'+xpEscape(xpText('error'))+'</p></div>';return;}
    if(!user){host.innerHTML=xpGuestMarkup();return;}
    var state=X.state;
    if(!state){
      if(xpUi.loadError){host.innerHTML='<div class="xp-card xp-empty"><p>'+xpEscape(xpText('error'))+'</p><button type="button" class="xp-tag-btn" data-xp-retry>'+xpEscape(xpText('retry'))+'</button></div>';return;}
      host.innerHTML='<div class="xp-skeleton" role="status" aria-label="'+xpEscape(xpText('loading'))+'"></div><div class="xp-skeleton"></div>';
      return;
    }
    var level=Number(state.level)||1;
    var base=X.levelBase(level),next=X.levelNext(level);
    var pct=Math.max(0,Math.min(100,Math.round(((Number(state.xp)||0)-base)/Math.max(1,next-base)*100)));
    var streak=Number(state.streak)||0;
    var missions=Array.isArray(state.missions)?state.missions:[];
    var doneCount=Number(state.completed)||missions.filter(function(m){return m.done;}).length;
    var bonus=state.bonus||{};
    var cycle=xpStoreCycle();
    var tags=(Array.isArray(state.tags)?state.tags:[]).filter(function(item,index){return !!item.owned||(index>=cycle*4&&index<cycle*4+4);});
    var html='';
    html+='<section class="xp-card xp-summary" aria-label="XP">'
      +'<div class="xp-level-badge" aria-hidden="true" style="--xp-lv-a:'+xpLevelPalette(level)[0]+';--xp-lv-b:'+xpLevelPalette(level)[1]+'">'+xpEscape(xpText('level',{n:'\u0000'}).split('\u0000')[0].trim()||'Nv')+'<b>'+level+'</b></div>'
      +'<div class="xp-summary-copy"><strong>'+xpEscape(xpText('xpAmount',{n:xpNumber(state.xp)}))+'</strong>'
      +'<div class="xp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div>'
      +'<span>'+xpEscape(xpText('toNext',{n:xpNumber(Math.max(0,next-(Number(state.xp)||0))),m:level+1}))+'</span></div>'
      +'<div class="xp-chips">'
      +(streak>0?'<span class="xp-chip is-streak">'+xpIcon('flame',15)+xpEscape(streak===1?xpText('streakOne',{n:streak}):xpText('streakMany',{n:streak}))+'</span>':'')
      +'<span class="xp-chip">'+xpIcon('clock',15)+'<span data-xp-reset>'+xpEscape(xpText('resets',{t:xpCountdown()}))+'</span></span></div></section>';
    html+='<section class="xp-card xp-section" aria-label="'+xpEscape(xpText('missionsTitle'))+'">'
      +'<div class="xp-section-head"><div><h2>'+xpEscape(xpText('missionsTitle'))+'</h2><p>'+xpEscape(xpText('missionsSub'))+'</p></div><span class="xp-count">'+xpEscape(xpText('doneCount',{a:doneCount,b:missions.length||5}))+'</span></div>'
      +'<ul class="xp-missions">'+missions.map(xpMissionRowMarkup).join('')+'</ul>'
      +'<div class="xp-bonus'+(bonus.done?' is-done':'')+'"><span class="xp-mission-icon">'+xpIcon('bonus',21)+'</span><span><strong>'+xpEscape(xpText('bonusTitle'))+'</strong><span class="xp-sub">'+xpEscape(bonus.done?xpText('bonusDone'):xpText('bonusSub'))+'</span></span><span class="xp-reward">+'+xpEscape(xpText('xpAmount',{n:xpNumber(bonus.xp||55)}))+'</span></div>'
      +'<div class="xp-note" data-xp-note role="status"></div></section>';
    html+='<section class="xp-card xp-section" aria-label="'+xpEscape(xpText('storeTitle'))+'">'
      +'<div class="xp-section-head"><div><h2>'+xpEscape(xpText('storeTitle'))+'</h2><p>'+xpEscape(xpText('storeSub'))+'</p><p class="xp-store-countdown">'+xpEscape(xpText('storeNext'))+' <strong data-xp-store-reset>'+xpEscape(xpStoreCountdown())+'</strong></p></div></div>'
      +'<div class="xp-tags">'+tags.map(function(item){return xpTagCardMarkup(item,state);}).join('')+'</div></section>';
    host.innerHTML=html;
    if(justUnlocked){var card=host.querySelector('[data-xp-tag-card="'+justUnlocked+'"]');if(card)card.classList.add('is-just-unlocked');}
    if(xpUi.message)xpShowNote(xpUi.message,xpUi.messageTone);
    xpUi.resetAt=Date.now()+(Number(state.secondsToReset)||0)*1000;
    xpTick();xpStartTimer();
  }
  function xpShowNote(message,tone){
    xpUi.message=message;xpUi.messageTone=tone||'';
    var host=xpHost();var note=host&&host.querySelector('[data-xp-note]');if(!note)return;
    note.textContent=message;note.className='xp-note is-visible '+(tone==='error'?'is-error':'is-success');
    clearTimeout(xpUi.noteTimer);xpUi.noteTimer=setTimeout(function(){xpUi.message='';var n=xpHost()&&xpHost().querySelector('[data-xp-note]');if(n)n.className='xp-note';},4200);
  }

  async function xpShareProfile(){
    var user=currentUser();if(!user)return;
    var username=String((user.profile&&user.profile.username)||user.username||'').replace(/^@/,'').trim();
    if(!username){try{var prof=await window.beBackend.profiles.get(user.uid);username=String(prof&&prof.username||'').replace(/^@/,'').trim();}catch(_){}}
    if(!username)return;
    var path='/@'+encodeURIComponent(username);
    var url=new URL(window.BETVLocaleURL?window.BETVLocaleURL(path):path,location.origin).href;
    var shared=false,copied=false;
    try{
      if(navigator.share){await navigator.share({title:String(user.displayName||'Billie Eilish TV'),url:url});shared=true;}
      else if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(url);shared=true;copied=true;}
    }catch(error){if(error&&error.name==='AbortError')return;}
    if(!shared)return;
    if(copied)xpShowNote(xpText('copied'),'success');
    if(window.BETVXP)window.BETVXP.report('share');
  }

  function xpGoToMission(kind){
    var nav=page&&page.querySelector('.community-glass-tabs');
    function tab(name){var b=nav&&nav.querySelector('[data-community-tab="'+name+'"]');if(b)b.click();}
    if(kind==='community'||kind==='profile_like'||kind==='follow'){tab('community');return;}
    if(kind==='ranking'){tab('ranking');return;}
    if(kind==='share'){xpShareProfile();return;}
    if(kind==='play_featured'){
      var featuredPath='/entrevista/a-mesma-entrevista-no-decimo-ano';
      var featuredUrl=window.BETVLocaleURL?window.BETVLocaleURL(featuredPath):('/pt-br'+featuredPath);
      location.assign(featuredUrl);return;
    }
    // play, view, save, comment, comment_like: leva para o catálogo
    tab('home');
    try{closeCommunity(true,'home');}catch(_){}
    try{window.scrollTo({top:0,behavior:'smooth'});}catch(_){}
  }

  async function xpOnTagAction(kind,tag){
    var X=window.BETVXP;if(!X||xpUi.busyTag)return;
    xpUi.busyTag=tag;renderXpHub();
    var justUnlocked='';
    try{
      if(kind==='unlock'){
        await X.unlockTag(tag);
        justUnlocked=tag;
        xpUi.message=xpText('tagUnlocked');xpUi.messageTone='success';
        await X.sync();
      }else{
        var active=String((X.state&&X.state.activeTag)||'').toLowerCase()===tag;
        await X.setTag(active?'':tag);
        xpUi.message=active?xpText('tagRemoved'):xpText('tagEquipped');xpUi.messageTone='success';
      }
    }catch(error){
      var code=String(error&&(error.message||error.code)||'');
      xpUi.message=/tag_locked/.test(code)?xpText('tagLocked'):xpText('tagError');xpUi.messageTone='error';
      try{await X.sync();}catch(_){}
    }finally{
      xpUi.busyTag='';
      renderXpHub(justUnlocked);
    }
  }

  function xpBindHub(host){
    if(host.dataset.xpBound==='1')return;host.dataset.xpBound='1';
    host.addEventListener('click',function(event){
      var el=event.target.closest('[data-xp-login],[data-xp-retry],[data-xp-go],[data-xp-unlock],[data-xp-equip]');
      if(!el||!host.contains(el))return;
      if(el.hasAttribute('data-xp-login')){
        if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go('/login');
        else location.assign(window.BETVLocaleURL?window.BETVLocaleURL('/login'):'/login');
      }else if(el.hasAttribute('data-xp-retry')){xpUi.loadError=false;renderXpHub();if(window.BETVXP)window.BETVXP.sync().then(function(s){if(!s){xpUi.loadError=true;renderXpHub();}});}
      else if(el.hasAttribute('data-xp-go'))xpGoToMission(el.getAttribute('data-xp-go'));
      else if(el.hasAttribute('data-xp-unlock'))xpOnTagAction('unlock',el.getAttribute('data-xp-unlock'));
      else if(el.hasAttribute('data-xp-equip'))xpOnTagAction('equip',el.getAttribute('data-xp-equip'));
    });
  }

  function xpStoreTabOpened(){
    var X=window.BETVXP;if(!X)return;
    renderXpHub();
    if(currentUser()){
      X.report('store');
      X.sync().then(function(s){if(!s&&!X.state){xpUi.loadError=true;renderXpHub();}else{xpUi.loadError=false;}});
    }
  }

  /* ---- Ranking de XP (mesmo visual do ranking de perfis em destaque) ---- */
  function xpRankRowNode(item,own){
    var row=document.createElement(own?'div':'button');
    if(!own)row.type='button';
    row.className=(own?'community-ranking-own-row':'community-ranking-row')+' xp-rank-row'+rankToneClass(item)+(own?' is-own':'')+(!own&&isCurrentProfilePerson(item)?' is-current-user':'');
    var pos=document.createElement('span');pos.className='community-rank-number';
    pos.textContent='#'+String(item.position||'—');row.appendChild(pos);
    row.appendChild(createRankAvatar(item.avatarUrl,item.displayName,item.avatarBorderColor||item.avatar_border_color,item.username));
    var copy=document.createElement('span');copy.className='community-rank-copy';
    var nameLine=document.createElement('span');nameLine.className='community-rank-name-line';
    var name=document.createElement('strong');name.textContent=String(item.displayName||item.username||'Usuário');
    nameLine.appendChild(name);
    var tagMarkup=communityTagMarkup(item&&item.communityTag);
    if(tagMarkup){var tag=document.createElement('span');tag.className='community-rank-tag';tag.innerHTML=tagMarkup;nameLine.appendChild(tag);}
    copy.appendChild(nameLine);
    var handle=document.createElement('span');handle.className='community-rank-handle';
    handle.textContent='@'+String(item.username||'usuario').replace(/^@/,'');copy.appendChild(handle);
    row.appendChild(copy);
    var value=document.createElement('span');value.className='community-rank-value xp-rank-value';
    var xp=document.createElement('strong');xp.className='xp-rank-xp';
    xp.textContent=xpText('xpAmount',{n:xpNumber(item.xp)});
    var level=document.createElement('small');level.className='xp-rank-level';
    level.textContent=xpText('levelShort',{n:item.level||1});
    value.appendChild(xp);value.appendChild(level);row.appendChild(value);
    if(!own&&item.username){
      row.addEventListener('click',function(){
        closeCommunity(false);
        var route='/@'+encodeURIComponent(String(item.username).replace(/^@/,''));
        if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go(route);else location.assign(route);
      });
    }
    applyRankBanner(row,item);
    return row;
  }
  function renderXpRanking(data){
    var host=document.getElementById('communityXpRanking');
    var own=document.getElementById('communityXpOwn');
    if(!host)return;
    host.innerHTML='';
    var rows=data&&Array.isArray(data.ranking)?data.ranking:[];
    if(!rows.length){var empty=document.createElement('div');empty.className='community-ranking-empty';empty.textContent=xpText('rankEmpty');host.appendChild(empty);}
    else {rows.forEach(function(item){host.appendChild(xpRankRowNode(item,false));});hydrateRankingAvatarRings(host);}
    if(!own)return;
    own.innerHTML='';
    var user=currentUser();
    var me=data&&data.me;
    var listed=!!(me&&rows.some(function(r){return sameRankingUser(r,me);}));
    if(!user||listed){own.hidden=true;return;}
    own.hidden=false;
    if(data&&data.visible===false){own.className='community-ranking-own is-message';own.textContent=xpText('rankHidden');return;}
    if(!me||!me.position){own.className='community-ranking-own is-message';own.textContent=xpText('rankNone');return;}
    own.className='community-ranking-own';
    own.appendChild(xpRankRowNode(me,true));
  }
  async function refreshXpRanking(){
    var X=window.BETVXP;if(!X)return;
    var token=++xpUi.rankingToken;
    try{
      var data=await X.ranking(50);
      if(token!==xpUi.rankingToken)return;
      xpUi.rankingData=data||{ranking:[],me:null,visible:true};
      renderXpRanking(xpUi.rankingData);
      renderXpStat();
    }catch(_){
      if(token!==xpUi.rankingToken)return;
      renderXpRanking({ranking:[],me:null,visible:true});
    }
  }
  function renderXpStat(){
    var node=document.getElementById('communityXpStat');if(!node)return;
    var X=window.BETVXP;var state=X&&X.state;
    var strong=node.querySelector('strong');var levelChip=node.querySelector('.community-xp-stat-level');
    var position=node.querySelector('.community-xp-stat-position');
    if(!currentUser()||!state){
      if(strong)strong.textContent=currentUser()?'…':xpText('guestXp');
      if(levelChip)levelChip.textContent=xpText('levelShort',{n:1});
      if(position)position.textContent='#—';
      return;
    }
    var level=Number(state.level)||1;
    if(strong)strong.textContent=xpText('xpAmount',{n:xpNumber(state.xp)});
    if(levelChip)levelChip.textContent=xpText('levelShort',{n:level});
    var me=xpUi.rankingData&&xpUi.rankingData.me;
    if(position)position.textContent=me&&Number(me.position)>0?'#'+String(me.position):'#—';
  }
  function xpRankingVisible(){
    var panel=page&&page.querySelector('[data-community-panel="ranking"]');
    return !!(panel&&!panel.hidden&&document.body.classList.contains('community-page-active'));
  }
  function xpStoreVisible(){
    var panel=page&&page.querySelector('[data-community-panel="store"]');
    return !!(panel&&!panel.hidden&&document.body.classList.contains('community-page-active'));
  }
  var xpRankingDebounce=0;
  window.addEventListener('betv:xp',function(){
    renderXpStat();
    if(xpStoreVisible()){xpUi.loadError=false;renderXpHub();}
    else if(xpHost()&&!xpHost().querySelector('.xp-summary')&&window.BETVXP&&window.BETVXP.state)renderXpHub();
    if(xpRankingVisible()){clearTimeout(xpRankingDebounce);xpRankingDebounce=setTimeout(refreshXpRanking,900);}
  });
  window.addEventListener('be:profile-refreshed',function(){if(xpStoreVisible())renderXpHub();});


  function setupCommunityGlassTabs(){
    if(!page)return;
    var existingNav=page.querySelector('.community-glass-tabs');
    if(existingNav){
      if(!existingNav.querySelector('[data-community-tab="listening"]')){
        var listeningButton=document.createElement('button');
        listeningButton.type='button';listeningButton.className='community-glass-tab';
        listeningButton.dataset.communityTab='listening';listeningButton.setAttribute('aria-label','Listening Party');
        listeningButton.title='Listening Party';listeningButton.setAttribute('aria-selected','false');
        listeningButton.innerHTML='<span class="community-glass-tab-icon" aria-hidden="true"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4.05 13.15v-1.1a7.95 7.95 0 0 1 15.9 0v1.1" fill="none" stroke="currentColor" stroke-width="2.55" stroke-linecap="round"/><path d="M3.25 12.1c-1.05.38-1.58 1.5-1.25 2.58l1.55 5.05c.34 1.12 1.52 1.75 2.64 1.41l2.18-.67-2.58-8.95-2.54.58Z" fill="currentColor"/><path d="M20.75 12.1c1.05.38 1.58 1.5 1.25 2.58l-1.55 5.05c-.34 1.12-1.52 1.2-2.64 1.41l-2.18-.67 2.58-8.95 2.54.58Z" fill="currentColor"/><path d="m5.45 11.8 2.7 8.95M18.55 11.8l-2.7 8.95" fill="none" stroke="#080808" stroke-opacity=".72" stroke-width=".75" stroke-linecap="round"/></svg></span><span class="community-glass-tab-label">Listening Party</span>';
        var firstTab=existingNav.querySelector('[data-community-tab]');
        if(firstTab)firstTab.insertAdjacentElement('afterend',listeningButton);else existingNav.appendChild(listeningButton);
      }
      if(!page.querySelector('[data-community-panel="listening"]')){
        var listeningPanel=document.createElement('div');
        listeningPanel.className='community-tab-panel community-tab-panel-listening';
        listeningPanel.dataset.communityPanel='listening';listeningPanel.hidden=true;
        existingNav.insertAdjacentElement('afterend',listeningPanel);
      }
      if(existingNav.dataset.listeningBound!=='true'){
        existingNav.dataset.listeningBound='true';
        existingNav.addEventListener('click',function(event){
          var button=event.target.closest('[data-community-tab]');
          if(!button||!existingNav.contains(button))return;
          var selected=button.dataset.communityTab;
          existingNav.querySelectorAll('[data-community-tab]').forEach(function(item){
            var active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-selected',active?'true':'false');
          });
          page.querySelectorAll('[data-community-panel]').forEach(function(panel){panel.hidden=panel.dataset.communityPanel!==selected;});
          if(selected==='community'){scheduleSimilarFans();if(window.BETVXP)window.BETVXP.report('community');}
          if(selected==='ranking'){refreshCommunity(false);if(window.BETVXP){window.BETVXP.report('ranking');window.BETVXP.sync();}refreshXpRanking();renderXpStat();}
          if(selected==='store')xpStoreTabOpened();
          if(selected==='listening')activateListeningParty();
        });
      }
      return;
    }
    var instagram=page.querySelector('#communityInstagramSection');
    var shell=page.querySelector('.community-content-shell');
    if(!instagram||!shell)return;
    var nav=document.createElement('nav');
    nav.className='community-glass-tabs';
    nav.setAttribute('aria-label',communityTabsText('aria'));
    var tabIcons={
      home:'<svg viewBox="0 0 327 790" fill="currentColor" aria-hidden="true"><path d="M286,66 L271,65 L255,69 L235,79 L195,95 L189,99 L170,106 L163,110 L129,124 L127,126 L108,133 L99,138 L57,156 L35,171 L21,185 L10,201 L8,208 L5,212 L2,223 L2,230 L0,236 L0,435 L4,447 L10,455 L19,462 L26,465 L34,465 L35,466 L42,465 L53,460 L59,455 L64,448 L71,432 L73,424 L73,274 L75,272 L79,272 L83,276 L83,696 L82,697 L83,724 L82,725 L82,750 L85,762 L92,774 L107,786 L116,789 L135,788 L149,780 L156,772 L162,757 L162,750 L163,749 L163,686 L164,685 L164,672 L163,671 L164,651 L163,649 L164,648 L164,572 L165,571 L165,439 L166,438 L166,405 L168,403 L171,405 L171,678 L173,686 L179,698 L192,710 L205,715 L218,715 L226,713 L235,708 L244,699 L248,692 L251,682 L251,315 L252,314 L251,185 L254,183 L259,185 L259,364 L263,374 L275,386 L285,390 L299,390 L310,385 L317,379 L322,371 L325,362 L326,109 L322,97 L313,84 L300,73 L294,69 Z M94,0 L78,5 L62,17 L58,23 L56,24 L47,43 L45,52 L45,67 L49,82 L55,93 L72,110 L81,115 L90,118 L101,119 L102,120 L112,120 L125,117 L138,111 L153,98 L162,82 L165,71 L165,49 L162,38 L158,30 L151,20 L141,11 L131,5 L115,0 Z"/></svg>',
      community:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 19v-1.2A4.8 4.8 0 0 1 8.3 13h1.4a4.8 4.8 0 0 1 4.8 4.8V19"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4V19"/></svg>',
      ranking:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11h4v9M10 20V5h4v15M16 20v-7h4v7"/><path d="M3 20.5h18"/></svg>',
      store:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.4 6.3 1.6 1.6 3.1-3.5"/><path d="m3.4 12.3 1.6 1.6 3.1-3.5"/><circle cx="5.7" cy="18.4" r="2"/><path d="M12 6.4h8.6"/><path d="M12 12.4h8.6"/><path d="M12 18.4h8.6"/></svg>''
    };
    function tabButton(key,active){
      var label=communityTabsText(key==='home'?'fans':key);
      return '<button type="button" class="community-glass-tab'+(active?' is-active':'')+'" data-community-tab="'+key+'" aria-label="'+label+'" title="'+label+'" aria-selected="'+(active?'true':'false')+'"><span class="community-glass-tab-icon" aria-hidden="true">'+tabIcons[key]+'</span><span class="community-glass-tab-label">'+label+'</span></button>';
    }
    nav.innerHTML=tabButton('home',true)+'<button type="button" class="community-glass-tab" data-community-tab="listening" aria-label="Listening Party" title="Listening Party" aria-selected="false"><span class="community-glass-tab-icon" aria-hidden="true"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4.05 13.15v-1.1a7.95 7.95 0 0 1 15.9 0v1.1" fill="none" stroke="currentColor" stroke-width="2.55" stroke-linecap="round"/><path d="M3.25 12.1c-1.05.38-1.58 1.5-1.25 2.58l1.55 5.05c.34 1.12 1.52 1.75 2.64 1.41l2.18-.67-2.58-8.95-2.54.58Z" fill="currentColor"/><path d="M20.75 12.1c1.05.38 1.58 1.5 1.25 2.58l-1.55 5.05c-.34 1.12-1.52 1.2-2.64 1.41l-2.18-.67 2.58-8.95 2.54.58Z" fill="currentColor"/><path d="m5.45 11.8 2.7 8.95M18.55 11.8l-2.7 8.95" fill="none" stroke="#080808" stroke-opacity=".72" stroke-width=".75" stroke-linecap="round"/></svg></span><span class="community-glass-tab-label">Listening Party</span></button>'+tabButton('community',false)+tabButton('ranking',false)+tabButton('store',false);
    if(!document.getElementById('communityRankingWidgetLayout')){
      var rankingStyle=document.createElement('style');
      rankingStyle.id='communityRankingWidgetLayout';
      rankingStyle.textContent='.community-ranking-stats{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:stretch;margin:0 0 24px}.community-ranking-stats>.community-ranking-stat{min-width:0;box-sizing:border-box}.community-ranking-stat-label{display:block}.community-ranking-stat #communityOwnProfile{display:block;width:100%;min-width:0;box-sizing:border-box;margin-top:12px}.community-ranking-stat #communityOwnProfile:not(.is-message){padding:12px;border:1px solid rgba(255,255,255,.10);border-radius:18px;background:rgba(255,255,255,.035)}.community-ranking-stat #communityOwnProfile:before,.community-ranking-stat #communityOwnProfile:after{display:none!important;content:none!important}.community-ranking-stat .community-ranking-own-row{display:grid;grid-template-columns:34px 42px minmax(0,1fr);grid-template-rows:auto auto;align-items:center;gap:5px 8px;width:100%;min-width:0;box-sizing:border-box}.community-ranking-stat .community-ranking-own-row .community-rank-number{grid-column:1;grid-row:1 / span 2;justify-self:center}.community-ranking-stat .community-ranking-own-row .community-rank-avatar{grid-column:2;grid-row:1 / span 2;width:42px;height:42px;flex:none}.community-ranking-stat .community-ranking-own-row .community-rank-copy{grid-column:3;grid-row:1;min-width:0}.community-ranking-stat .community-ranking-own-row .community-rank-name-line{display:flex;flex-wrap:wrap;gap:5px;min-width:0}.community-ranking-stat .community-ranking-own-row .community-rank-name-line strong{overflow-wrap:anywhere}.community-ranking-stat .community-ranking-own-row .community-rank-value{grid-column:3;grid-row:2;justify-self:start;font-size:12px}.community-ranking-stat .community-ranking-own-row .community-rank-tag{max-width:100%}@media(max-width:700px){.community-ranking-stats{gap:10px;margin-bottom:20px}.community-ranking-stat{padding:16px!important}.community-ranking-stat #communityOwnProfile{margin-top:10px;padding:10px!important}.community-ranking-stat .community-ranking-own-row{grid-template-columns:30px 36px minmax(0,1fr);gap:4px 6px}.community-ranking-stat .community-ranking-own-row .community-rank-avatar{width:36px;height:36px}.community-ranking-stat .community-ranking-own-row .community-rank-value{font-size:11px}.community-ranking-stat #communityOwnProfile.has-profile-banner{position:relative;overflow:hidden;background-image:linear-gradient(180deg,rgba(8,9,12,.50),rgba(8,9,12,.88)),var(--community-own-banner);background-size:cover;background-position:center;border-color:rgba(255,255,255,.18);min-height:118px;display:flex;align-items:center;justify-content:center}.community-ranking-stat .community-ranking-own-row{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:7px;min-height:96px;padding:8px 4px}.community-ranking-stat .community-ranking-own-row .community-rank-copy{order:1;display:flex;flex-direction:column;align-items:center;min-width:0;max-width:100%;gap:1px}.community-ranking-stat .community-ranking-own-row .community-rank-avatar{order:0;width:30px;height:30px}.community-ranking-stat .community-ranking-own-row .community-rank-name-line{justify-content:center}.community-ranking-stat .community-ranking-own-row .community-rank-name-line strong{font-size:11px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.community-ranking-own-handle{display:block;font-size:9px;line-height:1.1;color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.community-ranking-stat .community-ranking-own-row .community-rank-number{order:2;font-size:19px;font-weight:850;color:#fff;text-shadow:0 2px 8px rgba(0,0,0,.8)}.community-ranking-stat .community-ranking-own-row .community-rank-value{display:none}}';
      document.head.appendChild(rankingStyle);
    }
    if(!document.getElementById('communityInstagramSixPosts')){
      var instagramSixStyle=document.createElement('style');instagramSixStyle.id='communityInstagramSixPosts';
      instagramSixStyle.textContent='@media(min-width:761px){.community-instagram-rail{gap:12px}.community-instagram-post{flex:0 0 calc((100% - 60px)/6);width:calc((100% - 60px)/6);min-width:0}.community-instagram-post-cover{width:100%;height:auto;aspect-ratio:9/16;object-fit:cover}}';
      document.head.appendChild(instagramSixStyle);
    }
    if(!document.getElementById('communityGlassTabMobileIcons')){
      var iconStyle=document.createElement('style');
      iconStyle.id='communityGlassTabMobileIcons';
      iconStyle.textContent='.community-glass-tab-icon{display:inline-flex;align-items:center;justify-content:center;flex:none}.community-glass-tab-icon svg{display:block;width:21px;height:21px}.community-glass-tab-label{display:none}@media(max-width:700px){.community-glass-tabs .community-glass-tab{min-width:0;display:flex;align-items:center;justify-content:center;gap:0;padding:10px 0}.community-glass-tab-label{display:none}.community-glass-tab-icon{display:inline-flex}.community-glass-tab-icon svg{width:22px;height:22px}.community-glass-tabs .community-glass-tab[data-community-tab=\"home\"] .community-glass-tab-icon svg{width:9px;height:22px;flex:none}}';
      document.head.appendChild(iconStyle);
    }
    instagram.insertAdjacentElement('afterend',nav);
    var panels={};
    ['home','listening','community','ranking','store'].forEach(function(key){
      var panel=document.createElement('div');
      panel.className='community-tab-panel community-tab-panel-'+key;
      panel.dataset.communityPanel=key;
      panel.hidden=key!=='home';
      nav.insertAdjacentElement('afterend',panel);
      panels[key]=panel;
    });
    function move(selector,target){
      var node=page.querySelector(selector);
      if(node)panels[target].appendChild(node);
      return node;
    }
    var continueSection=move('#communityContinueSection','home');
    if(continueSection){var continueTitle=continueSection.querySelector('h2');if(continueTitle)continueTitle.textContent=communityTabsText('continue');}
    var favorites=page.querySelector('#communityFavoritesContent');
    if(favorites){var favoritesSection=favorites.closest('.community-section');panels.home.appendChild(favoritesSection);var favoritesTitle=favoritesSection&&favoritesSection.querySelector('h2');if(favoritesTitle)favoritesTitle.textContent=communityTabsText('favorites');}
    move('#communityPopularAlbumsSection','home');
    move('#communitySimilarSection','community');
    move('#communityShareSection','community');
    var supporters=page.querySelector('.community-supporters-cta-wrap');
    if(supporters){panels.community.appendChild(supporters);setupCommunitySupporterMarquee(supporters);}
    var ranking=page.querySelector('#communityProfileRanking');
    var rankingSection=ranking&&ranking.closest('.community-section');
    if(rankingSection){
      panels.ranking.appendChild(rankingSection);
      var stats=document.createElement('div');
      stats.className='community-ranking-stats';
      stats.innerHTML='<div class="community-ranking-stat"><span class="community-ranking-stat-label">'+communityTabsText('rankingPosition')+'</span></div><div class="community-ranking-stat community-xp-stat" id="communityXpStat"><span class="community-ranking-stat-label">'+xpText('yourXp')+'</span><div class="community-xp-stat-value"><span class="community-xp-stat-level">Nv. 1</span><strong class="is-xp">…</strong><span class="community-xp-stat-position">#—</span></div></div>';
      rankingSection.insertBefore(stats,rankingSection.querySelector('.community-featured-head')||rankingSection.firstChild);
      var ownPosition=page.querySelector('#communityOwnProfile');
      var positionCard=stats.querySelector('.community-ranking-stat');
      if(ownPosition&&positionCard){
        positionCard.appendChild(ownPosition);
        ownPosition.hidden=false;
      }
      var switchNav=document.createElement('div');
      switchNav.className='community-ranking-switch';
      switchNav.setAttribute('role','tablist');
      switchNav.setAttribute('aria-label',xpText('rankTitle'));
      switchNav.innerHTML='<button type="button" class="community-ranking-switch-btn is-active" role="tab" aria-selected="true" data-ranking-view="xp">Ranking de XP</button><button type="button" class="community-ranking-switch-btn" role="tab" aria-selected="false" data-ranking-view="profiles">Perfis em destaque</button>';
      stats.insertAdjacentElement('afterend',switchNav);
      var rankingContent=document.createElement('div');
      rankingContent.className='community-ranking-switch-content';
      switchNav.insertAdjacentElement('afterend',rankingContent);
      var featuredHead=rankingSection.querySelector('.community-featured-head');
      var featuredWrap=rankingSection.querySelector('.community-ranking-wrap');
      var featuredPanel=document.createElement('div');
      featuredPanel.className='community-ranking-view community-ranking-view-profiles';
      featuredPanel.dataset.rankingPanel='profiles';
      featuredPanel.hidden=true;
      if(featuredHead)featuredPanel.appendChild(featuredHead);
      if(featuredWrap)featuredPanel.appendChild(featuredWrap);
      rankingContent.appendChild(featuredPanel);
      var xpRankSection=document.createElement('section');
      xpRankSection.className='community-section community-xp-ranking community-ranking-view community-ranking-view-xp';
      xpRankSection.id='communityXpRankingSection';
      xpRankSection.dataset.rankingPanel='xp';
      xpRankSection.innerHTML='<div class="community-section-head community-featured-head"><div class="community-section-title"><h2>'+xpText('rankTitle')+'</h2><p class="community-section-subtitle">'+xpText('rankSub')+'</p></div><details class="community-rules-details"><summary class="community-rules-button">'+xpText('rulesTitle')+'</summary><div class="community-rules-panel" id="communityXpRules"><p>'+xpText('rulesIntro')+'</p><p>'+xpText('rulesMissions')+'</p><p>'+xpText('rulesBonus')+'</p><p>'+xpText('rulesLevels')+'</p><p>'+xpText('rulesRanking')+'</p><p>'+xpText('rulesVisibility')+'</p></div></details></div><div class="community-ranking-wrap"><div class="community-ranking-card" id="communityXpRanking"></div><div class="community-ranking-own" id="communityXpOwn" hidden></div></div>';
      rankingContent.appendChild(xpRankSection);
      switchNav.addEventListener('click',function(event){
        var button=event.target.closest('[data-ranking-view]');
        if(!button)return;
        var selected=button.dataset.rankingView;
        switchNav.querySelectorAll('[data-ranking-view]').forEach(function(item){
          var active=item===button;
          item.classList.toggle('is-active',active);
          item.setAttribute('aria-selected',active?'true':'false');
        });
        rankingContent.querySelectorAll('[data-ranking-panel]').forEach(function(panel){
          panel.hidden=panel.dataset.rankingPanel!==selected;
        });
        if(selected==='xp')refreshXpRanking();
        else refreshCommunity(false);
      });
      ensureXpStyle();renderXpStat();refreshXpRanking();
      if(!document.getElementById('communityRankingSwitchStyle')){
        var switchStyle=document.createElement('style');
        switchStyle.id='communityRankingSwitchStyle';
        switchStyle.textContent='.community-ranking-switch{display:flex;align-items:center;justify-content:center;gap:5px;width:max-content;max-width:100%;margin:0 auto 18px;padding:4px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:rgba(255,255,255,.045);-webkit-backdrop-filter:blur(18px) saturate(1.35);backdrop-filter:blur(18px) saturate(1.35)}.community-ranking-switch-btn{appearance:none;border:0;border-radius:10px;padding:9px 14px;background:transparent;color:rgba(255,255,255,.62);font-family:inherit;font-size:12px;font-weight:650;line-height:1.2;cursor:pointer;transition:background .18s ease,color .18s ease,box-shadow .18s ease}.community-ranking-switch-btn.is-active{background:rgba(255,255,255,.13);color:#fff;box-shadow:inset 0 1px rgba(255,255,255,.12),0 2px 8px rgba(0,0,0,.14)}.community-ranking-view[hidden]{display:none!important}.community-ranking-switch-content>.community-ranking-view{min-width:0}@media(max-width:600px){.community-ranking-switch{display:grid;grid-template-columns:1fr 1fr;width:100%;gap:3px;margin-bottom:15px}.community-ranking-switch-btn{padding:10px 8px;font-size:11px;white-space:nowrap}}@media(prefers-reduced-motion:reduce){.community-ranking-switch-btn{transition:none}}';
        document.head.appendChild(switchStyle);
      }
    }
    var xpHubHost=document.createElement('div');
    xpHubHost.className='xp-hub';
    xpHubHost.id='communityXpHub';
    panels.store.appendChild(xpHubHost);
    ensureXpStyle();xpBindHub(xpHubHost);renderXpHub();
    var ong=page.querySelector('#communityOngSpotlight');
    if(ong)panels.community.appendChild(ong);
    nav.addEventListener('click',function(event){
      var button=event.target.closest('[data-community-tab]');
      if(!button)return;
      var selected=button.dataset.communityTab;
      nav.querySelectorAll('[data-community-tab]').forEach(function(item){
        var active=item===button;
        item.classList.toggle('is-active',active);
        item.setAttribute('aria-selected',active?'true':'false');
      });
      page.querySelectorAll('[data-community-panel]').forEach(function(panel){panel.hidden=panel.dataset.communityPanel!==selected;});
      if(selected==='community'){scheduleSimilarFans();if(window.BETVXP)window.BETVXP.report('community');}
      if(selected==='ranking'){refreshCommunity(false);if(window.BETVXP){window.BETVXP.report('ranking');window.BETVXP.sync();}refreshXpRanking();renderXpStat();}
      if(selected==='store')xpStoreTabOpened();
    });
  }

  function createPage(){
    if(document.getElementById('communityPage')){page=document.getElementById('communityPage');setupCommunityGlassTabs();return page;}
    var main=document.querySelector('body > main');
    if(!main)return null;
    page=document.createElement('section');
    page.id='communityPage';
    page.className='community-page';
    page.hidden=true;
    page.setAttribute('aria-label',t('Comunidade dos Avocados'));
    page.innerHTML=''
      +'<div class="community-page-inner">'
      +  '<section class="community-hero-banner" aria-label="'+t('Banner da comunidade')+'" hidden><div class="community-hero-banner-frame"><img alt="'+t('Banner da comunidade')+'" loading="eager" decoding="async" fetchpriority="high"><div class="community-hero-banner-overlay" aria-hidden="true"></div></div></section>'
      +  '<div class="community-content-shell">'
      +    '<header class="community-page-heading"><h1>'+t('Comunidade dos Avocados')+'</h1><p>'+t('Descubra o que os fãs estão assistindo, salvando e curtindo dentro do Billie Eilish TV.')+'</p></header>'
      +    '<section class="community-instagram-section" id="communityInstagramSection" aria-labelledby="communityInstagramTitle">'
      +      '<div class="community-instagram-card">'
      +        '<span class="community-instagram-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".9" fill="currentColor" stroke="none"/></svg></span>'
      +        '<div class="community-instagram-content"><h2 id="communityInstagramTitle">'+similarCopy('instagramTitle')+'</h2><p class="notranslate" translate="no">@billieilishtv_</p></div>'
      +        '<a class="community-instagram-follow" href="https://www.instagram.com/billieilishtv_/" target="_blank" rel="noopener noreferrer" aria-label="'+t('Seguir no Instagram')+' @billieilishtv_"><span>'+t('Seguir')+'</span></a>'
      +      '</div>'
      +      '<div class="video-rail-shell community-instagram-rail-shell">'
      +        '<button class="video-rail-arrow prev" type="button" aria-label="'+t('Ver posts anteriores')+'" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>'
      +        '<div id="communityLatestReel" class="community-instagram-rail" tabindex="0" role="region" aria-label="'+t('Posts recentes do Instagram')+'"></div>'
      +        '<button class="video-rail-arrow next" type="button" aria-label="'+t('Ver mais posts')+'" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>'
      +      '</div>'
      +    '</section>'
      +    '<section class="community-section" id="communityContinueSection"><div class="community-section-head"><h2>'+t('Continue assistindo')+'</h2></div><div id="communityContinueContent"></div></section>'
      +    '<section class="community-section"><div class="community-section-head"><h2>'+t('Favoritos dos fãs')+'</h2></div><div id="communityFavoritesContent"></div></section>'

      +    '<section class="community-section" id="communitySimilarSection" aria-labelledby="communitySimilarTitle"><div class="community-section-head community-featured-head"><div class="community-section-title"><h2 id="communitySimilarTitle">'+similarCopy('title')+'</h2><p class="community-section-subtitle">'+similarCopy('subtitle')+'</p></div></div><div id="communitySimilarContent" class="community-similar-list" role="status" aria-live="polite"></div></section>'
      +    '<section class="community-instagram-section community-share-section" id="communityShareSection" aria-labelledby="communityShareTitle">'
      +      '<div class="community-instagram-card community-share-card">'
      +        '<span class="community-instagram-icon community-share-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 14.8 7l4.4.5-1.8 4 1.1 4.5L12 20l-6.5-4 1.1-4.5-1.8-4L9.2 7 12 3.5Z"/><path d="m9.5 12 1.7 1.8 3.4-3.6"/></svg></span>'
      +        '<div class="community-instagram-content community-share-content"><h2 id="communityShareTitle" class="notranslate" data-i18n-ignore translate="no"></h2><span id="communityShareTag" class="community-award-tag is-billie-fan community-share-tag notranslate" data-i18n-ignore translate="no">Fã da Billie</span><p id="communityShareStatus" class="community-share-status notranslate" role="status" aria-live="polite" data-i18n-ignore translate="no" hidden></p></div>'
      +        '<button class="community-instagram-follow community-share-action notranslate" id="communityShareAction" data-i18n-ignore translate="no" type="button"></button>'
      +      '</div>'
      +    '</section>'
       +    '<section class="community-section"><div class="community-section-head community-featured-head"><div class="community-section-title"><h2>'+t('Perfis em destaque')+'</h2><p class="community-section-subtitle">'+t('Compartilhe seu perfil para receber curtidas e aparecer no ranking.')+'</p></div><details class="community-rules-details"><summary class="community-rules-button">'+t('Regras')+'</summary><div class="community-rules-panel" id="communityProfileRules"><p>'+t('Este ranking mostra os perfis que mais receberam curtidas da comunidade. Compartilhe seu perfil com outros usuários para que eles conheçam sua página e possam curti-la.')+'</p><p>'+t('No final de cada mês, o 1º, 2º e 3º lugar ganham uma tag especial no perfil:')+'</p><div class="community-rules-tags"><div class="community-rules-tag-row"><span class="community-rules-place">'+t('1° lugar')+'</span><span class="community-award-tag is-avocado notranslate" data-i18n-ignore translate="no">Avocado</span></div><div class="community-rules-tag-row"><span class="community-rules-place">'+t('2° lugar')+'</span><span class="community-award-tag is-eyelash notranslate" data-i18n-ignore translate="no">Eyelash</span></div><div class="community-rules-tag-row"><span class="community-rules-place">'+t('3° lugar')+'</span><span class="community-award-tag is-blohsh notranslate" data-i18n-ignore translate="no">Blohsh</span></div></div></div></details></div><div class="community-ranking-wrap"><div class="community-ranking-card" id="communityProfileRanking"></div><div class="community-ranking-own" id="communityOwnProfile" hidden></div></div></section>'
      +    '<section class="community-section community-popular-albums-section" id="communityPopularAlbumsSection" aria-labelledby="communityPopularAlbumsTitle"><div class="community-section-head"><h2 id="communityPopularAlbumsTitle">'+albumCopy('title')+'</h2></div><div id="communityPopularAlbumsContent" aria-live="polite"></div></section>'
      +    '<div class="community-supporters-cta-wrap"><button class="community-supporters-cta" id="communitySupportersButton" type="button">'+t('Ver fãs que apoiam o site')+'</button></div>'
      +    '<section class="community-ong-spotlight" id="communityOngSpotlight" hidden aria-label="'+t('Apoie uma ONG')+'"><div class="community-ong-spotlight-frame"><img id="communityOngSpotlightImage" alt="'+t('Apoie uma ONG')+'" loading="lazy" decoding="async" fetchpriority="low"><div class="community-ong-spotlight-overlay" aria-hidden="true"></div><a class="community-ong-spotlight-button" href="/ong" data-open-donate="true">'+t('Apoie uma ONG')+'</a></div></section>'
      +  '</div>'
      +'</div>';
    main.appendChild(page);
         setupCommunityGlassTabs();
var similarRail=page.querySelector('#communitySimilarContent');
    if(similarRail){
      var similarShell=document.createElement('div');
      similarRail.parentNode.insertBefore(similarShell,similarRail);
      similarShell.appendChild(similarRail);
      setupCommunityCarousel(similarRail,similarShell);
    }
    renderSharePromotion();
    page.querySelector('#communityShareAction').addEventListener('click',shareFromCommunity);
    var shareAction=page.querySelector('#communityShareAction');
    shareAction.addEventListener('pointerenter',function(){var user=currentUser();if(user)loadShareProfile(user);},{passive:true});
    shareAction.addEventListener('focus',function(){var user=currentUser();if(user)loadShareProfile(user);});
    bindBoafListenLinks(page);
    page.querySelector('#communitySupportersButton').addEventListener('click',function(){closeCommunity(false);location.assign((window.BETVLocaleURL?window.BETVLocaleURL('/fãs'):'/fãs'));});
    var ongButton=page.querySelector('.community-ong-spotlight-button');if(ongButton)ongButton.addEventListener('click',function(){closeCommunity(false);});
    var rulesDetails=page.querySelector('.community-rules-details');
    var rulesButton=page.querySelector('.community-rules-button');
    if(rulesDetails&&rulesButton)rulesButton.addEventListener('click',function(event){
      event.preventDefault();
      event.stopPropagation();
      rulesDetails.open=!rulesDetails.open;
      document.body.classList.add('community-page-active');
      page.hidden=false;
      setHomeTab('community');
    });
    page.addEventListener('click',function(event){
      var interactive=event.target&&event.target.closest?event.target.closest('a,button,summary,input,select,textarea,[role="button"],.video-card,.community-ranking-row'):null;
      if(interactive)return;
      event.preventDefault();
      event.stopPropagation();
      document.body.classList.add('community-page-active');
      page.hidden=false;
      setHomeTab('community');
    });
    loadCommunityOngBanner();
    applyI18n(page);
    return page;
  }

  function setCommunityNavActive(active){
    var communityButton=document.querySelector('[data-community-tab]');
    if(communityButton){communityButton.classList.toggle('active',Boolean(active));if(active){communityButton.setAttribute('aria-current','page');communityButton.setAttribute('aria-pressed','true');setHomeTab('community');}else{communityButton.removeAttribute('aria-current');communityButton.setAttribute('aria-pressed','false');}}
    document.querySelectorAll('[data-mobile-destination]').forEach(function(button){
      if(button.dataset.mobileDestination==='community'){
        button.classList.toggle('active',Boolean(active));
        button.setAttribute('aria-current',active?'page':'false');
      }else if(active){
        button.classList.remove('active');
        button.setAttribute('aria-current','false');
      }
    });
  }

  function toggleCatalogVisibility(showCommunity){
    function rememberAndHide(node){
      if(!node)return;



      if(!Object.prototype.hasOwnProperty.call(node.dataset||{},'communityPrevHidden')){
        node.dataset.communityPrevHidden=node.hidden?'1':'0';
      }
      node.hidden=true;
      node.style.setProperty('display','none','important');
    }
    function restoreNode(node){
      if(!node)return;
      if(Object.prototype.hasOwnProperty.call(node.dataset||{},'communityPrevHidden')){
        node.hidden=node.dataset.communityPrevHidden==='1';
        delete node.dataset.communityPrevHidden;
      }
      node.style.removeProperty('display');
    }
    var main=document.querySelector('body > main');
    if(main){
      Array.prototype.slice.call(main.children||[]).forEach(function(child){
        if(child===page){
          child.hidden=!showCommunity;
          if(showCommunity)child.style.setProperty('display','block','important');
          else child.style.removeProperty('display');
          return;
        }
        if(showCommunity)rememberAndHide(child);
        else restoreNode(child);
      });
    }
    var catalog=document.getElementById('dynamicSections');
    if(catalog){
      if(showCommunity)rememberAndHide(catalog);
      else restoreNode(catalog);
    }
  }

  function rememberCatalogHomeView(){
    var view=String(document.body.dataset.homeView||'').trim().toLowerCase();
    if(view&&view!=='community')state.catalogHomeView=view;
  }
  function catalogTabForView(view){
    view=String(view||'home').toLowerCase();
    if(view==='films'||view==='movies'||view==='series')return 'films';
    if(view==='videos')return 'videos';
    return 'home';
  }

  function closeCommunity(resetView,tabAfter){
    clearInterval(reelTimer);
    if (reelObserver) { reelObserver.disconnect(); reelObserver = null; }
    if(state.similarObserver){state.similarObserver.disconnect();state.similarObserver=null;}
    if(popularAlbumsObserver){popularAlbumsObserver.disconnect();popularAlbumsObserver=null;}
    if(document.body.classList.contains('community-page-active'))state.communityScrollY=Math.max(0,Number(window.scrollY)||0);
    communityBannerRequest+=1; // Ignore late image loads after leaving this page.
    if(document.body.classList.contains('community-page-active')){
      document.body.classList.remove('community-page-active');
      toggleCatalogVisibility(false);
      if(page)page.hidden=true;
    }
    if(page)page.hidden=true;
    // If the user leaves Avocados using the Home/Films/Videos header, update the URL too.
    var nextTab=String(tabAfter||'').toLowerCase();
    if(nextTab&&nextTab!=='community'&&String(window.BETVLocalePath?window.BETVLocalePath():location.pathname).replace(/\/+$/,'').toLowerCase()==='/avocados'){
      try{history.pushState({beRoute:'catalog',homeView:nextTab},'',window.BETVLocaleURL?window.BETVLocaleURL('/'):'/');}catch(_){}
    }
    setCommunityNavActive(false);
    if(resetView!==false&&document.body.dataset.homeView==='community')document.body.dataset.homeView=state.catalogHomeView||'home';
    if(tabAfter)setHomeTab(tabAfter);
  }

  function establishCatalogBase(){
    window.dispatchEvent(new CustomEvent('be:close-section-view'));
    if(document.body.classList.contains('community-page-active'))return;
    var dedicated=document.body.classList.contains('profile-page-active')||document.body.classList.contains('settings-page-active')||document.body.classList.contains('support-page-active')||document.body.classList.contains('notification-page-active')||document.body.classList.contains('billie-page-active')||document.body.classList.contains('donate-page-active')||document.body.classList.contains('fans-page-active')||document.body.classList.contains('album-page-active')||document.body.classList.contains('detail-page-active')||document.body.classList.contains('legal-page-active');
    if(!dedicated)return;
    var logo=document.getElementById('logoBtn');
    if(logo){logo.dataset.beHistoryMode='none';logo.click();delete logo.dataset.beHistoryMode;}
  }

  function preserveCommunitySurfaceForHeaderUtility(){
    var shouldRestore=document.body.classList.contains('community-page-active')||document.body.dataset.homeView==='community';
    if(!shouldRestore)return;
    window.requestAnimationFrame(function(){
      // A pending utility callback must not reopen Community after Home is chosen.
      if(!document.body.classList.contains('community-page-active')&&document.body.dataset.homeView!=='community')return;
      var dedicated=document.body.classList.contains('profile-page-active')||document.body.classList.contains('settings-page-active')||document.body.classList.contains('notification-page-active')||document.body.classList.contains('support-page-active')||document.body.classList.contains('legal-page-active')||document.body.classList.contains('billie-page-active')||document.body.classList.contains('donate-page-active')||document.body.classList.contains('fans-page-active')||document.body.classList.contains('album-page-active')||document.body.classList.contains('detail-page-active');
      if(dedicated)return;
      createPage();
      if(!page)return;
      document.body.classList.add('community-page-active');
      document.body.dataset.homeView='community';
      page.hidden=false;
      toggleCatalogVisibility(true);
      setCommunityNavActive(true);
      setHomeTab('community');
    });
  }

  var reelRequest = 0;
  var reelTimer;
  // Apply the same desktop arrow controls used by the Instagram posts carousel.
  // Keep touch/trackpad scrolling on every device and leave the mobile layout unchanged.
  function setupCommunityCarousel(rail,shell){
    if(!rail||!shell)return;
    if(shell.__betvCommunityCarouselCleanup)shell.__betvCommunityCarouselCleanup();
    shell.classList.add('video-rail-shell','community-carousel-shell');
    var labels={
      'pt-br':['Ver itens anteriores','Ver próximos itens'],
      'en-us':['View previous items','View next items'],
      es:['Ver elementos anteriores','Ver elementos siguientes'],
      fr:['Voir les éléments précédents','Voir les éléments suivants'],
      it:['Vedi elementi precedenti','Vedi elementi successivi']
    };
    var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();
    var lang=raw.indexOf('en')===0?'en-us':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';
    function makeArrow(direction,label,path){
      var arrow=document.createElement('button');
      arrow.type='button';
      arrow.className='video-rail-arrow '+direction;
      arrow.hidden=true;
      arrow.setAttribute('aria-label',label);
      arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="'+path+'"/></svg>';
      return arrow;
    }
    var prev=makeArrow('prev',labels[lang][0],'m15 18-6-6 6-6');
    var next=makeArrow('next',labels[lang][1],'m9 18 6-6-6-6');
    shell.insertBefore(prev,rail);
    shell.appendChild(next);
    var update=function(){
      var desktop=window.matchMedia?window.matchMedia('(min-width: 761px)').matches:window.innerWidth>760;
      if (!desktop) { prev.hidden = next.hidden = true; return; }
      var max=Math.max(0,rail.scrollWidth-rail.clientWidth);
      prev.hidden=!desktop||max<=4||rail.scrollLeft<=4;
      next.hidden=!desktop||max<=4||rail.scrollLeft>=max-4;
    };
    var amount=function(){return Math.max(rail.clientWidth*0.82,320);};
    var goPrev=function(){rail.scrollBy({left:-amount(),behavior:'smooth'});};
    var goNext=function(){rail.scrollBy({left:amount(),behavior:'smooth'});};
    prev.addEventListener('click',goPrev);
    next.addEventListener('click',goNext);
    rail.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update,{passive:true});
    var resizeObserver=null,mutationObserver=null;
    if('ResizeObserver' in window){resizeObserver=new ResizeObserver(update);resizeObserver.observe(rail);}
    if('MutationObserver' in window){mutationObserver=new MutationObserver(update);mutationObserver.observe(rail,{childList:true});}
    shell.__betvCommunityCarouselCleanup=function(){
      prev.removeEventListener('click',goPrev);
      next.removeEventListener('click',goNext);
      rail.removeEventListener('scroll',update);
      window.removeEventListener('resize',update);
      if(resizeObserver)resizeObserver.disconnect();
      if(mutationObserver)mutationObserver.disconnect();
      prev.remove();next.remove();
      shell.__betvCommunityCarouselCleanup=null;
    };
    window.requestAnimationFrame(update);
  }
  // Same SVG/buttons and scroll controls used by the Home video rails.
  function setupInstagramPostRail(rail){
    var shell = rail && rail.closest('.community-instagram-rail-shell');
    var prev = shell && shell.querySelector('.video-rail-arrow.prev');
    var next = shell && shell.querySelector('.video-rail-arrow.next');
    if (!rail || !prev || !next) return;
    if (!rail.__betvInstagramArrowUpdate) {
      var update = function(){
        var max = Math.max(0, rail.scrollWidth - rail.clientWidth);
        prev.hidden = max <= 4 || rail.scrollLeft <= 4;
        next.hidden = max <= 4 || rail.scrollLeft >= max - 4;
      };
      var amount = function(){ return Math.max(rail.clientWidth * 0.82, 320); };
      prev.addEventListener('click', function(){ rail.scrollBy({left:-amount(),behavior:'smooth'}); });
      next.addEventListener('click', function(){ rail.scrollBy({left:amount(),behavior:'smooth'}); });
      rail.addEventListener('scroll', update, {passive:true});
      if ('ResizeObserver' in window) new ResizeObserver(update).observe(rail);
      else window.addEventListener('resize', update, {passive:true});
      rail.__betvInstagramArrowUpdate = update;
    }
    window.requestAnimationFrame(rail.__betvInstagramArrowUpdate);
  }
  function localizeInstagramPost(link){
    link.setAttribute('aria-label', similarCopy('instagramActionLabel'));
    link.querySelector('.community-instagram-post-cta').textContent = similarCopy('instagramAction');
  }

  var reelObserver;
  var reelUpdatedAt = 0;
  function refreshInstagramReel(){
    var section = page && page.querySelector('.community-instagram-card');
    if (!section || (reelUpdatedAt && Date.now() - reelUpdatedAt < 300000)) return;
    if (!window.IntersectionObserver) { loadInstagramReel(); return; }
    if (reelObserver) return;
    reelObserver = new IntersectionObserver(function(entries){
      if (!entries.some(function(entry){ return entry.isIntersecting; })) return;
      if (!reelObserver) return;
      reelObserver.disconnect();
      reelObserver = null;
      loadInstagramReel();
    }, {rootMargin:'400px 0px'});
    reelObserver.observe(section);
  }
  async function loadInstagramReel(){
    var request = ++reelRequest;
    var card = page && page.querySelector('#communityLatestReel');
    if (!card) return;
    var posts = [];
    try {
      var response = await fetch('/api?route=instagram-reel', {cache:'no-store'});
      if (response.ok) {
        var payload = await response.json();
        posts = Array.isArray(payload.posts) ? payload.posts : (payload.reel ? [payload.reel] : []);
      }
    } catch (_) { /* The database projection remains a read-only fallback. */ }

    // A missing/stale serverless route must not make correctly saved posts disappear.
    if (!posts.length) {
      var client = window.beBackend && window.beBackend.client;
      if (client && typeof client.rpc === 'function') {
        try {
          var listing = await client.rpc('get_community_instagram_posts', {p_cover:null});
          if (listing.error) throw listing.error;
          var valid = (Array.isArray(listing.data) ? listing.data : []).filter(function(row){
            return row && /^https:\/\/www\.instagram\.com\/(?:reels?|p)\/[\w-]+\/$/.test(row.permalink || '')
              && /^(?:ig-post-[\w-]+|community-instagram-reel)$/.test(row.id || '');
          }).slice(0,8);
          posts = (await Promise.all(valid.map(async function(row){
            try {
              var cover = await client.rpc('get_community_instagram_posts', {p_cover:row.id});
              var thumbnail = !cover.error && Array.isArray(cover.data) && cover.data[0] && cover.data[0].thumbnail;
              return /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(thumbnail || '')
                ? {permalink:row.permalink,thumbnail:thumbnail} : null;
            } catch (_) { return null; }
          }))).filter(Boolean);
        } catch (_) { /* Leave the Instagram follow link available. */ }
      }
    }
    if (request !== reelRequest) return;
    var cards = document.createDocumentFragment();
    posts.filter(function(post){
      return post && /^https:\/\/www\.instagram\.com\/(?:reels?|p)\/[\w-]+\/$/.test(post.permalink || '')
        && (/^\/api\?route=instagram-reel&cover=/.test(post.thumbnail || '')
          || /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(post.thumbnail || '')
          || /^https:\/\//.test(post.thumbnail || ''));
    }).forEach(function(post){
      var link = document.createElement('a');
      link.href = post.permalink;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'community-instagram-post';
      link.setAttribute('data-i18n-ignore', '');
      var img = document.createElement('img');
      img.className = 'community-instagram-post-cover';
      img.src = post.thumbnail;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.width = 216;
      img.height = 384;
      img.onerror = function(){ link.remove(); if (card.__betvInstagramArrowUpdate) card.__betvInstagramArrowUpdate(); };
      var action = document.createElement('span');
      action.className = 'community-instagram-post-cta';
      action.setAttribute('aria-hidden', 'true');
      link.append(img, action);
      localizeInstagramPost(link);
      cards.append(link);
    });
    if (cards.childElementCount) reelUpdatedAt = Date.now();
    card.replaceChildren(cards);
    setupInstagramPostRail(card);
  }

  function openCommunity(){
    window.dispatchEvent(new CustomEvent('be:close-section-view'));
    closeMobileAccountMenu();
    if(document.body.classList.contains('community-page-active')&&page&&!page.hidden){setCommunityNavActive(true);return;}
    // Community uses the catalog surface. Leave standalone listing routes first
    // so their route handlers cannot reopen the previous page over Community.
    var route=String(window.BETVLocalePath?window.BETVLocalePath():location.pathname||'/').replace(/\/+$/,'').toLowerCase()||'/';
    try{route=decodeURIComponent(route);}catch(_){ }
    if(['/ong','/fãs','/fas','/fans'].includes(route)&&window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go('/');
    establishCatalogBase();
    // The Community tab also gets a real, shareable URL while the slug stays unchanged in every language.
    var current=String(window.BETVLocalePath?window.BETVLocalePath():location.pathname).replace(/\/+$/,'').toLowerCase();
    if(current!=='/avocados'){
      var destination=window.BETVLocaleURL?window.BETVLocaleURL('/avocados'):'/avocados';
      history.pushState({...(history.state||{}),beRoute:'avocados'},'',destination);
    }
    window.dispatchEvent(new CustomEvent('be:close-donate-page'));
    document.body.classList.remove('donate-page-active');
    var donationPage=document.getElementById('donatePage');
    if(donationPage){donationPage.hidden=true;donationPage.setAttribute('aria-hidden','true');}
    createPage();
    if(!page)return;
    refreshInstagramReel();
    clearInterval(reelTimer);
    reelTimer = setInterval(function(){
      if (!document.hidden && !page.hidden && document.body.classList.contains('community-page-active')) refreshInstagramReel();
    }, 300000);
    if(!document.body.classList.contains('community-page-active'))rememberCatalogHomeView();
    document.body.classList.add('community-page-active');
    document.body.dataset.homeView='community';
    page.hidden=false;
    toggleCatalogVisibility(true);
    document.querySelectorAll('.home-nav-link.active,#logoBtn.active').forEach(function(button){if(!button.matches('[data-community-tab]')){button.classList.remove('active');button.removeAttribute('aria-current');button.setAttribute('aria-pressed','false');}});
    setCommunityNavActive(true);
    renderSharePromotion();
    // Prepare the profile URL after critical community requests, before the user reaches the card.
    var shareUser=currentUser();
    if(shareUser)window.setTimeout(function(){
      if(document.body.classList.contains('community-page-active')&&String(currentUser()&&currentUser().uid||'')===String(shareUser.uid))loadShareProfile(shareUser);
    },1400);
    try{window.dispatchEvent(new CustomEvent('be:close-public-search'));window.dispatchEvent(new CustomEvent('be:close-mobile-search'));}catch(_){ }
    var restoreCommunityScroll=state.restoreCommunityScrollOnNextOpen===true;
    state.restoreCommunityScrollOnNextOpen=false;
    if(restoreCommunityScroll){
      window.requestAnimationFrame(function(){window.scrollTo({top:state.communityScrollY,left:0,behavior:'auto'});});
    }else window.scrollTo({top:0,left:0,behavior:'auto'});
    chooseCommunityBanner();
    refreshCommunity();
    scheduleSimilarFans();
    schedulePopularAlbums();
  }
  window.BETVCommunity={open:openCommunity,close:closeCommunity,refresh:refreshCommunity,record:recordRecentFromPlay};
  window.addEventListener('be:open-community',openCommunity);


  window.addEventListener('be:restore-community-surface',function(){preserveCommunitySurfaceForHeaderUtility();});
  ['be:open-profile-route','be:open-config','be:open-notifications','be:open-support','be:open-donate-page','be:open-fans-page','be:open-billie-page','be:open-album-page','be:open-legal-route'].forEach(function(name){window.addEventListener(name,function(){state.detailReturnToCommunity=false;closeCommunity(false);});});
  window.addEventListener('be:home-entered',function(){state.detailReturnToCommunity=false;closeCommunity(true,'home');});

  function catalogData(row){
    row=row&&typeof row==='object'?row:{};
    var contentId=String(row.contentId||row.content_id||'');
    var escapedContentId=contentId?(window.CSS&&typeof window.CSS.escape==='function'?window.CSS.escape(contentId):contentId.replace(/([\"'\\.#:[\](),>+~*=\s])/g,'\\$1')):'';
    var original=contentId?document.querySelector('[data-open-detail="true"][data-record-id="'+escapedContentId+'"]'):null;
    if(original){
      var d=original.dataset||{};
      return {itemId:String(d.itemId||numericPublicId(contentId)),recordId:contentId,favoriteId:(d.collection||row.collection||'videos')+':'+contentId,title:String(d.title||'Conteúdo'),description:String(d.description||''),year:String(d.year||''),duration:String(d.duration||''),contentUrl:String(d.contentUrl||'#'),imageUrl:String(d.imageUrl||''),bannerUrl:String(d.bannerUrl||d.imageUrl||''),logoUrl:String(d.logoUrl||''),showCardLogo:String(d.showCardLogo||'')==='true',collection:String(d.collection||row.collection||'videos'),sectionId:String(d.sectionId||''),sectionName:String(d.sectionName||''),streamingAvailability:String(d.streamingAvailability||''),streamingLinks:String(d.streamingLinks||''),category:String(d.category||''),contentType:String(d.contentType||''),mediaType:String(d.mediaType||''),preserveTitle:String(d.preserveTitle||'')==='true'};
    }
    var data=row.data&&typeof row.data==='object'?row.data:{};
    var collection=String(row.collection||data.collection||'videos');
    var recordId=contentId||String(data.id||'');
    return {itemId:numericPublicId(data.publicId||recordId||data.title),recordId:recordId,favoriteId:recordId?collection+':'+recordId:'',title:String(data.title||'Conteúdo'),description:String(data.description||''),year:String(data.year||''),duration:String(data.duration||data.videoDuration||data.runtime||''),contentUrl:String(data.videoUrl||data.contentUrl||data.link||'#'),imageUrl:String(data.thumbnailUrl||data.imageUrl||data.bannerUrl||''),bannerUrl:String(collection==='movies'||collection==='series'?(data.thumbnailUrl||data.imageUrl||data.bannerUrl||''):(data.bannerUrl||data.imageUrl||data.thumbnailUrl||'')),logoUrl:String(data.logoUrl||''),showCardLogo:data.showCardLogo===true||String(data.showCardLogo||'').toLowerCase()==='true',collection:collection,sectionId:String(data.sectionId||''),sectionName:String(data.sectionName||''),streamingAvailability:data.streamingAvailability||[],streamingLinks:data.streamingLinks||{},category:String(data.category||data.type||''),contentType:String(data.contentType||''),mediaType:String(data.mediaType||''),preserveTitle:Boolean(data.preserveTitle)};
  }

  function createVideoCard(row,options){
    options=options&&typeof options==='object'?options:{};
    var data=catalogData(row);
    var card=document.createElement('a');
    card.className='video-card'+(data.preserveTitle?' notranslate':'');
    if(data.preserveTitle)card.setAttribute('translate','no');
    card.href='/'+encodeURIComponent(data.itemId);
    card.setAttribute('aria-label',data.title);
    card.dataset.itemId=data.itemId;card.dataset.recordId=data.recordId;card.dataset.openDetail='true';card.dataset.title=data.title;card.dataset.description=data.description;card.dataset.year=data.year;card.dataset.duration=data.duration;card.dataset.contentUrl=data.contentUrl;card.dataset.imageUrl=data.imageUrl;card.dataset.bannerUrl=data.bannerUrl;card.dataset.logoUrl=data.logoUrl;card.dataset.showCardLogo=data.showCardLogo?'true':'false';card.dataset.collection=data.collection;card.dataset.sectionId=data.sectionId;card.dataset.sectionName=data.sectionName;card.dataset.category=data.category||'';card.dataset.contentType=data.contentType||'';card.dataset.mediaType=data.mediaType||'';card.dataset.streamingAvailability=Array.isArray(data.streamingAvailability)?data.streamingAvailability.join(','):String(data.streamingAvailability||'');card.dataset.streamingLinks=typeof data.streamingLinks==='string'?data.streamingLinks:JSON.stringify(data.streamingLinks||{});card.dataset.preserveTitle=data.preserveTitle?'true':'false';
    var image=document.createElement('img');image.className='video-card-thumbnail';image.loading='lazy';image.decoding='async';image.fetchPriority='low';image.alt=data.title;image.src=mediaUrl(data.imageUrl||data.bannerUrl||'/_static/media/pages/billie-home-banner-default.webp');card.appendChild(image);
    var watched=Boolean(options.showWatched&&((row&&row.lastWatchedAt)||state.watchedContentIds[String(data.recordId||'')]));
    if(watched){var watchedBadge=document.createElement('span');watchedBadge.className='community-watched-badge';watchedBadge.textContent='WATCHED';watchedBadge.setAttribute('aria-label','Watched');card.appendChild(watchedBadge);}
    if(data.logoUrl&&data.logoUrl!=='#'&&(String(data.collection).toLowerCase()!=='videos'||data.showCardLogo)){var logoSlot=document.createElement('span');logoSlot.className='video-card-logo-slot';logoSlot.setAttribute('aria-hidden','true');var logo=document.createElement('img');logo.className='video-card-logo';logo.decoding='async';logo.alt='';logo.src=mediaUrl(data.logoUrl);logo.addEventListener('error',function(){logoSlot.remove();},{once:true});logoSlot.appendChild(logo);card.appendChild(logoSlot);}
    if(Number(row&&row.saves)>0){var social=document.createElement('span');social.className='community-favorite-social';social.setAttribute('aria-label',communitySaveLabel(row.saves).label);var faces=document.createElement('span');faces.className='community-favorite-faces';var avatars=Array.isArray(row.fanAvatars)?row.fanAvatars.slice(0,3):[];avatars.forEach(function(person){var face=document.createElement('span');face.className='community-favorite-face'+(isCurrentProfilePerson(person)?' is-current-user':'');var faceImg=document.createElement('img');faceImg.decoding='async';faceImg.alt='';faceImg.src=window.BETVResolveAvatar?window.BETVResolveAvatar(person&&person.avatarUrl):mediaUrl(person&&person.avatarUrl||'/_static/media/profile/default-avatar.png');face.appendChild(faceImg);faces.appendChild(face);});social.appendChild(faces);var count=document.createElement('span');count.className='community-favorite-count';count.textContent=communitySaveLabel(row.saves).number;social.appendChild(count);card.appendChild(social);}
    card.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();state.detailReturnToCommunity=true;closeCommunity(false,'community');if(typeof window.beOpenSavedContent==='function')window.beOpenSavedContent(data);else location.assign('/'+encodeURIComponent(data.itemId));});
    return card;
  }

  function renderRail(hostId,rows,emptyText,options){
    var host=document.getElementById(hostId);if(!host)return;
    if(host.__betvCommunityCarouselCleanup)host.__betvCommunityCarouselCleanup();
    host.replaceChildren();
    if(!Array.isArray(rows)||!rows.length){var empty=document.createElement('div');empty.className='community-empty';empty.textContent=emptyText;host.appendChild(empty);return;}
    var rail=document.createElement('div');rail.className='community-rail';rows.forEach(function(row){rail.appendChild(createVideoCard(row,options));});
    host.appendChild(rail);
    setupCommunityCarousel(rail,host);
  }


  function renderPopularAlbums(rows,failed){
    var host=document.getElementById('communityPopularAlbumsContent');
    if(!host)return;
    if(host.__betvCommunityCarouselCleanup)host.__betvCommunityCarouselCleanup();
    host.replaceChildren();
    if(!Array.isArray(rows)||!rows.length){
      var empty=document.createElement('div');empty.className='community-empty';
      empty.textContent=albumCopy(failed?'error':'empty');
      if(failed){
        var retry=document.createElement('button');retry.type='button';
        retry.className='community-albums-retry';retry.textContent=albumCopy('retry');
        retry.addEventListener('click',function(){loadPopularAlbums(true);});
        empty.appendChild(retry);
      }
      host.appendChild(empty);return;
    }
    var rail=document.createElement('div');rail.className='community-rail community-album-rail';
    rows.forEach(function(album){
      var id=String(album&&album.recordId||'');
      if(!validUuid(id))return;
      var title=String(album&&album.title||'Álbum');
      var path=window.BETVAlbumRoutes.path(id);
      var card=document.createElement('a');card.className='community-album-card';
      card.href=window.BETVLocaleURL?window.BETVLocaleURL(path):path;
      card.setAttribute('aria-label',albumCopy('open')+': '+title);
      var cover=document.createElement('span');cover.className='community-album-cover';
      var imageUrl=mediaUrl(album&&album.imageUrl||'');
      if(imageUrl){
        var img=document.createElement('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=imageUrl;
        cover.appendChild(img);
      }
      var saves=Math.max(0,Math.floor(Number(album&&album.saves)||0));
      if(saves){
        var social=document.createElement('span');social.className='community-favorite-social';
        social.setAttribute('role','img');social.setAttribute('aria-label',communitySaveLabel(saves).label);
        var faces=document.createElement('span');faces.className='community-favorite-faces';
        (Array.isArray(album.fanAvatars)?album.fanAvatars.slice(0,3):[]).forEach(function(person){
          var face=document.createElement('span');face.className='community-favorite-face';
          var avatar=document.createElement('img');avatar.alt='';avatar.decoding='async';avatar.loading='lazy';
          avatar.src=window.BETVResolveAvatar?window.BETVResolveAvatar(person&&person.avatarUrl):mediaUrl(person&&person.avatarUrl||'/_static/media/profile/default-avatar.png');
          face.appendChild(avatar);faces.appendChild(face);
        });
        social.appendChild(faces);
        var count=document.createElement('span');count.className='community-favorite-count';count.textContent=communitySaveLabel(saves).number;
        social.appendChild(count);cover.appendChild(social);
      }
      card.appendChild(cover);
      var name=document.createElement('strong');name.className='community-album-title notranslate';
      name.setAttribute('translate','no');name.textContent=title;card.appendChild(name);
      card.addEventListener('click',function(event){
        if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
        event.preventDefault();state.detailReturnToCommunity=true;
        closeCommunity(false,'community');
        if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go(path);
        else location.assign(card.href);
      });
      rail.appendChild(card);
    });
    if(rail.childElementCount){host.appendChild(rail);setupCommunityCarousel(rail,host);}
    else renderPopularAlbums([],false);
  }

  async function loadPopularAlbums(force){
    if(popularAlbumsLoading)return;
    if(force!==true&&popularAlbumsCache&&Date.now()-popularAlbumsLoadedAt<60000){renderPopularAlbums(popularAlbumsCache,false);return;}
    popularAlbumsLoading=true;
    var revision=countsRevision;
    var host=document.getElementById('communityPopularAlbumsContent');
    if(host&&!host.childElementCount){
      showCommunitySkeleton(host,albumCopy('loading'));
    }
    try{
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var client=window.beBackend&&window.beBackend.client;
      if(!client||typeof client.rpc!=='function')throw new Error('popular_albums_backend_unavailable');
      var result=await window.BETVFeatures.withTimeout(client.rpc('get_community_popular_albums',{p_limit:12}),10000);
      if(result&&result.error)throw result.error;
      if(revision!==countsRevision)return;
      popularAlbumsCache=Array.isArray(result&&result.data)?result.data:[];
      popularAlbumsLoadedAt=Date.now();
      renderPopularAlbums(popularAlbumsCache,false);
    }catch(error){
      renderPopularAlbums(popularAlbumsCache||[],!popularAlbumsCache);
    }finally{
      popularAlbumsLoading=false;
      if(revision!==countsRevision&&!document.hidden&&document.body.classList.contains('community-page-active'))loadPopularAlbums(true);
    }
  }

  function schedulePopularAlbums(){
    var section=document.getElementById('communityPopularAlbumsSection');
    if(popularAlbumsObserver){popularAlbumsObserver.disconnect();popularAlbumsObserver=null;}
    if(!section||!document.body.classList.contains('community-page-active'))return;
    if(popularAlbumsCache&&Date.now()-popularAlbumsLoadedAt<60000){renderPopularAlbums(popularAlbumsCache,false);return;}
    if(typeof window.IntersectionObserver!=='function'){loadPopularAlbums();return;}
    popularAlbumsObserver=new IntersectionObserver(function(entries){
      if(!entries.some(function(entry){return entry.isIntersecting;}))return;
      if(popularAlbumsObserver){popularAlbumsObserver.disconnect();popularAlbumsObserver=null;}
      loadPopularAlbums();
    },{rootMargin:'500px 0px'});
    popularAlbumsObserver.observe(section);
  }

  function refreshVisibleSaveCounts(){
    if(document.hidden||!document.body.classList.contains('community-page-active'))return;
    if(!state.lastPayloadAt||Date.now()-state.lastPayloadAt>=60000)refreshCommunity();
    if(popularAlbumsCache&&Date.now()-popularAlbumsLoadedAt>=60000)schedulePopularAlbums();
  }

  function invalidateCommunitySaveCounts(){
    countsRevision++;
    state.lastPayloadAt=0;
    popularAlbumsLoadedAt=0;
    if(!document.body.classList.contains('community-page-active'))return;
    window.clearTimeout(saveCountsRefreshTimer);
    saveCountsRefreshTimer=window.setTimeout(function(){
      saveCountsRefreshTimer=0;
      if(document.hidden||!document.body.classList.contains('community-page-active'))return;
      refreshCommunity(true);
      schedulePopularAlbums();
    },650);
  }

  function normalizeProfileAvatarRing(value){
    var normalized=String(value||'').trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(normalized)?normalized:'';
  }

  function createRankAvatar(url,name,borderColor,username){
    var avatar=document.createElement('span');avatar.className='community-rank-avatar';
    var normalizedUsername=String(username||'').replace(/^@/,'').trim();
    if(normalizedUsername)avatar.dataset.ringUsername=normalizedUsername;
    var ring=normalizeProfileAvatarRing(borderColor);
    if(ring){avatar.classList.add('has-custom-ring');avatar.style.setProperty('--community-avatar-ring',ring);}
    var img=document.createElement('img');img.decoding='async';img.loading='lazy';img.fetchPriority='low';img.alt='';img.src=window.BETVResolveAvatar?window.BETVResolveAvatar(url):mediaUrl(url||'/_static/media/profile/default-avatar.png');avatar.appendChild(img);return avatar;
  }

  function hydrateRankingAvatarRings(root){
    if(!root||typeof window.BETVGetPublicAvatarRing!=='function')return;
    var avatars=Array.prototype.slice.call(root.querySelectorAll('.community-rank-avatar:not(.has-custom-ring)[data-ring-username]'));
    if(!avatars.length)return;
    var loadRing=function(avatar){
      var username=String(avatar.dataset.ringUsername||'').trim();if(!username)return;
      Promise.resolve(window.BETVGetPublicAvatarRing(username)).then(function(color){
        var ring=normalizeProfileAvatarRing(color);if(!ring||!avatar.isConnected)return;
        avatar.classList.add('has-custom-ring');avatar.style.setProperty('--community-avatar-ring',ring);
      }).catch(function(){});
    };
    // Only request extra avatar colors when a ranking row is close to view.
    if(typeof window.IntersectionObserver!=='function'){avatars.forEach(loadRing);return;}
    var observer=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(!entry.isIntersecting)return;
        observer.unobserve(entry.target);
        loadRing(entry.target);
      });
    },{rootMargin:'300px 0px'});
    avatars.forEach(function(avatar){observer.observe(avatar);});
  }

  function isCurrentProfilePerson(person){
    var me=currentUser();if(!me)return false;
    if(sameRankingUser(person,me))return true;
    var personUsername=String(person&&person.username||'').replace(/^@/,'').trim().toLowerCase();
    var meUsername=String(me&&((me.profile&&me.profile.username)||me.username)||'').replace(/^@/,'').trim().toLowerCase();
    return Boolean(personUsername&&meUsername&&personUsername===meUsername);
  }

  function sameRankingUser(left,right){
    var leftId=String(left&&(left.userId||left.user_id||left.uid)||'').trim();
    var rightId=String(right&&(right.userId||right.user_id||right.uid)||'').trim();
    if(leftId&&rightId)return leftId===rightId;
    var leftUsername=String(left&&left.username||'').replace(/^@/,'').trim().toLowerCase();
    var rightUsername=String(right&&right.username||'').replace(/^@/,'').trim().toLowerCase();
    return Boolean(leftUsername&&rightUsername&&leftUsername===rightUsername);
  }

  function rankingContainsUser(rows,item){
    if(!item||!item.position||!Array.isArray(rows)||!rows.length)return false;
    return rows.some(function(row){return sameRankingUser(row,item)||Number(row.position||0)===Number(item.position||0);});
  }

  function rankToneClass(item){
    var position=Number(item&&item.position||0);
    if(position===1)return ' rank-first';
    if(position===2)return ' rank-second';
    if(position===3)return ' rank-third';
    return position>0&&position<=3?' top-three':'';
  }


  function showCommunitySkeleton(host, label){
    if(!host || host.firstElementChild?.classList.contains('community-loading-cards'))return;
    if(host.__betvCommunityCarouselCleanup)host.__betvCommunityCarouselCleanup();
    var row=document.createElement('div');
    row.className='community-loading-cards';
    row.setAttribute('role','status');
    row.setAttribute('aria-label',label);
    row.style.cssText='display:flex;gap:12px;width:100%;overflow:hidden;padding:4px 0';
    for(var i=0;i<3;i++){
      var tile=document.createElement('span');
      tile.setAttribute('aria-hidden','true');
      tile.style.cssText='flex:0 0 clamp(96px,28%,200px);aspect-ratio:16/9;background:rgba(150,155,164,.14);border-radius:12px';
      row.appendChild(tile);
    }
    host.replaceChildren(row);
  }

  function similarMessage(message,buttonText,onClick){
    var host=document.getElementById('communitySimilarContent');if(!host)return;
    host.replaceChildren();
    var empty=document.createElement('div');empty.className='community-similar-empty';
    var copy=document.createElement('p');copy.textContent=message;empty.appendChild(copy);
    if(buttonText&&onClick){
      var action=document.createElement('button');action.type='button';action.className='community-similar-action';action.textContent=buttonText;
      action.addEventListener('click',onClick);empty.appendChild(action);
    }
    host.appendChild(empty);
  }
  function safeSimilarImage(value){
    var url=mediaUrl(value);
    return /^(https?:\/\/|\/(?!\/))/i.test(url)?url:'';
  }
  async function followSimilarFan(username,card,followButton){
    if(followButton.disabled)return;
    followButton.disabled=true;
    followButton.textContent=similarCopy('following');
    try{
      await Promise.resolve(window.beBackend&&window.beBackend.ready);
      var client=window.beBackend&&window.beBackend.client;
      if(!client||typeof client.rpc!=='function')throw new Error('follow_backend_unavailable');
      var result=await window.BETVFeatures.withTimeout(
        client.rpc('set_profile_follow',{p_username:username,p_following:true}),10000
      );
      if(result&&result.error)throw result.error;
      var row=Array.isArray(result&&result.data)?result.data[0]:result&&result.data;
      if(!row||row.following!==true)throw new Error('follow_not_confirmed');
      if(card.isConnected)card.remove();
      var host=document.getElementById('communitySimilarContent');
      if(host&&!host.querySelector('.community-similar-card')&&!state.similarHasMore){
        similarMessage(similarCopy('empty'));
      }
    }catch(error){
      if(!followButton.isConnected)return;
      followButton.disabled=false;
      followButton.textContent=similarCopy('retryFollow');
      followButton.title=similarCopy('followError');
    }
  }
  function renderSimilarFans(payload,append){
    var host=document.getElementById('communitySimilarContent');if(!host)return;
    var matches=Array.isArray(payload&&payload.matches)?payload.matches:[];
    if(!append&&(!payload||payload.hasFavorites!==true)){
      similarMessage(similarCopy('add'),similarCopy('addAction'),function(){
        closeCommunity(false);
        var nav=window.BETVNavigation;
        if(nav&&typeof nav.openProfile==='function')nav.openProfile();
        else document.querySelector('#userDropdown [data-public-action="profile"]')?.click();
      });
      return;
    }
    if(!append){
      host.replaceChildren();
    }else{
      var oldMore=host.querySelector('.community-similar-load-more');
      if(oldMore)oldMore.remove();
    }
    matches.forEach(function(person){
      var username=String(person&&person.username||'').replace(/^@/,'').trim();
      if(!username||state.similarSeen[username.toLowerCase()])return;
      state.similarSeen[username.toLowerCase()]=true;
      var displayName=String(person.displayName||username);
      var count=Math.max(0,Number(person.sharedContentsCount||person.sharedCount)||0);
      var card=document.createElement('article');
      card.className='community-similar-card';
      var banner=document.createElement('span');
      banner.className='community-similar-banner';
      var bannerUrl=safeSimilarImage(person.bannerUrl);
      if(bannerUrl){
        var bannerImg=document.createElement('img');
        bannerImg.src=bannerUrl;
        bannerImg.alt='';
        bannerImg.loading='lazy';
        bannerImg.decoding='async';
        banner.appendChild(bannerImg);
      }
      card.appendChild(banner);
      var body=document.createElement('span');
      body.className='community-similar-body';
      var avatar=createRankAvatar(person.avatarUrl,displayName,person.avatarBorderColor,username);
      avatar.classList.add('community-similar-avatar');
      body.appendChild(avatar);
      var name=document.createElement('strong');
      name.className='community-similar-name';
      name.textContent=displayName;
      body.appendChild(name);
      var followButton=document.createElement('button');
      followButton.type='button';
      followButton.className='community-similar-follow';
      followButton.textContent=similarCopy('follow');
      followButton.setAttribute('aria-label',similarCopy('follow')+' '+displayName);
      followButton.addEventListener('click',function(event){
        event.preventDefault();
        event.stopPropagation();
        followSimilarFan(username,card,followButton);
      });
      body.appendChild(followButton);
      var shared=document.createElement('span');
      shared.className='community-similar-shared';
      var thumbs=document.createElement('span');
      thumbs.className='community-similar-thumbs';
      var contents=Array.isArray(person.sharedContents)?person.sharedContents.slice(0,3):[];
      contents.forEach(function(item){
        var imageUrl=safeSimilarImage(item&&item.imageUrl);
        if(!imageUrl)return;
        var img=document.createElement('img');
        img.className='community-similar-thumb';
        img.src=imageUrl;
        img.alt='';
        img.title=String(item&&item.title||'');
        img.loading='lazy';
        img.decoding='async';
        img.addEventListener('error',function(){img.remove();});
        thumbs.appendChild(img);
      });
      shared.appendChild(thumbs);
      var plus=document.createElement('span');
      plus.className='community-similar-plus';
      plus.textContent='+'+String(count);
      plus.title=count===1?similarCopy('one'):similarCopy('many',count);
      shared.appendChild(plus);
      body.appendChild(shared);
      card.appendChild(body);
      var link=document.createElement('a');
      link.className='community-similar-open-profile';
      link.href='/@'+encodeURIComponent(username);
      link.setAttribute('aria-label',similarCopy('view')+': '+displayName);
      link.addEventListener('click',function(event){
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
        if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function'){
          event.preventDefault();
          closeCommunity(false);
          window.BETVPublicRoutes.go(link.getAttribute('href'));
        }else{
          closeCommunity(false);
        }
      });
      card.appendChild(link);
      host.appendChild(card);
    });
    state.similarHasMore=Boolean(payload&&payload.hasMore===true);
    if(state.similarHasMore){
      var more=document.createElement('button');
      more.type='button';
      more.className='community-similar-load-more';
      more.setAttribute('aria-label',similarCopy('more'));
      // Use an already-rendered recommended profile as a blurred preview.
      var profileCards=host.querySelectorAll('.community-similar-card');
      var sourceCard=profileCards.length?profileCards[profileCards.length-1]:null;
      var sourceImage=sourceCard&&(sourceCard.querySelector('.community-similar-avatar img')||sourceCard.querySelector('.community-similar-banner img'));
      if(sourceImage){
        var backdrop=document.createElement('span');
        backdrop.className='community-similar-more-backdrop';
        backdrop.setAttribute('aria-hidden','true');
        var backdropImage=document.createElement('img');
        backdropImage.src=sourceImage.currentSrc||sourceImage.src;
        backdropImage.alt='';
        backdropImage.loading='lazy';
        backdropImage.decoding='async';
        backdropImage.addEventListener('error',function(){backdrop.remove();});
        backdrop.appendChild(backdropImage);
        more.appendChild(backdrop);
      }
      var symbol=document.createElement('span');symbol.className='community-similar-more-icon';symbol.textContent='+';
      var label=document.createElement('span');label.className='community-similar-more-label';label.textContent=similarCopy('more');
      more.appendChild(symbol);more.appendChild(label);
      more.addEventListener('click',loadMoreSimilarFans);
      host.appendChild(more);
    }else if(!host.querySelector('.community-similar-card')){
      similarMessage(similarCopy('empty'));
    }
    hydrateRankingAvatarRings(host);
  }
  async function requestSimilarFans(exclusions){
    await Promise.resolve(window.beBackend&&window.beBackend.ready);
    var client=window.beBackend&&window.beBackend.client;
    if(!client||typeof client.rpc!=='function')throw new Error('similar_fans_backend_unavailable');
    var result=await window.BETVFeatures.withTimeout(
      client.rpc('get_similar_fans_page',{p_limit:8,p_excluded_usernames:exclusions}),10000
    );
    if(result&&result.error)throw result.error;
    return result&&result.data||{};
  }
  async function loadMoreSimilarFans(){
    if(state.similarLoadingMore||!state.similarHasMore||!document.body.classList.contains('community-page-active'))return;
    state.similarLoadingMore=true;
    var currentRequest=state.similarRequestId;
    var host=document.getElementById('communitySimilarContent');
    var more=host&&host.querySelector('.community-similar-load-more');
    if(more){more.disabled=true;more.querySelector('.community-similar-more-label').textContent=similarCopy('loadingMore');}
    try{
      var excluded=Object.keys(state.similarSeen);
      var payload=await requestSimilarFans(excluded);
      if(currentRequest!==state.similarRequestId||!document.body.classList.contains('community-page-active'))return;
      renderSimilarFans(payload,true);
    }catch(error){
      if(more&&more.isConnected){
        more.disabled=false;
        more.querySelector('.community-similar-more-label').textContent=similarCopy('retryMore');
      }
    }finally{
      if(currentRequest===state.similarRequestId)state.similarLoadingMore=false;
    }
  }
  function scheduleSimilarFans(){
    if(state.similarObserver){state.similarObserver.disconnect();state.similarObserver=null;}
    var section=page&&page.querySelector('#communitySimilarSection');
    if(!section||!document.body.classList.contains('community-page-active'))return;
    var user=currentUser(),uid=String(user&&user.uid||'');
    var host=page.querySelector('#communitySimilarContent');
    if(state.similarLoadedAt&&state.similarLoadedUserId===uid&&Date.now()-state.similarLoadedAt<90000&&host&&host.childElementCount)return;
    if(host&&!host.childElementCount)showCommunitySkeleton(host,similarCopy('loading'));
    if(typeof window.IntersectionObserver==='function'){
      state.similarObserver=new IntersectionObserver(function(entries){
        if(entries.some(function(entry){return entry.isIntersecting;})){
          state.similarObserver.disconnect();state.similarObserver=null;refreshSimilarFans();
        }
      },{rootMargin:'300px 0px'});
      state.similarObserver.observe(section);
    }else window.setTimeout(refreshSimilarFans,50);
  }
  async function refreshSimilarFans(force){
    if(!document.body.classList.contains('community-page-active'))return;
    var user=currentUser(),uid=String(user&&user.uid||'');
    var host=page&&page.querySelector('#communitySimilarContent');
    if(force!==true&&state.similarLoadedAt&&state.similarLoadedUserId===uid&&Date.now()-state.similarLoadedAt<90000&&host&&host.childElementCount)return;
    var requestId=++state.similarRequestId;
    state.similarSeen=Object.create(null);
    state.similarHasMore=false;
    state.similarLoadingMore=false;
    if(!currentUser()&&window.beBackend&&window.beBackend.ready){
      try{await window.BETVFeatures.withTimeout(Promise.resolve(window.beBackend.ready),5000);}catch(_){ }
    }
    if(requestId!==state.similarRequestId||!document.body.classList.contains('community-page-active'))return;
    if(!currentUser()){
      state.similarLoadedUserId='';state.similarLoadedAt=Date.now();
      similarMessage(similarCopy('login'),similarCopy('loginAction'),function(){
        closeCommunity(false);
        var button=document.getElementById('publicAuthAction');
        if(button)button.click();
        else if(window.BETVPublicRoutes)window.BETVPublicRoutes.go('/login');
      });
      return;
    }
    showCommunitySkeleton(host,similarCopy('loading'));
    try{
      var payload=await requestSimilarFans([]);
      if(requestId!==state.similarRequestId||!document.body.classList.contains('community-page-active'))return;
      renderSimilarFans(payload,false);
      state.similarLoadedUserId=uid;state.similarLoadedAt=Date.now();
    }catch(error){
      if(requestId!==state.similarRequestId||!document.body.classList.contains('community-page-active'))return;
      similarMessage(similarCopy('error'),similarCopy('retry'),refreshSimilarFans);
    }
  }

  // Banner escolhido pela pessoa, usado como fundo dos cards do ranking.
  var rankBannerCache=Object.create(null);
  var rankBannerObserver=null;
  function rankBannerUsername(item){return String(item&&item.username||'').replace(/^@/,'').trim().toLowerCase();}
  function rankBannerDirect(item){
    var raw=item&&(item.bannerUrl||item.banner_url||item.profileBannerUrl||item.profile_banner_url);
    if(!raw&&item&&isCurrentProfilePerson(item)){
      var me=currentUser();
      raw=me&&((me.profile&&me.profile.bannerUrl)||me.bannerUrl);
    }
    return safeSimilarImage(raw);
  }
  function resolveRankBanner(item){
    var direct=rankBannerDirect(item);
    if(direct)return Promise.resolve(direct);
    var key=rankBannerUsername(item);
    if(!key)return Promise.resolve('');
    if(rankBannerCache[key])return rankBannerCache[key];
    rankBannerCache[key]=(async function(){
      try{
        await Promise.resolve(window.beBackend&&window.beBackend.ready);
        var client=window.beBackend&&window.beBackend.client;
        if(!client||typeof client.rpc!=='function')throw new Error('banner_backend_unavailable');
        var result=await client.rpc('get_public_profile',{p_username:key});
        if(result&&result.error)throw result.error;
        var row=Array.isArray(result&&result.data)?result.data[0]:(result&&result.data);
        return safeSimilarImage(row&&(row.banner_url||row.bannerUrl));
      }catch(error){delete rankBannerCache[key];return '';}
    })();
    return rankBannerCache[key];
  }
  function paintRankBanner(container,item){
    if(!container||container.dataset.rankBanner==='1')return;
    resolveRankBanner(item).then(function(url){
      if(!url||!container.isConnected||container.dataset.rankBanner==='1')return;
      container.dataset.rankBanner='1';
      var bg=document.createElement('span');bg.className='community-rank-banner';bg.setAttribute('aria-hidden','true');
      var img=document.createElement('img');img.alt='';img.decoding='async';img.loading='lazy';
      img.addEventListener('error',function(){bg.remove();container.classList.remove('has-rank-banner');delete container.dataset.rankBanner;},{once:true});
      img.src=url;bg.appendChild(img);
      container.insertBefore(bg,container.firstChild);
      container.classList.add('has-rank-banner');
    });
  }
  function applyRankBanner(container,item){
    if(!container||!item)return;
    if(rankBannerDirect(item)||typeof window.IntersectionObserver!=='function'){paintRankBanner(container,item);return;}
    if(!rankBannerObserver){
      rankBannerObserver=new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(!entry.isIntersecting)return;
          rankBannerObserver.unobserve(entry.target);
          var data=entry.target.__rankBannerItem;entry.target.__rankBannerItem=null;
          if(data)paintRankBanner(entry.target,data);
        });
      },{rootMargin:'240px 0px'});
    }
    container.__rankBannerItem=item;
    rankBannerObserver.observe(container);
  }
  function setOwnRankBanner(own,url){
    own.style.setProperty('--community-own-banner','url("'+String(url).replace(/["\\]/g,'')+'")');
    own.classList.add('has-profile-banner');
  }

  function renderProfileRanking(rows){
    var host=document.getElementById('communityProfileRanking');if(!host)return;host.innerHTML='';
    if(!Array.isArray(rows)||!rows.length){var empty=document.createElement('div');empty.className='community-ranking-empty';empty.textContent=t('Ainda não há perfis suficientes para este ranking.');host.appendChild(empty);return;}
    rows.forEach(function(item){
      var button=document.createElement('button');button.type='button';button.className='community-ranking-row'+rankToneClass(item)+(isCurrentProfilePerson(item)?' is-current-user':'');
      var pos=document.createElement('span');pos.className='community-rank-number';pos.textContent='#'+String(item.position||'—');button.appendChild(pos);
      button.appendChild(createRankAvatar(item.avatarUrl,item.displayName,item.avatarBorderColor||item.avatar_border_color,item.username));
      var copy=document.createElement('span');copy.className='community-rank-copy';var nameLine=document.createElement('span');nameLine.className='community-rank-name-line';var strong=document.createElement('strong');strong.textContent=String(item.displayName||item.username||'Usuário');nameLine.appendChild(strong);var tagMarkup=communityTagMarkup(item&&item.communityTag);if(tagMarkup){var tagWrap=document.createElement('span');tagWrap.className='community-rank-tag';tagWrap.innerHTML=tagMarkup;nameLine.appendChild(tagWrap);}copy.appendChild(nameLine);var handle=document.createElement('span');handle.className='community-rank-handle';handle.textContent='@'+String(item.username||'usuario').replace(/^@/,'');copy.appendChild(handle);button.appendChild(copy);
      var value=document.createElement('span');value.className='community-rank-value';value.textContent=Number(item.likes)===1?t('1 curtida'):t('{count} curtidas',{count:Number(item.likes)||0});button.appendChild(value);
      button.addEventListener('click',function(){closeCommunity(false);var route='/@'+encodeURIComponent(String(item.username||'').replace(/^@/,''));if(window.BETVPublicRoutes&&typeof window.BETVPublicRoutes.go==='function')window.BETVPublicRoutes.go(route);else location.assign(route);});
      host.appendChild(button);
      applyRankBanner(button,item);
    });
    hydrateRankingAvatarRings(host);
  }

  function renderOwnRanking(hostId,item,visibility){
    var own=document.getElementById(hostId);if(!own)return;own.innerHTML='';
    // O widget da própria pessoa permanece visível mesmo quando ela também aparece na lista pública.
    if(!currentUser()){own.hidden=true;return;}
    if(visibility===false){own.hidden=false;own.className='community-ranking-own is-message';own.textContent=t('Você não está participando dos rankings públicos.');return;}
    if(!item||!item.position){own.hidden=false;own.className='community-ranking-own is-message';own.textContent=t('Ainda não há perfis suficientes para este ranking.');return;}
    own.hidden=false;own.className='community-ranking-own';
    // Banner escolhido pela pessoa: vem no item do ranking ou é buscado no perfil público.
    var bannerToken=(own.__bannerToken=(own.__bannerToken||0)+1);
    own.style.removeProperty('--community-own-banner');own.classList.remove('has-profile-banner');
    var directBanner=rankBannerDirect(item);
    if(directBanner)setOwnRankBanner(own,directBanner);
    else resolveRankBanner(item).then(function(url){
      if(!url||own.__bannerToken!==bannerToken||!own.isConnected||own.classList.contains('is-message'))return;
      setOwnRankBanner(own,url);
    });
    var row=document.createElement('div');row.className='community-ranking-own-row';
    var pos=document.createElement('span');pos.className='community-rank-number';pos.textContent='#'+String(item.position);row.appendChild(pos);
    row.appendChild(createRankAvatar(item.avatarUrl,item.displayName,item.avatarBorderColor||item.avatar_border_color,item.username));
    var copy=document.createElement('span');copy.className='community-rank-copy';var nameLine=document.createElement('span');nameLine.className='community-rank-name-line';var strong=document.createElement('strong');strong.textContent=String(item.displayName||item.username||'Usuário');nameLine.appendChild(strong);var ownTagMarkup=communityTagMarkup(item&&item.communityTag);if(ownTagMarkup){var ownTag=document.createElement('span');ownTag.className='community-rank-tag';ownTag.innerHTML=ownTagMarkup;nameLine.appendChild(ownTag);}copy.appendChild(nameLine);
    var handle=document.createElement('small');handle.className='community-ranking-own-handle';handle.textContent='@'+String(item.username||'').replace(/^@/,'');copy.appendChild(handle);row.appendChild(copy);
    var value=document.createElement('span');value.className='community-rank-value';value.textContent=Number(item.likes)===1?t('1 curtida'):t('{count} curtidas',{count:Number(item.likes)||0});row.appendChild(value);
    own.appendChild(row);
    hydrateRankingAvatarRings(own);
  }

  function renderPayload(payload){
    state.lastPayload=payload||{};
    state.watchedContentIds=Object.create(null);
    (Array.isArray(payload&&payload.recent)?payload.recent:[]).forEach(function(item){var id=String(item&&(item.contentId||item.content_id)||'').trim();if(id)state.watchedContentIds[id]=true;});
    var user=currentUser();
    var recentEmpty=user?t('Os vídeos que você assistir aparecerão aqui.'):t('Entre na sua conta para ver os vídeos assistidos recentemente.');
    renderRail('communityContinueContent',user?(payload.recent||[]):[],recentEmpty,{showWatched:true});
    renderRail('communityFavoritesContent',payload.fanFavorites||[],t('Os favoritos da comunidade aparecerão aqui.'));
    var profileRows=payload.profileRanking||[];
    renderProfileRanking(profileRows);
    renderOwnRanking('communityOwnProfile',payload.myProfilePosition,payload.rankingVisibility!==false,false);
    if(user&&payload.rankingVisibility!==null&&payload.rankingVisibility!==undefined)writeRankingPreference(user.uid,payload.rankingVisibility!==false);
    ['communityContinueContent','communityFavoritesContent','communityProfileRanking','communityOwnProfile'].forEach(function(id){
      var updated=document.getElementById(id);if(updated)applyI18n(updated);
    });
  }

  async function refreshCommunity(force){
    if(!document.body.classList.contains('community-page-active'))return;
    var uid=String(currentUser()&&currentUser().uid||'');
    // A pending request from another session must not block the current user.
    if(state.loading&&state.loadingForUserId===uid)return;
    if(state.lastPayload&&state.lastPayloadUserId!==uid){
      state.lastPayload=null;state.lastPayloadAt=0;
      renderProfileRanking([]);
      renderOwnRanking('communityOwnProfile',null,readRankingPreference(uid),false);
    }
    if(!state.lastPayload){
      ['communityContinueContent','communityFavoritesContent','communityProfileRanking'].forEach(function(id){showCommunitySkeleton(document.getElementById(id),t('Carregando…'));});
    }
    if(force!==true&&state.lastPayload&&state.lastPayloadAt&&state.lastPayloadUserId===uid&&Date.now()-state.lastPayloadAt<60000)return;
    var requestId=++state.requestId;
    var revision=countsRevision;
    state.loading=true;
    state.loadingForUserId=uid;
    document.getElementById("communityLoadError")?.remove();
    var profileLimit=15;
    try{
      var result=await window.BETVFeatures.withTimeout((async function(){
        await Promise.resolve(window.beBackend&&window.beBackend.ready);
        var client=window.beBackend&&window.beBackend.client;
        if(!client||typeof client.rpc!=='function')throw new Error('community_backend_unavailable');
        return client.rpc('get_community_overview',{p_profile_limit:profileLimit});
      })(),8000);
      if(result&&result.error)throw result.error;
      if(requestId!==state.requestId||!document.body.classList.contains('community-page-active')||String(currentUser()&&currentUser().uid||'')!==uid)return;
      if(revision!==countsRevision)return;
      renderPayload(result&&result.data&&typeof result.data==='object'?result.data:{});
      state.lastPayloadAt=Date.now();state.lastPayloadUserId=uid;
    }catch(error){
      if(requestId!==state.requestId||!document.body.classList.contains('community-page-active'))return;
      var retry=document.createElement('button');retry.id='communityLoadError';retry.type='button';retry.className='profile-btn';retry.textContent=t('Tentar novamente');retry.onclick=function(){refreshCommunity(true);};if(page)page.prepend(retry);
      if(state.lastPayload)return;
      renderRail('communityContinueContent' ,[],currentUser()?t('Não foi possível carregar seu histórico agora.'):t('Entre na sua conta para ver os vídeos assistidos recentemente.'));
      renderRail('communityFavoritesContent',[],t('Não foi possível carregar os favoritos da comunidade agora.'));
      renderProfileRanking([]);renderOwnRanking('communityOwnProfile',null,readRankingPreference(currentUser()&&currentUser().uid),false);
    }finally{
      if(requestId===state.requestId){
        state.loading=false;
        state.loadingForUserId='';
        if(revision!==countsRevision&&!document.hidden)refreshCommunity(true);
      }
    }
  }

  async function recordWatchFromPlay(play){
    var user=currentUser();if(!user||!play)return false;
    var recordId=String(play.dataset.recordId||'');if(!validUuid(recordId))return false;
    try{await Promise.resolve(window.beBackend&&window.beBackend.ready);var client=window.beBackend&&window.beBackend.client;if(!client||typeof client.rpc!=='function')return false;var result=await client.rpc('record_community_watch',{p_content_id:recordId});if(result&&result.error)throw result.error;state.lastPayload=null;state.lastPayloadAt=0;return result&&result.data!==false;}catch(error){(void 0);return false;}
  }

  function recordRecentFromPlay(play){
    if(!play)return;
    recordWatchFromPlay(play);
  }

  function mobileAccountItem(action,label,path,extra){
    return '<button type="button" role="menuitem" data-mobile-account="'+action+'"'+(extra||'')+'><span class="mobile-account-label">'+t(label)+'</span><svg class="mobile-account-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg></button>';
  }
  function createMobileAccountMenu(){
    if(document.getElementById('mobileAccountPopover')){mobileMenu=document.getElementById('mobileAccountPopover');return;}
    var trigger=document.getElementById('mobileProfileButton');if(trigger){trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-controls','mobileAccountPopover');trigger.setAttribute('aria-expanded','false');}
    var icons={home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3Z"/>',films:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M17 9h4M3 15h4M17 15h4"/>',videos:'<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2Z"/>',people:'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M15 15a5 5 0 0 1 6 5"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',settings:'<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',heart:'<path d="M20.8 5.6a5.4 5.4 0 0 0-8.8 1 5.4 5.4 0 0 0-8.8 6L12 21l8.8-8.4a5.4 5.4 0 0 0 0-7Z"/>',support:'<path d="M4 13a8 8 0 0 1 16 0v6h-4v-7h4M4 12h4v7H4ZM16 19c0 2-2 3-4 3"/>',install:'<path d="M12 3v11m-4-4 4 4 4-4M5 18v3h14v-3"/>',logout:'<path d="M10 5H4v14h6m5-11 4 4-4 4M19 12H9"/>'};
    var item=mobileAccountItem;
    mobileMenu=document.createElement('div');mobileMenu.className='mobile-account-popover';mobileMenu.id='mobileAccountPopover';mobileMenu.setAttribute('role','menu');mobileMenu.setAttribute('aria-label','Menu');
    // Account, discovery, help and session are distinct mobile menu groups.
    // Keep sign-in with account options and sign-out isolated as a destructive action.
    mobileMenu.innerHTML='<div class="mobile-account-group" role="none">'+
      item('profile','Perfil',icons.user)+
      item('settings','Configurações',icons.settings)+
      item('login','Entrar',icons.user)+'</div>'+
      '<div class="mobile-account-group" role="none">'+
      item('community','Comunidade',icons.people)+
      item('fans','Fãs que apoiam o site',icons.people)+'</div>'+
      '<div class="mobile-account-group" role="none">'+
      item('support','Suporte',icons.support)+
      item('install','Instalar app',icons.install)+'</div>'+
      '<div class="mobile-account-group mobile-account-group-session" role="none">'+
      item('logout','Sair',icons.logout,' class="danger"')+'</div>';
    document.body.appendChild(mobileMenu);applyI18n(mobileMenu);if(typeof window.BETVSyncInstallUi==='function')window.BETVSyncInstallUi();
    mobileMenu.addEventListener('click',function(event){
      var button=event.target.closest('[data-mobile-account]');if(!button)return;
      var action=button.dataset.mobileAccount;closeMobileAccountMenu();
      if(['home','films','videos','search','support'].includes(action)){window.dispatchEvent(new CustomEvent('be:mobile-destination',{detail:{destination:action}}));return;}
      if(action==='fans'){location.assign((window.BETVLocaleURL?window.BETVLocaleURL('/fãs'):'/fãs'));return;}
      if(action==='community'){openCommunity();return;}
      if(action==='notifications'){window.dispatchEvent(new CustomEvent('be:open-notifications'));return;}
      if(action==='billie'){var link=document.querySelector('a[data-open-billie]');if(link)link.click();else if(window.BETVPublicRoutes)window.BETVPublicRoutes.go('/billie-eilish');return;}
      if(action==='login'){var accountAction=document.getElementById('publicAuthAction');if(accountAction)accountAction.click();else if(window.BETVPublicRoutes)window.BETVPublicRoutes.go('/login');return;}
      if(action==='profile'||action==='settings'){var nav=window.BETVNavigation;if(nav&&typeof nav[action==='profile'?'openProfile':'openSettings']==='function')nav[action==='profile'?'openProfile':'openSettings']();else{var original=document.querySelector('#userDropdown [data-public-action="'+action+'"]');if(original)original.click();}return;}
      if(action==='install'){if(typeof window.BETVRequestAppInstall==='function')window.BETVRequestAppInstall();return;}
      if(action==='logout'){var authAction=document.getElementById('publicAuthAction');if(authAction)authAction.click();}
    });
    mobileMenu.addEventListener('keydown',function(event){
      var items=Array.from(mobileMenu.querySelectorAll('[role="menuitem"]')).filter(function(item){return !item.hidden;});
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeMobileAccountMenu();document.getElementById('mobileProfileButton')?.focus();return;}
      if(event.key==='Tab'){closeMobileAccountMenu();return;}
      if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
      event.preventDefault();var index=items.indexOf(document.activeElement);var next=event.key==='Home'?0:event.key==='End'?items.length-1:event.key==='ArrowDown'?(index+1)%items.length:(index-1+items.length)%items.length;items[next]?.focus();
    });
  }
  function positionMobileAccountMenu(){
    if(!mobileMenu)return;var trigger=document.getElementById('mobileProfileButton');if(!trigger)return;
    var rect=trigger.getBoundingClientRect();var viewport=window.visualViewport;
    var height=Math.min(window.innerHeight,viewport&&viewport.height||window.innerHeight);var width=Math.min(260,window.innerWidth-24);
    var top=Math.max(12,Math.min(rect.bottom+8,height-120));
    var alignRight=rect.left+rect.width/2>=window.innerWidth/2;
    var left=alignRight?rect.right-width:rect.left;
    mobileMenu.style.width=width+'px';mobileMenu.style.maxHeight=Math.max(80,height-top-12)+'px';mobileMenu.style.left=Math.max(12,Math.min(left,window.innerWidth-width-12))+'px';mobileMenu.style.top=top+'px';
    mobileMenu.style.transformOrigin=alignRight?'top right':'top left';
  }
  function openMobileAccountMenu(){
    if(!window.matchMedia('(max-width:760px)').matches)return;createMobileAccountMenu();
    var user=currentUser();var expectedSession=false;try{expectedSession=localStorage.getItem('beAuthExpected')==='1'&&Boolean(localStorage.getItem('beSessionUid'));}catch(_){ }
    var loggedIn=Boolean(user)||expectedSession;var guestActive=!loggedIn&&Boolean(window.BETVGuestAccess&&window.BETVGuestAccess.isActive());
    mobileMenu.classList.toggle('is-logged-out',!loggedIn);mobileMenu.classList.toggle('is-guest-account',guestActive);
    mobileMenu.querySelector('[data-mobile-account="login"]').hidden=loggedIn;
    ['profile','settings','logout'].forEach(function(action){mobileMenu.querySelector('[data-mobile-account="'+action+'"]').hidden=!loggedIn;});
    // Avoid a blank, separated sign-out group for visitors.
    mobileMenu.querySelector('.mobile-account-group-session').hidden=!loggedIn;
    var install=mobileMenu.querySelector('[data-mobile-account="install"]');var running=typeof window.BETVIsAppRunning==='function'&&window.BETVIsAppRunning();var installed=typeof window.BETVIsAppInstalled==='function'&&window.BETVIsAppInstalled();
    install.hidden=running;install.querySelector('.mobile-account-label').textContent=installed&&!running?'Abrir app':'Instalar app';install.classList.toggle('is-installed',installed&&!running);
    applyI18n(mobileMenu);positionMobileAccountMenu();document.body.classList.add('mobile-account-menu-open');
    var trigger=document.getElementById('mobileProfileButton');if(trigger)trigger.setAttribute('aria-expanded','true');
    mobileMenu.querySelector('[role="menuitem"]:not([hidden])')?.focus({preventScroll:true});
  }
  function closeMobileAccountMenu(){document.body.classList.remove('mobile-account-menu-open');var trigger=document.getElementById('mobileProfileButton');if(trigger)trigger.setAttribute('aria-expanded','false');}
  function toggleMobileAccountMenu(){if(document.body.classList.contains('mobile-account-menu-open'))closeMobileAccountMenu();else openMobileAccountMenu();}

  async function loadRankingPreference(input,status,user){
    var request=++preferenceRequest;var local=readRankingPreference(user.uid);input.checked=local;
    try{await Promise.resolve(window.beBackend&&window.beBackend.ready);var pref=window.beBackend&&window.beBackend.preferences;if(!pref||typeof pref.get!=='function')return;var row=await pref.get(user.uid,{force:true});if(request!==preferenceRequest||!document.body.contains(input))return;var value=!(row&&row.data&&row.data.communityRankingsPublic===false);writeRankingPreference(user.uid,value);input.checked=value;}catch(_){ }
  }

  function injectPrivacySettings(){
    var body=document.getElementById('settingsPageBody');var panel=body&&body.querySelector('[data-settings-panel="data"]');var user=currentUser();if(!panel||!user||panel.querySelector('.community-privacy-card'))return;
    var card=document.createElement('div');card.className='settings-panel-card community-privacy-card';
    card.innerHTML='<div class="community-privacy-copy"><h2>Rankings da Comunidade</h2><p>Controle sua participação nas classificações públicas da BETV.</p></div><label class="community-privacy-toggle" for="communityRankingVisibility"><span>Participar do ranking público da Comunidade</span><span class="community-privacy-switch"><input id="communityRankingVisibility" type="checkbox"><i aria-hidden="true"></i></span></label><div class="community-privacy-status" id="communityRankingVisibilityStatus" aria-live="polite"></div>';
    panel.appendChild(card);applyI18n(card);
    var input=card.querySelector('#communityRankingVisibility');var status=card.querySelector('#communityRankingVisibilityStatus');loadRankingPreference(input,status,user);
    input.addEventListener('change',async function(){var enabled=input.checked;writeRankingPreference(user.uid,enabled);status.textContent=t('Salvando…');status.className='community-privacy-status';input.disabled=true;try{await Promise.resolve(window.beBackend&&window.beBackend.ready);var pref=window.beBackend&&window.beBackend.preferences;if(!pref||typeof pref.get!=='function'||typeof pref.save!=='function')throw new Error('preferences_unavailable');var current=await pref.get(user.uid,{force:true});var payload=Object.assign({},current&&current.data||{}, {communityRankingsPublic:enabled,updatedAt:new Date().toISOString()});await pref.save(user.uid,payload);if(typeof window.beScheduleUserDataSync==='function')window.beScheduleUserDataSync('community-ranking-privacy');status.textContent=t('Preferência salva.');status.className='community-privacy-status ok';window.dispatchEvent(new CustomEvent('be:community-ranking-visibility',{detail:{enabled:enabled}}));if(document.body.classList.contains('community-page-active'))refreshCommunity(true);}catch(error){input.checked=!enabled;writeRankingPreference(user.uid,!enabled);status.textContent=t('Não foi possível salvar agora.');status.className='community-privacy-status err';}finally{input.disabled=false;}});
  }

  function loadListeningPartyAssets(onReady){
    var style=document.getElementById('betvListeningPartyStyles');
    var communityScript=Array.prototype.slice.call(document.scripts).find(function(node){return node.src.indexOf('/_static/chunks/community.js')!==-1;});
    var revision=String(window.__BETV_ASSET_REV__||window.__BETV_DEPLOYMENT_VERSION__||'').trim();
    if(!revision&&communityScript){try{revision=new URL(communityScript.src,location.href).searchParams.get('rev')||'';}catch(_){}}
    var assetRevision=encodeURIComponent(revision||'community-listening-v2');
    if(!style){style=document.createElement('link');style.id='betvListeningPartyStyles';style.rel='stylesheet';style.href='/_static/styles/listening-party.css?rev='+assetRevision;document.head.appendChild(style);}
    if(window.BETVListeningParty){if(typeof onReady==='function')onReady();return;}
    var script=document.getElementById('betvListeningPartyScript');
    if(script&&script.dataset.loaded==='true'&&script.dataset.revision===assetRevision){if(typeof onReady==='function')onReady();return;}
    if(script&&script.dataset.revision!==assetRevision){script.remove();script=null;window.BETVListeningParty=null;}
    if(script&&(!window.BETVListeningParty||script.dataset.failed==='true')&&script.dataset.loaded!=='true'){script.remove();script=null;}
    if(!script){script=document.createElement('script');script.id='betvListeningPartyScript';script.dataset.revision=assetRevision;script.src='/_static/chunks/listening-party.js?rev='+assetRevision;script.async=false;
      script.onload=function(){script.dataset.loaded='true';if(typeof onReady==='function')onReady();};
      script.onerror=function(){script.dataset.failed='true';var panel=document.querySelector('#communityPage [data-community-panel="listening"]');if(panel)panel.innerHTML='<div class="betv-listening-load-error"><strong>Não foi possível abrir a Listening Party.</strong><p>Atualize a página e tente novamente.</p></div>';};
      document.head.appendChild(script);
    }else if(typeof onReady==='function'){script.addEventListener('load',onReady,{once:true});}
  }
  function activateListeningParty(){
    var panel=document.querySelector('#communityPage [data-community-panel="listening"]');
    if(panel){panel.hidden=false;if(!panel.querySelector('.betv-listening-wrap'))panel.innerHTML='';}
    loadListeningPartyAssets(function(){if(window.BETVListeningParty&&typeof window.BETVListeningParty.open==='function')window.BETVListeningParty.open();});
    if(window.BETVListeningParty&&typeof window.BETVListeningParty.open==='function')window.BETVListeningParty.open();
  }

  function bind(){
    createPage();loadListeningPartyAssets();createMobileAccountMenu();scheduleBoafStreamNotice(1000);window.setTimeout(retryPendingBoafClaim,900);
    var tab=document.querySelector('[data-community-tab]');if(tab)tab.addEventListener('click',function(event){event.preventDefault();openCommunity();});
    // Direct links must show the fan community, never the legal /comunidade page.
    if(String(window.BETVLocalePath?window.BETVLocalePath():location.pathname).replace(/\/+$/,'').toLowerCase()==='/avocados'){
      var openRequestedCommunity=function(){
        if(window.BETVCommunity&&typeof window.BETVCommunity.open==='function')window.BETVCommunity.open();
      };
      if(document.readyState==='complete')window.requestAnimationFrame(openRequestedCommunity);
      else window.addEventListener('load',openRequestedCommunity,{once:true});
    }

    var play=document.getElementById('contentDetailPlay');
    if(play&&play.dataset.communityRecentBound!=='true'){
      play.dataset.communityRecentBound='true';
      play.addEventListener('pointerup',function(){recordRecentFromPlay(play);});
      play.addEventListener('keydown',function(event){if(event.key==='Enter')recordRecentFromPlay(play);});
    }
    document.addEventListener('click',function(event){
      var insideCommunity=event.target&&event.target.closest?event.target.closest('#communityPage'):null;
      if(insideCommunity&&document.body.classList.contains('community-page-active')){
        if(page)page.hidden=false;
        setHomeTab('community');
        return;
      }
      var headerUtility=event.target&&event.target.closest?event.target.closest('#userChip,#notificationButton,#mobileProfileButton,#mobileNotificationButton,#homeSearchToggle,#homeSearchInput,#mobileSearchButton,#mobileSearchInput'):null;
      if(headerUtility)preserveCommunitySurfaceForHeaderUtility();
      if(document.body.classList.contains('mobile-account-menu-open')){var trigger=event.target&&event.target.closest?event.target.closest('#mobileProfileButton'):null;if(!trigger&&mobileMenu&&!mobileMenu.contains(event.target))closeMobileAccountMenu();}
      var profileRoute=event.target&&event.target.closest?event.target.closest('[data-public-action="profile"],[data-public-action="settings"]'):null;
      if(profileRoute&&document.body.classList.contains('community-page-active'))closeCommunity(false);
      var notificationHome=event.target&&event.target.closest?event.target.closest('#notificationPageClose,#notificationPageHome'):null;
      if(notificationHome)setHomeTab('home');
      var nav=event.target&&event.target.closest?event.target.closest('#logoBtn,button[data-home-view],a[data-home-view],[data-public-action="support"],[data-public-action="donate"]'):null;
      if(nav&&!nav.matches('[data-community-tab]')){var target='home';if(nav.dataset&&nav.dataset.homeView)target=nav.dataset.homeView;else if(nav.matches('[data-public-action="support"]'))target='support';closeCommunity(false,target);}
    },true);




    document.addEventListener('input',function(event){
      var searchField=event.target&&event.target.closest?event.target.closest('#homeSearchInput,#mobileSearchInput'):null;
      if(searchField)preserveCommunitySurfaceForHeaderUtility();
    },true);
    document.addEventListener('focusin',function(event){
      var searchField=event.target&&event.target.closest?event.target.closest('#homeSearchInput,#mobileSearchInput'):null;
      if(searchField)preserveCommunitySurfaceForHeaderUtility();
    },true);
    window.addEventListener('be:toggle-mobile-account-menu',toggleMobileAccountMenu);
    window.addEventListener('be:close-notification-menus',closeMobileAccountMenu);
    window.addEventListener('popstate',function(){closeMobileAccountMenu();if(String(window.BETVLocalePath?window.BETVLocalePath():location.pathname).replace(/\/+$/,'').toLowerCase()==='/avocados'){if(!document.body.classList.contains('community-page-active'))openCommunity();return;}if(document.body.classList.contains('community-page-active'))closeCommunity(true);window.setTimeout(function(){if(state.detailReturnToCommunity&&!document.body.classList.contains('detail-page-active')&&!document.body.classList.contains('notification-page-active')&&!document.body.classList.contains('profile-page-active')&&!document.body.classList.contains('settings-page-active')){state.detailReturnToCommunity=false;state.restoreCommunityScrollOnNextOpen=true;openCommunity();return;}if(!document.body.classList.contains('community-page-active')&&!document.body.classList.contains('detail-page-active')&&!document.body.classList.contains('notification-page-active')&&!document.body.classList.contains('profile-page-active')&&!document.body.classList.contains('settings-page-active')&&!document.body.classList.contains('support-page-active')&&!document.body.classList.contains('legal-page-active')&&!document.body.classList.contains('billie-page-active')&&!document.body.classList.contains('donate-page-active')&&!document.body.classList.contains('fans-page-active')&&!document.body.classList.contains('album-page-active'))setHomeTab(catalogTabForView(state.catalogHomeView));},0);});
    window.addEventListener('hashchange',closeMobileAccountMenu);
    window.addEventListener('resize',function(){if(!window.matchMedia('(max-width:760px)').matches)closeMobileAccountMenu();else if(document.body.classList.contains('mobile-account-menu-open'))positionMobileAccountMenu();});
    function syncMobileMenuPosition(){if(document.body.classList.contains('mobile-account-menu-open'))positionMobileAccountMenu();}
    window.addEventListener('resize',alignCommunityHeroWithMobileHeader,{passive:true});
    if(window.visualViewport)window.visualViewport.addEventListener('resize',syncMobileMenuPosition);
    new MutationObserver(syncMobileMenuPosition).observe(document.body,{attributes:true,attributeFilter:['class']});
    document.addEventListener('keydown',function(event){if(event.key==='Escape')closeMobileAccountMenu();});
    var settingsBody=document.getElementById('settingsPageBody');if(settingsBody){new MutationObserver(function(){injectPrivacySettings();}).observe(settingsBody,{childList:true,subtree:true});}
    window.addEventListener('be:i18n-ready', function(){
      if (page) page.querySelectorAll('.community-instagram-post').forEach(localizeInstagramPost);
    });
    window.addEventListener('be:catalog-ready',function(){if(document.body.classList.contains('community-page-active')){toggleCatalogVisibility(true);setHomeTab('community');}});
    window.addEventListener('be:open-config',function(){setTimeout(injectPrivacySettings,0);});
    window.addEventListener('be:user-data-synced',function(event){var user=currentUser();var data=event&&event.detail&&event.detail.data;if(user&&data&&Object.prototype.hasOwnProperty.call(data,'communityRankingsPublic'))writeRankingPreference(user.uid,data.communityRankingsPublic!==false);});
    window.addEventListener('be:community-ranking-visibility',function(event){var user=currentUser();if(user)writeRankingPreference(user.uid,!(event&&event.detail&&event.detail.enabled===false));});
    window.beBackend&&window.beBackend.auth&&window.beBackend.auth.onChange&&window.beBackend.auth.onChange(function(user){setTimeout(injectPrivacySettings,50);var uid=String(user&&user.uid||'');if(uid!==state.lastPayloadUserId){state.lastPayloadAt=0;state.lastPayload=null;}if(state.loading&&uid!==state.loadingForUserId){state.requestId+=1;state.loading=false;state.loadingForUserId='';}if(uid!==state.similarLoadedUserId){state.similarLoadedAt=0;state.similarRequestId+=1;var similarHost=page&&page.querySelector('#communitySimilarContent');if(similarHost)similarHost.replaceChildren();}if(uid!==state.shareProfileUserId){state.shareProfile=null;state.shareProfilePending=null;state.shareProfileUserId='';}renderSharePromotion();if(document.body.classList.contains('community-page-active')){refreshCommunity(true);scheduleSimilarFans();}var active=user&&user.uid?user:currentUser();if(!active||!active.uid){boafNoticeOpenedForUser='';if(boafNoticeTimer){window.clearTimeout(boafNoticeTimer);boafNoticeTimer=0;}hideBoafStreamPanelWithoutDismiss();return;}window.setTimeout(function(){scheduleBoafStreamNotice(350);retryPendingBoafClaim();},450);});
    window.addEventListener('be:community-tag-updated',function(event){
      var detail=event&&event.detail||{};
      var uid=String(currentUser()&&currentUser().uid||'');
      if(uid&&String(detail.userId||'')===uid&&String(detail.tag||'').toLowerCase()==='billie_fan'){
        try{localStorage.setItem('beCommunityTag:'+uid,'billie_fan');}catch(_){}
        renderSharePromotion();
      }
    });
    window.addEventListener('be:profile-refreshed',function(event){
      var profile=event&&event.detail&&event.detail.profile;
      var uid=String(currentUser()&&currentUser().uid||'');
      if(!uid||!profile||String(profile.uid||profile.id||'')!==uid)return;
      state.shareProfileUserId=uid;
      state.shareProfile=profile;
      if(ownsBillieFanTag(profile)){
        try{localStorage.setItem('beCommunityTag:'+uid,'billie_fan');}catch(_){}
      }
      renderSharePromotion();
    });
    window.addEventListener('be:profile-share-campaign-complete',function(){scheduleBoafStreamNotice(300);});
    window.addEventListener('be:profile-favorites-changed',function(){scheduleBoafStreamNotice(300);invalidateCommunitySaveCounts();});
    window.addEventListener('be:favorites-changed',invalidateCommunitySaveCounts);
    window.addEventListener('be:profile-loved-albums-changed',invalidateCommunitySaveCounts);
    document.addEventListener('visibilitychange',refreshVisibleSaveCounts);
    window.addEventListener('focus',refreshVisibleSaveCounts);
    window.setInterval(refreshVisibleSaveCounts,60000);
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();
