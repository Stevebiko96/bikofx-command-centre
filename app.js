{
'use strict';
/* ================= constants ================= */
const TFS = ['W1','D1','H4','H1','M15','M5'];
const STAGES = [
 {k:'W1', name:'Weekly chart', items:['Identify overall market direction','Identify major support and resistance','Mark weekly highs and lows','Identify major liquidity pools','Mark institutional order blocks','Identify unfilled FVGs','Determine premium and discount','Identify the bigger-picture price target'],
  extras:[['target','Major target']]},
 {k:'D1', name:'Daily chart', items:['Analyse the current daily candle','Mark Previous Day High (PDH)','Mark Previous Day Low (PDL)','Identify daily market structure','Identify daily order blocks','Identify FVGs','Mark liquidity pools','Identify daily targets and invalidation levels','Monitor the developing daily candle'],
  extras:[['pdh','PDH'],['pdl','PDL'],['target','Daily target'],['inval','Invalidation']]},
 {k:'H4', name:'Four-hour chart', items:['Identify dominant market structure','Mark bullish order blocks','Mark bearish order blocks','Identify bullish FVGs','Identify bearish FVGs','Mark swing highs and lows','Identify liquidity sweeps','Identify supply and demand zones','Establish directional bias'], extras:[]},
 {k:'H1', name:'One-hour chart', items:['Identify H1 trend','Mark key support and resistance','Identify fresh order blocks','Identify relevant FVGs','Identify liquidity pools','Look for BOS and CHOCH','Identify potential reaction zones','Confirm alignment with higher-timeframe direction'], extras:[]},
 {k:'M15', name:'Fifteen-minute chart', items:['Identify immediate market structure','Mark intraday support and resistance','Identify liquidity sweeps','Identify BOS and CHOCH','Look for displacement','Identify FVG formation','Look for price returning to an order block or FVG','Confirm alignment with higher-timeframe bias'], extras:[]},
 {k:'M5', name:'Five-minute chart', items:['Wait for price to reach a pre-identified key level','Identify liquidity grabs','Wait for BOS or CHOCH confirmation','Look for displacement','Identify valid FVGs','Identify entry order blocks','Determine entry price','Determine stop loss','Calculate position size','Establish TP1, TP2 and final target','Calculate risk-to-reward','Confirm the trade is within risk limits'],
  extras:[['entry','Entry'],['sl','Stop loss'],['tp1','TP1'],['tp2','TP2'],['tp3','Final target']]}
];
const LEVEL_TYPES = ['Support','Resistance','Order block','FVG','Liquidity','Supply','Demand','Weekly high','Weekly low','PDH','PDL','Target','Invalidation','Other'];
const STRUCT = [
 {k:'hh',l:'Higher high (HH)',t:'yes'},{k:'hl',l:'Higher low (HL)',t:'yes'},{k:'lh',l:'Lower high (LH)',t:'yes'},{k:'ll',l:'Lower low (LL)',t:'yes'},
 {k:'bos',l:'Break of structure',t:'dir'},{k:'choch',l:'Change of character',t:'dir'},{k:'sweep',l:'Liquidity sweep',t:'dir'},
 {k:'disp',l:'Displacement',t:'dir'},{k:'ob',l:'Order block',t:'dir'},{k:'fvg',l:'Fair value gap',t:'dir'},{k:'pd',l:'Premium / discount',t:'pd'}
];
const CYCLE = {yes:['','yes'], dir:['','bull','bear'], pd:['','premium','discount','eq']};
const CELL_TXT = {'':'·',yes:'✓',bull:'Bull',bear:'Bear',premium:'Prem',discount:'Disc',eq:'EQ'};
const CONF = [
 {k:'vp', title:'Volume Profile', site:'', items:['Point of Control (POC)','Value Area High (VAH)','Value Area Low (VAL)','High Volume Nodes (HVN)','Low Volume Nodes (LVN)','Market acceptance and rejection'], vals:[['poc','POC'],['vah','VAH'],['val','VAL']]},
 {k:'bc', title:'Barchart: options', site:'https://www.barchart.com/', items:['Options open interest','Put/call positioning','Significant options strikes','Relevant options market positioning'], vals:[['pcr','Put/call ratio'],['maxoi','Largest OI strike'],['wall','Key strike / wall']]},
 {k:'inv', title:'Investing.com: macro', site:'https://www.investing.com/economic-calendar/', items:['Economic calendar','High-impact news','USD strength and weakness','Inflation releases','Employment releases','Central bank announcements','Interest rate decisions'], vals:[['events','High-impact events (UK time)'],['usd','USD read']]}
];
const GATE = ['Higher-timeframe bias is clear','Price is at a meaningful pre-marked level','Liquidity objective is identified','Market structure supports the trade','Entry confirmation exists','Stop loss is based on structural invalidation','Risk is within predetermined limits','Risk-to-reward is acceptable','News and volatility have been checked','The trade is based on the strategy, not emotion'];
const GATE_AUTO = {6:'risk',7:'rr'};
const REMINDERS = ['Protect capital.','Do not chase price.','Do not trade every candle.','A liquidity sweep is not a confirmed reversal.','Do not increase risk to recover losses.','Respect structural invalidation.','Do not abandon a valid plan over lower-timeframe noise.','No trade is better than a poor-quality trade.'];
const SESSIONS = ['Asian','London','New York'];
const BIASES = [['Bullish','bull'],['Bearish','bear'],['Ranging','range']];
const CCYS = ['USD','GBP','EUR'];
const DEFAULT_SPECS = {
 XAUUSD:{contract:100,minLot:0.01,step:0.01,digits:2,quote:'USD',verified:false,track:true},
 BTCUSD:{contract:1,minLot:0.01,step:0.01,digits:2,quote:'USD',verified:false,track:true},
 EURUSD:{contract:100000,minLot:0.01,step:0.01,digits:5,quote:'USD',verified:false,track:false},
 GBPUSD:{contract:100000,minLot:0.01,step:0.01,digits:5,quote:'USD',verified:false,track:false}
};
const DEFAULTS = {name:'',theme:'auto',balance:0,startBalance:0,ccy:'USD',fx:{},riskPct:0.5,dailyLossPct:3,maxTrades:3,minRR:2,active:'XAUUSD',specs:DEFAULT_SPECS};
const TABS = ['home','analysis','planner','journal','performance','setup'];
const APP_URL = 'https://stevebiko96.github.io/bikofx-command-centre/';

/* ================= helpers ================= */
const $ = (s,r=document)=>r.querySelector(s);
const view = $('#view');
const esc = v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v=>{ if(v===''||v==null) return null; const x=parseFloat(v); return Number.isFinite(x)?x:null; };
const clone = o=>JSON.parse(JSON.stringify(o??null));
const pad = x=>String(x).padStart(2,'0');
const dstr = d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today = ()=>dstr(new Date());
const parseD = s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const fmtD = (s,o={weekday:'short',day:'numeric',month:'short'})=>parseD(s).toLocaleDateString('en-GB',o);
const uidGen = ()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pct = (a,b)=>b?Math.round(a/b*100):0;
function money(v,ccy){ if(v==null||!Number.isFinite(v)) return '—';
 try{return new Intl.NumberFormat('en-GB',{style:'currency',currency:ccy||S.settings.ccy,currencyDisplay:'narrowSymbol',maximumFractionDigits:2}).format(v)}catch{return v.toFixed(2)} }
function smoney(v){ return v==null?'—':(v>0?'+':'')+money(v) }
const fp = (v,d=2)=>v==null||!Number.isFinite(v)?'—':Number(v).toLocaleString('en-GB',{minimumFractionDigits:d,maximumFractionDigits:d});
const getPath = (o,p)=>p.split('.').reduce((x,k)=>x==null?x:x[k],o);
function setPath(o,p,v){const ks=p.split('.');let x=o;for(let i=0;i<ks.length-1;i++){if(x[ks[i]]==null||typeof x[ks[i]]!=='object')x[ks[i]]={};x=x[ks[i]]}x[ks[ks.length-1]]=v}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2600)}
const cls = v=>v>0?'pos':v<0?'neg':'';

/* ================= state ================= */
const S = {mode:'connecting',uid:null,name:'',settings:clone(DEFAULTS),sessions:{},plans:{},trades:{},journals:{},scratch:null,
 ui:{plat:detectPlat(),tab:'home',stage:0,asub:'tf',date:today(),planId:null,jDate:today(),jq:'',range:'30',period:'daily'}};
let db=null,userCap=null,assets=null,downloads=null,base=null,desk=null,deskState='unavailable';
const COLLS=['sessions','plans','trades','journals'];
const LS='btcc-v1';

function settings(){const s=S.settings; s.specs=s.specs||clone(DEFAULT_SPECS); s.fx=s.fx||{}; return s}
function spec(sym){return settings().specs[sym]||{contract:1,minLot:0.01,step:0.01,digits:2,quote:'USD'}}
function tracked(){const sp=settings().specs;const l=Object.keys(sp).filter(k=>sp[k].track);return l.length?l:['XAUUSD']}
function active(){const a=settings().active;return tracked().includes(a)?a:tracked()[0]}

/* ================= persistence ================= */
const dirty=new Set(),timers={},writing={},queued={};
function setSave(t,err){const el=$('#saveState');el.textContent=t;el.classList.toggle('err',!!err)}
function keyOf(c,id){return c?c+'/'+id:'settings'}
function save(c,id,delay=700){const k=keyOf(c,id);dirty.add(k);setSave('Saving…');clearTimeout(timers[k]);timers[k]=setTimeout(()=>flush(c,id),delay)}
async function flush(c,id,retry){
 const k=keyOf(c,id);
 if(writing[k]){queued[k]=true;return}
 writing[k]=true;
 try{
  if(S.mode==='db'){
   const ref=c?base.collection(c).doc(id):base;
   const data=c?S[c][id]:S.settings;
   if(data) await ref.set(clone(data)); else await ref.delete();
  } else saveLocal();
  writing[k]=false;
  if(queued[k]){queued[k]=false;return flush(c,id)}
  dirty.delete(k);
  if(!dirty.size) setSave(S.mode==='db'?'Saved':'Saved locally');
 }catch(e){
  writing[k]=false;
  if(!retry&&e&&e.code==='unavailable'){setTimeout(()=>flush(c,id,true),800+Math.random()*900);return}
  setSave('Not saved',true);
  toast(e&&e.code==='quota_exceeded'?'Storage is full: delete old records to keep saving.':'Could not save: '+(e&&e.message||'storage error'));
 }
}
function saveLocal(){localStorage.setItem(LS,JSON.stringify({settings:S.settings,sessions:S.sessions,plans:S.plans,trades:S.trades,journals:S.journals}))}
function loadLocal(){try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){S.settings={...clone(DEFAULTS),...d.settings};COLLS.forEach(c=>S[c]=d[c]||{})}}catch{}}
function goLocal(msg){ if(S.mode!=='connecting')return; S.mode='local'; loadLocal(); setSave('Device only',true); S.localMsg=msg; render() }

/* ---- device storage for screenshots (IndexedDB) ---- */
const IDB={p:null,open(){return this.p||(this.p=new Promise((res,rej)=>{const r=indexedDB.open('btcc-img',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
 async tx(mode,fn){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('img',mode);const q=fn(t.objectStore('img'));t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})},
 put(id,b){return this.tx('readwrite',st=>st.put(b,id))},get(id){return this.tx('readonly',st=>st.get(id))},del(id){return this.tx('readwrite',st=>st.delete(id))}};
function shrink(file){return new Promise(res=>{const img=new Image();const u=URL.createObjectURL(file);img.onload=()=>{const m=1800,k=Math.min(1,m/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),'image/jpeg',.85)};img.onerror=()=>{URL.revokeObjectURL(u);res(file)};img.src=u})}
let installEvt=null;
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;schedule()});
window.addEventListener('appinstalled',()=>{installEvt=null;toast('Biko Command Centre installed');schedule()});
async function boot(){
 applyTheme(); startReminders();
 let ok=true;try{localStorage.setItem('btcc-probe','1');localStorage.removeItem('btcc-probe')}catch{ok=false}
 S.mode='local';loadLocal();applyTheme();
 S.localMsg=ok?'':'This browser is blocking storage (private mode?). Nothing you enter will be kept.';
 setSave(ok?'Saved on device':'Not saving',!ok);
 assets={upload:async f=>{const id='img'+uidGen();await IDB.put(id,await shrink(f));return {id}},delete:id=>IDB.del(id)};
 downloads={save:async({filename,data})=>{const blob=new Blob([data],{type:filename.endsWith('.json')?'application/json':'text/csv'});
  const file=typeof File==='function'?new File([blob],filename,{type:blob.type}):null;
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&/iPhone|iPad|Android/.test(navigator.userAgent)){try{await navigator.share({files:[file],title:filename});return}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}};
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch{}
 if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').catch(()=>{});
  let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded||!navigator.serviceWorker.controller)return;reloaded=true;toast('Updated to the latest version')})}
 route();
}

/* ================= render plumbing ================= */
let rq=0,pending=false,observers=[];
function editing(){const a=document.activeElement;return a&&a.matches&&a.matches('input[type=text],input[type=number],input[type=url],textarea')&&(view.contains(a)||a.closest('.modal'))}
function schedule(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;if(editing()){pending=true;return}render()})}
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending&&!editing()){pending=false;render()}},0));
function render(){
 observers.forEach(o=>o.disconnect());observers=[];
 const t=S.ui.tab;
 document.querySelectorAll('.nav a').forEach(a=>{const on=a.dataset.tab===t;a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 if(S.mode==='connecting'){view.innerHTML='<p class="loading">Loading your command centre…</p>';return}
 const banner=S.localMsg?`<p class="note bad" style="margin-bottom:14px">${esc(S.localMsg)}</p>`:'';
 view.innerHTML=banner+(VIEWS[t]||VIEWS.home)();
 AFTER[t]&&AFTER[t]();
}
function route(){const h=location.hash.slice(1);S.ui.tab=TABS.includes(h)?h:'home';render();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
function go(tab){if(location.hash.slice(1)===tab)route();else location.hash=tab}
function applyTheme(){const t=settings().theme;const r=document.documentElement;
 if(applyTheme.orig===undefined)applyTheme.orig=r.getAttribute('data-theme');
 if(t==='light'||t==='dark')r.setAttribute('data-theme',t);
 else if(applyTheme.orig)r.setAttribute('data-theme',applyTheme.orig); else r.removeAttribute('data-theme')}
function startReminders(){let i=0;const b=$('#remind');const next=()=>{i=(i+1)%REMINDERS.length;b.textContent=REMINDERS[i]};
 b.addEventListener('click',next);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(next,15000)}

/* ================= domain: sessions ================= */
function sid(date,inst){return date+'_'+inst}
function blankSession(date,inst){return {id:sid(date,inst),date,inst,session:'',bias:'',plan:'',stages:{},structure:{},structNotes:'',conf:{},updated:0}}
function sessionView(date=S.ui.date,inst=active()){return S.sessions[sid(date,inst)]||blankSession(date,inst)}
function ensureSession(date=S.ui.date,inst=active()){const id=sid(date,inst);return S.sessions[id]||(S.sessions[id]=blankSession(date,inst))}
function stageDone(s,i){const st=STAGES[i];const it=(s.stages[st.k]||{}).items||{};return st.items.filter((_,j)=>it['i'+j]).length}
function stageComplete(s,i){return stageDone(s,i)===STAGES[i].items.length}
function unlocked(s,i){return i===0||stageComplete(s,i-1)}
function completion(s){let d=0,t=0;STAGES.forEach((st,i)=>{d+=stageDone(s,i);t+=st.items.length});return {d,t,p:pct(d,t)}}
function firstOpenStage(s){const i=STAGES.findIndex((_,i)=>!stageComplete(s,i));return i<0?5:i}
function biasChip(b){const m={Bullish:'bull',Bearish:'bear',Ranging:'range'};return b?`<span class="chip ${m[b]||''}">${esc(b)}</span>`:'<span class="chip">Not set</span>'}

/* ================= domain: risk & trades ================= */
function rateFor(sym){const s=settings();const q=spec(sym).quote||'USD';if(q===s.ccy)return 1;return num(s.fx[q])}
function calc(p){
 const s=settings(),sp=spec(p.inst),out={ok:false,errs:[],warn:[]};
 const bal=num(s.balance),r=num(p.riskPct??s.riskPct),e=num(p.entry),sl=num(p.sl),tp=num(p.tp),rate=rateFor(p.inst);
 if(!bal||bal<=0)out.errs.push('Set your account balance.');
 if(!r||r<=0)out.errs.push('Set a risk percentage.');
 if(e==null||sl==null)out.errs.push('Enter entry and stop-loss prices.');
 else if(e===sl)out.errs.push('Stop loss cannot equal entry.');
 if(!rate)out.errs.push(`Enter the conversion rate: 1 ${s.ccy} = ? ${sp.quote}.`);
 if(out.errs.length)return out;
 const dir=e>sl?1:-1,dist=Math.abs(e-sl),riskAmt=bal*r/100,perLot=dist*sp.contract/rate;
 const dec=(String(sp.step).split('.')[1]||'').length;
 const raw=riskAmt/perLot;let lots=Math.floor(raw/sp.step+1e-9)*sp.step;lots=+lots.toFixed(dec);
 if(lots<sp.minLot){out.warn.push(`Stop is too wide for this risk: the minimum ${sp.minLot} lot would risk ${money(sp.minLot*perLot)}. Skip the trade or tighten to a valid structural stop.`);lots=0}
 if(tp!=null&&(tp-e)*dir<=0)out.warn.push('Take profit is on the wrong side of entry. Final target falls back to 3R.');
 const final=tp!=null&&(tp-e)*dir>0?tp:e+dir*3*dist;
 const tps=[e+dir*dist,e+dir*2*dist,final];
 const actual=lots*perLot,profit=x=>lots*Math.abs(x-e)*sp.contract/rate;
 Object.assign(out,{ok:true,dir,dist,riskAmt,lots,raw,actual,actualPct:actual/bal*100,tps,rr:Math.abs(final-e)/dist,profits:tps.map(profit),perLot,digits:sp.digits});
 if(r>num(s.riskPct))out.warn.push(`Risk ${r}% is above your ${s.riskPct}% per-trade limit.`);
 if(!sp.verified)out.warn.push(`${p.inst} contract size (${sp.contract}) is unverified. Confirm it in MT5: Symbol → Specification.`);
 return out;
}
function todayStats(date=today()){
 const s=settings(),tr=Object.values(S.trades).filter(t=>t.date===date);
 const pl=tr.reduce((a,t)=>a+(num(t.pnl)||0),0),limit=(num(s.balance)||0)*(num(s.dailyLossPct)||0)/100;
 const used=Math.max(0,-pl),remaining=limit-used;
 return {tr,count:tr.length,pl,limit,used,remaining,breached:limit>0&&remaining<=0,maxed:tr.length>=(num(s.maxTrades)||Infinity)};
}
function limitsFor(c,p){const s=settings(),d=todayStats();const reasons=[];
 if(!c.ok||!c.lots)reasons.push('No valid position size');
 if(c.ok&&num(p.riskPct??s.riskPct)>num(s.riskPct))reasons.push('Risk % above per-trade limit');
 if(c.ok&&d.limit>0&&c.actual>d.remaining)reasons.push('Trade risk exceeds remaining daily loss allowance');
 if(d.breached)reasons.push('Daily loss limit reached: stop trading today');
 if(d.maxed)reasons.push(`Max ${s.maxTrades} trades/day reached`);
 return {ok:!reasons.length,reasons}}
function gateState(p){const c=calc(p),lim=limitsFor(c,p),s=settings();
 const vals=GATE.map((_,i)=>GATE_AUTO[i]==='risk'?lim.ok:GATE_AUTO[i]==='rr'?(c.ok&&c.rr>=num(s.minRR)):!!(p.gate&&p.gate[i]));
 const done=vals.filter(Boolean).length;return {c,lim,vals,done,ready:done===10&&lim.ok}}
function blankPlan(){const s=sessionView();return {inst:active(),date:today(),session:s.session||'',riskPct:settings().riskPct,entry:null,sl:null,tp:null,thesis:'',invalidation:'',gate:{},status:'draft'}}
function curPlan(){return (S.ui.planId&&S.plans[S.ui.planId])||(S.scratch||(S.scratch=blankPlan()))}
function tradeCompliant(t){return t.planned&&t.gateScore===10&&t.followedPlan}
function sessionsOn(date){return Object.values(S.sessions).filter(s=>s.date===date)}
function systemScore(date){const parts=[];const ss=sessionsOn(date);
 if(ss.length)parts.push(ss.reduce((a,s)=>a+completion(s).p/100,0)/ss.length);
 const tr=Object.values(S.trades).filter(t=>t.date===date);
 if(tr.length){parts.push(tr.filter(tradeCompliant).length/tr.length);const d=todayStats(date);parts.push(d.breached||tr.length>(num(settings().maxTrades)||99)?0:1)}
 return parts.length?parts.reduce((a,b)=>a+b,0)/parts.length*10:null}

/* ================= views ================= */
const seg=(act,vals,cur,extra='')=>`<div class="seg" role="group">${vals.map(v=>{const [lab,val]=Array.isArray(v)?v:[v,v];return `<button type="button" data-act="${act}" data-v="${esc(val)}" ${extra} class="${cur===val?'on':''}" aria-pressed="${cur===val}">${esc(lab)}</button>`}).join('')}</div>`;
const field=(lab,b,val,type='text',attrs='')=>`<label class="f"><span>${esc(lab)}</span><input type="${type==='num'?'number':type}" ${type==='num'?'inputmode="decimal" step="any" data-t="num"':''} data-b="${b}" value="${esc(val??'')}" ${attrs}></label>`;
const area=(lab,b,val,ph='')=>`<label class="f wide"><span>${esc(lab)}</span><textarea data-b="${b}" placeholder="${esc(ph)}">${esc(val??'')}</textarea></label>`;
function ukSession(){const h=+new Intl.DateTimeFormat('en-GB',{hour:'numeric',hourCycle:'h23',timeZone:'Europe/London'}).format(new Date());
 return h<7?'Asian':h<12?'London':h<21?(h<16?'London / New York overlap':'New York'):'After hours'}
const HTF_NOTE='<p class="note">Always monitor higher-timeframe candle movements. Do not lose sight of the bigger picture because of temporary lower-timeframe price action.</p>';

function detectPlat(){const u=navigator.userAgent||'';if(/iPhone|iPad|iPod/.test(u)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'ios';if(/Android/.test(u))return 'android';return 'desktop'}
function drawIcon(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle='#171513';x.beginPath();x.roundRect?x.roundRect(0,0,256,256,56):x.rect(0,0,256,256);x.fill();
 const h=[46,70,94,118,142,172];h.forEach((v,i)=>{x.fillStyle=i===5?'#ec5c40':'#e7e4df';x.fillRect(38+i*31,206-v,22,v)});
 x.fillStyle='#e7e4df';x.fillRect(32,214,192,6);return c.toDataURL('image/png')}
const PLAT_STEPS={
 ios:['Open this page in <b>Safari</b> (other iPhone browsers work too on iOS 16.4+ via their Share menu).','Tap <b>Share</b>, the square with the up arrow.','Scroll down and tap <b>Add to Home Screen</b>. It is named <b>Biko CC</b> with the Biko icon.','Tap <b>Add</b>, then open it from your home screen. It runs full-screen, without Safari.'],
 android:['Open this page in <b>Chrome</b>.','Tap <b>Install app</b> below, or <b>⋮ → Install app</b> (sometimes <b>Add to Home screen → Install</b>).','Confirm. Biko CC appears in your app drawer and on the home screen with its own icon.'],
 desktop:['Open this page in <b>Chrome</b> or <b>Edge</b>.','Click <b>Install app</b> below, or the install icon at the right of the address bar.','Biko CC opens in its own window and can be pinned to the Dock or taskbar.']};
function installHTML(){const p=S.ui.plat;
 if(isStandalone())return '<p class="note good">Installed. You are using the Biko CC app.</p><p class="small mut" style="margin-top:8px">Your records live on this device. Export a backup regularly in setup.</p>';
 return `<div class="row" style="margin-bottom:10px">${seg('plat',[['iPhone / iPad','ios'],['Android','android'],['Computer','desktop']],p)}</div>
 <ol class="steps">${PLAT_STEPS[p].map(t=>`<li>${t}</li>`).join('')}</ol>
 <div class="row" style="margin-top:12px">${installEvt?'<button class="btn pri" type="button" data-act="pwa-install">Install app</button>':''}<button class="btn ${installEvt?'':'pri'}" type="button" data-act="copy-link">Copy link</button></div>
 <p class="small mut" style="margin-top:8px;overflow-wrap:anywhere">${APP_URL}</p>
 <p class="small mut" style="margin-top:6px">Works offline once installed. Each device keeps its own records: there is no sync between phone and computer.</p>`}
let installHidden=false;try{installHidden=localStorage.getItem('btcc-install-hide')==='1'}catch{}

const VIEWS={};const AFTER={};

VIEWS.home=()=>{
 const s=settings(),sess=sessionView(S.ui.date=today()),c=completion(sess),d=todayStats(),inst=active();
 const h=new Date().getHours(),greet=h<12?'Good morning':h<18?'Good afternoon':'Good evening';
 const name=s.name||S.name;
 const outstanding=[];STAGES.forEach((st,i)=>{const it=(sess.stages[st.k]||{}).items||{};st.items.forEach((t,j)=>{if(!it['i'+j])outstanding.push([i,st.k,t])})});
 const j=S.journals[today()];const sys=systemScore(today());
 const ladder=STAGES.map((st,i)=>{const p=pct(stageDone(sess,i),st.items.length);return `<a class="rung" href="#analysis" data-act="stage" data-v="${i}" aria-label="${st.k}: ${p}% complete"><i><b class="${p===100?'done':''}" style="height:${p}%"></b></i><span>${st.k}</span></a>`}).join('');
 const htf=STAGES.slice(0,4).map(st=>`<span>${st.k}</span> ${biasChip((sess.stages[st.k]||{}).bias)}`).join(' ');
 return `<div class="stack-v">
 <div><h1>${esc(greet)}${name?', '+esc(name):''}</h1><p class="mut">${esc(new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))} · now (UK): ${esc(ukSession())}</p></div>
 ${!num(s.balance)?`<p class="note bad">Set your account balance and risk limits before trading. <a href="#setup">Open setup</a></p>`:''}
 ${installHidden||isStandalone()?'':`<div class="note row between" style="gap:8px"><span>Put the command centre on your home screen for one-tap access.</span><span class="row" style="gap:6px"><button class="btn sm pri" type="button" data-act="install-open">Add to home screen</button><button class="btn sm" type="button" data-act="install-hide">Not now</button></span></div>`}
 ${(()=>{const lb=num(s.lastBackup),n=Object.keys(S.trades).length+Object.keys(S.sessions).length;return n&&(!lb||Date.now()-lb>7*864e5)?`<div class="note bad row between" style="gap:8px"><span>${lb?'No backup for over a week.':'No backup yet.'} Your records exist only on this device.</span><button class="btn sm" type="button" data-act="csv" data-v="json">Back up now</button></div>`:''})()}
 <section class="hero" aria-label="Daily readiness">
  <div><div class="pct">${c.p}<small>%</small></div><p class="mut">${c.d} of ${c.t} ${esc(inst)} checklist items done today</p><div class="ladder">${ladder}</div></div>
  <div class="stack-v" style="gap:12px">
   <div class="row">${seg('inst',tracked(),inst)}</div>
   <div><span class="small mut">Session</span><br>${seg('set',SESSIONS,sess.session,'data-b="s:session"')}</div>
   <div><span class="small mut">Market bias</span><br>${seg('set',BIASES.map(b=>[b[0],b[0]]),sess.bias,'data-b="s:bias"')}</div>
   <button class="btn pri big" type="button" data-act="start">START DAILY ANALYSIS</button>
  </div>
 </section>
 <div class="kpis">
  <div class="kpi"><span>Daily loss limit</span><b>${d.limit?money(d.limit):'—'}</b><small>${d.limit?money(Math.max(0,d.remaining))+' left':'set in setup'}</small></div>
  <div class="kpi"><span>Trades taken</span><b>${d.count} / ${esc(s.maxTrades)}</b><small>${d.maxed?'<span class="neg">limit reached</span>':'max per day'}</small></div>
  <div class="kpi"><span>Daily P/L</span><b class="${cls(d.pl)}">${smoney(d.pl)}</b><small>${d.breached?'<span class="neg">loss limit hit: stop</span>':'from logged trades'}</small></div>
  <div class="kpi"><span>Discipline score</span><b>${j&&j.score?esc(j.score)+'/10':'—'}</b><small>self · system ${sys==null?'—':sys.toFixed(1)+'/10'}</small></div>
 </div>
 <div class="grid2">
  <div class="card"><h2>Daily trading plan</h2><p class="small mut" style="margin-bottom:8px">HTF read: ${htf}</p>
   <textarea data-b="s:plan" placeholder="Bias, key levels, where you will and will not trade today, and what invalidates the idea.">${esc(sess.plan)}</textarea></div>
  <div class="card"><div class="card-h"><h2>Outstanding items</h2><span class="chip">${outstanding.length}</span></div>
   ${outstanding.length?`<ul class="list">${outstanding.slice(0,7).map(o=>`<li><button class="item" type="button" data-act="stage" data-v="${o[0]}"><span>${esc(o[2])}</span><span class="chip">${o[1]}</span></button></li>`).join('')}</ul>${outstanding.length>7?`<p class="small mut" style="margin-top:8px">+${outstanding.length-7} more in Analysis</p>`:''}`:'<p class="note good">Every checklist item is done. That is preparation, not permission. Wait for your level.</p>'}
  </div>
 </div>
 ${HTF_NOTE}
 </div>`;
};

VIEWS.analysis=()=>{
 const sess=sessionView(),sub=S.ui.asub;
 const head=`<div class="row between" style="margin-bottom:12px"><h1>Analysis</h1><div class="row">${seg('inst',tracked(),active())}<input type="date" aria-label="Analysis date" data-act-change="date" value="${esc(S.ui.date)}" style="width:auto"></div></div>
 ${HTF_NOTE}<div class="tabs" style="margin-top:12px" role="tablist">${[['tf','Timeframes'],['st','Market structure'],['cf','Confluence']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${sub===k}" class="${sub===k?'on':''}" data-act="asub" data-v="${k}">${l}</button>`).join('')}</div>`;
 if(sub==='st')return head+structureView(sess);
 if(sub==='cf')return head+confluenceView(sess);
 let i=S.ui.stage;if(!unlocked(sess,i)){i=firstOpenStage(sess);S.ui.stage=i}
 const st=STAGES[i],sd=sess.stages[st.k]||{},it=sd.items||{},done=stageDone(sess,i);
 const tabs=STAGES.map((x,k)=>{const ok=unlocked(sess,k);return `<button type="button" data-act="stage" data-v="${k}" class="${k===i?'on':''} ${stageComplete(sess,k)?'done':''}" ${ok?'':'disabled'} aria-label="${x.k}${ok?'':' (locked)'}">${stageComplete(sess,k)?'✓ ':''}${x.k}</button>`}).join('');
 const align=STAGES.slice(0,5).map(x=>`<span>${x.k}</span>${biasChip((sess.stages[x.k]||{}).bias)}`).join(' ');
 const htfB=['W1','D1','H4'].map(k=>(sess.stages[k]||{}).bias).filter(Boolean);
 const conflict=sd.bias&&i>=3&&htfB.length&&htfB.some(b=>b!==sd.bias&&b!=='Ranging'&&sd.bias!=='Ranging');
 const levels=sd.levels||[];
 return head+`<div class="tabs" role="tablist" aria-label="Timeframe stages">${tabs}</div>
 <div class="grid2">
 <div class="card"><div class="card-h"><h2>Stage ${i+1} · ${esc(st.name)} (${st.k})</h2><span class="chip ${done===st.items.length?'bull':''}">${done}/${st.items.length}</span></div>
  <ul class="check">${st.items.map((t,j)=>`<li><label><input type="checkbox" data-b="s:stages.${st.k}.items.i${j}" ${it['i'+j]?'checked':''}><span>${esc(t)}</span></label></li>`).join('')}</ul>
  <div class="row between" style="margin-top:14px">
   <button class="btn" type="button" data-act="stage" data-v="${i-1}" ${i===0?'disabled':''}>← ${i?STAGES[i-1].k:'Back'}</button>
   ${i<5?`<button class="btn pri" type="button" data-act="stage" data-v="${i+1}" ${done===st.items.length?'':'disabled'}>Next: ${STAGES[i+1].k} →</button>`:`<button class="btn pri" type="button" data-act="to-planner">Send to Trade Planner →</button>`}
  </div>
  ${done<st.items.length&&i<5?'<p class="small mut" style="margin-top:8px">Complete every item to unlock the next timeframe. Earlier stages stay open to revisit.</p>':''}
 </div>
 <div class="card"><h2>${st.k} findings</h2>
  <div class="stack-v" style="gap:12px">
  <div><span class="small mut">${st.k} bias</span><br>${seg('set',BIASES.map(b=>[b[0],b[0]]),sd.bias,`data-b="s:stages.${st.k}.bias"`)}</div>
  ${conflict?`<p class="note bad">${st.k} bias (${esc(sd.bias)}) opposes the higher timeframe (${esc(htfB.join(', '))}). Treat it as a pullback until higher-timeframe structure breaks.</p>`:''}
  <div class="htf small">Alignment: ${align}</div>
  ${st.extras.length?`<div class="fields">${st.extras.map(([k,l])=>field(l,`s:stages.${st.k}.${k}`,sd[k],'num')).join('')}</div>`:''}
  <div><div class="card-h" style="margin:0"><h3>Key levels</h3><button class="btn sm" type="button" data-act="lvl-add" data-v="${st.k}">+ Add level</button></div>
   ${levels.length?`<table class="levels"><thead><tr><th>Price</th><th>Type</th><th>Note</th><th></th></tr></thead><tbody>${levels.map((l,k)=>`<tr>
    <td style="width:28%"><input type="number" inputmode="decimal" step="any" data-t="num" data-b="s:stages.${st.k}.levels.${k}.price" value="${esc(l.price??'')}" aria-label="Price"></td>
    <td style="width:30%"><select data-b="s:stages.${st.k}.levels.${k}.type" aria-label="Type">${LEVEL_TYPES.map(t=>`<option ${t===l.type?'selected':''}>${t}</option>`).join('')}</select></td>
    <td><input type="text" data-b="s:stages.${st.k}.levels.${k}.note" value="${esc(l.note)}" aria-label="Note"></td>
    <td><button class="x" type="button" data-act="lvl-del" data-v="${st.k}" data-i="${k}" aria-label="Remove level">×</button></td></tr>`).join('')}</tbody></table>`:'<p class="small mut">No levels marked on this timeframe yet.</p>'}
  </div>
  <div class="fields">${area('Analysis notes',`s:stages.${st.k}.notes`,sd.notes,'What is the candle doing relative to the bigger picture?')}</div>
  </div>
 </div></div>`;
};

function structRead(sess,tf){const r=sess.structure[tf]||{};
 if(r.choch)return r.choch==='bull'?['CHOCH: possible bullish shift','bull']:['CHOCH: possible bearish shift','bear'];
 if(r.hh&&r.hl)return ['Bullish: HH + HL','bull'];if(r.lh&&r.ll)return ['Bearish: LH + LL','bear'];
 if(r.hh||r.hl||r.lh||r.ll)return ['Mixed: no clean sequence','range'];return ['Not assessed','']}
function structureView(sess){
 const reads=TFS.map(tf=>{const [t,c]=structRead(sess,tf);return `<li class="row between" style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${tf}</b><span class="chip ${c}">${esc(t)}</span></li>`}).join('');
 const sweepNoBos=TFS.filter(tf=>{const r=sess.structure[tf]||{};return r.sweep&&!r.bos&&!r.choch});
 return `<div class="grid2"><div class="card span2"><div class="card-h"><h2>Structure grid: ${esc(active())}</h2><span class="small mut">Tap a cell to cycle</span></div>
 <div class="scroll"><table class="sgrid"><thead><tr><th>Signal</th>${TFS.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>
 ${STRUCT.map(r=>`<tr><td>${esc(r.l)}</td>${TFS.map(tf=>{const v=(sess.structure[tf]||{})[r.k]||'';const c=v==='premium'?'bear':v==='discount'?'bull':v;return `<td><button type="button" class="cell ${c}" data-act="cell" data-tf="${tf}" data-v="${r.k}" aria-label="${esc(r.l)} on ${tf}: ${v||'not marked'}">${CELL_TXT[v]}</button></td>`}).join('')}</tr>`).join('')}
 </tbody></table></div></div>
 <div class="card"><h2>Read per timeframe</h2><ul class="list">${reads}</ul>
  ${sweepNoBos.length?`<p class="note bad" style="margin-top:10px">Sweep marked on ${sweepNoBos.join(', ')} without BOS or CHOCH. A liquidity sweep is not a confirmed reversal.</p>`:''}</div>
 <div class="card"><h2>Structure notes</h2><div class="fields">${area('Notes','s:structNotes',sess.structNotes,'Every timeframe is read relative to the one above it.')}</div></div></div>`;
}
function confluenceView(sess){
 return `<p class="small mut" style="margin-bottom:12px">Manual research log. Volume Profile, Barchart and Investing.com are <b>not connected</b>: no data is pulled from them. Record what you read there.</p><div class="grid2">${CONF.map(cf=>{const d=(sess.conf||{})[cf.k]||{},it=d.items||{},links=d.links||[];
 return `<div class="card"><div class="card-h"><h2>${esc(cf.title)}</h2>${cf.site?`<a class="small" href="${cf.site}" target="_blank" rel="noopener">Open site ↗</a>`:''}</div>
 <ul class="check">${cf.items.map((t,j)=>`<li><label><input type="checkbox" data-b="s:conf.${cf.k}.items.i${j}" ${it['i'+j]?'checked':''}><span>${esc(t)}</span></label></li>`).join('')}</ul>
 <div class="fields" style="margin-top:12px">${cf.vals.map(([k,l])=>field(l,`s:conf.${cf.k}.vals.${k}`,(d.vals||{})[k])).join('')}${area('Findings',`s:conf.${cf.k}.notes`,d.notes)}</div>
 <div style="margin-top:12px"><div class="row"><input type="url" id="link-${cf.k}" placeholder="https://…" aria-label="Research link" style="flex:1;width:auto"><button class="btn sm" type="button" data-act="link-add" data-v="${cf.k}">Attach</button></div>
 ${links.length?`<ul class="links">${links.map((u,k)=>`<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a><button class="x" type="button" data-act="link-del" data-v="${cf.k}" data-i="${k}" aria-label="Remove link">×</button></li>`).join('')}</ul>`:''}</div></div>`}).join('')}</div>`;
}

VIEWS.planner=()=>{
 const p=curPlan(),s=settings(),stored=!!(S.ui.planId&&S.plans[S.ui.planId]),locked=stored&&p.status!=='draft';
 const plans=Object.entries(S.plans).sort((a,b)=>(b[1].created||0)-(a[1].created||0)).slice(0,15);
 const trades=Object.entries(S.trades).sort((a,b)=>(b[1].created||0)-(a[1].created||0)).slice(0,10);
 const sp=spec(p.inst),needFx=(sp.quote||'USD')!==s.ccy;
 const dis=locked?'disabled':'';
 return `<div class="row between" style="margin-bottom:12px"><h1>Trade Planner</h1><div class="row"><button class="btn sm" type="button" data-act="plan-new">New plan</button><button class="btn sm" type="button" data-act="trade-unplanned">Log unplanned trade</button></div></div>
 <div class="grid2">
 <div class="card"><div class="card-h"><h2>${stored?'Plan · '+esc(fmtD(p.date)):'Position size calculator'}</h2>${stored?`<span class="st ${esc(p.status)}">${esc(p.status)}</span>`:'<span class="small mut">unsaved</span>'}</div>
  <div class="fields">
   <label class="f"><span>Instrument</span><select data-b="p:inst" ${dis}>${Object.keys(s.specs).map(k=>`<option ${k===p.inst?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
   <label class="f"><span>Session</span><select data-b="p:session" ${dis}><option value="">—</option>${SESSIONS.map(x=>`<option ${x===p.session?'selected':''}>${x}</option>`).join('')}</select></label>
   ${field('Account balance','set:balance',s.balance,'num')}
   <label class="f"><span>Account currency</span><select data-b="set:ccy">${CCYS.map(c=>`<option ${c===s.ccy?'selected':''}>${c}</option>`).join('')}</select></label>
   ${needFx?field(`1 ${s.ccy} = ? ${sp.quote}`,`set:fx.${sp.quote}`,s.fx[sp.quote],'num'):''}
   ${field('Risk %','p:riskPct',p.riskPct,'num',dis)}
   ${field('Entry price','p:entry',p.entry,'num',dis)}
   ${field('Stop-loss price','p:sl',p.sl,'num',dis)}
   ${field('Take-profit (final)','p:tp',p.tp,'num',dis)}
  </div>
  <p class="small mut" style="margin-top:8px">${esc(p.inst)}: 1 lot = ${esc(sp.contract)} units · min ${esc(sp.minLot)} · step ${esc(sp.step)} · ${sp.verified?'<span class="pos">verified</span>':'<span class="neg">unverified</span>'} · <a href="#setup">edit specs</a>. Exchange rates are entered by hand (no live feed).</p>
  <div id="calcOut" style="margin-top:14px">${calcHTML(p)}</div>
  <div class="fields" style="margin-top:14px">${area('Why this trade exists','p:thesis',p.thesis,'HTF bias, the level, the liquidity objective, the confirmation.')}${area('What invalidates it','p:invalidation',p.invalidation,'Structural level that proves the idea wrong.')}</div>
 </div>
 <div class="stack-v">
  <div class="card" id="limitBox">${limitHTML()}</div>
  <div class="card" id="gateBox">${gateHTML(p)}</div>
 </div>
 <div class="card"><h2>Plans</h2>${plans.length?`<ul class="list">${plans.map(([id,x])=>{const c=calc(x);return `<li><button class="item" type="button" data-act="plan-open" data-v="${esc(id)}"><span><b>${esc(x.inst)}</b> ${c.ok?(c.dir>0?'long':'short'):''} @ ${fp(num(x.entry),spec(x.inst).digits)} <span class="mut small">· ${esc(fmtD(x.date))}</span></span><span class="st ${esc(x.status)}">${esc(x.status)}</span></button></li>`}).join('')}</ul>`:'<p class="empty">No saved plans yet.</p>'}</div>
 <div class="card"><h2>Recent trades</h2>${trades.length?`<ul class="list">${trades.map(([id,t])=>`<li class="row between" style="padding:8px 0"><span><b>${esc(t.inst)}</b> ${t.dir>0?'long':'short'} <span class="small mut">· ${esc(fmtD(t.date))}${t.planned?'':' · unplanned'}${tradeCompliant(t)?'':' · <span class="neg">non-compliant</span>'}</span></span><span class="row"><b class="money ${cls(t.pnl)}">${smoney(num(t.pnl))}</b><button class="x" type="button" data-act="trade-del" data-v="${esc(id)}" aria-label="Delete trade">×</button></span></li>`).join('')}</ul>`:'<p class="empty">No trades logged.</p>'}</div>
 </div>`;
};
function calcHTML(p){const c=calc(p);
 if(!c.ok)return `<div class="note bad">${c.errs.map(esc).join('<br>')}</div>`;
 const d=c.digits,dirL=c.dir>0?'LONG':'SHORT';
 return `<div class="result" aria-live="polite">
  <div class="row between"><div class="lots">${fp(c.lots,2)}<small> lots · ${dirL}</small></div><div style="text-align:right"><span class="small" style="opacity:.7">R:R to final</span><div style="font-size:28px;font-weight:800">1 : ${fp(c.rr,2)}</div></div></div>
  <div class="rgrid"><div><span>Planned risk</span><b>${money(c.riskAmt)}</b></div><div><span>Actual risk (rounded)</span><b>${money(c.actual)} · ${fp(c.actualPct,2)}%</b></div><div><span>Stop distance</span><b>${fp(c.dist,d)}</b></div><div><span>Profit at final</span><b>${money(c.profits[2])}</b></div></div>
  <div class="tpbar"><div><span>TP3 · final</span><b>${fp(c.tps[2],d)}</b><span>${money(c.profits[2])}</span></div><div><span>TP2 · 2R</span><b>${fp(c.tps[1],d)}</b><span>${money(c.profits[1])}</span></div><div><span>TP1 · 1R</span><b>${fp(c.tps[0],d)}</b><span>${money(c.profits[0])}</span></div><div class="sl"><span>Stop loss</span><b>${fp(c.tps[0]-2*c.dir*c.dist,d)}</b><span>−${money(c.actual)}</span></div></div>
 </div>${c.warn.length?`<div class="note bad" style="margin-top:10px">${c.warn.map(esc).join('<br>')}</div>`:''}`}
function limitHTML(){const d=todayStats(),s=settings(),u=d.limit?Math.min(100,d.used/d.limit*100):0;
 return `<div class="card-h"><h2>Today's risk limits</h2><span class="chip ${d.breached?'bear':''}">${d.breached?'STOP':'active'}</span></div>
 <div class="meter" role="img" aria-label="Daily loss used ${Math.round(u)}%"><b style="width:${u}%"></b></div>
 <p class="small" style="margin-top:6px">Loss used ${money(d.used)} of ${d.limit?money(d.limit):'—'} (${esc(s.dailyLossPct)}%) · Trades ${d.count}/${esc(s.maxTrades)} · Max risk ${esc(s.riskPct)}% · Min R:R ${esc(s.minRR)}</p>
 <p class="small mut" style="margin-top:4px">Profits do not widen today's loss allowance. Do not increase risk to recover losses.</p>`}
function gateHTML(p){const g=gateState(p),stored=!!(S.ui.planId&&S.plans[S.ui.planId]),st=p.status||'draft',locked=stored&&st!=='draft';
 return `<div class="card-h"><h2>Trade execution gate</h2><span class="chip ${g.ready?'bull':''}">${g.done}/10</span></div>
 <div class="meter"><b class="${g.done===10?'full':''}" style="width:${g.done*10}%"></b></div>
 <p class="small" style="margin:6px 0 8px">Readiness ${g.done*10}% · ${g.done} complete · ${10-g.done} outstanding</p>
 <ul class="check">${GATE.map((t,i)=>{const auto=GATE_AUTO[i];return `<li><label><input type="checkbox" ${auto?'disabled':`data-b="p:gate.${i}"`} ${g.vals[i]?'checked':''} ${locked?'disabled':''}><span>${i+1}. ${esc(t)}</span>${auto?`<span class="auto">auto</span>`:''}</label></li>`}).join('')}</ul>
 ${g.lim.reasons.length?`<p class="note bad" style="margin-top:10px">${g.lim.reasons.map(esc).join(' · ')}</p>`:''}
 <p class="small mut" style="margin:10px 0">A complete gate filters out poor trades. It does not guarantee a profitable one.</p>
 <div class="row">${st==='draft'?`<button class="btn pri" type="button" data-act="plan-approve" ${g.ready?'':'disabled'}>Approve trade</button>${stored?'':'<button class="btn" type="button" data-act="plan-save">Save draft</button>'}`:''}
 ${st==='approved'?'<button class="btn pri" type="button" data-act="plan-log">Log result</button>':''}
 ${stored&&(st==='draft'||st==='approved')?'<button class="btn warn" type="button" data-act="plan-cancel">Cancel: no trade</button>':''}
 ${stored?'<button class="btn" type="button" data-act="plan-del">Delete</button>':''}</div>
 ${st==='closed'?'<p class="note good" style="margin-top:10px">Result logged. See Journal.</p>':''}`}

VIEWS.journal=()=>{
 const date=S.ui.jDate,j=S.journals[date]||{},tr=Object.values(S.trades).filter(t=>t.date===date);
 const pl=tr.reduce((a,t)=>a+(num(t.pnl)||0),0),w=tr.filter(t=>num(t.pnl)>0).length,l=tr.filter(t=>num(t.pnl)<0).length;
 const avgRisk=tr.length?tr.reduce((a,t)=>a+(num(t.riskAmt)||0),0)/tr.length:null;
 const q=S.ui.jq.toLowerCase();
 const hist=Object.values(S.journals).filter(x=>!q||JSON.stringify(x).toLowerCase().includes(q)).sort((a,b)=>b.date<a.date?-1:1).slice(0,60);
 const imgs=j.images||[];
 return `<div class="row between" style="margin-bottom:12px"><h1>Journal</h1><input type="date" aria-label="Journal date" data-act-change="jdate" value="${esc(date)}" style="width:auto"></div>
 <div class="kpis" style="margin-bottom:16px"><div class="kpi"><span>Trades</span><b>${tr.length}</b></div><div class="kpi"><span>Daily P/L</span><b class="${cls(pl)}">${smoney(pl)}</b></div><div class="kpi"><span>Won / lost</span><b>${w} / ${l}</b></div><div class="kpi"><span>Avg risk per trade</span><b>${avgRisk==null?'—':money(avgRisk)}</b></div></div>
 <div class="grid2">
 <div class="card"><h2>${esc(fmtD(date,{weekday:'long',day:'numeric',month:'long'}))}</h2>
  <div class="fields">
   ${field('Instrument(s)','j:inst',j.inst??tracked().join(', '))}
   <label class="f"><span>Market bias</span><select data-b="j:bias"><option value="">—</option>${BIASES.map(b=>`<option ${j.bias===b[0]?'selected':''}>${b[0]}</option>`).join('')}</select></label>
   <label class="f"><span>Session</span><select data-b="j:session"><option value="">—</option>${SESSIONS.map(x=>`<option ${x===j.session?'selected':''}>${x}</option>`).join('')}</select></label>
  </div>
  <p class="small mut" style="margin:14px 0 6px">Discipline score (1–10): rate the process, not the P/L</p>
  <div class="seg" role="group" aria-label="Discipline score">${Array.from({length:10},(_,i)=>`<button type="button" data-act="set" data-b="j:score" data-v="${i+1}" class="${+j.score===i+1?'on':''}" style="min-width:40px;padding:6px 0">${i+1}</button>`).join('')}</div>
  <div class="fields" style="margin-top:14px">${area('What went well','j:well',j.well)}${area('Mistakes made','j:mistakes',j.mistakes)}${area('Lessons learned','j:lessons',j.lessons)}${area('Improve tomorrow','j:improve',j.improve)}</div>
 </div>
 <div class="stack-v">
  <div class="card"><div class="card-h"><h2>Chart screenshots</h2>${assets?`<label class="btn sm" style="cursor:pointer">+ Add image<input type="file" id="imgUp" accept="image/*" multiple hidden></label>`:''}</div>
   
   ${imgs.length?`<div class="thumbs">${imgs.map((im,k)=>`<figure><button type="button" data-act="img-view" data-i="${k}" style="padding:0;border:0;background:none;width:100%;cursor:zoom-in"><img data-img="${esc(im.id)}" alt="Chart screenshot ${k+1}"></button><button class="x" type="button" data-act="img-del" data-i="${k}" aria-label="Remove screenshot">×</button></figure>`).join('')}</div>`:'<p class="empty">No screenshots for this day.</p>'}
  </div>
  <div class="card"><h2>Trades this day</h2>${tr.length?`<table class="t stack"><thead><tr><th>Instrument</th><th>Side</th><th class="n">R</th><th class="n">P/L</th><th>Plan</th></tr></thead><tbody>${tr.map(t=>`<tr><td>${esc(t.inst)}</td><td>${t.dir>0?'Long':'Short'}</td><td class="n">${t.R==null?'—':fp(t.R,2)}</td><td class="n ${cls(t.pnl)}">${smoney(num(t.pnl))}</td><td>${tradeCompliant(t)?'<span class="pos">followed</span>':'<span class="neg">broken</span>'}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">No trades logged. A day with no trade can be a disciplined day.</p>'}</div>
  <div class="card"><div class="card-h"><h2>History</h2><input type="text" data-act-input="jq" value="${esc(S.ui.jq)}" placeholder="Search journals" aria-label="Search journals" style="max-width:220px"></div>
   ${hist.length?`<ul class="list">${hist.map(x=>{const xp=Object.values(S.trades).filter(t=>t.date===x.date).reduce((a,t)=>a+(num(t.pnl)||0),0);return `<li><button class="item" type="button" data-act="j-open" data-v="${esc(x.date)}"><span><b>${esc(fmtD(x.date))}</b> <span class="small mut">${esc((x.lessons||x.mistakes||x.well||'').slice(0,60))}</span></span><span class="small"><span class="${cls(xp)}">${smoney(xp)}</span> · ${x.score?esc(x.score)+'/10':'—'}</span></button></li>`}).join('')}</ul>`:'<p class="empty">No journal entries yet.</p>'}
  </div>
 </div></div>`;
};

let imgUrls=[];
AFTER.journal=()=>{imgUrls.forEach(u=>URL.revokeObjectURL(u));imgUrls=[];
 document.querySelectorAll('img[data-img]').forEach(async el=>{try{const b=await IDB.get(el.dataset.img);if(b){const u=URL.createObjectURL(b);imgUrls.push(u);el.src=u}else el.alt='Image not on this device'}catch{}})};
/* ---------- performance ---------- */
function inRange(date){if(S.ui.range==='all')return true;const d=new Date();d.setDate(d.getDate()-(+S.ui.range-1));return date>=dstr(d)}
function weekKey(s){const d=parseD(s);const k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return dstr(d)}
function perf(){
 const s=settings(),tr=Object.values(S.trades).filter(t=>inRange(t.date)).sort((a,b)=>(a.date+(a.created||0))<(b.date+(b.created||0))?-1:1);
 const p=t=>num(t.pnl)||0,wins=tr.filter(t=>p(t)>0),loss=tr.filter(t=>p(t)<0);
 const gw=wins.reduce((a,t)=>a+p(t),0),gl=-loss.reduce((a,t)=>a+p(t),0);
 let eq=num(s.startBalance)||num(s.balance)||0,peak=eq,dd=0,ddp=0;const curve=[{x:'Start',y:0}];let cum=0;
 tr.forEach(t=>{eq+=p(t);cum+=p(t);curve.push({x:t.date,y:cum});if(eq>peak)peak=eq;const dr=peak-eq;if(dr>dd){dd=dr;ddp=peak?dr/peak*100:0}});
 const days=[...new Set(tr.map(t=>t.date))];
 const rrs=tr.map(t=>num(t.rrPlanned)).filter(v=>v!=null),Rs=tr.map(t=>num(t.R)).filter(v=>v!=null);
 const sess=Object.values(S.sessions).filter(x=>inRange(x.date));
 const jr=Object.values(S.journals).filter(x=>inRange(x.date)&&x.score);
 const allDays=[...new Set([...sess.map(x=>x.date),...days,...jr.map(x=>x.date)])].sort();
 const disc=allDays.map(d=>({x:d,self:num((S.journals[d]||{}).score),sys:systemScore(d)}));
 const fol=tr.filter(tradeCompliant),brk=tr.filter(t=>!tradeCompliant(t));
 const group=k=>{const m={};tr.forEach(t=>{const key=k==='daily'?t.date:k==='weekly'?weekKey(t.date):t.date.slice(0,7);(m[key]=m[key]||{pl:0,n:0,w:0});m[key].pl+=p(t);m[key].n++;if(p(t)>0)m[key].w++});return Object.entries(m).sort((a,b)=>a[0]<b[0]?1:-1)};
 return {tr,net:gw-gl,wr:tr.length?wins.length/tr.length*100:null,pf:gl?gw/gl:(gw?Infinity:null),dd,ddp,curve,
  avgDay:days.length?tr.length/days.length:null,avgRR:rrs.length?rrs.reduce((a,b)=>a+b,0)/rrs.length:null,avgR:Rs.length?Rs.reduce((a,b)=>a+b,0)/Rs.length:null,
  comp:sess.length?sess.reduce((a,x)=>a+completion(x).p,0)/sess.length:null,compliance:tr.length?fol.length/tr.length*100:null,
  selfAvg:jr.length?jr.reduce((a,x)=>a+ +x.score,0)/jr.length:null,disc,
  folPL:fol.reduce((a,t)=>a+p(t),0),brkPL:brk.reduce((a,t)=>a+p(t),0),fol:fol.length,brk:brk.length,group};
}
VIEWS.performance=()=>{
 const P=perf(),g=P.group(S.ui.period);
 const k=(l,v,sub='',c='')=>`<div class="kpi"><span>${l}</span><b class="${c}">${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
 return `<div class="row between" style="margin-bottom:12px"><h1>Performance</h1>${seg('range',[['7D','7'],['30D','30'],['90D','90'],['All','all']],S.ui.range)}</div>
 <div class="stack-v">
 <section><h2 style="margin-bottom:10px">Strategy profitability</h2>
 <div class="kpis">${k('Net P/L',smoney(P.net),P.tr.length+' trades',cls(P.net))}${k('Win rate',P.wr==null?'—':fp(P.wr,0)+'%')}${k('Profit factor',P.pf==null?'—':P.pf===Infinity?'∞':fp(P.pf,2),'gross win ÷ gross loss')}${k('Max drawdown',P.dd?'−'+money(P.dd):'—',P.ddp?fp(P.ddp,1)+'% from peak':'')}${k('Avg planned R:R',P.avgRR==null?'—':'1 : '+fp(P.avgRR,2),P.avgR==null?'':'realised '+fp(P.avgR,2)+'R')}${k('Avg trades / day',P.avgDay==null?'—':fp(P.avgDay,1),'on trading days')}</div>
 <div class="card" style="margin-top:12px"><h3>Cumulative P/L</h3><div class="fig" id="eqFig"><svg role="img" aria-label="Cumulative profit and loss"></svg></div></div></section>
 <section><h2 style="margin-bottom:10px">Discipline performance</h2>
 <div class="kpis">${k('Checklist completion',P.comp==null?'—':fp(P.comp,0)+'%','avg per session')}${k('Strategy compliance',P.compliance==null?'—':fp(P.compliance,0)+'%','planned · 10/10 gate · plan followed')}${k('Self discipline',P.selfAvg==null?'—':fp(P.selfAvg,1)+'/10','journal average')}</div>
 <div class="two" style="margin-top:12px"><div><span class="small mut">Plan followed (${P.fol})</span><br><b class="money ${cls(P.folPL)}" style="font-size:22px">${smoney(P.folPL)}</b></div><div><span class="small mut">Plan broken (${P.brk})</span><br><b class="money ${cls(P.brkPL)}" style="font-size:22px">${smoney(P.brkPL)}</b></div></div>
 <div class="card" style="margin-top:12px"><div class="card-h"><h3>Discipline over time</h3><span class="small"><b style="color:var(--ink)">━</b> self &nbsp;<b style="color:var(--brick)">━</b> system</span></div><div class="fig" id="discFig"><svg role="img" aria-label="Discipline score over time"></svg></div></div></section>
 <section class="card"><div class="card-h"><h2>P/L by period</h2>${seg('period',[['Daily','daily'],['Weekly','weekly'],['Monthly','monthly']],S.ui.period)}</div>
 ${g.length?`<table class="t"><thead><tr><th>${S.ui.period==='weekly'?'Week of':S.ui.period==='monthly'?'Month':'Day'}</th><th class="n">Trades</th><th class="n">Win %</th><th class="n">P/L</th></tr></thead><tbody>${g.map(([key,v])=>`<tr><td>${esc(S.ui.period==='monthly'?parseD(key+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):fmtD(key))}</td><td class="n">${v.n}</td><td class="n">${fp(v.w/v.n*100,0)}%</td><td class="n ${cls(v.pl)}">${smoney(v.pl)}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">No trades in this range.</p>'}
 <div class="row" style="margin-top:14px"><button class="btn sm" type="button" data-act="csv" data-v="trades">Trades CSV</button><button class="btn sm" type="button" data-act="csv" data-v="period">P/L by period CSV</button><button class="btn sm" type="button" data-act="csv" data-v="journal">Journal CSV</button></div></section>
 </div>`;
};
AFTER.performance=()=>{const P=perf();
 chart($('#eqFig svg'),[{pts:P.curve.map(c=>c.y),col:'var(--ink)',area:true}],P.curve.map(c=>c.x),{money:true});
 chart($('#discFig svg'),[{pts:P.disc.map(d=>d.self),col:'var(--ink)'},{pts:P.disc.map(d=>d.sys),col:'var(--brick)'}],P.disc.map(d=>d.x),{min:0,max:10});
};
function chart(svg,series,labels,o={}){if(!svg)return;
 const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const all=series.flatMap(s=>s.pts).filter(v=>v!=null);
  if(all.length<2){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="var(--mut)" font-size="14">Not enough data in this range yet</text>`;return}
  let lo=o.min??Math.min(0,...all),hi=o.max??Math.max(0,...all);if(hi===lo){hi+=1;lo-=1}
  const L=W<520?44:72,R=12,T=12,B=26,n=labels.length;
  const x=i=>L+(n<2?0:i/(n-1))*(W-L-R),y=v=>T+(hi-v)/(hi-lo)*(H-T-B);
  const ticks=[lo,(lo+hi)/2,hi];
  const lab=v=>o.money?(Math.abs(v)>=1000?(v/1000).toFixed(1)+'k':v.toFixed(0)):v.toFixed(0);
  let g=ticks.map(t=>`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)"/><text x="${L-6}" y="${y(t)+4}" text-anchor="end" font-size="12" fill="var(--mut)">${esc(lab(t))}</text>`).join('');
  if(lo<0&&hi>0)g+=`<line x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--mut)" stroke-dasharray="3 3"/>`;
  const first=labels.find(v=>v&&v!=='Start')||labels[0],last=labels[n-1];
  g+=`<text x="${L}" y="${H-6}" font-size="12" fill="var(--mut)">${esc(first&&first!=='Start'?fmtD(first,{day:'numeric',month:'short'}):'')}</text><text x="${W-R}" y="${H-6}" text-anchor="end" font-size="12" fill="var(--mut)">${esc(last&&last!=='Start'?fmtD(last,{day:'numeric',month:'short'}):'')}</text>`;
  series.forEach(s=>{const pts=s.pts.map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean);if(!pts.length)return;
   const d='M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L');
   if(s.area)g+=`<path d="${d}L${pts[pts.length-1][0]},${y(Math.max(lo,0))}L${pts[0][0]},${y(Math.max(lo,0))}Z" fill="${s.col}" opacity=".08"/>`;
   g+=`<path d="${d}" fill="none" stroke="${s.col}" stroke-width="2.2" stroke-linejoin="round"/>`;
   if(pts.length<40)g+=pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${s.col}"/>`).join('')});
  svg.innerHTML=g};
 const ro=new ResizeObserver(draw);ro.observe(svg);observers.push(ro);draw()}

/* ---------- setup ---------- */
VIEWS.setup=()=>{const s=settings();const quotes=[...new Set(Object.values(s.specs).map(x=>x.quote||'USD'))].filter(q=>q!==s.ccy);
 return `<h1 style="margin-bottom:12px">Risk &amp; instruments</h1><div class="grid2">
 <div class="card"><h2>Account &amp; risk rules</h2><div class="fields">
  ${field('Your name','set:name',s.name||S.name)}
  ${field('Account balance','set:balance',s.balance,'num')}
  <label class="f"><span>Account currency</span><select data-b="set:ccy">${CCYS.map(c=>`<option ${c===s.ccy?'selected':''}>${c}</option>`).join('')}</select></label>
  ${field('Starting balance (drawdown base)','set:startBalance',s.startBalance,'num')}
  ${quotes.map(q=>field(`1 ${s.ccy} = ? ${q}`,`set:fx.${q}`,s.fx[q],'num')).join('')}
  ${field('Max risk per trade %','set:riskPct',s.riskPct,'num')}
  ${field('Daily loss limit %','set:dailyLossPct',s.dailyLossPct,'num')}
  ${field('Max trades per day','set:maxTrades',s.maxTrades,'num')}
  ${field('Minimum R:R','set:minRR',s.minRR,'num')}
 </div><p class="small mut" style="margin-top:8px">Using a prop firm? Enter its exact daily-loss and drawdown rules here. The app uses only these numbers.</p></div>
 <div class="card"><h2>Appearance &amp; data</h2>
  <p class="small mut">Theme</p>${seg('theme',[['Auto','auto'],['Light','light'],['Dark','dark']],s.theme||'auto')}
  <p class="note" style="margin-top:14px">Records are stored only on this device, in this app. Nothing is sent to a server. Last backup: ${num(s.lastBackup)?esc(new Date(s.lastBackup).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})):'never'}.</p>
  <p class="small" style="margin-top:10px">${Object.keys(S.sessions).length} analysis sessions · ${Object.keys(S.plans).length} plans · ${Object.keys(S.trades).length} trades · ${Object.keys(S.journals).length} journal days</p>
  <div class="row" style="margin-top:10px"><button class="btn sm" type="button" data-act="csv" data-v="json">Back up (JSON)</button><label class="btn sm" style="cursor:pointer">Restore / import<input type="file" id="importFile" accept="application/json,.json" hidden></label></div>
  <p class="small mut" style="margin-top:6px">Import a backup from the Claude version or another device. Screenshots are not included in backups.</p>
</div>
 <div class="card span2" id="install"><h2 style="margin-bottom:10px">Add to home screen</h2>${installHTML()}</div>
 <div class="card span2"><div class="card-h"><h2>Contract specifications</h2><span class="small mut">Verify each in MT5: Market Watch → right-click symbol → Specification</span></div>
  <div class="scroll"><table class="t" style="min-width:640px"><thead><tr><th>Symbol</th><th class="n">Contract size</th><th class="n">Min lot</th><th class="n">Lot step</th><th class="n">Digits</th><th>Quote</th><th>Analyse</th><th>Verified</th><th></th></tr></thead><tbody>
  ${Object.entries(s.specs).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td>
   ${['contract','minLot','step','digits'].map(f=>`<td><input type="number" inputmode="decimal" step="any" data-t="num" data-b="set:specs.${esc(k)}.${f}" value="${esc(v[f])}" aria-label="${esc(k)} ${f}" style="min-width:80px"></td>`).join('')}
   <td><select data-b="set:specs.${esc(k)}.quote" aria-label="${esc(k)} quote currency">${CCYS.map(c=>`<option ${c===v.quote?'selected':''}>${c}</option>`).join('')}</select></td>
   <td><input type="checkbox" data-b="set:specs.${esc(k)}.track" ${v.track?'checked':''} aria-label="Analyse ${esc(k)}" style="width:24px;height:24px"></td>
   <td><input type="checkbox" data-b="set:specs.${esc(k)}.verified" ${v.verified?'checked':''} aria-label="${esc(k)} verified" style="width:24px;height:24px"></td>
   <td><button class="x" type="button" data-act="spec-del" data-v="${esc(k)}" aria-label="Remove ${esc(k)}">×</button></td></tr>`).join('')}
  </tbody></table></div>
  <div class="row" style="margin-top:12px"><input type="text" id="newSym" placeholder="e.g. US30, NAS100, ETHUSD" aria-label="New symbol" style="max-width:240px;text-transform:uppercase"><button class="btn sm" type="button" data-act="spec-add">Add symbol</button></div>
  <p class="small mut" style="margin-top:8px">Defaults are common MT5 values and can differ by broker: XAUUSD is often 100 oz per lot, but some brokers use 10 or 1. BTCUSD varies too. Lot sizes stay marked unverified until you tick Verified.</p></div>
 </div>`};

/* ================= events ================= */
function rootFor(r,create){return r==='s'?(create?ensureSession():sessionView()):r==='set'?settings():r==='p'?curPlan():r==='j'?(create?ensureJournal(S.ui.jDate):(S.journals[S.ui.jDate]||{})):null}
function ensureJournal(d){return S.journals[d]||(S.journals[d]={date:d})}
function commit(r){
 if(r==='s'){const s=ensureSession();s.updated=Date.now();save('sessions',s.id)}
 else if(r==='set'){save('',null);applyTheme()}
 else if(r==='p'){const id=S.ui.planId;if(id&&S.plans[id])save('plans',id)}
 else if(r==='j')save('journals',S.ui.jDate);
}
function applyBind(el){const [r,path]=el.dataset.b.split(/:(.*)/s);const o=rootFor(r,true);
 const v=el.type==='checkbox'?el.checked:el.dataset.t==='num'?num(el.value):el.value;
 setPath(o,path,v);commit(r);
 return el.type==='checkbox'||el.tagName==='SELECT'}
function live(){if(S.ui.tab!=='planner')return;const p=curPlan();
 const c=$('#calcOut'),g=$('#gateBox'),l=$('#limitBox');if(c)c.innerHTML=calcHTML(p);if(g)g.innerHTML=gateHTML(p);if(l)l.innerHTML=limitHTML()}
document.addEventListener('input',e=>{const el=e.target;
 if(el.dataset.actInput==='jq'){S.ui.jq=el.value;clearTimeout(live.jq);live.jq=setTimeout(()=>{const pos=el.selectionStart;render();const n=$('[data-act-input=jq]');if(n){n.focus();n.setSelectionRange(pos,pos)}},300);return}
 if(el.dataset.b&&el.type!=='checkbox'&&el.tagName!=='SELECT'){applyBind(el);live()}});
document.addEventListener('change',async e=>{const el=e.target;
 if(el.dataset.actChange==='date'){if(el.value){S.ui.date=el.value;render()}return}
 if(el.dataset.actChange==='jdate'){if(el.value){S.ui.jDate=el.value;render()}return}
 if(el.id==='imgUp'){await uploadImages(el.files);return}
 if(el.id==='importFile'){importBackup(el.files[0]);el.value='';return}
 if(el.dataset.b&&(el.type==='checkbox'||el.tagName==='SELECT')){applyBind(el);render()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;const a=b.dataset.act,v=b.dataset.v;
 if(b.tagName==='A')e.preventDefault();
 (ACTS[a]||(()=>{}))(v,b)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});

const ACTS={
 inst(v){settings().active=v;commit('set');render()},
 set(v,b){const [r,path]=b.dataset.b.split(/:(.*)/s);const o=rootFor(r,true);const cur=getPath(o,path);setPath(o,path,String(cur)===String(v)?'':(r==='j'?+v:v));commit(r);render()},
 start(){const s=sessionView(S.ui.date=today());S.ui.stage=firstOpenStage(s);S.ui.asub='tf';go('analysis')},
 stage(v){S.ui.stage=Math.max(0,Math.min(5,+v));S.ui.asub='tf';if(S.ui.tab!=='analysis')go('analysis');else{render();window.scrollTo(0,0)}},
 asub(v){S.ui.asub=v;render()},
 'lvl-add'(v){const s=ensureSession();const st=s.stages[v]=s.stages[v]||{};(st.levels=st.levels||[]).push({price:null,type:'Support',note:''});commit('s');render()},
 'lvl-del'(v,b){const s=ensureSession();s.stages[v].levels.splice(+b.dataset.i,1);commit('s');render()},
 cell(v,b){const s=ensureSession(),tf=b.dataset.tf,row=STRUCT.find(r=>r.k===v),cyc=CYCLE[row.t];const o=s.structure[tf]=s.structure[tf]||{};o[v]=cyc[(cyc.indexOf(o[v]||'')+1)%cyc.length];commit('s');render()},
 'link-add'(v){const inp=$('#link-'+v),u=(inp.value||'').trim();if(!/^https:\/\/[^\s]+$/i.test(u)){toast('Enter a full https:// link.');return}
  const s=ensureSession();const c=s.conf[v]=s.conf[v]||{};(c.links=c.links||[]).push(u);commit('s');render()},
 'link-del'(v,b){const s=ensureSession();s.conf[v].links.splice(+b.dataset.i,1);commit('s');render()},
 'to-planner'(){const sd=(sessionView().stages.M5)||{};S.ui.planId=null;S.scratch={...blankPlan(),entry:sd.entry??null,sl:sd.sl??null,tp:sd.tp3??null};go('planner')},
 'plan-new'(){S.ui.planId=null;S.scratch=blankPlan();render()},
 'plan-open'(v){S.ui.planId=v;render();window.scrollTo(0,0)},
 'plan-save'(){savePlan();toast('Draft saved');render()},
 'plan-approve'(){const p=curPlan(),g=gateState(p);if(!g.ready)return;const id=S.ui.planId&&S.plans[S.ui.planId]?S.ui.planId:savePlan();
  const x=S.plans[id];x.status='approved';x.approvedAt=Date.now();x.calc={lots:g.c.lots,riskAmt:g.c.actual,rr:g.c.rr,dir:g.c.dir,tps:g.c.tps};x.gateScore=10;save('plans',id,0);toast('Trade approved. Execute exactly as planned.');render()},
 'plan-cancel'(){const id=S.ui.planId;if(!S.plans[id])return;S.plans[id].status='cancelled';save('plans',id,0);toast('Plan cancelled. No trade is a valid outcome.');render()},
 'plan-del'(){confirmModal('Delete this plan? This cannot be undone.',()=>{const id=S.ui.planId;delete S.plans[id];save('plans',id,0);S.ui.planId=null;S.scratch=null;render()})},
 'plan-log'(){const p=curPlan(),c=p.calc||{},d=spec(p.inst).digits;
  openModal(`<h2>Log result: ${esc(p.inst)} ${c.dir>0?'long':'short'}</h2><p class="small mut">Entry ${fp(num(p.entry),d)} · SL ${fp(num(p.sl),d)} · ${fp(c.lots,2)} lots</p>
  <div class="fields"><label class="f"><span>Exit price</span><input id="m-exit" type="number" step="any" inputmode="decimal"></label>
  <label class="f"><span>Lots filled</span><input id="m-lots" type="number" step="any" inputmode="decimal" value="${esc(c.lots)}"></label>
  <label class="f"><span>P/L in ${esc(settings().ccy)} (from broker)</span><input id="m-pnl" type="number" step="any" inputmode="decimal" placeholder="auto from exit"></label>
  <label class="f"><span>Followed the plan?</span><select id="m-fol"><option value="1">Yes, exactly</option><option value="0">No: moved SL/TP, early exit, oversized</option></select></label>
  <label class="f wide"><span>Notes</span><textarea id="m-notes"></textarea></label></div>
  <div class="row"><button class="btn pri" type="button" data-act="trade-from-plan">Save trade</button><button class="btn" type="button" data-act="modal-close">Cancel</button></div>`)},
 'trade-from-plan'(){const p=curPlan(),c=p.calc||{},exit=num($('#m-exit').value),lots=num($('#m-lots').value)??c.lots;let pnl=num($('#m-pnl').value);
  const rate=rateFor(p.inst);if(pnl==null){if(exit==null||!rate){toast('Enter the exit price or the P/L.');return}pnl=c.dir*(exit-num(p.entry))*lots*spec(p.inst).contract/rate}
  const id=uidGen();S.trades[id]={date:p.date||today(),inst:p.inst,session:p.session,dir:c.dir,entry:num(p.entry),sl:num(p.sl),exit,lots,pnl:+pnl.toFixed(2),riskAmt:c.riskAmt,R:c.riskAmt?+(pnl/c.riskAmt).toFixed(2):null,rrPlanned:c.rr,planned:true,gateScore:10,followedPlan:$('#m-fol').value==='1',planId:S.ui.planId,notes:$('#m-notes').value,created:Date.now()};
  save('trades',id,0);p.status='closed';p.tradeId=id;save('plans',S.ui.planId,0);closeModal();toast('Trade logged');render()},
 'trade-unplanned'(){openModal(`<h2>Log unplanned trade</h2><p class="note bad">Unplanned trades count against strategy compliance.</p>
  <div class="fields"><label class="f"><span>Date</span><input id="u-date" type="date" value="${today()}"></label>
  <label class="f"><span>Instrument</span><select id="u-inst">${Object.keys(settings().specs).map(k=>`<option>${esc(k)}</option>`).join('')}</select></label>
  <label class="f"><span>Side</span><select id="u-dir"><option value="1">Long</option><option value="-1">Short</option></select></label>
  <label class="f"><span>Session</span><select id="u-sess"><option value="">—</option>${SESSIONS.map(x=>`<option>${x}</option>`).join('')}</select></label>
  <label class="f"><span>Entry</span><input id="u-entry" type="number" step="any" inputmode="decimal"></label>
  <label class="f"><span>Stop loss</span><input id="u-sl" type="number" step="any" inputmode="decimal"></label>
  <label class="f"><span>Exit</span><input id="u-exit" type="number" step="any" inputmode="decimal"></label>
  <label class="f"><span>Lots</span><input id="u-lots" type="number" step="any" inputmode="decimal"></label>
  <label class="f"><span>P/L in ${esc(settings().ccy)}</span><input id="u-pnl" type="number" step="any" inputmode="decimal" placeholder="auto from exit"></label>
  <label class="f wide"><span>What pulled you in?</span><textarea id="u-notes"></textarea></label></div>
  <div class="row"><button class="btn pri" type="button" data-act="trade-save-u">Save trade</button><button class="btn" type="button" data-act="modal-close">Cancel</button></div>`)},
 'trade-save-u'(){const g=id=>num($(id).value),inst=$('#u-inst').value,dir=+$('#u-dir').value,entry=g('#u-entry'),sl=g('#u-sl'),exit=g('#u-exit'),lots=g('#u-lots'),rate=rateFor(inst),sp=spec(inst);
  let pnl=g('#u-pnl');if(pnl==null){if(entry==null||exit==null||!lots||!rate){toast('Enter entry, exit and lots, or the P/L.');return}pnl=dir*(exit-entry)*lots*sp.contract/rate}
  const riskAmt=entry!=null&&sl!=null&&lots&&rate?Math.abs(entry-sl)*lots*sp.contract/rate:null;
  const id=uidGen();S.trades[id]={date:$('#u-date').value||today(),inst,session:$('#u-sess').value,dir,entry,sl,exit,lots,pnl:+pnl.toFixed(2),riskAmt,R:riskAmt?+(pnl/riskAmt).toFixed(2):null,rrPlanned:null,planned:false,gateScore:0,followedPlan:false,notes:$('#u-notes').value,created:Date.now()};
  save('trades',id,0);closeModal();toast('Trade logged as unplanned');render()},
 'trade-del'(v){confirmModal('Delete this trade? Performance stats will change. This cannot be undone.',()=>{delete S.trades[v];save('trades',v,0);render()})},
 'modal-close'(){closeModal()},
 'modal-yes'(){const f=confirmModal.cb;closeModal();f&&f()},
 'j-open'(v){S.ui.jDate=v;render();window.scrollTo(0,0)},
 'img-del'(_,b){const j=ensureJournal(S.ui.jDate),i=+b.dataset.i,im=j.images[i];confirmModal('Remove this screenshot? The image file is deleted.',async()=>{j.images.splice(i,1);commit('j');render();try{await assets.delete(im.id)}catch{}})},
 range(v){S.ui.range=v;render()},period(v){S.ui.period=v;render()},
 theme(v){settings().theme=v;commit('set');render()},
 'spec-add'(){const k=($('#newSym').value||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'');if(!k){toast('Enter a symbol.');return}
  const sp=settings().specs;if(sp[k]){toast(k+' already exists.');return}sp[k]={contract:1,minLot:0.01,step:0.01,digits:2,quote:'USD',verified:false,track:false};commit('set');render()},
 'spec-del'(v){const sp=settings().specs;if(Object.keys(sp).length<2){toast('Keep at least one symbol.');return}confirmModal(`Remove ${v}?`,()=>{delete sp[v];commit('set');render()})},
 csv(v){exportData(v)},
 plat(v){S.ui.plat=v;const m=$('.modal .inst');if(m)m.innerHTML=installHTML();else render()},
 'install-open'(){openModal(`<div class="row between"><h2>Add to home screen</h2><button class="x" type="button" data-act="modal-close" aria-label="Close">×</button></div><div class="inst">${installHTML()}</div>`)},
 'install-hide'(){installHidden=true;try{localStorage.setItem('btcc-install-hide','1')}catch{}render();toast('Install steps stay available in setup (gear icon).')},
 async 'copy-link'(){try{await navigator.clipboard.writeText(APP_URL);toast('Link copied. Paste it into Safari or Chrome.')}catch{toast('Copy blocked: press and hold the link to copy it.')}},
 async 'pwa-install'(){if(!installEvt)return;installEvt.prompt();try{const r=await installEvt.userChoice;if(r.outcome==='accepted')installEvt=null}catch{}render()},
 'img-view'(_,b){const im=(S.journals[S.ui.jDate].images||[])[+b.dataset.i];if(!im)return;openModal(`<div class="row between"><h2>Screenshot</h2><button class="x" type="button" data-act="modal-close" aria-label="Close">×</button></div><img data-img="${esc(im.id)}" alt="Chart screenshot" style="width:100%;border-radius:8px">`);AFTER.journal()},
 async 'desk-install'(){try{const r=await desk.install.request();if(r==='installed'){deskState='installed';toast('Installing Biko Command Centre…')}else if(r==='failed')toast('Install failed. Try again from the artifact menu: Install as app.');render()}catch{toast('Install could not start here.')}},
 async 'desk-open'(){try{await desk.install.open()}catch{toast('Could not open the app.')}}
};
function savePlan(){const p=curPlan();if(S.ui.planId&&S.plans[S.ui.planId])return S.ui.planId;const id=uidGen();S.plans[id]={...clone(p),status:'draft',created:Date.now()};S.ui.planId=id;S.scratch=null;save('plans',id,0);return id}
function openModal(html){closeModal();const m=document.createElement('div');m.className='modal';m.innerHTML=`<div role="dialog" aria-modal="true">${html}</div>`;
 m.addEventListener('click',e=>{if(e.target===m)closeModal()});document.body.appendChild(m);const f=m.querySelector('input,select,textarea,button');f&&f.focus()}
function closeModal(){document.querySelectorAll('.modal').forEach(m=>m.remove())}
function confirmModal(text,cb,yes='Yes, delete'){confirmModal.cb=cb;openModal(`<h2>Confirm</h2><p>${esc(text)}</p><div class="row"><button class="btn warn" type="button" data-act="modal-yes">${esc(yes)}</button><button class="btn" type="button" data-act="modal-close">Keep</button></div>`)}
async function uploadImages(files){if(!assets||!files||!files.length)return;const j=ensureJournal(S.ui.jDate);j.images=j.images||[];
 for(const f of files){if(!f.type.startsWith('image/')){toast(f.name+' is not an image');continue}if(f.size>20*1024*1024){toast(f.name+' is over 20 MB');continue}
  toast('Uploading '+f.name+'…');try{const r=await assets.upload(f);j.images.push({id:r.id});commit('j')}catch(e){toast('Upload failed: '+(e&&e.message||'error'))}}
 render()}
const csvCell=v=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const toCSV=rows=>rows.map(r=>r.map(csvCell).join(',')).join('\n');
async function exportData(kind){let name,data;
 if(kind==='trades'){const t=Object.values(S.trades).sort((a,b)=>a.date<b.date?-1:1);name='trades.csv';data=toCSV([['date','instrument','session','side','entry','stop','exit','lots','pnl','risk','R','planned_rr','planned','gate','followed_plan','notes'],...t.map(x=>[x.date,x.inst,x.session,x.dir>0?'long':'short',x.entry,x.sl,x.exit,x.lots,x.pnl,x.riskAmt!=null?(+x.riskAmt).toFixed(2):'',x.R,x.rrPlanned!=null?(+x.rrPlanned).toFixed(2):'',x.planned,x.gateScore,x.followedPlan,x.notes])])}
 else if(kind==='period'){const g=perf().group(S.ui.period);name='pnl-'+S.ui.period+'.csv';data=toCSV([['period','trades','wins','pnl'],...g.map(([k,v])=>[k,v.n,v.w,v.pl.toFixed(2)])])}
 else if(kind==='journal'){const j=Object.values(S.journals).sort((a,b)=>a.date<b.date?-1:1);name='journal.csv';data=toCSV([['date','instrument','bias','session','discipline','trades','pnl','well','mistakes','lessons','improve'],...j.map(x=>{const tr=Object.values(S.trades).filter(t=>t.date===x.date);return [x.date,x.inst,x.bias,x.session,x.score,tr.length,tr.reduce((a,t)=>a+(num(t.pnl)||0),0).toFixed(2),x.well,x.mistakes,x.lessons,x.improve]})])}
 else {settings().lastBackup=Date.now();save('',null,0);name='biko-command-centre-'+today()+'.json';data=JSON.stringify({exported:new Date().toISOString(),settings:S.settings,sessions:S.sessions,plans:S.plans,trades:S.trades,journals:S.journals},null,2)}
 if(downloads){try{await downloads.save({filename:name,data});return}catch(e){if(e&&/declin|cancel|abort/i.test(e.message||e.code||''))return}}
 try{await navigator.clipboard.writeText(data);toast(name+' copied to clipboard (download unavailable here)')}catch{toast('Download unavailable in this view')}}

function importBackup(f){if(!f)return;const r=new FileReader();r.onload=()=>{let d;try{d=JSON.parse(r.result)}catch{toast('That file is not a valid backup.');return}
 if(!d||typeof d!=='object'||!d.settings||!COLLS.every(c=>!d[c]||typeof d[c]==='object')){toast('That file is not a Biko backup.');return}
 const n=COLLS.reduce((a,c)=>a+Object.keys(d[c]||{}).length,0);
 confirmModal(`Replace everything on this device with this backup${d.exported?' from '+new Date(d.exported).toLocaleDateString('en-GB'):''} (${n} records)? Current records on this device will be overwritten.`,()=>{
  S.settings={...clone(DEFAULTS),...d.settings};COLLS.forEach(c=>S[c]=clone(d[c]||{}));
  try{saveLocal();setSave('Saved on device');toast('Backup restored: '+n+' records')}catch{setSave('Not saved',true);toast('Not enough storage to restore this backup.')}
  applyTheme();render()},'Yes, replace')};r.readAsText(f)}
boot();
}
