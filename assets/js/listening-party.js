(function(){
'use strict';
if(window.BETVListeningParty)return;
var state={config:null,people:0,countedAt:0,voted:null,timer:0,interval:0,client:null};
var db=window.beBackend&&window.beBackend.client;
var listeningTranslations={"pt-br":{"missionDone":"Missão concluída","title":"Listening Party","voteThanks":"Obrigado por votar","powered":"Desenvolvido pela Comunidade Billie Eilish","intro":"Junte-se a outros fãs para ouvir, descobrir e apoiar a música da Billie. Cada reprodução ajuda a dar mais visibilidade às faixas.","updating":"Atualizando","config":"Configure a música no painel admin","album":"Listening Party BETV","listeners":"pessoas estão ouvindo","listen":"Ouvir","pollTitle":"Qual música vem a seguir?","pollDesc":"Vote na próxima Listening Party e ajude a escolher a faixa que vamos ouvir juntos.","pollSoon":"As opções da próxima enquete serão anunciadas em breve.","loadError":"Não foi possível carregar a Listening Party","coverAlt":"A capa do álbum será definida pelo administrador","vote":["voto","votos"]},"en-us":{"missionDone":"Mission complete","title":"Listening Party","voteThanks":"Thank you for voting","powered":"Powered by the Billie Eilish Community","intro":"Join other fans to listen, discover and support Billie’s music. Every play helps give tracks more visibility.","updating":"Updating","config":"Set up the song in the admin panel","album":"BETV Listening Party","listeners":"people are listening","listen":"Listen","pollTitle":"What song is next?","pollDesc":"Vote for the next Listening Party and help choose the track we’ll listen to together.","pollSoon":"The next poll options will be announced soon.","loadError":"Could not load the Listening Party","coverAlt":"The album cover will be set by the administrator","vote":["vote","votes"]},"es-419":{"missionDone":"Misión completada","title":"Sesión de escucha","voteThanks":"Gracias por votar","powered":"Impulsado por la Comunidad Billie Eilish","intro":"Únete a otros fans para escuchar, descubrir y apoyar la música de Billie. Cada reproducción ayuda a dar más visibilidad a las canciones.","updating":"Actualizando","config":"Configura la canción en el panel de administración","album":"Listening Party de BETV","listeners":"personas están escuchando","listen":"Escuchar","pollTitle":"¿Qué canción sigue?","pollDesc":"Vota por la próxima Listening Party y ayúdanos a elegir la canción que escucharemos juntos.","pollSoon":"Las opciones de la próxima encuesta se anunciarán pronto.","loadError":"No se pudo cargar la Listening Party","coverAlt":"El administrador añadirá la portada del álbum","vote":["voto","votos"]},"es":{"missionDone":"Misión completada","title":"Sesión de escucha","voteThanks":"Gracias por votar","powered":"Impulsado por la Comunidad Billie Eilish","intro":"Únete a otros fans para escuchar, descubrir y apoyar la música de Billie. Cada reproducción ayuda a dar más visibilidad a las canciones.","updating":"Actualizando","config":"Configura la canción en el panel de administración","album":"Listening Party de BETV","listeners":"personas están escuchando","listen":"Escuchar","pollTitle":"¿Qué canción sigue?","pollDesc":"Vota por la próxima Listening Party y ayúdanos a elegir la canción que escucharemos juntos.","pollSoon":"Las opciones de la próxima encuesta se anunciarán pronto.","loadError":"No se pudo cargar la Listening Party","coverAlt":"El administrador añadirá la portada del álbum","vote":["voto","votos"]},"fr":{"missionDone":"Mission accomplie","title":"Session d’écoute","voteThanks":"Merci d’avoir voté","powered":"Propulsé par la communauté Billie Eilish","intro":"Rejoignez d’autres fans pour écouter, découvrir et soutenir la musique de Billie. Chaque écoute aide à donner plus de visibilité aux titres.","updating":"Mise à jour","config":"Configurez le morceau dans le panneau d’administration","album":"Listening Party BETV","listeners":"personnes écoutent","listen":"Écouter","pollTitle":"Quel sera le prochain morceau ?","pollDesc":"Votez pour la prochaine Listening Party et aidez-nous à choisir le titre que nous écouterons ensemble.","pollSoon":"Les choix du prochain sondage seront bientôt annoncés.","loadError":"Impossible de charger la Listening Party","coverAlt":"La pochette de l’album sera ajoutée par l’administrateur","vote":["vote","votes"]},"it":{"missionDone":"Missione completata","title":"Sessione d’ascolto","voteThanks":"Grazie per aver votato","powered":"Realizzato dalla Community Billie Eilish","intro":"Unisciti agli altri fan per ascoltare, scoprire e supportare la musica di Billie. Ogni riproduzione aiuta a dare maggiore visibilità ai brani.","updating":"Aggiornamento","config":"Configura il brano nel pannello admin","album":"Listening Party BETV","listeners":"persone stanno ascoltando","listen":"Ascolta","pollTitle":"Qual è il prossimo brano?","pollDesc":"Vota la prossima Listening Party e aiutaci a scegliere il brano da ascoltare insieme.","pollSoon":"Le opzioni del prossimo sondaggio saranno annunciate presto.","loadError":"Impossibile caricare la Listening Party","coverAlt":"La copertina dell’album sarà aggiunta dall’amministratore","vote":["voto","voti"]}};
function listeningLang(){var raw=String(window.BETVI18n&&window.BETVI18n.slug||window.BETVLocale&&(window.BETVLocale.contentSlug||window.BETVLocale.slug)||document.documentElement.lang||'pt-br').toLowerCase();return raw.indexOf('en')===0?'en-us':raw.indexOf('es-419')===0?'es-419':raw.indexOf('es')===0?'es':raw.indexOf('fr')===0?'fr':raw.indexOf('it')===0?'it':'pt-br';}
function copy(key){return (listeningTranslations[listeningLang()]||listeningTranslations['pt-br'])[key]||key;}function voteToastFallback(){
 var host=document.getElementById('betvListeningVoteToast');if(host)host.remove();
 var style=document.getElementById('betvListeningVoteToastStyle');
 if(!style){style=document.createElement('style');style.id='betvListeningVoteToastStyle';style.textContent='.betv-listening-vote-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;width:min(92vw,380px);box-sizing:border-box;padding:12px 15px;border:1px solid rgba(255,255,255,.14);border-radius:18px;background:rgba(22,24,30,.96);color:#fff;box-shadow:0 14px 40px rgba(0,0,0,.45);font:inherit;animation:betvListeningVoteIn .3s ease both}.betv-listening-vote-toast .vote-icon{display:grid;place-items:center;flex:none;width:34px;height:34px;border-radius:50%;background:rgba(52,199,89,.17);color:#34c759;font-size:19px}.betv-listening-vote-toast .vote-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}.betv-listening-vote-toast strong{font-size:13.5px;font-weight:800}.betv-listening-vote-toast small{font-size:12px;color:rgba(255,255,255,.7)}.betv-listening-vote-toast .vote-xp{flex:none;color:#34c759;font-size:13px;font-weight:850}@keyframes betvListeningVoteIn{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}@media(max-width:760px){.betv-listening-vote-toast{bottom:calc(92px + env(safe-area-inset-bottom,0px))}}';document.head.appendChild(style);}
 var toast=el('div','betv-listening-vote-toast');toast.id='betvListeningVoteToast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
 var icon=el('span','vote-icon','✓'),copyNode=el('span','vote-copy'),title=el('strong'),sub=el('small'),xp=el('span','vote-xp');
 title.textContent=copy('missionDone');sub.textContent=copy('voteThanks');xp.textContent='+50 XP';copyNode.append(title,sub);toast.append(icon,copyNode,xp);document.body.appendChild(toast);
 setTimeout(function(){if(toast.isConnected)toast.remove();},4600);
}

function el(tag,cls,html){var n=document.createElement(tag);if(cls)n.className=cls;if(html!==undefined)n.innerHTML=html;return n;}
function user(){return window.beBackend&&window.beBackend.auth&&window.beBackend.auth.currentUser;}
function safeUrl(v){try{var u=new URL(String(v||''),location.origin);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch(_){return '';}}
function fmt(n){return new Intl.NumberFormat().format(n);}
function loadConfig(){var b=window.beBackend;return Promise.resolve(b&&b.ready).then(function(){if(!b||!b.client||typeof b.client.rpc!=='function')throw new Error('Serviço de configurações indisponível.');return b.client.rpc('get_public_site_setting',{p_id:'community-listening-party'});}).then(function(res){if(res&&res.error)throw res.error;var data=res&&res.data;if(Array.isArray(data))data=data[0]||{};state.config=data&&typeof data==='object'?data:{};state.error='';return state.config;}).catch(function(error){state.config={};state.error=error&&error.message?error.message:'Falha ao consultar a configuração.';return state.config;});}
function setPoweredTranslation(){var node=document.getElementById('betvListeningPowered');if(node)node.textContent=copy('powered');var title=document.querySelector('#communityPage [data-community-tab="listening"]');if(title){title.setAttribute('aria-label',copy('title'));title.title=copy('title');var label=title.querySelector('.community-glass-tab-label');if(label)label.textContent=copy('title');}var heading=document.querySelector('#communityListeningPanel .betv-listening-heading h2');if(heading)heading.textContent=copy('title');}
function ensureTab(){
 var page=document.getElementById('communityPage'),nav=page&&page.querySelector('.community-glass-tabs');
 if(!page||!nav)return false;
 var tab=nav.querySelector('[data-community-tab="listening"]'),panel=page.querySelector('[data-community-panel="listening"]');
 if(!tab)return false;
 if(!panel){panel=el('div','community-tab-panel community-tab-panel-listening');panel.dataset.communityPanel='listening';panel.hidden=true;nav.insertAdjacentElement('afterend',panel);}
 if(panel.dataset.listeningReady==='true')return true;
 panel.id='communityListeningPanel';
 panel.appendChild(el('section','betv-listening-wrap',
 '<header class="betv-listening-heading"><h2>'+copy('title')+'</h2><p>'+copy('intro')+'</p><small id="betvListeningPowered" class="notranslate" translate="no">'+copy('powered')+'</small></header>'+
 '<div class="betv-listening-updating" id="betvListeningUpdating" role="status"><span class="drive-player-loader" aria-hidden="true"></span><strong>'+copy('updating')+'</strong></div>'+
 '<article class="betv-listening-card" id="betvListeningCard"><div class="betv-listening-widget"><div class="betv-listening-track"><img id="betvListeningCover" alt="" /><div class="betv-listening-meta"><h3 id="betvListeningSong">'+copy('config')+'</h3><p id="betvListeningAlbum">'+copy('album')+'</p></div></div><div class="community-favorite-social betv-listening-avatars" id="betvListenerAvatars" aria-hidden="true"></div></div><div class="betv-listening-actions"><div class="betv-listening-listeners"><strong id="betvListenerCount">1.500</strong><span>'+copy('listeners')+'</span></div><a class="betv-listen-now" id="betvListenNow" href="#" target="_blank" rel="noopener noreferrer">'+copy('listen')+'</a></div></article>'+
 '<section class="betv-poll-card" id="betvPollCard"><div class="betv-poll-top"><div><h2>'+copy('pollTitle')+'</h2><p>'+copy('pollDesc')+'</p></div><strong class="betv-poll-timer" id="betvPollTimer"></strong></div><div id="betvPollOptions" class="betv-poll-options"><p>'+copy('pollSoon')+'</p></div></section>'+
 ''));
 panel.dataset.listeningReady='true';
 setPoweredTranslation();
 loadConfig().then(render);
 return true;
}
function avatars(){
 var host=document.getElementById('betvListenerAvatars');if(!host)return;
 var pool=Array.from(document.querySelectorAll('.community-favorite-faces:not(.betv-faces) img,.community-similar-card img,.community-rank-avatar img')).map(function(img){return img.currentSrc||img.src;}).filter(function(src,i,all){return src&&src.indexOf('default-avatar')<0&&all.indexOf(src)===i;}).sort(function(){return Math.random()-.5;}).slice(0,3);
 while(pool.length<3)pool.push('/_static/media/profile/default-avatar.png');
 var faces=el('span','community-favorite-faces betv-faces');
 pool.forEach(function(src){var face=el('span','community-favorite-face'),img=document.createElement('img');img.src=src;img.alt='';face.appendChild(img);faces.appendChild(face);});
 var countBadge=el('span','community-favorite-count');countBadge.id='betvListenerMoreCount';host.replaceChildren(faces,countBadge);showCount();
}
function showCount(){
 var value=fmt(state.people);
 var n=document.getElementById('betvListenerCount');
 var more=document.getElementById('betvListenerMoreCount');
 if(n)n.textContent=value;
 if(more)more.textContent='+'+value;
}
/* Primeiro acesso mostra 1500; cada novo acesso sorteia outro valor entre 500 e 7000. */
function newVisit(){
 if(Date.now()-state.countedAt<3000)return;state.countedAt=Date.now();
 var last=0;try{last=Number(localStorage.getItem('betvListeners'))||0;}catch(_){}
 var next=1500;if(last||state.people){do{next=500+Math.floor(Math.random()*6501);}while(next===last||next===state.people);}
 state.people=next;try{localStorage.setItem('betvListeners',String(next));}catch(_){}
}
function render(){
 var c=state.config||{},cover=document.getElementById('betvListeningCover');if(!cover)return;
 var hasAdminContent=!!(String(c.songName||c.title||'').trim()||String(c.albumName||'').trim()||safeUrl(c.coverUrl||c.albumImage||c.cover)||safeUrl(c.listenUrl||c.link)||(Array.isArray(c.pollOptions)&&c.pollOptions.length));
 var updating=document.getElementById('betvListeningUpdating'),card=document.getElementById('betvListeningCard'),poll=document.getElementById('betvPollCard');
 if(updating){updating.hidden=hasAdminContent&&!state.error;updating.innerHTML=state.error?'<strong>'+copy('loadError')+'</strong><span>'+String(state.error).replace(/[&<>]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[ch];})+'</span>':'<span class="drive-player-loader" aria-hidden="true"></span><strong>'+copy('updating')+'</strong>';}
 if(card)card.hidden=!hasAdminContent;if(poll)poll.hidden=!hasAdminContent;
 if(!hasAdminContent)return;
 var src=safeUrl(c.coverUrl||c.albumImage||c.cover);if(src){cover.src=src;cover.hidden=false;}else{cover.removeAttribute('src');cover.hidden=false;cover.alt=copy('coverAlt');}
 document.getElementById('betvListeningSong').textContent=c.songName||c.title||copy('config');
 document.getElementById('betvListeningAlbum').textContent=c.albumName||copy('album');
 var listen=document.getElementById('betvListenNow'),url=safeUrl(c.listenUrl||c.link);listen.href=url||'#';listen.hidden=!url;
 if(!state.people)newVisit();avatars();renderPoll(c);countdown(c);
}
function updateListeners(){if(!state.people)return;state.people=Math.max(500,Math.min(7000,state.people+(Math.random()>.48?1:-1)*Math.ceil(Math.random()*3)));showCount();}
/* Totais por opção. Sem resposta do servidor, nada é exibido (nunca números inventados). */
function paintResults(){
 var data=state.results;if(!data||data.pollId!==String((state.config||{}).pollId||''))return;
 var total=0;Object.keys(data.votes).forEach(function(k){total+=data.votes[k];});
 var words=(listeningTranslations[listeningLang()]||listeningTranslations['pt-br']).vote;
 document.querySelectorAll('.betv-poll-option').forEach(function(b){
  var n=data.votes[b.dataset.option]||0,pct=total?Math.round(n*100/total):0;
  b.querySelector('.betv-poll-fill').style.width=pct+'%';
  b.querySelector('small').textContent=fmt(n)+' '+words[n===1?0:1];
  b.querySelector('.betv-poll-percent').textContent=pct+'%';
 });
}
function loadResults(){
 var pollId=String((state.config||{}).pollId||''),client=window.beBackend&&window.beBackend.client;if(!pollId||!client)return;
 Promise.resolve(client.rpc('betv_listening_party_results',{p_poll_id:pollId})).then(function(res){
  if(res.error)throw res.error;var votes={};(res.data||[]).forEach(function(r){votes[r.option_id]=Number(r.votes)||0;});
  state.results={pollId:pollId,votes:votes};paintResults();
 }).catch(function(){});
}
function renderPoll(c){
 var host=document.getElementById('betvPollOptions');if(!host)return;
 var opts=Array.isArray(c.pollOptions)?c.pollOptions:[];var pollId=String(c.pollId||'');state.voted=null;
 var uid=user()&&user().uid;
 if(!pollId||!opts.length){host.innerHTML='<p>'+copy('pollSoon')+'</p>';return;}
 function draw(){host.replaceChildren();opts.forEach(function(name,i){var b=el('button','betv-poll-option');b.type='button';b.dataset.option=String(i);b.innerHTML='<span class="betv-poll-fill" aria-hidden="true"></span><span class="betv-poll-radio"></span><span class="betv-poll-label"><strong></strong><small></small></span><span class="betv-poll-percent"></span>';b.querySelector('strong').textContent=name;b.disabled=!!state.voted||!uid;b.classList.toggle('is-voted',state.voted===String(i));b.addEventListener('click',function(){vote(pollId,String(i));});host.append(b);});paintResults();loadResults();}
 if(!uid){draw();return;}
 var client=window.beBackend&&window.beBackend.client;
 client.rpc('betv_listening_party_my_vote',{p_poll_id:pollId}).then(function(res){if(res.error)throw res.error;state.voted=res.data||null;draw();}).catch(function(){draw();});
}
async function vote(pollId,optionId){
 var client=window.beBackend&&window.beBackend.client;if(!user()||!client)return;
 function lock(){state.voted=optionId;document.querySelectorAll('.betv-poll-option').forEach(function(b){b.disabled=true;b.classList.toggle('is-voted',b.dataset.option===optionId);});}
 document.querySelectorAll('.betv-poll-option').forEach(function(b){b.disabled=true;});
 try{var result=await client.rpc('betv_listening_party_vote',{p_poll_id:pollId,p_option_id:optionId});if(result.error)throw result.error;
  lock();loadResults();if(window.BETVXP&&typeof window.BETVXP.notifyListeningVote==='function')window.BETVXP.notifyListeningVote();else voteToastFallback();if(window.BETVXP&&typeof window.BETVXP.sync==='function')window.BETVXP.sync();
 }catch(e){var msg=String(e&&e.message||'');if(msg.indexOf('already_voted')>=0){lock();loadResults();}else if(msg.indexOf('poll_closed')<0)document.querySelectorAll('.betv-poll-option').forEach(function(b){b.disabled=false;});}
}
function countdown(c){var timer=document.getElementById('betvPollTimer');if(!timer)return;var raw=c.pollResetAt||c.resetAt||'';var end=Date.parse(raw);timer.hidden=!Number.isFinite(end);if(timer.hidden)return;timer.textContent=new Date(end).toLocaleDateString(document.documentElement.lang||navigator.language||'en',{year:'numeric',month:'long',day:'numeric'});}
function start(){if(!ensureTab())return;clearInterval(state.interval);clearInterval(state.timer);state.interval=setInterval(function(){updateListeners();var card=document.getElementById('betvPollCard');if(card&&card.offsetParent&&!document.hidden)loadResults();},4800);state.timer=setInterval(function(){countdown(state.config||{});},1000);countdown(state.config||{});}
window.BETVListeningParty={refresh:function(){if(ensureTab())loadConfig().then(render);},open:function(){newVisit();showCount();if(ensureTab())loadConfig().then(render);}};
document.addEventListener('click',function(event){var button=event.target&&event.target.closest?event.target.closest('#communityPage [data-community-tab="listening"]'):null;if(!button)return;var page=document.getElementById('communityPage'),nav=button.closest('.community-glass-tabs');if(!page||!nav)return;event.preventDefault();event.stopPropagation();nav.querySelectorAll('[data-community-tab]').forEach(function(item){var active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-selected',active?'true':'false');});page.querySelectorAll('[data-community-panel]').forEach(function(panel){panel.hidden=panel.dataset.communityPanel!=='listening';});newVisit();if(ensureTab())loadConfig().then(render);},{capture:true});
window.addEventListener('be:listening-party-updated',function(){loadConfig().then(render);});
var observer=new MutationObserver(function(){if(document.getElementById('communityPage')&&document.querySelector('.community-glass-tabs')&&document.querySelector('[data-community-panel="listening"]')&&!document.querySelector('[data-community-panel="listening"]').dataset.listeningReady)start();});
observer.observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
