let seed=87
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function stars(w,h,n){
return Array.from({length:n},(_,i)=>{
let x=rand()*w,y=rand()*h
return i%8?'<circle fill="white" cx="'+x+'" cy="'+y+'" r="'+(rand()*1.55+.4)+'" opacity="'+rand()+'"/>':'<path transform="translate('+x+' '+y+') scale('+(rand()+.4)+')" fill="#fff6cc" d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7"/>'
}).join('')
}
export const sky=`<svg viewBox="0 0 1080 300" preserveAspectRatio="xMaxYMid slice"><defs>
<radialGradient id="sky" cx=".77" cy=".9" r=".76"><stop stop-color="#ffa7b8"/><stop offset=".39" stop-color="#915ce6"/><stop offset=".76" stop-color="#47359c"/><stop offset="1" stop-color="#282158"/></radialGradient>
<linearGradient id="planet" x2=".3" y2="1"><stop stop-color="#fff1b1"/><stop offset=".35" stop-color="#ffad95"/><stop offset=".65" stop-color="#ff78ae"/><stop offset="1" stop-color="#8336cd"/></linearGradient>
<clipPath id="orb"><circle r="102"/></clipPath>
<linearGradient id="ring"><stop stop-color="#d08cfe"/><stop offset=".5" stop-color="#fff1bf"/><stop offset="1" stop-color="#ff99da"/></linearGradient>
</defs><path fill="url(#sky)" d="M0 0H1080V300H0z"/>${stars(1080,300,165)}
<path fill="#fff" opacity=".65" d="M530 112l134 -63 -130 67zM931 62l112 -54 -109 57zM405 206l76 -39 -74 41z"/>
<g transform="translate(811 144) rotate(-21)">
<ellipse rx="204" ry="33" stroke="#ffa4d8" stroke-width="10" fill="none"/>
<circle r="102" fill="url(#planet)"/>
<g clip-path="url(#orb)" fill="none" stroke="#fff6bd" opacity=".24"><path stroke-width="14" d="M-110 -64Q0 -30 112 -64M-110 11Q0 39 110 11"/><path stroke-width="5" d="M-110 -50Q0 -16 112 -50M-110 26Q0 54 110 26"/><path stroke-width="23" d="M-110 52Q0 89 110 52"/></g>
<path d="M-199 -7A204 33 0 1 0 199 -7" stroke="url(#ring)" stroke-width="13" fill="none"/>
<path d="M-109 -37A230 44 0 1 0 109 -37" stroke="#ffcded" fill="none"/></g>
<circle cx="572" cy="173" r="23" fill="url(#planet)"/><circle cx="993" cy="180" r="10" fill="#ffcfbc"/>
<path fill="#6037ac" d="M0 290L472 266 602 224 684 263 774 278 955 216 988 224 1080 171V300H0"/>
<path fill="#382277" d="M0 284L549 249 734 296 914 255 980 245 1080 200V300H0"/>
<path fill="#211949" d="M0 300V256L330 274 410 257 622 300H810L990 265 1080 239V300"/></svg>`
const shapes=[
`<path fill="url(#a0)" d="M-70 55V-9a70 70 0 0 1 140 0V58Q68 81 44 61Q32 48 18 64Q3 80 -15 64Q-30 48 -44 61Q-70 83 -70 55"/>
<ellipse cx="-19" cy="-14" rx="9" ry="16"/><ellipse cx="26" cy="-14" rx="9" ry="16"/><ellipse cx="5" cy="14" rx="11" ry="14"/><path stroke="#ffa1cc" stroke-width="10" stroke-linecap="round" d="M-41 4h11M36 4h11"/>`,
`<path stroke="#452541" stroke-width="10" fill="none" d="M29 -37Q23 -86 59 -79T91 -91"/><path fill="#fff7a9" d="M91 -131l6 31 28 -13 -18 23 26 14 -33 -2 -5 29 -10 -28 -29 4 21 -17 -18 -24 27 13z"/><rect x="1" y="-64" width="45" height="41" rx="8" transform="rotate(20)" fill="#302343"/><circle cy="15" r="73" fill="url(#a1)"/><path d="M-50 -7Q-45 -19 -29 -26" stroke="white" stroke-width="11" stroke-linecap="round" fill="none"/><path fill="#ffb24f" d="M20 -17l-34 43h18l-11 32 37 -45H12z"/>`,
`<g transform="rotate(46)"><rect x="-29" y="-109" width="58" height="175" rx="13" fill="#ff7798"/><path fill="url(#a2)" d="M-29 -61H29V60L0 112 -29 60Z"/><path fill="#ff9846" d="M10 -61H29V60H10Z"/><path fill="#fff1cd" d="M-29 60L-12 53 0 60 14 53 29 60 0 112Z"/><path d="M-11 92H11L0 112"/><rect x="-31" y="-79" width="62" height="21" rx="5" fill="#e0eeff"/></g>`,
`<rect x="-72" y="-65" width="144" height="144" rx="32" fill="#fab1dd"/><rect x="-72" y="-78" width="144" height="144" rx="32" fill="url(#a3)"/>${[-40,40].flatMap(x=>[-46,34].map(y=>'<circle cx="'+x+'" cy="'+y+'" r="14"/>')).join('')}<circle cy="-6" r="14"/>`,
`<path fill="#adffec" opacity=".45" d="M-33 15L-92 120H92L33 15"/><ellipse rx="100" ry="36" cy="18"/><ellipse rx="99" ry="33" cy="7" fill="url(#a4)"/><path fill="#aaffec" d="M-57 0a57 65 0 0 1 114 0Q0 28 -57 0"/><ellipse cx="-18" cy="-22" rx="6" ry="11"/><ellipse cx="18" cy="-22" rx="6" ry="11"/>`,
`<path fill="url(#a5)" d="M-69 58L-95 -48 -38 -12 0 -78 38 -12 95 -48 69 58Q0 76 -69 58"/><path fill="#ff696a" d="M0 -16L17 8 0 32 -17 8"/><path stroke="#ffac40" stroke-width="9" d="M-69 47Q0 61 69 47" fill="none"/>`]
export function art(i){
let [a,b,c,d]=['ad83ff 4931a1 ffffff c7acff','ffaa5c d83357 70668a 15132f','55e7da 087595 fff990 ffb82e','ff99c9 b42b82 ffffff ffeefa','6eb2ff 3636a4 ffffff 9f8cea','ffd269 e46b36 fff99a ffb826'][i].split(' ')
return `<svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="b${i}" x2=".35" y2="1"><stop stop-color="#${a}"/><stop offset="1" stop-color="#${b}"/></linearGradient><radialGradient id="a${i}" cx=".3" cy=".15" r=".84"><stop stop-color="#${c}"/><stop offset="1" stop-color="#${d}"/></radialGradient></defs><path fill="url(#b${i})" d="M0 0H400V210H0Z"/><g opacity=".09" fill="white">${Array.from({length:14},(_,n)=>'<path transform="translate(200 110) rotate('+n*26+')" d="M0 0L-25 -300H25Z"/>').join('')}</g>${stars(400,210,36)}<g fill="#281944" transform="translate(200 108) rotate(${[-11,6,0,15,-10,-12][i]}) scale(.89)" style="filter:drop-shadow(0 9px 6px #25104340)">${shapes[i]}</g></svg>`
}
