// Open interest panel, shared by ZEC Flow and NEAR Flow. Data: ~/zec-flow/oi.py (oi.json), readings in coins.
// Page markup: <div id="oi" data-coin="ZEC" data-web="near/data/oi.json"></div>
// Wrapped in a function: both pages have their own draw() and load(), which must not be overwritten.
(()=>{
const box=document.getElementById('oi'),coin=box.dataset.coin,local=['127.0.0.1','localhost'].includes(location.hostname),src=local?(box.dataset.local||'/x/oi'):box.dataset.web,note=box.dataset.note||'Binance, Bybit, OKX, Hyperliquid and Lighter come from Coinalyze, and Gate from its own data. Lighter is about 1% of the total and its feed sometimes has gaps; the total then uses its nearest known size. Smaller exchanges are not included.';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=(v,d=2)=>{const a=Math.abs(v);return a>=1e9?(a/1e9).toFixed(d)+'B':a>=1e6?(a/1e6).toFixed(a<1e7?2:1)+'M':a>=1e3?(a/1e3).toFixed(a<1e4?1:0)+'K':a.toFixed(0)};
const pct=v=>v==null?'–':(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%',col=v=>v==null?'var(--mute)':v>=0?'var(--buy)':'var(--sell)',price=p=>'$'+(p>=100?p.toLocaleString('en-US',{maximumFractionDigits:0}):p.toFixed(3));
const tipEl=document.getElementById('tip'),untip=()=>tipEl.style.display='none';
let D=null,err='',win=1440;
box.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between"><div><h2>Open interest (futures positions still open)</h2><div class="small mute" id="oisub">Loading…</div></div><div class="seg" role="group" aria-label="Open interest window">${[[240,'4h'],[1440,'24h'],[10080,'7d']].map(([m,l])=>`<button data-m="${m}" aria-pressed="${m==win}">${l}</button>`).join('')}</div></div>
<p id="oihead" style="font-size:20px;font-weight:650;line-height:1.3;margin:14px 0 2px"></p><p id="oimean" style="margin:0"></p>
<svg id="oisvg" height="250" role="img" aria-label="Open interest in ${coin} with price"></svg><div id="oitab" style="overflow-x:auto"></div>
<p class="small mute" style="margin:12px 0 0"><b>Open interest</b> is the size of all futures positions open right now. It goes up when new positions are opened and down when they are closed. Every position has a buyer and a seller, so it shows how much leverage is in the market, not which way people are betting. Changes are counted in ${coin}, so a price move alone doesn't change them. ${esc(note)}</p>`;
const $=id=>document.getElementById(id);
// Only readings with every exchange present, so one missing venue never looks like a drop. Exception: D.optional (Lighter, ~1%):
// its feed has long gaps, so a missing value takes its nearest known size in the total, and its own row shows a dash (p.est).
const series=res=>{let px=null;const opt=D.optional||[],s=Object.entries(D[coin][res]).map(([t,x])=>{px=x.px||px;return{t:+t,v:{...x.v},px,est:{}}});
for(const o of opt){let k=s.find(p=>p.v[o])?.v[o];for(const p of s)if(p.v[o])k=p.v[o];else if(k){p.v[o]=k;p.est[o]=1}}
return s.filter(p=>p.px&&D.venues.every(v=>p.v[v]))};
const sum=p=>D.venues.reduce((a,v)=>a+p.v[v],0);
const before=(m5,h1,last,min)=>{const t=last.t-min*60,s=min<=1440?m5:h1,tol=min<=1440?900:5400;let b=null;for(const p of s)if(Math.abs(p.t-t)<=tol&&(!b||Math.abs(p.t-t)<Math.abs(b.t-t)))b=p;return b};
function draw(){if(!D||!D[coin]){$('oisub').textContent=err||'No open interest data yet.';return}
const m5=series('m5'),h1=series('h1'),last=m5.at(-1)||h1.at(-1);if(!last){$('oisub').textContent='No complete reading yet.';return}
const age=Math.round((Date.now()/1e3-last.t)/60),er=Object.keys(D.errors||{});
$('oisub').textContent=`Updated ${age<1?'just now':age+' min ago'}`+(age>(local?25:90)?' · the tracker may be stuck':'')+(er.length?` · last update had a problem with ${er.join(', ')}`:'');
const wl={240:'4 hours',1440:'24 hours',10080:'7 days'}[win],b=before(m5,h1,last,win),ch=b&&(sum(last)/sum(b)-1)*100,pc=b&&(last.px/b.px-1)*100;
$('oihead').innerHTML=`$${num(sum(last)*last.px)} open`+(b?`, <span style="color:${col(ch)}">${pct(ch)}</span> in ${coin} over ${wl}`:'');
const fl=win>1440?2:1,up=ch>fl,dn=ch<-fl,pu=pc>fl,pd=pc<-fl;
$('oimean').textContent=!b?'':`Price ${pct(pc)}. `+(up&&pu?'New positions are being opened as price rises. That supports the move, but more leverage also means a sharper drop if it reverses.':up&&pd?'New positions are being opened as price falls. That often means new shorts.':dn&&pu?'Price is rising while positions close. That often means shorts buying back, which is weaker than new demand.':dn&&pd?'Positions are closing as price falls. That often means longs are getting out, and leverage is clearing.':up?'Leverage is building while price goes sideways. The next move could be sharper.':dn?'Leverage is coming out while price holds steady.':'Open interest is about flat, so leverage is not adding much to the move.');
const pts=(win>1440?h1:m5).filter(p=>p.t>=last.t-win*60),g=$('oisvg'),w=g.clientWidth,L=62,R=58,iw=w-L-R,T=14,B=212,n=pts.length;
if(n>1){const o=pts.map(sum),lo=Math.min(...o),hi=Math.max(...o),pl=Math.min(...pts.map(p=>p.px)),ph=Math.max(...pts.map(p=>p.px)),t0=pts[0].t,t1=pts.at(-1).t;
const X=t=>L+iw*(t-t0)/(t1-t0),Y=(v,a,z)=>B-(v-a)/((z-a)||1)*(B-T),line=f=>pts.map((p,i)=>X(p.t).toFixed(1)+','+f(p,i).toFixed(1)).join(' '),ol=line((p,i)=>Y(o[i],lo,hi));
const k=Math.max(2,Math.min(8,Math.floor(iw/95)));
g.innerHTML=`<polygon points="${X(t0)},${B} ${ol} ${X(t1)},${B}" fill="var(--buy)" opacity=".1"/><polyline points="${ol}" fill="none" stroke="var(--buy)" stroke-width="2"/><polyline points="${line(p=>Y(p.px,pl,ph))}" fill="none" stroke="var(--ink)" stroke-width="1.5" opacity=".65" stroke-dasharray="4 3"/>`
+[[hi,T],[lo,B]].map(([v,y])=>`<text x="${L-8}" y="${y+4}" text-anchor="end">${num(v,2)}</text>`).join('')+[[ph,T],[pl,B]].map(([v,y])=>`<text x="${w-R+8}" y="${y+4}">${price(v)}</text>`).join('')
+Array.from({length:k},(_,i)=>{const t=t0+(t1-t0)*i/(k-1);return`<text x="${X(t)}" y="234" text-anchor="${i?i==k-1?'end':'middle':'start'}">${new Date(t*1e3).toLocaleString([],win>1440?{month:'short',day:'numeric'}:{hour:'numeric',minute:'2-digit'})}</text>`}).join('')
+`<text x="${L}" y="250"><tspan fill="var(--buy)">━ open interest (${coin}, left)</tspan><tspan dx="14">┅ price (right)</tspan></text><line id="oicur" y1="${T}" y2="${B}" stroke="var(--mute)" visibility="hidden"/>`;
g.onmousemove=e=>{const t=t0+(e.clientX-g.getBoundingClientRect().left-L)/iw*(t1-t0);if(t<t0||t>t1)return g.onmouseleave();const p=pts.reduce((a,q)=>Math.abs(q.t-t)<Math.abs(a.t-t)?q:a);const c=$('oicur');c.setAttribute('x1',X(p.t));c.setAttribute('x2',X(p.t));c.setAttribute('visibility','visible');
tipEl.textContent=`${new Date(p.t*1e3).toLocaleString([],{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}\nOpen    ${num(sum(p))} ${coin}  ($${num(sum(p)*p.px)})\nPrice   ${price(p.px)}`;tipEl.style.display='block';tipEl.style.left=Math.min(e.clientX+14,innerWidth-tipEl.offsetWidth-8)+'px';tipEl.style.top=(e.clientY+14)+'px'};
g.onmouseleave=()=>{const c=$('oicur');if(c)c.setAttribute('visibility','hidden');untip()}}
const cols=[[60,'1h'],[240,'4h'],[1440,'24h'],[10080,'7d']],bs=cols.map(([m])=>before(m5,h1,last,m)),tot=sum(last);
const row=(name,f,c='',ven)=>`<tr class="${c}"><td>${esc(name)}</td><td>$${num(f(last)*last.px)}</td><td>${num(f(last))}</td><td>${Math.round(f(last)/tot*100)}%</td>${bs.map(q=>{const x=q&&!(q.est[ven]||last.est[ven])?(f(last)/f(q)-1)*100:null;return`<td style="color:${col(x)}">${pct(x)}</td>`}).join('')}</tr>`;
$('oitab').innerHTML=`<table><thead><tr><th>Exchange</th><th>Open now</th><th>In ${coin}</th><th>Share</th>${cols.map(c=>`<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${[...D.venues].sort((a,z)=>last.v[z]-last.v[a]).map(v=>row(v,p=>p.v[v],'',v)).join('')}${row('All exchanges',sum,'sum')}</tbody></table>`}
async function load(){try{const r=await fetch(src,{cache:'no-store'});if(!r.ok)throw 0;D=await r.json()}catch{err='Could not load open interest.'}draw()}
box.querySelector('.seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;win=+b.dataset.m;box.querySelectorAll('.seg button').forEach(x=>x.setAttribute('aria-pressed',x==b));draw()};
addEventListener('resize',draw);load();setInterval(load,3e5);
})();
