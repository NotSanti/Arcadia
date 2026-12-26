import '@fontsource-variable/inter'
import './style.css'
import {sky,art,logo} from './art'
import Peer from 'peerjs'
import {createIcons,Heart,Users,Plus,Hash,ChevronDown,Search,X,Copy,Check,ArrowRight,LayoutGrid} from 'lucide'
const icons=()=>createIcons({icons:{Heart,Users,Plus,Hash,ChevronDown,Search,X,Copy,Check,ArrowRight,LayoutGrid}})
const $=q=>document.querySelector(q), dialog=$('dialog')
const games=['Ghost Hunt','Hot Potato','Sketch Off','Lucky Roll','Alien Alibi','Trivia Royale']
const max=[8,10,8,6,10,12],min=[3,2,2,2,4,2]
const icon=name=>'<i data-lucide="'+name+'"></i>'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let player=localStorage.player||'Guest', hearts=JSON.parse(localStorage.hearts||'[]'), favorites=false
$('main').innerHTML=`<header><strong>${logo}Arcadia</strong><button id="profile"><span aria-hidden="true">🐱</span><em></em>${icon('chevron-down')}</button></header>
<section>${sky}<div><h1>Play together</h1><p>Host a lobby or join friends with a code.</p>
<nav><button class="primary" id="host">${icon('plus')}Host lobby</button><button id="join">${icon('hash')}Join lobby</button></nav></div></section>
<aside><h2>Game library</h2><nav id="tabs" aria-label="Game filters"><button class="active" aria-pressed="true">${icon('layout-grid')}All games</button><button aria-pressed="false">${icon('heart')}Favorites</button></nav><button aria-expanded="false" aria-label="Search games" id="search">${icon('search')}</button></aside>
<input type="search" aria-label="Game title" placeholder="Search games" hidden>
<article></article>`
const search=$('input')
function render(){
$('em').textContent=player
$('article').innerHTML=games.map((g,i)=>favorites&&!hearts.includes(i)||!g.toLowerCase().includes(search.value.trim().toLowerCase())?'':`<div class="card"><button class="game" data-i="${i}"><div class="cover">${art(i)}</div><h3>${g}</h3><small>${icon('users')}${min[i]}–${max[i]} players</small></button><button data-heart="${i}" aria-pressed="${hearts.includes(i)}" aria-label="Favorite ${g}">${icon('heart')}</button></div>`).join('')||'<p>'+(search.value?'No matching games.':'Tap a heart to save a game here.')+'</p>'
icons()
}
render()
$('#search').onclick=()=>{search.hidden=!search.hidden;$('#search').setAttribute('aria-expanded',!search.hidden);search.value='';render();if(!search.hidden)search.focus()}
search.oninput=render
$('#tabs').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{favorites=!!i;$('#tabs .active').setAttribute('aria-pressed',false);b.setAttribute('aria-pressed',true);$('#tabs .active').classList.remove('active');b.className='active';render()})
$('article').onclick=e=>{
let b=e.target.closest('button')
if(!b)return
if(b.dataset.i!=null)return details(+b.dataset.i)
let i=+b.dataset.heart
hearts=hearts.includes(i)?hearts.filter(x=>x!==i):[...hearts,i]
localStorage.hearts=JSON.stringify(hearts);render();(document.querySelector('[data-heart="'+i+'"]')||document.querySelector('#tabs .active')).focus({preventScroll:true})
}
function modal(title,html){
dialog.oncancel=null;dialog.setAttribute('aria-label',title)
dialog.innerHTML=`<button id="close" aria-label="Close">${icon('x')}</button><h2>${title}</h2>${html}`
$('#close').onclick=()=>dialog.close()
if(!dialog.open)dialog.showModal()
icons()
}
$('#profile').onclick=()=>{
modal('Player profile',`<form><label>Display name<input required maxlength="20" value="${esc(player)}"></label><button class="primary">Save name</button></form>`)
$('form').onsubmit=e=>{e.preventDefault();player=localStorage.player=$('form input').value.trim()||'Guest';render();dialog.close()}
}
$('#host').onclick=()=>{modal('Host lobby', '<p>Choose a game for your lobby.</p>'+games.map((g,i)=>`<button class="row">${art(i)}${g}${icon('arrow-right')}</button>`).join(''));dialog.querySelectorAll('.row').forEach((b,i)=>b.onclick=()=>details(i))}
function details(i){
modal(games[i],`<div class="cover">${art(i)}</div><p>${min[i]}–${max[i]} players · Lobby preview only. Gameplay is coming later.</p><button class="primary" id="start">Host lobby</button><button id="enter">Join with code</button>`)
$('#start').onclick=()=>connect(i)
$('#enter').onclick=()=>join(i)
}
$('#join').onclick=()=>join()
function join(i){
modal('Join lobby',`<form><label>${games[i]||'Enter the six-character lobby code'}<input autofocus class="pin" placeholder="ABC123" required maxlength="6" pattern="[a-zA-Z0-9]{6}" autocomplete="off" autocapitalize="characters"></label><button class="primary">Join lobby</button></form>`)
$('form').onsubmit=e=>{e.preventDefault();connect(i,$('form input').value.toUpperCase())}
}
let peer,timer
function cleanup(){
clearTimeout(timer);const old=peer;peer=null;old?.destroy();sessionStorage.removeItem('room')
}
dialog.onclose=cleanup
function connect(i,invite){
cleanup()
const code=invite||Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
const id='arcadia-v1-'+code
modal(invite?'Joining lobby…':'Creating lobby…','<p>Connecting to the signaling service…</p>')
const p=peer=invite?new Peer():new Peer(id)
function fail(message){
if(peer!==p)return
cleanup();modal('Lobby unavailable','<p>'+message+'</p><button class="primary" id="retry">Try again</button>')
$('#retry').onclick=()=>invite?join(i):connect(i)
}
timer=setTimeout(()=>fail('Connection timed out. Check your network and try again.'),16000)
p.on('error',e=>{
if(!invite&&['peer-unavailable','webrtc'].includes(e.type))return
fail(e.type==='peer-unavailable'?'Check the lobby code and make sure the host is online.':'Could not connect. Check your network or try another connection.')
})
p.on('disconnected',()=>{if(!invite)fail('The host lost contact with the signaling service.')})
function show(game,names){
if(p!==peer)return
clearTimeout(timer)
sessionStorage.room=JSON.stringify({game,code,names})
modal(games[game],`<p>Lobby code · Tap to copy</p><button id="code">${code} ${icon('copy')}</button><p>Players · ${names.length}/${max[game]}</p><ul>${names.map((n,j)=>'<li>'+esc(n)+(j?'':' · Host')+'</li>').join('')}</ul><p>Keep this tab open to stay connected. Gameplay is coming later.</p><button id="leave">${invite?'Leave':'End'} lobby</button>`)
$('#close').hidden=true
dialog.oncancel=e=>{if(peer)e.preventDefault()}
$('#leave').onclick=()=>dialog.close()
$('#code').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(code);b.innerHTML=code+icon('check');icons()}catch{b.textContent=code+' · Copy manually'}}
}
const guests=new Map()
function broadcast(){
const names=[player,...guests.values()]
show(i,names)
guests.forEach((_,c)=>c.send({game:i,names}))
}
p.on('connection',c=>{
if(invite)return c.close()
c.on('open',()=>{
if(peer!==p)return
if(guests.size>=max[i]-1||c.metadata?.game!=null&&c.metadata.game!==i){
c.send({error:guests.size>=max[i]-1?'full':'game'});setTimeout(()=>c.close(),500);return
}
guests.set(c,String(c.metadata?.player||'Guest').slice(0,20));broadcast()
})
const remove=()=>{if(peer===p&&guests.delete(c))broadcast()}
c.on('close',remove);c.on('error',remove)
})
p.on('open',()=>{
if(peer!==p)return
if(!invite)return broadcast()
const c=p.connect(id,{reliable:true,metadata:{player,game:i}})
c.on('data',data=>{
if(data?.error)return fail(data.error==='full'?'This lobby is full.':'This code belongs to a different game.')
if(Number.isInteger(data?.game)&&games[data.game]&&Array.isArray(data.names)&&data.names.length<=max[data.game]&&data.names.every(n=>typeof n==='string'&&n.length<=20))show(data.game,data.names)
})
c.on('close',()=>fail('The host ended the lobby or disconnected.'))
c.on('error',()=>fail('The peer connection failed.'))
})
}
window.addEventListener('pagehide',cleanup)
