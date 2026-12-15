(function(){
'use strict';
if(window.BETVListeningParty)return;
var state={config:null,people:284,voted:null,timer:0,interval:0,client:null};
var db=window.beBackend&&window.beBackend.client;
function el(tag,cls,html){var n=document.createElement(tag);if(cls)n.className=cls;if(html!==undefined)n.innerHTML=html;return n;}
function user(){return window.beBackend&&window.beBackend.auth&&window.beBackend.auth.currentUser;}
function safeUrl(v){try{var u=new URL(String(v||''),location.origin);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch(_){return '';}}
function fmt(n){return new Intl.NumberFormat().format(n);}
function loadConfig(){var b=window.beBackend;return Promise.resolve(b&&b.ready).then(function(){if(!b||!b.client||typeof b.client.rpc!=='function')throw new Error('Serviço de configurações indisponível.');return b.client.rpc('get_public_site_setting',{p_id:'community-listening-party'});}).then(function(res){if(res&&res.error)throw res.error;var data=res&&res.data;if(Array.isArray(data))data=data[0]||{};state.config=data&&typeof data==='object'?data:{};state.error='';return state.config;}).catch(function(error){state.config={};state.error=error&&error.message?error.message:'Falha ao consultar a configuração.';return state.config;});}
function setPoweredTranslation(){var node=document.getElementById('betvListeningPowered');if(!node)return;var lang=String(document.documentElement.lang||navigator.language||'en').toLowerCase();var value=lang.indexOf('pt')===0?'Desenvolvido pela Comunidade Billie Eilish':lang.indexOf('es')===0?'Impulsado por la Comunidad Billie Eilish':lang.indexOf('fr')===0?'Propulsé par la communauté Billie Eilish':lang.indexOf('it')===0?'A cura della Community Billie Eilish':'Powered by Community Billie Eilish';node.textContent=value;}
function ensureTab(){
 var page=document.getElementById('communityPage'),nav=page&&page.querySelector('.community-glass-tabs');
 if(!page||!nav)return false;
 var tab=nav.querySelector('[data-community-tab="listening"]'),panel=page.querySelector('[data-community-panel="listening"]');
 if(!tab)return false;
 if(!panel){panel=el('div','community-tab-panel community-tab-panel-listening');panel.dataset.communityPanel='listening';panel.hidden=true;nav.insertAdjacentElement('afterend',panel);}
 if(panel.dataset.listeningReady==='true')return true;
 panel.id='communityListeningPanel';
 panel.appendChild(el('section','betv-listening-wrap',
 '<header class="betv-listening-heading"><h2>Listening Party</h2><p>Join other fans to listen, discover and support Billie&#39;s music. Each playback helps give tracks more visibility.</p><small id="betvListeningPowered">Powered by Community Billie Eilish</small></header>'+
 '<div class="betv-listening-updating" id="betvListeningUpdating" role="status"><span class="drive-player-loader" aria-hidden="true"></span><strong>Atualizando</strong></div>'+
 '<article class="betv-listening-card" id="betvListeningCard"><div class="betv-listening-track"><img id="betvListeningCover" alt="Capa do álbum" /><div class="betv-listening-meta"><span class="betv-live-pill"><i></i> AO VIVO</span><h3 id="betvListeningSong">Configure a música no painel admin</h3><p id="betvListeningAlbum">Listening Party BETV</p></div></div><div class="betv-listening-bottom"><div class="betv-listening-listeners"><strong>Junte-se a</strong><b id="betvListenerCount">284</b><span>pessoas que estão ouvindo</span></div><div class="betv-listening-avatars" id="betvListenerAvatars" aria-label="Listening Party listeners"></div></div><a class="betv-listen-now" id="betvListenNow" href="#" target="_blank" rel="noopener noreferrer">Ouvir agora <span>↗</span></a></article>'+
 '<section class="betv-poll-card" id="betvPollCard"><div class="betv-poll-top"><div><span class="betv-eyebrow">VOCÊ ESCOLHE</span><h2>Qual música vem a seguir?</h2><p>Vote na próxima Listening Party e ajude a escolher a faixa que vamos ouvir juntos.</p></div><div class="betv-poll-timer"><span>REINICIA EM</span><strong id="betvPollTimer">--:--:--</strong></div></div><div id="betvPollOptions" class="betv-poll-options"><p>As opções da próxima enquete serão anunciadas em breve.</p></div><p class="betv-poll-reward">✦ Cada voto vale <strong>+100 XP</strong>. Você pode votar uma única vez e não poderá alterar sua escolha.</p><p class="betv-poll-status" id="betvPollStatus" role="status" aria-live="polite"></p></section>'+
 ''));
 panel.dataset.listeningReady='true';
 setPoweredTranslation();
 loadConfig().then(render);
 return true;
}
function avatars(){
 var host=document.getElementById('betvListenerAvatars');if(!host)return;
 var pool=Array.from(document.querySelectorAll('.community-favorite-face img,.community-similar-card img,.community-rank-avatar img')).map(function(img){return img.currentSrc||img.src;}).filter(function(src,i,all){return src&&all.indexOf(src)===i;});
 var fallback=['BE','♡','♫','✦','B','☾','E'];
 var chosen=pool.length?pool.sort(function(){return Math.random()-.5;}).slice(0,4):fallback.sort(function(){return Math.random()-.5;}).slice(0,4);
 host.replaceChildren();var plus=document.createElement('span');plus.className='betv-listener-plus';plus.textContent='+';plus.setAttribute('aria-hidden','true');host.appendChild(plus);
 var faces=document.createElement('span');faces.className='community-favorite-faces';
 chosen.forEach(function(item,i){var face=document.createElement('span');face.className='community-favorite-face betv-listener-face';if(pool.length){var img=document.createElement('img');img.src=item;img.alt='';img.loading='lazy';face.appendChild(img);}else{face.classList.add('betv-listener-fallback','betv-avatar-'+i);face.textContent=item;}faces.appendChild(face);});host.appendChild(faces);
}
function render(){
 var c=state.config||{},cover=document.getElementById('betvListeningCover');if(!cover)return;
 var hasAdminContent=!!(String(c.songName||c.title||'').trim()||String(c.albumName||'').trim()||safeUrl(c.coverUrl||c.albumImage||c.cover)||safeUrl(c.listenUrl||c.link)||(Array.isArray(c.pollOptions)&&c.pollOptions.length));
 var updating=document.getElementById('betvListeningUpdating'),card=document.getElementById('betvListeningCard'),poll=document.getElementById('betvPollCard');
 if(updating){updating.hidden=hasAdminContent&&!state.error;updating.innerHTML=state.error?'<strong>Não foi possível carregar a Listening Party</strong><span>'+String(state.error).replace(/[&<>]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[ch];})+'</span>':'<span class="drive-player-loader" aria-hidden="true"></span><strong>Atualizando</strong>';}
 if(card)card.hidden=!hasAdminContent;if(poll)poll.hidden=!hasAdminContent;
 if(!hasAdminContent)return;
 var src=safeUrl(c.coverUrl||c.albumImage||c.cover);if(src){cover.src=src;cover.hidden=false;}else{cover.removeAttribute('src');cover.hidden=false;cover.alt='Capa do álbum será definida pelo administrador';}
 document.getElementById('betvListeningSong').textContent=c.songName||c.title||'Configure a música no painel admin';
 document.getElementById('betvListeningAlbum').textContent=c.albumName||'Listening Party BETV';
 var listen=document.getElementById('betvListenNow'),url=safeUrl(c.listenUrl||c.link);listen.href=url||'#';listen.hidden=!url;
 state.people=Number(c.initialListeners)||284;updateListeners();renderPoll(c);
}
function updateListeners(){var n=document.getElementById('betvListenerCount');if(!n)return;state.people=Math.max(126,Math.min(9999,state.people+(Math.random()>.48?1:-1)*Math.ceil(Math.random()*3)));n.textContent=fmt(state.people);avatars();}
function renderPoll(c){
 var host=document.getElementById('betvPollOptions');if(!host)return;
 var opts=Array.isArray(c.pollOptions)?c.pollOptions:[];var pollId=String(c.pollId||'');state.voted=null;
 var uid=user()&&user().uid;
 if(!pollId||!opts.length){host.innerHTML='<p>As opções da próxima enquete serão anunciadas em breve.</p>';return;}
 function draw(){host.replaceChildren();opts.forEach(function(name,i){var b=el('button','betv-poll-option');b.type='button';b.dataset.option=String(i);b.innerHTML='<span class="betv-poll-radio"></span><strong></strong><span class="betv-poll-check">›</span>';b.querySelector('strong').textContent=name;b.disabled=!!state.voted||!uid;b.classList.toggle('is-voted',state.voted===String(i));b.addEventListener('click',function(){vote(pollId,String(i),name,b);});host.append(b);});}
 if(!uid){draw();document.getElementById('betvPollStatus').textContent='Entre na sua conta para participar da enquete.';return;}
 var client=window.beBackend&&window.beBackend.client;
 client.rpc('betv_listening_party_my_vote',{p_poll_id:pollId}).then(function(res){if(res.error)throw res.error;state.voted=res.data||null;draw();document.getElementById('betvPollStatus').textContent=state.voted?'Seu voto já foi registrado. Você recebeu 100 XP.':'Escolha uma música para votar.';}).catch(function(){draw();document.getElementById('betvPollStatus').textContent='Não foi possível verificar seu voto agora.';});
}
async function vote(pollId,optionId,name,button){
 var client=window.beBackend&&window.beBackend.client,status=document.getElementById('betvPollStatus');
 if(!user()||!client){status.textContent='Entre na sua conta para votar.';return;}
 button.disabled=true;status.textContent='Registrando seu voto…';
 try{var result=await client.rpc('betv_listening_party_vote',{p_poll_id:pollId,p_option_id:optionId});if(result.error)throw result.error;
 state.voted=optionId;document.querySelectorAll('.betv-poll-option').forEach(function(b){b.disabled=true;b.classList.toggle('is-voted',b.dataset.option===optionId);});
 status.textContent='Voto registrado em “'+name+'”. +100 XP adicionados à sua carteira!';
 if(window.BETVXP&&typeof window.BETVXP.sync==='function')window.BETVXP.sync();
 }catch(e){button.disabled=false;status.textContent=e&&e.message&&e.message.includes('already_voted')?'Você já votou nesta enquete.':e&&e.message&&e.message.includes('poll_closed')?'Esta enquete foi encerrada.':'Não foi possível registrar o voto. Tente novamente.';}
}
function countdown(c){var timer=document.getElementById('betvPollTimer');if(!timer)return;var end=Date.parse(c.pollResetAt||c.resetAt||'');if(!Number.isFinite(end)){timer.textContent='A definir';return;}var left=Math.max(0,end-Date.now());var h=Math.floor(left/3600000),m=Math.floor(left%3600000/60000),s=Math.floor(left%60000/1000);timer.textContent=[h,m,s].map(function(x){return String(x).padStart(2,'0');}).join(':');}
function start(){if(!ensureTab())return;clearInterval(state.interval);state.interval=setInterval(updateListeners,4800);state.timer=setInterval(function(){countdown(state.config||{});},1000);countdown(state.config||{});}
window.BETVListeningParty={refresh:function(){if(ensureTab())loadConfig().then(render);},open:function(){if(ensureTab())loadConfig().then(render);}};
document.addEventListener('click',function(event){var button=event.target&&event.target.closest?event.target.closest('#communityPage [data-community-tab="listening"]'):null;if(!button)return;var page=document.getElementById('communityPage'),nav=button.closest('.community-glass-tabs');if(!page||!nav)return;event.preventDefault();event.stopPropagation();nav.querySelectorAll('[data-community-tab]').forEach(function(item){var active=item===button;item.classList.toggle('is-active',active);item.setAttribute('aria-selected',active?'true':'false');});page.querySelectorAll('[data-community-panel]').forEach(function(panel){panel.hidden=panel.dataset.communityPanel!=='listening';});if(ensureTab())loadConfig().then(render);},{capture:true});
window.addEventListener('be:listening-party-updated',function(){loadConfig().then(render);});
var observer=new MutationObserver(function(){if(document.getElementById('communityPage')&&document.querySelector('.community-glass-tabs')&&document.querySelector('[data-community-panel="listening"]')&&!document.querySelector('[data-community-panel="listening"]').dataset.listeningReady)start();});
observer.observe(document.documentElement,{childList:true,subtree:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
