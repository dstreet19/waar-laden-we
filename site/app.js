{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),eur=n=>'€ '+n.toFixed(2).replace('.',','),nl=(n,d=1)=>n.toFixed(d).replace('.',',');
// Tarieven per kWh incl. btw, nagekeken op 24-12-2026. ac/dc null = geen vast tarief gepubliceerd: dan geldt de paalprijs.
const PASS=[
{id:'lidl',n:'Lidl Plus',re:/\blidl\b/i,ac:.38,dc:.55,m:0,d:'Gratis app. Traag € 0,38, snel € 0,55.'},
{id:'dats',n:'DATS 24-laadpas',re:/dats ?24/i,ac:.40,dc:.60,m:1.99,d:'€ 1,99 per maand. Traag € 0,40, snel € 0,60.'},
{id:'ev',n:'EnergyVision',re:/energy ?(vision|drive)/i,ac:null,dc:.42,m:0,d:'App of pas. Snel € 0,42. Na 45 minuten € 0,33 per minuut.',idle:[45,.33]},
{id:'electra',n:'Electra',re:/^electra\b/i,ac:null,dc:.54,m:0,d:'Gratis app. Richtprijs € 0,54, wisselt per uur.'},
{id:'fast',n:'Fastned',re:/fastned/i,ac:null,dc:.69,m:0,d:'Gratis app. Snel € 0,69.'},
{id:'allego',n:'Allego Smart',re:/allego/i,ac:null,dc:.69,m:0,d:'Gratis app. Snel € 0,69.'},
{id:'ionity',n:'IONITY',re:/ionity/i,ac:null,dc:.71,m:0,d:'Gratis app. Snel € 0,71.'}];
const SAFE={'lidl.be':'Lidl','dats24.be':'DATS 24','energyvision.be':'EnergyVision','go-electra.com':'Electra','fastnedcharging.com':'Fastned','allego.eu':'Allego','ionity.eu':'IONITY','mobilityplus.be':'MobilityPlus','50five.com':'50five'};
const TOWN=[['Brugge',51.209,3.225],['Oostende',51.225,2.919],['Gent',51.054,3.722],['Antwerpen',51.219,4.402],['Brussel',50.847,4.352],['Leuven',50.879,4.701],['Hasselt',50.931,5.338],['Kortrijk',50.828,3.265],['Mechelen',51.028,4.48],['Turnhout',51.323,4.945],['Genk',50.965,5.501],['Aalst',50.938,4.04],['Roeselare',50.946,3.123],['Sint-Niklaas',51.165,4.143],['Geel',51.162,4.99],['Ieper',50.851,2.886]];
let st={dc:0,nu:30,tot:80,rad:5,p:['lidl','ev','electra'],at:null};try{st={...st,...JSON.parse(localStorage.getItem('laden1')||'{}')}}catch{}
const save=()=>{try{localStorage.setItem('laden1',JSON.stringify({...st,at:st.at&&st.at.n==='jouw locatie'?null:st.at}))}catch{}};
// Citroën ë-C4 50 kWh: 46,3 kWh bruikbaar, 7,4 kW AC, 100 kW DC (gemiddeld 74%), bron ev-database.org. Laadverlies 8% en verbruik 17 kWh/100 km zijn schattingen.
const CAR={bat:46.3,ac:7.4,dc:100,avg:.74,use:.17,loss:1.08},need=()=>Math.max(1,(st.tot-st.nu)/100*CAR.bat*CAR.loss);
let gpsNow=null,D=null,S=[],places=[],best=[],pick=0;const c=$('m'),x=c.getContext('2d');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// kaart
const Y=la=>Math.log(Math.tan(Math.PI/4+la*Math.PI/360))*180/Math.PI,iY=y=>(Math.atan(Math.exp(y*Math.PI/180))-Math.PI/4)*360/Math.PI;
let W,H,v={x:4.25,y:Y(51.02),k:100},wave=calm?9:0;
const px=(lo,y)=>[(lo-v.x)*v.k+W/2,H*.56-(y-v.y)*v.k];
const col=p=>{const s=[[.3,255,224,102],[.45,255,157,92],[.6,192,80,112],[.8,93,111,134]];if(p<=s[0][0])return'rgb(255,224,102)';for(let i=1;i<4;i++)if(p<=s[i][0]){const a=s[i-1],b=s[i],f=(p-a[0])/(b[0]-a[0]);return`rgb(${[1,2,3].map(j=>Math.round(a[j]+(b[j]-a[j])*f))})`}return'rgb(93,111,134)'};
function draw(){if(!W)return;x.fillStyle='#06363d';x.fillRect(0,0,W,H);const r=Math.max(1.1,Math.min(7,v.k/260));
for(const s of S){if(s.dc!==st.dc)continue;const[a,b]=px(s.lo,s.y);if(a<-9||b<-9||a>W+9||b>H+9)continue;const f=wave-(a/W);if(f<=0)continue;x.globalAlpha=.85;x.fillStyle=s.c;x.beginPath();x.arc(a,b,r*(f<.25?2.2:1),0,7);x.fill()}
x.globalAlpha=1;x.font='500 14px Outfit,sans-serif';x.textAlign='center';x.lineWidth=4;x.strokeStyle='#06363dcc';for(const[t,la,lo]of TOWN){if(W<600&&v.k<220&&/Oostende|Ieper|Leuven|Aalst|Mechelen|Roeselare|Genk|Geel|Niklaas/.test(t))continue;const[a,b]=px(lo,Y(la));x.strokeText(t,a,b-8);x.fillStyle='#fff';x.fillText(t,a,b-8)}
if(st.at){const[a,b]=px(st.at.lo,Y(st.at.la)),w=best[pick];if(w){const[p,q]=px(w.s.lo,w.s.y);x.strokeStyle='#fff';x.lineWidth=2.5;x.setLineDash([7,6]);x.beginPath();x.moveTo(a,b);x.lineTo(p,q);x.stroke();x.setLineDash([]);x.fillStyle='#ffe066';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(p,q,13,0,7);x.fill();x.stroke()}
x.fillStyle='#ff5a3c';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(a,b,8,0,7);x.fill();x.stroke()}}
function size(){const d=devicePixelRatio||1;W=c.clientWidth;H=c.clientHeight;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);if(!st.at)v.k=W/3.6;draw()}
const ro=new ResizeObserver(size);ro.observe(c);
let raf;function fly(t){cancelAnimationFrame(raf);const f={...v},t0=performance.now(),go=n=>{let p=calm?1:Math.min(1,(n-t0)/800);p=1-(1-p)**3;v={x:f.x+(t.x-f.x)*p,y:f.y+(t.y-f.y)*p,k:f.k*(t.k/f.k)**p};draw();if(p<1)raf=requestAnimationFrame(go)};raf=requestAnimationFrame(go)}
const focus=()=>st.at&&fly({x:st.at.lo,y:Y(st.at.la),k:Math.min(W,H*.8)/2/(st.rad/69)});
const zoom=f=>fly({...v,k:Math.max(60,Math.min(40000,v.k*f))});$('zi').onclick=()=>zoom(2);$('zo').onclick=()=>zoom(.5);
let dn=null;c.onpointerdown=e=>{dn={x:e.offsetX,y:e.offsetY,v:{...v},mv:0}};c.onpointermove=e=>{if(!dn||e.pointerType!=='mouse')return;const a=e.offsetX-dn.x,b=e.offsetY-dn.y;if(Math.hypot(a,b)>5)dn.mv=1;if(dn.mv){v.x=dn.v.x-a/v.k;v.y=dn.v.y+b/v.k;draw()}};
c.onclick=e=>{const m=dn&&dn.mv;dn=null;if(m||!D)return;setAt(iY(v.y+(H*.56-e.offsetY)/v.k),v.x+(e.offsetX-W/2)/v.k,'de gekozen plek')};addEventListener('pointerup',()=>{if(dn&&!dn.mv)setTimeout(()=>dn=null,50)});
// rekenen
const km=(a,b,s)=>{const f=Math.cos(a*Math.PI/180);return 111.2*Math.hypot(a-s.la,(b-s.lo)*f)};
const hrs=(s,k)=>k/(s.dc?Math.max(8,Math.min(s.kw||50,CAR.dc)*CAR.avg):Math.max(2,Math.min(s.kw||7,CAR.ac)));
function cost(s,k,on){const h=hrs(s,k);let r={e:s.t[0]*k+(s.dc?0:s.t[1]*h)+s.t[2],by:null,u:s.t[0]};for(const p of PASS){const u=s.dc?p.dc:p.ac;if(u==null||!on.includes(p.id)||!p.re.test(s.op))continue;let e=u*k;if(p.idle&&h*60>p.idle[0])e+=(h*60-p.idle[0])*p.idle[1];if(e<r.e)r={e,by:p,u}}return r}
// omweg: heen en terug, x1,3 voor de weg, verbruik aan de prijs van deze paal
const near=(at,rad,k,on)=>{const o=[];for(const s of S){if(s.dc!==st.dc||Math.abs(s.la-at.la)>rad/100)continue;const d=km(at.la,at.lo,s);if(d>rad)continue;const r=cost(s,k,on);r.s=s;r.d=d;r.tot=r.e+d*2.6*CAR.use*r.u;o.push(r)}return o.sort((a,b)=>a.tot-b.tot)};
const uniq=l=>{const z=new Set;return l.filter(r=>{const k=r.s.op+r.s.la.toFixed(3)+r.s.lo.toFixed(3);return!z.has(k)&&z.add(k)})};
const time=h=>h<1?Math.round(h*60)+' min':nl(h)+' uur';
function render(fast){if(!D)return;const kw=need(),kmx=Math.round((st.tot-st.nu)/100*CAR.bat/CAR.use/5)*5;$('nl').textContent=st.nu+'%';$('kl').textContent=st.tot+'%, +'+kmx+' km';save();
if(!st.at){$('res').innerHTML='<p style="font-size:21px;padding:10px 0">Typ een gemeente of tik op de kaart. Je ziet meteen waar je het goedkoopst laadt.</p>';return}
const all=near(st.at,st.rad,kw,st.p);best=uniq(all).slice(0,6);if(pick>=best.length)pick=0;const w=best[pick];
if(!w){$('res').innerHTML=`<p style="font-size:21px;padding:10px 0">Geen ${st.dc?'snelladers':'gewone laadpalen'} met een bekende prijs binnen ${st.rad} km van ${esc(st.at.n)}. Kies een grotere afstand.</p>`;draw();return}
const med=all.map(r=>r.e).sort((a,b)=>a-b)[all.length>>1],sv=med-w.e,mx=Math.max(...best.map(r=>r.e)),s=w.s,h=hrs(s,kw);
const how=w.by?`<li>Open <b>${esc(w.by.n)}</b> op je gsm, of neem de pas.</li><li>Kies deze paal en kijk of de prijs rond <b>${eur(w.u)} per kWh</b> ligt.</li><li>Start vanuit de app of met de pas. Scan geen QR-code op de paal.</li>`:s.dc?`<li>Betaal met je <b>bankkaart aan de terminal</b>. De prijs is <b>${eur(w.u)} per kWh</b>.</li><li>Tijdelijk kan er een waarborg van € 40 tot € 50 geblokkeerd staan.</li><li>Moet het via een QR-code? <a href="#url">Controleer die eerst</a>.</li>`:`<li>Dit is de prijs zonder laadpas: <b>${eur(w.u)} per kWh</b>. Met een laadpas kan het duurder zijn.</li><li>Betaal aan de terminal, of in de app van <b>${esc(s.op)}</b> uit de App Store of Google Play.</li><li>Moet het via een QR-code? <a href="#url">Controleer die eerst</a>.</li>`;
$('res').innerHTML=`<div class="win"><div><p>${pick?'Jouw keuze':'Goedkoopst'} bij ${esc(st.at.n)}</p><div class="eur" id="big">${eur(w.e)}</div><h2>${esc(s.op)}</h2><p>${esc(s.ad)}${s.ci?', '+esc(s.ci):''}</p><p>${nl(w.d)} km ver, ${s.kw||'?'} kW, ongeveer ${time(h)}${s.n>1?', '+s.n+' laadpunten':''}</p>${sv>.2?`<p style="margin-top:8px"><b>${eur(sv)} minder</b> dan de doorsnee paal hier</p>`:''}<a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${s.la},${s.lo}">Rij erheen</a> <button class="btn here" id="here">Ik laad hier</button>${warn(s.op)}</div><div class="pay"><h3>Zo betaal je</h3><ol>${how}</ol>${s.t[2]&&!w.by?`<p>Inclusief ${eur(s.t[2])} startkosten.</p>`:''}${s.t[1]?(s.dc?`<p>Blijf niet staan: er kan tot ${eur(s.t[1]/60)} per minuut bijkomen.</p>`:w.by?'':`<p>Inclusief ${eur(s.t[1])} per uur. Koppel dus tijdig af.</p>`):''}${s.t[3]?'<p>De prijs wisselt hier volgens het uur.</p>':''}<p style="margin-top:10px"><a style="color:inherit" href="https://charging.appmire.be/">Kijk of de paal vrij is</a></p></div></div>
<h3 style="margin:26px 0 4px">Ook in de buurt</h3>${best.map((r,i)=>i===pick?'':`<button class="row" data-i="${i}"><b>${eur(r.e)}</b><span>${esc(r.s.op)}<small>${esc(r.s.ad)}${r.by?' · met '+esc(r.by.n):''}</small></span><em>${nl(r.d)} km</em><span class="bar" style="width:${r.e/mx*100}%"></span></button>`).join('')}`;
$('here').onclick=()=>{LOG.unshift({id:Date.now(),d:new Date().toISOString(),op:s.op,ad:[s.ad,s.ci].filter(Boolean).join(', '),k:kw,u:w.u,f:Math.max(0,w.e-w.u*kw),by:w.by?w.by.n:null,p:null,kw:null});keep();logs();$('log').scrollIntoView({behavior:calm?'auto':'smooth'})};
$('res').querySelectorAll('.row').forEach(b=>b.onclick=()=>{pick=+b.dataset.i;render();draw();$('res').scrollIntoView({block:'start',behavior:calm?'auto':'smooth'})});
if(fast&&!calm){const t0=performance.now(),b=$('big'),f=n=>{const p=Math.min(1,(n-t0)/600);b.textContent=eur(w.e*(1-(1-p)**3));if(p<1&&b.isConnected)requestAnimationFrame(f)};requestAnimationFrame(f)}
draw()}
// logboek: voorspelling = prijs per kWh x geladen kWh + vaste kosten; alles blijft op dit toestel
let LOG=[],ed=null;try{const l=JSON.parse(localStorage.getItem('laden-log1')||'[]');if(Array.isArray(l))LOG=l}catch{}
const keep=()=>{try{localStorage.setItem('laden-log1',JSON.stringify(LOG));return true}catch{$('sum').textContent='Bewaren lukt niet op dit toestel.';return false}};
const pred=r=>r.u*(r.kw||r.k)+r.f,done=()=>LOG.filter(r=>r.p!=null);
const byOp=()=>{const g={};for(const r of done()){const q=g[r.op]||(g[r.op]={op:r.op,n:0,p:0,v:0});q.n++;q.p+=r.p;q.v+=pred(r)}return Object.values(g).map(q=>({...q,pc:q.v?Math.round((q.p/q.v-1)*100):0})).sort((a,b)=>b.pc-a.pc)};
const pct=n=>Math.abs(n)<3?'zoals voorspeld':Math.abs(n)+'% '+(n>0?'duurder':'goedkoper');
const warn=op=>{const q=byOp().find(q=>q.op===op);return q&&q.pc>=10?`<p style="margin-top:12px"><b>Let op:</b> jullie betaalden hier eerder ${q.pc}% meer dan voorspeld.</p>`:''};
const num=t=>{t=t.trim().replace(/[€\s]/g,'').replace(',','.');return/^\d+(\.\d+)?$/.test(t)?+t:NaN};
function logs(){const d=done(),P=d.reduce((a,r)=>a+r.p,0),V=d.reduce((a,r)=>a+pred(r),0);
$('sum').innerHTML=d.length?`<b>${eur(P)}</b> betaald in ${d.length} ${d.length===1?'laadbeurt':'laadbeurten'}, voorspeld was ${eur(V)}: <b>${pct(Math.round((P/V-1)*100))}</b>.`:'';$('copy').hidden=!d.length;
$('logs').innerHTML=LOG.map(r=>{const open=r.p==null||ed===r.id,day=new Date(r.d).toLocaleDateString('nl-BE',{day:'numeric',month:'short'});return`<div class="ses" data-id="${esc(r.id)}"><b>${esc(r.op)}</b><small>${esc(day)} · ${esc(r.ad)}${r.by?' · met '+esc(r.by):''}</small>${open?`<small>Voorspeld: ${eur(pred(r))} voor ${nl(r.kw||r.k)} kWh</small><form novalidate><label>Betaald in €<input id="p-${esc(r.id)}" name="p" inputmode="decimal" autocomplete="off" value="${r.p==null?'':esc(r.p.toFixed(2).replace('.',','))}"></label><label>Geladen kWh<input id="k-${esc(r.id)}" name="k" inputmode="decimal" autocomplete="off" placeholder="${nl(r.k)}" value="${r.kw?esc(String(r.kw).replace('.',',')):''}"></label><button class="ok">Bewaar</button><button type="button" class="del">Wis</button><span class="er" role="alert"></span></form>`:`<span>${eur(r.p)} betaald, ${eur(pred(r))} voorspeld: <b>${pct(Math.round((r.p/pred(r)-1)*100))}</b></span> <button type="button" class="ed">Wijzig</button>`}</div>`}).join('');
const g=byOp();$('ops').innerHTML=g.length>1?'<h3>Per aanbieder</h3>'+g.map(q=>`<div class="ses"><b>${esc(q.op)}</b>: ${pct(q.pc)}<small>${q.n} ${q.n===1?'laadbeurt':'laadbeurten'}</small></div>`).join(''):'';
$('logs').querySelectorAll('.ses').forEach(b=>{const r=LOG.find(r=>String(r.id)===b.dataset.id),f=b.querySelector('form');b.querySelector('.ed')?.addEventListener('click',()=>{ed=r.id;logs()});if(!f)return;
f.onsubmit=e=>{e.preventDefault();const p=num(f.p.value),k=f.k.value.trim()?num(f.k.value):null;const er=f.querySelector('.er');if(!(p>=0&&p<500))return er.textContent='Vul het bedrag in, bv. 8,45.';if(k!==null&&!(k>0&&k<=150))return er.textContent='Vul de kWh in, bv. 23,5, of laat leeg.';r.p=p;r.kw=k;ed=null;if(keep()){logs();render()}};
f.querySelector('.del').onclick=e=>{if(e.target.dataset.s){LOG=LOG.filter(q=>q!==r);keep();logs();render()}else{e.target.dataset.s=1;e.target.textContent='Zeker wissen?'}}})}
$('copy').onclick=async()=>{const t=['datum;aanbieder;adres;kWh;voorspeld;betaald'].concat(done().map(r=>[r.d.slice(0,10),r.op,r.ad,nl(r.kw||r.k),nl(pred(r),2),nl(r.p,2)].map(v=>String(v).replace(/[;\n]/g,' ')).join(';'))).join('\n');try{await navigator.clipboard.writeText(t);$('copy').textContent='Gekopieerd'}catch{$('copy').textContent='Kopiëren lukt niet'}setTimeout(()=>$('copy').textContent='Kopieer de lijst',2000)};
logs();
function gains(){if(!D)return;const at=st.at||{la:51.02,lo:4.25},rad=st.at?25:200,g=PASS.map(p=>{let n=0,t=0;for(const s of S){const u=s.dc?p.dc:p.ac;if(u==null||!p.re.test(s.op)||km(at.la,at.lo,s)>rad)continue;const a=cost(s,30,[]).e,b=cost(s,30,[p.id]).e;if(a-b>.01){n+=s.n;t+=(a-b)*s.n}}return{p,n,a:n?t/n:0}}).sort((a,b)=>b.n*b.a-a.n*a.a),mx=Math.max(1,...g.map(r=>r.a));
$('pt').textContent=`Voordeel tegenover bankkaart bij 30 kWh, ${st.at?'binnen 25 km van '+st.at.n:'in heel Vlaanderen en Brussel'}.`;
$('gain').innerHTML=g.map(r=>`<div class="row" style="grid-template-columns:86px minmax(0,1fr) auto"><b>${eur(r.a)}</b><span>${r.p.n}${r.p.m?`<small>gaat ${eur(r.p.m)} per maand af</small>`:''}</span><em>${r.n} punten</em><span class="bar" style="width:${r.a/mx*100}%"></span></div>`).join('')}
const setAt=(la,lo,n)=>{st.at={la,lo,n};pick=0;$('sug').hidden=true;c.className='on';render(1);gains();size();focus();if(W<760)$('res').scrollIntoView({behavior:calm?'auto':'smooth'})};
// bediening
$('pass').innerHTML=PASS.map(p=>`<label class="pass"><input type="checkbox" id="p-${p.id}" ${st.p.includes(p.id)?'checked':''}><span>${p.n}<small>${p.d}</small></span></label>`).join('');
PASS.forEach(p=>$('p-'+p.id).onchange=()=>{st.p=PASS.filter(q=>$('p-'+q.id).checked).map(q=>q.id);pick=0;render()});
const md=()=>$('mode').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===st.dc));
$('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.dc=+b.dataset.v;pick=0;md();render(1);draw()};
$('nu').value=st.nu;$('tot').value=st.tot;$('rad').value=st.rad;md();$('nu').oninput=e=>{st.nu=+e.target.value;if(st.tot<=st.nu)$('tot').value=st.tot=st.nu+5;pick=0;render()};$('tot').oninput=e=>{st.tot=+e.target.value;if(st.nu>=st.tot)$('nu').value=st.nu=st.tot-5;pick=0;render()};$('rad').onchange=e=>{st.rad=+e.target.value;pick=0;render(1);focus()};
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
$('q').oninput=()=>{const q=norm($('q').value.trim());const l=q?places.filter(p=>norm(p.n).startsWith(q)).concat(places.filter(p=>norm(p.n).includes(' '+q))).slice(0,6):[];$('sug').hidden=!l.length;$('sug').innerHTML=l.map((p,i)=>`<button data-i="${i}">${esc(p.n)}</button>`).join('');$('sug').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{$('q').value=l[i].n;$('q').blur();setAt(l[i].la,l[i].lo,l[i].n)})};
$('q').onkeydown=e=>{if(e.key==='Enter')$('sug').querySelector('button')?.click()};
if(self===top&&navigator.geolocation){$('gps').hidden=false;const locate=()=>{$('gps').textContent='Locatie zoeken…';navigator.geolocation.getCurrentPosition(p=>{$('gps').textContent='Mijn locatie';$('q').value='';setAt(p.coords.latitude,p.coords.longitude,'jouw locatie')},e=>{$('gps').textContent=e.code===1?'Locatie staat uit. Typ een gemeente.':'Locatie niet gevonden. Probeer opnieuw.'},{enableHighAccuracy:true,timeout:10000,maximumAge:60000})};$('gps').onclick=locate;navigator.permissions?.query({name:'geolocation'}).then(p=>{if(p.state==='granted')gpsNow=locate;if(D&&gpsNow)gpsNow()}).catch(()=>{})}
// QR-controle: alleen een exact bekend domein over https krijgt groen, al de rest is stop
function check(t){t=t.trim();const o=$('v');o.hidden=false;const say=(k,b,p)=>{o.dataset.k=k;o.innerHTML=`<b>${b}</b>${p}`};if(!t)return say('stop','Geen adres','Typ of plak het webadres dat je camera toont.');
let u;try{u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(t)?t:'https://'+t)}catch{return say('stop','Niet betalen','Dit is geen geldig webadres.')}
const h=u.hostname.replace(/\.$/,''),d=Object.keys(SAFE).find(d=>h===d||h.endsWith('.'+d));
if(u.protocol==='https:'&&d&&!u.username&&!u.port)return say('ok','Bekend adres van '+SAFE[d],`<p>${esc(h)} hoort bij ${SAFE[d]}. Klopt dat met de naam op de paal? Zo niet, betaal dan niet.</p>`);
say('stop','Niet betalen via deze code',`<p>${esc(h||t)} staat niet op onze lijst met gekende laadbedrijven. Dat bewijst geen fraude, maar neem het zekere: gebruik de app, je laadpas of de betaalterminal.</p>`)}
$('chk').onclick=()=>check($('url').value);$('url').onkeydown=e=>{if(e.key==='Enter')check(e.target.value)};
$('img').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const b=await createImageBitmap(f),k=Math.min(1,1400/Math.max(b.width,b.height)),a=document.createElement('canvas');a.width=b.width*k;a.height=b.height*k;const g=a.getContext('2d');g.drawImage(b,0,0,a.width,a.height);const r=self.jsQR&&jsQR(g.getImageData(0,0,a.width,a.height).data,a.width,a.height);if(r&&r.data){$('url').value=r.data;return check(r.data)}}catch{}$('v').hidden=false;$('v').dataset.k='stop';$('v').innerHTML='<b>Geen QR-code gevonden</b>Neem de foto dichter en recht van voren, of typ het adres.'};
fetch('laadpunten.json').then(r=>r.json()).then(d=>{D=d;const g={};S=d.s.map(r=>{const s={la:r[0]/1e4,lo:r[1]/1e4,op:d.ops[r[2]],ci:d.cities[r[3]],ad:r[4],kw:r[5],dc:r[6],t:d.t[r[7]],n:r[8]};s.y=Y(s.la);s.c=col((s.t[0]*25+(s.dc?0:s.t[1]*hrs(s,25))+s.t[2])/25);if(s.ci){const k=norm(s.ci),q=g[k]||(g[k]={n:s.ci,la:[],lo:[]});q.la.push(s.la);q.lo.push(s.lo)}return s});
const mid=a=>a.sort((p,q)=>p-q)[a.length>>1];places=Object.values(g).sort((a,b)=>b.la.length-a.la.length).map(p=>({n:p.n,la:mid(p.la),lo:mid(p.lo)}));for(const[n,la,lo]of TOWN){const p=places.find(p=>p.n===n);if(p){p.la=la;p.lo=lo}else places.push({n,la,lo})}
S.sort((a,b)=>b.t[0]-a.t[0]);const n=S.reduce((a,s)=>a+s.n,0);$('cnt').textContent=n.toLocaleString('nl-BE')+' laadpunten met prijs';$('stamp').innerHTML='<b>Prijzen van '+new Date(d.gen).toLocaleDateString('nl-BE',{day:'numeric',month:'long',year:'numeric'})+'.</b>'+(Date.now()-new Date(d.gen)>3*864e5?' Let op: de dagelijkse update is blijven hangen, prijzen kunnen verouderd zijn.':'');
render();gains();if(st.at)focus();if(gpsNow)gpsNow();if(!calm){const t0=performance.now(),f=t=>{wave=(t-t0)/900;draw();if(wave<1.4)requestAnimationFrame(f);else wave=9};requestAnimationFrame(f)}}).catch(()=>{$('res').innerHTML='<p>De prijzen konden niet laden. Vernieuw de pagina.</p>'});
}