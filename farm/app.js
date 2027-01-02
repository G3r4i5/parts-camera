/* Farm Maintenance: offline-first maintenance register.
   Everything is stored on the phone (IndexedDB). Google Drive is an optional backup
   that photos and data are sent to when there is signal. */
'use strict';
const APP_VERSION = '1.3.0';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const nowISO = () => new Date().toISOString();
const DAY = 864e5;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const z2 = n => String(n).padStart(2,'0');
const sod = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
function fmtDate(iso){ if(!iso) return ''; const d=new Date(iso); return isNaN(d)?'':`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; }
function fmtWhen(iso){ if(!iso) return ''; const d=new Date(iso); if(isNaN(d)) return ''; const t=sod(new Date()), dd=sod(d); const diff=Math.round((t-dd)/DAY);
  const hm=`${z2(d.getHours())}:${z2(d.getMinutes())}`; if(diff===0) return `Today ${hm}`; if(diff===1) return `Yesterday ${hm}`; return `${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear()!==t.getFullYear()?' '+d.getFullYear():''} ${hm}`; }
function relDays(n){ if(n===0) return 'today'; if(n===1) return 'tomorrow'; if(n===-1) return 'yesterday'; return n<0 ? `${-n} days ago` : `in ${n} days`; }
const localDateInput = d => { const x=new Date(d); return `${x.getFullYear()}-${z2(x.getMonth()+1)}-${z2(x.getDate())}T${z2(x.getHours())}:${z2(x.getMinutes())}`; };
const fmtKB = b => b>1048576 ? (b/1048576).toFixed(1)+' MB' : Math.max(1,Math.round(b/1024))+' KB';
const plural = (n, w, p) => `${n} ${n===1?w:(p||w+'s')}`;

const ICON = {
  cam:'<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  img:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>',
  chev:'<svg viewBox="0 0 24 24" class="chev"><path d="M9 5l7 7-7 7"/></svg>',
  search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  close:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  part:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  warn:'<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>',
  edit:'<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  more:'<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  up:'<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  down:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  drive:'<svg viewBox="0 0 24 24"><path d="M8 3h8l6 11-4 7H6l-4-7z"/><path d="M8 3l6 11H2M16 3l-6 11 4 7"/></svg>',
  file:'<svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>',
  help:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.5"/></svg>',
  box:'<svg viewBox="0 0 24 24"><path d="M3 8l9-5 9 5-9 5-9-5zM3 8v8l9 5 9-5V8"/></svg>',
  list:'<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5"/></svg>',
  pin:'<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>',
  trash:'<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>',
  move:'<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  share:'<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6"/></svg>',
  user:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>',
};
const COLORS = ['#1B5A87','#2B784B','#B4352B','#8E5C08','#6A4C93','#0F7C80','#C2571A','#4E5E6A','#A33A72','#3D6B1F','#25639E','#7A5C3A'];
const RESULTS = {
  ok:{label:'OK', cls:'r-ok', tag:'ok'},
  worn:{label:'Worn – watch it', cls:'r-warn', tag:'due'},
  fixed:{label:'Adjusted / repaired', cls:'r-ok', tag:'ok'},
  replaced:{label:'Replaced', cls:'r-ok', tag:'ok'},
  bad:{label:'Faulty – needs action', cls:'r-bad', tag:'over'},
};
const UNITS = {day:'day', week:'week', month:'month', year:'year', asneeded:'as needed'};
const BUCKETS = [
  {id:'daily', label:'Daily', max:1},
  {id:'weekly', label:'Weekly', max:7},
  {id:'monthly', label:'Monthly', max:31},
  {id:'quarterly', label:'Every 2–3 months', max:92},
  {id:'half', label:'6-monthly', max:183},
  {id:'yearly', label:'Yearly +', max:1e9},
  {id:'asneeded', label:'As needed', max:-1},
];

/* ================= storage ================= */
let db = null;
function idbOpen(){ return new Promise(res=>{ try{ const r=indexedDB.open('farm-maint',1);
  r.onupgradeneeded=()=>{ const d=r.result; ['items','logs','photos'].forEach(n=>d.createObjectStore(n,{keyPath:'id'})); d.createObjectStore('meta'); };
  r.onsuccess=()=>res(r.result); r.onerror=()=>res(null); r.onblocked=()=>res(null); }catch(e){ res(null); } }); }
function tx(store, mode, fn){ return new Promise((ok, no)=>{ if(!db) return no(new Error('no-db')); try{ const t=db.transaction(store, mode); const r=fn(t.objectStore(store)); t.oncomplete=()=>ok(r && r.result); t.onerror=()=>no(t.error); t.onabort=()=>no(t.error); }catch(e){ no(e); } }); }
const put = (store, v, key) => tx(store, 'readwrite', s=>key===undefined ? s.put(v) : s.put(v, key)).catch(saveFailed);
const del = (store, key) => tx(store, 'readwrite', s=>s.delete(key)).catch(saveFailed);
const getAll = store => tx(store, 'readonly', s=>s.getAll());
const getMeta = key => tx('meta', 'readonly', s=>s.get(key));
function saveFailed(e){ console.warn(e); toast('The phone refused to save that. Free up some space and try again.'); }

/* ================= state ================= */
const S = {
  settings:{ name:'', soonDays:7, clientId:'', autoSync:true, drive:{}, lastSync:null, lastDataUpload:null, dirty:false },
  cats:[], locs:[], items:new Map(), logs:new Map(), photos:new Map(),
};
const D = { kids:new Map(), last:new Map(), dueCache:null };   // derived
const ui = { open:new Set(), loc:'all', q:'', stockStore:'all', faultTab:'open', roundsLoc:'all', inStocktake:false };

const live = m => [...m.values()].filter(x=>!x.deleted);
const cats = () => S.cats.filter(c=>!c.deleted).sort((a,b)=>(a.order||0)-(b.order||0));
const locs = () => S.locs.filter(l=>!l.deleted).sort((a,b)=>(a.order||0)-(b.order||0));
const CAT = id => S.cats.find(c=>c.id===id);
const LOC = id => S.locs.find(l=>l.id===id);
const ITEM = id => { const i=S.items.get(id); return i && !i.deleted ? i : null; };

function rebuild(){
  D.kids = new Map(); D.last = new Map(); D.dueCache = null;
  for(const it of S.items.values()){ if(it.deleted) continue; const k=it.parentId||'root:'+it.catId; if(!D.kids.has(k)) D.kids.set(k, []); D.kids.get(k).push(it); }
  for(const l of D.kids.values()) l.sort(byItem);
  for(const lg of S.logs.values()){ if(lg.deleted || lg.kind!=='check') continue;
    for(const tid of (lg.taskIds||[])) for(const k of [tid, tid+'@'+(lg.loc||'')]){ const p=D.last.get(k); if(!p || p.at < lg.at) D.last.set(k, lg); } }
}
const collator = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'});
function byItem(a,b){ return (a.order??1e6)-(b.order??1e6) || collator.compare(a.ref||'~', b.ref||'~') || collator.compare(a.name, b.name); }
const kidsOf = it => D.kids.get(it.id) || [];
const topOf = catId => D.kids.get('root:'+catId) || [];
function pathOf(it){ const p=[]; let x=it; let guard=0; while(x && guard++<20){ p.unshift(x); x = x.parentId ? ITEM(x.parentId) : null; } return p; }
function pathText(it, skipSelf){ const p=pathOf(it); if(skipSelf) p.pop(); return p.map(x=>x.name).join(' › '); }
function descendants(it, out=[]){ for(const k of kidsOf(it)){ out.push(k); descendants(k, out); } return out; }
function ownLocs(it){ return (it.locs && it.locs.length) ? it.locs.filter(id=>LOC(id) && !LOC(id).deleted) : (it.loc ? [it.loc] : []); }
function itemLocs(it){ let x=it, g=0; while(x && g++<20){ const l=ownLocs(x); if(l.length) return l; x = x.parentId ? ITEM(x.parentId) : null; } return []; }
function itemLoc(it){ return itemLocs(it)[0] || ''; }
const locShort = it => itemLocs(it).map(id=>(LOC(id)||{}).short||'').filter(Boolean).join(' + ');
const locNames = it => itemLocs(it).map(id=>(LOC(id)||{}).name||'').filter(Boolean).join(', ');
/* ---- stock: on the part itself, or per variant (e.g. bent hook / round hook) ---- */
const variantsOf = it => (it.variants||[]).filter(v=>!v.deleted);
function stockOf(it, vid){ if(vid){ return variantsOf(it).find(v=>v.id===vid) || null; } return it.stock || null; }
function stockTotal(it){ const vs=variantsOf(it); if(vs.length) return vs.some(v=>v.qty!=null) ? vs.reduce((a,v)=>a+(+v.qty||0),0) : null; return it.stock && it.stock.qty!=null ? it.stock.qty : null; }
const lowOne = s => s && s.min!=null && (+s.qty||0) <= s.min;
function isLow(it){ const vs=variantsOf(it); if(vs.length) return vs.some(lowOne) || (it.stock && it.stock.min!=null && (stockTotal(it)||0) <= it.stock.min); return lowOne(it.stock); }
const hasStock = it => variantsOf(it).length>0 || (it.stock && (it.stock.qty!=null || it.stock.track));
const storesOf = it => [...new Set((variantsOf(it).length ? variantsOf(it) : [it.stock||{}]).map(s=>s.store).filter(Boolean))];
function itemCat(it){ const p=pathOf(it); return p.length ? p[0].catId : it.catId; }

/* ---- due dates ---- */
function intervalDays(t){ if(!t.every || t.unit==='asneeded') return null; return t.every * ({day:1, week:7, month:30.44, year:365.25}[t.unit]||1); }
function addInterval(d, n, unit){ const x=new Date(d); if(unit==='day') x.setDate(x.getDate()+n); else if(unit==='week') x.setDate(x.getDate()+7*n); else if(unit==='month') x.setMonth(x.getMonth()+n); else if(unit==='year') x.setFullYear(x.getFullYear()+n); return x; }
/* A part used in several places (e.g. both parlours) is tracked per place. A check logged
   without a place counts for every place. */
function lastFor(t, loc){ if(!loc) return D.last.get(t.id) || null; const a=D.last.get(t.id+'@'+loc), b=D.last.get(t.id+'@'); return (a && (!b || a.at>b.at)) ? a : (b||null); }
function taskState(it, t, loc){
  const last = lastFor(t, loc), days = intervalDays(t);
  if(days==null) return {st:'none', last, next:null, days:null};
  if(!last) return {st:'new', last:null, next:null, days:null};
  const next = sod(addInterval(sod(last.at), t.every, t.unit)), today = sod(new Date());
  const left = Math.round((next - today)/DAY);
  const win = days<=1 ? 0 : Math.min(S.settings.soonDays||7, Math.max(1, Math.round(days*0.15)));
  return {st: left<0 ? 'over' : left<=win ? 'due' : 'ok', last, next, days:left};
}
function bucketOf(t){ const d=intervalDays(t); if(d==null) return 'asneeded'; return BUCKETS.find(b=>b.max>=0 && d<=b.max+0.5).id; }
function tasksOf(it){ const L=itemLocs(it), out=[]; for(const t of (it.tasks||[])){ if(L.length>1) L.forEach(loc=>out.push({it, t, loc, ...taskState(it,t,loc)})); else out.push({it, t, loc:'', ...taskState(it,t)}); } return out; }
function allTasks(){ const out=[]; for(const it of S.items.values()){ if(it.deleted) continue; out.push(...tasksOf(it)); } return out; }
const taskMatch = (x, loc) => loc==='all' || (x.loc ? x.loc===loc : locMatch(x.it, loc));
function dueList(){
  if(D.dueCache) return D.dueCache;
  const all = allTasks();
  const sortKey = x => x.st==='over' ? x.days : x.st==='due' ? 1000+x.days : 5000;
  const over = all.filter(x=>x.st==='over'), due = all.filter(x=>x.st==='due');
  const quickNew = all.filter(x=>x.st==='new' && intervalDays(x.t)<=7);
  const longNew = all.filter(x=>x.st==='new' && intervalDays(x.t)>7);
  const ord = (a,b)=>sortKey(a)-sortKey(b) || collator.compare(pathText(a.it), pathText(b.it));
  D.dueCache = {all, over:over.sort(ord), due:due.concat(quickNew).sort(ord), longNew, quickNew};
  return D.dueCache;
}
function itemWorst(it){ let w=null; const rank={over:3,due:2,new:1,ok:0,none:-1};
  for(const x of [it, ...descendants(it)]) for(const e of tasksOf(x)){ const s=e.st; if(w==null || rank[s]>rank[w]) w=s; } return w; }
const openFaults = () => live(S.logs).filter(l=>l.kind==='fault' && l.status!=='closed').sort((a,b)=>a.urgency===b.urgency ? (a.at<b.at?1:-1) : (a.urgency==='now'?-1:b.urgency==='now'?1:a.urgency==='week'?-1:1));
const photosOf = (itemId) => live(S.photos).filter(p=>p.itemId===itemId && !p.logId && !p.variantId).sort((a,b)=>(b.cover?1:0)-(a.cover?1:0) || (a.takenAt<b.takenAt?1:-1));
const photosOfLog = logId => live(S.photos).filter(p=>p.logId===logId);
const photosOfVariant = vid => live(S.photos).filter(p=>p.variantId===vid).sort((a,b)=>a.takenAt<b.takenAt?1:-1);
function coverOf(it){ const ps=photosOf(it.id); return ps[0] || null; }

/* ---- saving ---- */
function touch(o){ o.updatedAt = nowISO(); return o; }
function markDirty(){ S.settings.dirty = true; saveSettings(); D.dueCache=null; scheduleSync(); }
async function saveItem(it){ touch(it); S.items.set(it.id, it); await put('items', it); rebuild(); markDirty(); }
async function saveLog(l){ touch(l); S.logs.set(l.id, l); await put('logs', l); rebuild(); markDirty(); }
async function savePhoto(p){ touch(p); S.photos.set(p.id, p); await put('photos', p); markDirty(); }
async function saveCats(){ await put('meta', S.cats, 'cats'); markDirty(); }
async function saveLocs(){ await put('meta', S.locs, 'locs'); markDirty(); }
function saveSettings(){ return put('meta', S.settings, 'settings'); }

/* ---- photo thumbnails ---- */
const urlCache = new Map();
function thumbURL(p){ if(!p) return ''; const k=p.id+':t'; if(urlCache.has(k)) return urlCache.get(k); const b=p.thumb||p.blob; if(!b) return ''; const u=URL.createObjectURL(b); urlCache.set(k,u); return u; }
function fullURL(p){ const k=p.id+':f'; if(urlCache.has(k)) return urlCache.get(k); if(!p.blob) return thumbURL(p); const u=URL.createObjectURL(p.blob); urlCache.set(k,u); return u; }
async function shrink(file, max, q){
  let src, w, h, done=()=>{};
  try{ const bmp = await createImageBitmap(file, {imageOrientation:'from-image'}); src=bmp; w=bmp.width; h=bmp.height; done=()=>bmp.close&&bmp.close(); }
  catch(e){ const u=URL.createObjectURL(file); const img=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=u; }); src=img; w=img.naturalWidth; h=img.naturalHeight; done=()=>URL.revokeObjectURL(u); }
  const make = async (M, Q) => { const s=Math.min(1, M/Math.max(w,h)), cw=Math.round(w*s), ch=Math.round(h*s); const c=document.createElement('canvas'); c.width=cw; c.height=ch; c.getContext('2d').drawImage(src,0,0,cw,ch);
    return {blob: await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('encode')),'image/jpeg',Q)), w:cw, h:ch}; };
  const full = await make(max||1800, q||0.84), th = await make(320, 0.7); done();
  return {blob:full.blob, thumb:th.blob, w:full.w, h:full.h};
}
let photoTarget = null;   // {itemId, logId, then}
function pickPhoto(target, camera){ photoTarget = target; const el = camera ? $('#camIn') : $('#galIn'); el.value=''; el.click(); }
async function takeFiles(files){
  const t = photoTarget || {}; photoTarget = null;
  const made = [];
  if(files.length>1) toast(`Saving ${files.length} photos…`);
  for(const f of files){
    let r; try{ r = await shrink(f); }catch(e){ toast('That photo could not be read.'); continue; }
    const p = {id:uid(), itemId:t.itemId||null, logId:t.logId||null, variantId:t.variantId||null, takenAt:nowISO(), caption:'', blob:r.blob, thumb:r.thumb, w:r.w, h:r.h, bytes:r.blob.size, by:S.settings.name||'', driveId:null};
    await savePhoto(p); made.push(p);
  }
  if(made.length){ askPersist(); if(t.then) t.then(made); else { toast(made.length===1 ? 'Photo saved' : `${made.length} photos saved`); render(); } }
}
function askPersist(){ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }

/* ================= routing & rendering ================= */
function route(){ const h = decodeURIComponent(location.hash.slice(1)) || 'today'; const [name, ...rest] = h.split('/'); return {name, arg:rest.join('/')}; }
const go = to => { location.hash = to; };
let lastRouteKey = '';
function render(){
  rebuildIfNeeded();
  const r = route(), key = r.name+'/'+r.arg;
  const views = {today:vToday, equip:vEquip, cat:vCat, item:vItem, rounds:vRounds, stock:vStock, faults:vFaults, inbox:vInbox, more:vMore, sync:vSync, sections:vSections, places:vPlaces, help:vHelp, search:vEquip, history:vHistory};
  const fn = views[r.name] || vToday;
  const scroll = key===lastRouteKey ? window.scrollY : 0;
  const keepFocus = document.activeElement && document.activeElement.id && $('#main').contains(document.activeElement) ? {id:document.activeElement.id, s:document.activeElement.selectionStart} : null;
  const out = fn(r.arg) || {};
  $('#main').innerHTML = out.html || '';
  $('#title').textContent = out.title || 'Farm maintenance';
  $('#eyebrow').textContent = out.eyebrow || 'Farm maintenance';
  $('#backBtn').hidden = !out.back;
  $('#backBtn').dataset.to = out.back || '';
  const tab = out.tab || r.name;
  $$('#tabs a').forEach(a=>a.classList.toggle('on', a.dataset.tab===tab));
  $('#fab').hidden = !!out.noFab;
  renderPill();
  if(key!==lastRouteKey) window.scrollTo(0,0); else window.scrollTo(0, scroll);
  lastRouteKey = key;
  if(keepFocus){ const el=document.getElementById(keepFocus.id); if(el){ el.focus({preventScroll:true}); try{ if(keepFocus.s!=null) el.setSelectionRange(keepFocus.s, keepFocus.s); }catch(e){} } }
}
let needRebuild = true; function rebuildIfNeeded(){ if(needRebuild){ rebuild(); needRebuild=false; } }

function stTag(x){
  if(x.st==='over') return `<span class="tag over">Overdue ${x.days<-1?`${-x.days} days`:x.days===-1?'1 day':''}</span>`;
  if(x.st==='due') return `<span class="tag due">Due ${relDays(x.days)}</span>`;
  if(x.st==='new') return `<span class="tag new">Not checked yet</span>`;
  if(x.st==='ok') return `<span class="tag ok">OK · next ${fmtDate(x.next)}</span>`;
  return `<span class="tag">As needed</span>`;
}
const everyText = t => t.unit==='asneeded' || !t.every ? 'As needed' : t.every===1 ? `Every ${UNITS[t.unit]}` : `Every ${t.every} ${UNITS[t.unit]}s`;
function thumbHTML(it){ const p = it && coverOf(it); return p ? `<img class="thumb" src="${thumbURL(p)}" alt="" loading="lazy">` : `<span class="thumb">${ICON.part}</span>`; }
const locTag = x => { const ids = Array.isArray(x) ? x : (x ? [x] : []); const t = ids.map(id=>{ const l=LOC(id); return l ? (l.short||l.name) : ''; }).filter(Boolean).join(' + '); return t ? `<span class="tag">${esc(t)}</span>` : ''; };
function taskRow(x, opts={}){
  const {it, t} = x;
  return `<li><div class="task">
    <button class="check ${x.st==='ok'&&opts.ticks?'done':''}" data-act="quickdone" data-item="${it.id}" data-task="${t.id}" data-loc="${x.loc||''}" aria-label="Mark done: ${esc(t.what)}">${ICON.check}</button>
    <button class="grow" style="all:unset;flex:1;min-width:0;cursor:pointer" data-act="log" data-item="${it.id}" data-task="${t.id}" data-loc="${x.loc||''}">
      <div class="loc">${esc(pathText(it))}${x.loc?' · '+esc((LOC(x.loc)||{}).short||''):locShort(it)?' · '+esc(locShort(it)):''}</div>
      <div class="what">${esc(t.what)}</div>
      <div class="meta">${esc(everyText(t))}${x.last?` · last ${esc(fmtWhen(x.last.at))}${x.last.result&&x.last.result!=='ok'?' ('+esc(RESULTS[x.last.result]?.label||'')+')':''}`:''}</div>
      <div class="badges">${stTag(x)}</div>
    </button></div></li>`;
}
const locMatch = (it, loc) => { if(loc==='all') return true; const l=itemLocs(it); return !l.length || l.includes(loc); };
function locChips(cur, act){ const L=locs(); if(!L.length) return ''; return `<div class="chips">${[{id:'all',name:'All places'}].concat(L).map(l=>`<button class="chip ${cur===l.id?'on':''}" data-act="${act}" data-v="${l.id}">${esc(l.short||l.name)}</button>`).join('')}</div>`; }

/* ---- Today ---- */
function vToday(){
  const d = dueList(), F = openFaults(), inbox = live(S.photos).filter(p=>!p.itemId&&!p.logId);
  if(!S.items.size || !live(S.items).length) return {title:'Today', html: setupHTML()};
  const lf = x => taskMatch(x, ui.loc);
  const over = d.over.filter(lf), due = d.due.filter(lf), longNew = d.longNew.filter(lf);
  const doneToday = live(S.logs).filter(l=>l.kind==='check' && sod(l.at).getTime()===sod(new Date()).getTime());
  let h = banners();
  h += `<div class="stats">
    <a class="stat over" href="#today" data-act="scrollto" data-to="s-over"><b>${over.length}</b><span>Overdue</span></a>
    <a class="stat due" href="#today" data-act="scrollto" data-to="s-due"><b>${due.length}</b><span>Due now</span></a>
    <a class="stat fault" href="#faults"><b>${F.length}</b><span>Open faults</span></a></div>`;
  h += locChips(ui.loc, 'setloc');
  if(F.filter(f=>f.urgency==='now').length) h += `<div class="sec"><h2>Urgent faults</h2></div><div class="card"><ul class="list">${F.filter(f=>f.urgency==='now').map(faultRow).join('')}</ul></div>`;
  h += `<div class="sec" id="s-over"><h2>Overdue</h2><span class="count">${over.length}</span></div>`;
  h += over.length ? `<div class="card"><ul class="list">${over.slice(0,60).map(x=>taskRow(x)).join('')}</ul></div>${over.length>60?`<p class="fine">Showing 60 of ${over.length}. Use Rounds to see them all.</p>`:''}` : `<div class="card empty">Nothing overdue.</div>`;
  h += `<div class="sec" id="s-due"><h2>Due now</h2><span class="count">${due.length}</span></div>`;
  h += due.length ? `<div class="card"><ul class="list">${due.slice(0,80).map(x=>taskRow(x)).join('')}</ul></div>${due.length>80?`<p class="fine">Showing 80 of ${due.length}. Use Rounds to see them all.</p>`:''}` : `<div class="card empty">Nothing due right now.</div>`;
  if(longNew.length) h += `<details class="more"><summary>${plural(longNew.length,'longer-interval check')} not done yet</summary><p class="fine">These get a due date once you've done them the first time. Tick the ones you've already done recently, or work through them in Rounds.</p><div class="card"><ul class="list">${longNew.slice(0,150).map(x=>taskRow(x)).join('')}</ul></div></details>`;
  if(doneToday.length) h += `<div class="sec"><h2>Done today</h2><span class="count">${doneToday.length}</span></div><div class="card">${doneToday.sort((a,b)=>a.at<b.at?1:-1).slice(0,30).map(l=>histRow(l,true)).join('')}</div>`;
  if(inbox.length) h += `<div class="banner info" style="margin-top:14px"><span class="grow">${plural(inbox.length,'photo')} not linked to a part yet.</span><a class="btn small ghost" href="#inbox">Sort</a></div>`;
  return {title:'Today', eyebrow: new Date().toLocaleDateString(undefined,{weekday:'long', day:'numeric', month:'long'}), html:h};
}
function banners(){
  let h='';
  if(!S.settings.name) h += `<div class="banner info"><span class="grow">Add your name so your checks are signed.</span><button class="btn small ghost" data-act="setname">Add name</button></div>`;
  const hasData = live(S.logs).length || live(S.photos).length;
  const lastB = [S.settings.lastBackup, S.settings.lastDataUpload].filter(Boolean).sort().pop();
  if(hasData && (!lastB || Date.now()-new Date(lastB) > 7*DAY)) h += `<div class="banner warn"><span class="grow">${lastB?`Last backup ${esc(fmtWhen(lastB))}.`:'Your checks and photos are only on this phone.'} Make a backup in case the phone is lost.</span><a class="btn small ghost" href="#sync">Back up</a></div>`;
  if(S.settings.updateReady) h += `<div class="banner info"><span class="grow">A new version of the app is ready.</span><button class="btn small" data-act="reload">Update</button></div>`;
  return h;
}
function setupHTML(){
  return `<div class="card pad"><h2 style="font:700 22px var(--f-display)">Welcome</h2>
  <p>This app keeps your list of everything that needs maintenance: each part, its sub-parts, photos, what to check and how often, and every time you checked it.</p>
  <p>It works with no signal. Everything stays on this phone until you send it to Google Drive.</p>
  <div class="row" style="margin-top:12px"><button class="btn hivis" data-act="loadstarter">${ICON.file}Load the farm starter list</button></div>
  <p class="fine">Pick the starter list file (<span class="mono">farm-starter.json</span>) or a backup from Drive or Downloads.</p>
  <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="newitem">${ICON.plus}Start empty and add my own</button></div>
  <p class="fine" style="margin-top:14px">Already used this app on another phone with Google Drive? Go to <a href="#sync">Sync &amp; backup</a> and restore from Drive.</p></div>`;
}

/* ---- Equipment ---- */
function vEquip(){
  const q = ui.q.trim();
  let h = `<div class="search">${ICON.search}<input id="q" class="input" type="search" placeholder="Search parts, part numbers, checks…" value="${esc(ui.q)}" autocomplete="off"></div>`;
  if(q){
    const res = searchItems(q);
    h += `<div class="sec"><h2>Results</h2><span class="count">${res.length}</span></div>`;
    h += res.length ? `<div class="card"><ul class="list">${res.slice(0,100).map(itemRow).join('')}</ul></div>` : `<div class="card empty"><b>Nothing found</b>Try fewer words, or add it as a new part.<div style="margin-top:10px"><button class="btn small" data-act="newitem" data-name="${esc(q)}">${ICON.plus}Add “${esc(q)}”</button></div></div>`;
    return {title:'Equipment', html:h, tab:'equip'};
  }
  const C = cats();
  h += `<div class="cats">${C.map(c=>{ const tops=topOf(c.id), all=tops.flatMap(t=>[t,...descendants(t)]);
    let over=0, due=0; all.forEach(it=>tasksOf(it).forEach(e=>{ if(e.st==='over') over++; else if(e.st==='due') due++; }));
    return `<a class="cat" style="--c:${esc(c.color)}" href="#cat/${c.id}"><b>${esc(c.name)}</b><span>${plural(all.length,'part')}</span><div class="badges">${over?`<span class="tag over">${over} overdue</span>`:''}${due?`<span class="tag due">${due} due</span>`:''}</div></a>`; }).join('')}
    <button class="cat" style="--c:var(--line);border-style:dashed" data-act="newcat"><b>+ New section</b><span>Add a group of equipment</span></button></div>`;
  h += `<p class="fine" style="margin-top:12px"><a href="#sections">Edit, reorder or remove sections</a></p>`;
  return {title:'Equipment', html:h, tab:'equip'};
}
function searchItems(q){
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hay = it => [it.name, it.ref, it.partNo, it.supplier, it.notes, locNames(it), (CAT(itemCat(it))||{}).name, pathText(it,true), ...(it.tasks||[]).map(t=>t.what), ...variantsOf(it).map(v=>[v.name, v.partNo, v.store, v.notes].join(' '))].join(' ').toLowerCase();
  return live(S.items).filter(it=>{ const s=hay(it); return words.every(w=>s.includes(w)); }).sort((a,b)=>{ const an=a.name.toLowerCase().includes(words[0])?0:1, bn=b.name.toLowerCase().includes(words[0])?0:1; return an-bn || collator.compare(a.name,b.name); });
}
function itemRow(it){
  const w = itemWorst(it), nk = kidsOf(it).length;
  return `<li><a class="li" href="#item/${it.id}">${thumbHTML(it)}<span class="main"><span class="name">${it.ref?`<span class="ref">${esc(it.ref)}</span>`:''}${esc(it.name)}</span>
  <span class="sub">${esc(pathText(it,true) || (CAT(itemCat(it))||{}).name || '')}</span>
  <span class="badges">${locTag(itemLocs(it))}${nk?`<span class="tag">${plural(nk,'sub-part')}</span>`:''}${w==='over'?'<span class="tag over">Overdue</span>':w==='due'?'<span class="tag due">Due</span>':''}</span></span>${ICON.chev}</a></li>`;
}
function treeHTML(list, depth){
  return `<ul class="tree">${list.map(it=>{ const k=kidsOf(it).filter(x=>locMatch(x, ui.loc)||true), open=ui.open.has(it.id), w=itemWorst(it);
    return `<li><div class="node"><button class="tog ${k.length?'':'leaf'} ${open?'open':''}" data-act="toggle" data-id="${it.id}" aria-label="${open?'Hide':'Show'} sub-parts">${ICON.chev}</button>
      <a class="li" href="#item/${it.id}">${thumbHTML(it)}<span class="main"><span class="name">${it.ref?`<span class="ref">${esc(it.ref)}</span>`:''}${esc(it.name)}</span>
      <span class="badges">${depth===0||ownLocs(it).length?locTag(ownLocs(it)):''}${k.length?`<span class="tag">${plural(k.length,'sub-part')}</span>`:''}${(it.tasks||[]).length?`<span class="tag">${plural(it.tasks.length,'check')}</span>`:''}${w==='over'?'<span class="tag over">Overdue</span>':w==='due'?'<span class="tag due">Due</span>':''}${stockTotal(it)!=null?`<span class="tag ${isLow(it)?'over':''}">Stock ${esc(stockTotal(it))}${variantsOf(it).length?` · ${plural(variantsOf(it).length,'variant')}`:''}</span>`:''}</span></span></a></div>
      ${open && k.length ? treeHTML(k, depth+1) : ''}</li>`; }).join('')}</ul>`;
}
function vCat(id){
  const c = CAT(id); if(!c || c.deleted) return {title:'Not found', html:'<div class="card empty">This section was removed.</div>', back:'equip', tab:'equip'};
  const tops = topOf(id).filter(it=>locMatch(it, ui.loc));
  let h = locChips(ui.loc, 'setloc');
  h += tops.length ? `<div class="card">${treeHTML(tops,0)}</div>` : `<div class="card empty"><b>No parts here yet</b>Add the first piece of equipment in this section.</div>`;
  h += `<div class="row" style="margin-top:12px"><button class="btn" data-act="newitem" data-cat="${id}">${ICON.plus}Add part</button>
    <button class="btn ghost" data-act="expandall" data-cat="${id}">Expand all</button><button class="btn ghost" data-act="editcat" data-id="${id}">${ICON.edit}Section</button></div>`;
  if(c.notes) h += `<p class="fine">${esc(c.notes)}</p>`;
  return {title:c.name, eyebrow:'Section', html:h, back:'equip', tab:'equip'};
}

/* ---- Item ---- */
function vItem(id){
  const it = ITEM(id); if(!it) return {title:'Not found', html:'<div class="card empty">This part was removed.</div>', back:'equip', tab:'equip'};
  const c = CAT(itemCat(it)), ps = photosOf(it.id), kids = kidsOf(it), path = pathOf(it); path.pop();
  const logs = live(S.logs).filter(l=>l.itemId===it.id).sort((a,b)=>a.at<b.at?1:-1);
  const faults = logs.filter(l=>l.kind==='fault' && l.status!=='closed');
  let h = '';
  h += `<div class="gallery">${ps.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt="${esc(p.caption||it.name)}">${p.driveId?'<span class="up">Drive</span>':''}</button>`).join('')}
    <button class="addph" data-act="addphoto" data-item="${it.id}" data-cam="1">${ICON.cam}Take photo</button>
    <button class="addph" data-act="addphoto" data-item="${it.id}">${ICON.img}From gallery</button></div>`;
  h += `<div class="card pad" style="margin-top:8px">`;
  if(path.length) h += `<div class="fine" style="margin-top:0">Part of ${path.map(p=>`<a href="#item/${p.id}">${esc(p.name)}</a>`).join(' › ')}</div>`;
  h += `<dl class="kv">`;
  const row = (k,v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
  h += row('Section', c?`<a href="#cat/${c.id}">${esc(c.name)}</a>`:'');
  h += row(itemLocs(it).length>1?'Places':'Place', esc(locNames(it)) + (!ownLocs(it).length && itemLocs(it).length ? ' <span class="muted">(from the part above)</span>' : ''));
  h += row('List no.', esc(it.ref||''));
  h += row('Spare type', it.cls ? esc(it.cls)+' – '+esc({A:'online redundant',B:'exchange spare',C:'consumable'}[it.cls]||'') : '');
  h += row('Part no.', esc(it.partNo||''));
  h += row('Supplier', esc(it.supplier||''));
  if(!variantsOf(it).length && it.stock && it.stock.qty!=null) h += row('In stock', `<span class="${it.stock.min!=null&&it.stock.qty<=it.stock.min?'low':''}">${esc(it.stock.qty)} ${esc(it.stock.unit||'')}</span>${it.stock.min!=null?` (order at ${esc(it.stock.min)})`:''}${it.stock.store?' · '+esc(it.stock.store):''}`);
  h += `</dl>${it.notes?`<p style="white-space:pre-wrap;margin:10px 0 0">${esc(it.notes)}</p>`:''}
    <div class="row" style="margin-top:12px"><button class="btn small ghost" data-act="edititem" data-id="${it.id}">${ICON.edit}Edit</button><button class="btn small ghost" data-act="itemmenu" data-id="${it.id}">${ICON.more}More</button></div></div>`;
  const VS = variantsOf(it);
  if(VS.length){
    const tot = stockTotal(it);
    h += `<div class="sec"><h2>Variants in stock</h2><span class="count">${tot!=null?'Total '+esc(tot):''}</span></div><div class="card"><ul class="list">${VS.map(v=>variantRow(it, v)).join('')}</ul></div>`;
  }
  h += `<div class="row" style="margin-top:8px"><button class="btn small ghost" data-act="editvariant" data-item="${it.id}">${ICON.plus}Add variant</button>${!VS.length?'<span class="fine" style="margin:0">Different models of this part, e.g. bent or round hook</span>':''}</div>`;
  if(faults.length) h += `<div class="sec"><h2>Open faults</h2></div><div class="card"><ul class="list">${faults.map(faultRow).join('')}</ul></div>`;
  // tasks
  const T = tasksOf(it);
  h += `<div class="sec"><h2>Maintenance</h2><span class="count">${(it.tasks||[]).length}</span></div>`;
  if(itemLocs(it).length>1 && T.length) h += `<p class="fine" style="margin-top:0">Used in ${esc(locNames(it))}: each place has its own tick and due date.</p>`;
  h += T.length ? `<div class="card"><ul class="list">${T.map(x=>`<li><div class="task">
      <button class="check ${x.st==='ok'?'done':''}" data-act="quickdone" data-item="${it.id}" data-task="${x.t.id}" data-loc="${x.loc||''}" aria-label="Mark done">${ICON.check}</button>
      <button style="all:unset;flex:1;min-width:0;cursor:pointer" data-act="log" data-item="${it.id}" data-task="${x.t.id}" data-loc="${x.loc||''}">${x.loc?`<div class="loc">${esc((LOC(x.loc)||{}).name||'')}</div>`:''}<div class="what">${esc(x.t.what)}</div>
      <div class="meta">${esc(everyText(x.t))}${x.t.who?' · '+esc(x.t.who):''}${x.last?` · last ${esc(fmtWhen(x.last.at))}`:''}</div>${x.t.how?`<div class="meta" style="white-space:pre-wrap">${esc(x.t.how)}</div>`:''}<div class="badges">${stTag(x)}</div></button>
      <button class="iconbtn" data-act="edittask" data-item="${it.id}" data-task="${x.t.id}" aria-label="Edit check">${ICON.edit}</button></div></li>`).join('')}</ul></div>`
    : `<div class="card empty">No checks yet. Add what needs to be checked or serviced, and how often.</div>`;
  h += `<div class="row" style="margin-top:8px"><button class="btn small" data-act="edittask" data-item="${it.id}">${ICON.plus}Add check</button>${T.length?`<button class="btn small ghost" data-act="log" data-item="${it.id}">${ICON.check}Log a check</button>`:''}<button class="btn small bad" data-act="newfault" data-item="${it.id}">${ICON.warn}Report fault</button></div>`;
  // sub-parts
  h += `<div class="sec"><h2>Sub-parts</h2><span class="count">${kids.length}</span></div>`;
  h += kids.length ? `<div class="card">${treeHTML(kids,1)}</div>` : '';
  h += `<div class="row" style="margin-top:8px"><button class="btn small ${kids.length?'ghost':''}" data-act="newitem" data-parent="${it.id}">${ICON.plus}Add sub-part</button></div>`;
  // history
  h += `<div class="sec"><h2>History</h2><span class="count">${logs.length}</span></div>`;
  h += logs.length ? `<div class="card" style="padding:6px 0">${logs.slice(0,25).map(l=>histRow(l,false)).join('')}${logs.length>25?`<p class="fine pad"><a href="#history/${it.id}">See all ${logs.length}</a></p>`:''}</div>` : `<div class="card empty">Nothing logged yet.</div>`;
  return {title:it.name, eyebrow:(c?c.name:'Part')+(it.ref?' · '+it.ref:''), html:h, back: it.parentId ? 'item/'+it.parentId : 'cat/'+itemCat(it), tab:'equip'};
}
function vHistory(id){
  const it = ITEM(id); const logs = live(S.logs).filter(l=>!id || l.itemId===id).sort((a,b)=>a.at<b.at?1:-1);
  return {title: it ? it.name : 'All history', eyebrow:'History', back: it ? 'item/'+id : 'more', tab: it?'equip':'more',
    html: logs.length ? `<div class="card" style="padding:6px 0">${logs.slice(0,500).map(l=>histRow(l, !it)).join('')}</div>` : '<div class="card empty">Nothing logged yet.</div>'};
}
function histRow(l, showItem=true){
  const it = S.items.get(l.itemId), R = RESULTS[l.result] || {}, ph = photosOfLog(l.id);
  const tasks = (l.taskIds||[]).map(tid=>((it&&it.tasks)||[]).find(t=>t.id===tid)).filter(Boolean).map(t=>t.what);
  const kind = l.kind==='fault' ? `Fault${l.status==='closed'?' (fixed)':''}` : l.kind==='stock' ? 'Stock' : l.kind==='note' ? 'Note' : (R.label||'Checked');
  return `<div class="hist ${l.kind==='fault'&&l.status!=='closed'?'r-bad':R.cls||''}" ${l.kind==='fault'?`data-act="openfault" data-id="${l.id}" role="button" style="cursor:pointer"`:''}>
    <div class="when">${esc(fmtWhen(l.at))}${l.by?' · '+esc(l.by):''}${whereText(l)?' · '+esc(whereText(l)):''}</div>
    <div><b>${esc(kind)}</b>${showItem&&it?` · <a href="#item/${it.id}">${esc(it.name)}</a>`:''}${tasks.length?` · ${esc(tasks.join(', '))}`:''}</div>
    ${l.note?`<div style="white-space:pre-wrap">${esc(l.note)}</div>`:''}${l.action?`<div style="white-space:pre-wrap"><span class="muted">Fixed:</span> ${esc(l.action)}</div>`:''}
    ${ph.length?`<div class="gallery">${ph.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt="" style="width:64px;height:64px"></button>`).join('')}</div>`:''}</div>`;
}

/* ---- Rounds (checklists) ---- */
function vRounds(arg){
  const b = BUCKETS.find(x=>x.id===arg) ? arg : 'daily';
  const all = dueList().all.filter(x=>bucketOf(x.t)===b && taskMatch(x, ui.roundsLoc));
  const counts = {}; dueList().all.filter(x=>taskMatch(x, ui.roundsLoc)).forEach(x=>{ const k=bucketOf(x.t); counts[k]=(counts[k]||0)+1; });
  let h = `<div class="chips">${BUCKETS.map(x=>`<a class="chip ${x.id===b?'on':''}" href="#rounds/${x.id}">${x.label}<span class="n">${counts[x.id]||0}</span></a>`).join('')}</div>`;
  h += locChips(ui.roundsLoc, 'setrloc');
  const done = all.filter(x=>x.st==='ok').length;
  if(all.length && b!=='asneeded') h += `<div class="card pad"><div class="row"><b class="grow">${done} of ${all.length} up to date</b><span class="fine" style="margin:0">${b==='daily'?'Ticks reset every day':'Ticks stay until the next one is due'}</span></div><div class="bar-prog"><i style="width:${Math.round(done/all.length*100)}%"></i></div></div>`;
  // group by section > top-level part
  const groups = new Map();
  all.forEach(x=>{ const c=itemCat(x.it), top=pathOf(x.it)[0]; const k=c+'|'+(top?top.id:''); if(!groups.has(k)) groups.set(k, {c:CAT(c), top, rows:[]}); groups.get(k).rows.push(x); });
  const gs = [...groups.values()].sort((a,b)=>((a.c&&a.c.order)||0)-((b.c&&b.c.order)||0) || byItem(a.top,b.top));
  if(!gs.length) h += `<div class="card empty"><b>No ${BUCKETS.find(x=>x.id===b).label.toLowerCase()} checks</b>Add checks to parts and give them an interval, and they appear here.</div>`;
  let lastCat = null;
  for(const g of gs){
    if(g.c!==lastCat){ h += `<div class="sec"><h2 style="color:${esc(g.c?g.c.color:'')}">${esc(g.c?g.c.name:'')}</h2></div>`; lastCat=g.c; }
    g.rows.sort((a,b)=>collator.compare(pathText(a.it),pathText(b.it)));
    h += `<div class="card" style="margin-bottom:8px"><ul class="list">${g.rows.map(x=>taskRow(x,{ticks:true})).join('')}</ul></div>`;
  }
  return {title:'Rounds', eyebrow:'Checklists', html:h, tab:'rounds'};
}

/* ---- Stock ---- */
function vStock(){
  const stockItems = live(S.items).filter(hasStock);
  const stores = [...new Set(stockItems.flatMap(storesOf))].sort();
  const lowList = stockItems.filter(isLow);
  const f = ui.stockStore;
  const list = stockItems.filter(it=>f==='all' || (f==='low' ? isLow(it) : storesOf(it).includes(f))).sort((a,b)=>collator.compare(a.name,b.name));
  let h = `<div class="chips"><button class="chip ${f==='all'?'on':''}" data-act="setstore" data-v="all">All<span class="n">${stockItems.length}</span></button><button class="chip ${f==='low'?'on':''}" data-act="setstore" data-v="low">To order<span class="n">${lowList.length}</span></button>${stores.map(x=>`<button class="chip ${f===x?'on':''}" data-act="setstore" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
  h += `<div class="row" style="margin-bottom:8px"><button class="btn small ${ui.inStocktake?'hivis':'ghost'}" data-act="stocktake">${ui.inStocktake?'Done counting':'Stocktake mode'}</button><button class="btn small ghost" data-act="newstock">${ICON.plus}Add spare</button>${lowList.length?`<button class="btn small ghost" data-act="orderlist">${ICON.share}Send order list</button>`:''}</div>`;
  if(ui.inStocktake) h += `<div class="banner warn"><span class="grow">Stocktake: type the count you see on the shelf. Each change is logged with the date and your name.</span></div>`;
  const sub = (it, st) => `${it.ref?`<span class="ref">${esc(it.ref)}</span>`:''}${esc(pathText(it,true)||(itemCat(it)==='sp'?'':(CAT(itemCat(it))||{}).name)||'')}${st&&st.store?' · '+esc(st.store):''}${st&&st.bin?' · '+esc(st.bin):''}${st&&st.unit&&st.unit!=='each'?' · '+esc(st.unit):''}`;
  h += list.length ? `<div class="card"><ul class="list">${list.map(it=>{
    const VS = variantsOf(it);
    if(VS.length){
      const show = VS.filter(v=>f==='all' || (f==='low' ? (lowOne(v) || isLow(it)) : v.store===f));
      return `<li><a class="li" href="#item/${it.id}">${thumbHTML(it)}<span class="main"><span class="name">${esc(it.name)}</span><span class="sub">${sub(it,null)}</span><span class="badges"><span class="tag">${plural(VS.length,'variant')} · total ${esc(stockTotal(it)??'—')}</span>${isLow(it)?'<span class="tag over">Order more</span>':''}</span></span>${ICON.chev}</a>
        <ul class="list" style="border-top:1px solid var(--line);margin-left:22px;border-left:2px solid var(--line)">${show.map(v=>variantRow(it, v)).join('')}</ul></li>`;
    }
    const st=it.stock, low=lowOne(st);
    return `<li><div class="li">${thumbHTML(it)}<a class="main" href="#item/${it.id}" style="text-decoration:none;color:inherit"><span class="name">${esc(it.name)}</span><span class="sub">${sub(it,st)}</span>${low?'<span class="badges"><span class="tag over">Order more</span></span>':''}</a>${qtyHTML(it, st, null)}</div></li>`; }).join('')}</ul></div>`
    : `<div class="card empty"><b>No spares tracked yet</b>Open any part, tap Edit and fill in “In stock”, or add variants. Or add a spare here.</div>`;
  return {title:'Stock', eyebrow:'Spares & stores', html:h, tab:'stock'};
}

/* ---- Faults ---- */
function faultRow(f){
  const it = S.items.get(f.itemId), ph = photosOfLog(f.id)[0];
  return `<li><button class="li" data-act="openfault" data-id="${f.id}">${ph?`<img class="thumb" src="${thumbURL(ph)}" alt="">`:`<span class="thumb" style="color:var(--bad)">${ICON.warn}</span>`}<span class="main">
    <span class="name">${esc(f.note||'Fault')}</span><span class="sub">${esc(it?pathText(it):'No part')}${whereText(f)?' · '+esc(whereText(f)):''} · ${esc(fmtWhen(f.at))}</span>
    <span class="badges">${f.status==='closed'?'<span class="tag ok">Fixed</span>':f.urgency==='now'?'<span class="tag over">Urgent</span>':f.urgency==='week'?'<span class="tag due">This week</span>':'<span class="tag">When possible</span>'}${f.status==='waiting'?'<span class="tag new">Waiting for part</span>':''}${locTag(it?itemLocs(it):'')}</span></span>${ICON.chev}</button></li>`;
}
function vFaults(){
  const all = live(S.logs).filter(l=>l.kind==='fault');
  const open = openFaults(), closed = all.filter(f=>f.status==='closed').sort((a,b)=>(a.closedAt||a.at)<(b.closedAt||b.at)?1:-1);
  const show = ui.faultTab==='open' ? open : closed.slice(0,100);
  let h = `<div class="chips"><button class="chip ${ui.faultTab==='open'?'on':''}" data-act="faulttab" data-v="open">Open<span class="n">${open.length}</span></button><button class="chip ${ui.faultTab==='closed'?'on':''}" data-act="faulttab" data-v="closed">Fixed<span class="n">${closed.length}</span></button></div>`;
  h += show.length ? `<div class="card"><ul class="list">${show.map(faultRow).join('')}</ul></div>` : `<div class="card empty">${ui.faultTab==='open'?'No open faults.':'Nothing fixed yet.'}</div>`;
  h += `<div class="row" style="margin-top:10px"><button class="btn bad" data-act="newfault">${ICON.warn}Report a fault</button></div>`;
  return {title:'Faults', eyebrow:'Breakdowns & repairs', html:h, back:'more', tab:'more'};
}

/* ---- Photo inbox ---- */
function vInbox(){
  const ps = live(S.photos).filter(p=>!p.itemId && !p.logId).sort((a,b)=>a.takenAt<b.takenAt?1:-1);
  let h = `<p class="fine">Quick photos land here. Tap one to say which part it shows.</p>`;
  h += ps.length ? `<div class="photogrid">${ps.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt=""></button>`).join('')}</div>` : `<div class="card empty">No unsorted photos.</div>`;
  h += `<div class="row" style="margin-top:12px"><button class="btn hivis" data-act="addphoto" data-cam="1">${ICON.cam}Quick photo</button><button class="btn ghost" data-act="addphoto">${ICON.img}From gallery</button></div>`;
  return {title:'Unsorted photos', eyebrow:'Photos', html:h, back:'more', tab:'more'};
}

/* ---- More ---- */
function vMore(){
  const inbox = live(S.photos).filter(p=>!p.itemId&&!p.logId).length, F=openFaults().length;
  const li = (href, icon, name, sub) => `<li><a class="li" href="${href}"><span class="thumb">${icon}</span><span class="main"><span class="name">${name}</span><span class="sub">${sub}</span></span>${ICON.chev}</a></li>`;
  let h = `<div class="card menu"><ul class="list">
    ${li('#faults', ICON.warn, 'Faults', F ? `${F} open` : 'Report and track breakdowns')}
    ${li('#inbox', ICON.img, 'Unsorted photos', inbox ? `${inbox} to sort` : 'Quick photos not linked to a part')}
    ${li('#history', ICON.list, 'All history', 'Every check, fault and stock change')}
    ${li('#help', ICON.help, 'Dairymaster help', 'Troubleshooting and manuals')}
  </ul></div>
  <div class="sec"><h2>Set-up</h2></div><div class="card menu"><ul class="list">
    ${li('#sections', ICON.list, 'Sections', 'Add, rename, reorder or remove equipment sections')}
    ${li('#places', ICON.pin, 'Places & stores', 'Parlours, stores and other locations')}
    ${li('#sync', ICON.drive, 'Sync & backup', 'Google Drive, export, import')}
  </ul></div>
  <div class="card pad" style="margin-top:8px"><div class="row"><span class="grow"><b>Your name</b><br><span class="muted">${esc(S.settings.name||'Not set')}</span></span><button class="btn small ghost" data-act="setname">Change</button></div>
  <label class="f"><span>Warn me this many days before a longer check is due</span><input class="input" id="soonDays" type="number" min="0" max="60" value="${esc(S.settings.soonDays??7)}"></label></div>
  <p class="fine" style="text-align:center;margin-top:16px">Farm Maintenance ${APP_VERSION} · ${plural(live(S.items).length,'part')} · ${plural(live(S.photos).length,'photo')}</p>`;
  return {title:'More', html:h, tab:'more'};
}
function vSections(){
  const C = cats();
  let h = `<p class="fine">Sections group your equipment (for example Vacuum system or Generator). Removing a section can move its parts to another section first.</p>`;
  h += `<div class="card"><ul class="list">${C.map((c,i)=>{ const n=topOf(c.id).reduce((s,t)=>s+1+descendants(t).length,0);
    return `<li><div class="li"><span class="swatch" style="background:${esc(c.color)}"></span><button style="all:unset;flex:1;min-width:0;cursor:pointer" data-act="editcat" data-id="${c.id}"><span class="name">${esc(c.name)}</span><span class="sub">${plural(n,'part')}</span></button>
    <button class="iconbtn" data-act="catmove" data-id="${c.id}" data-d="-1" ${i===0?'disabled':''} aria-label="Move up">${ICON.up}</button><button class="iconbtn" data-act="catmove" data-id="${c.id}" data-d="1" ${i===C.length-1?'disabled':''} aria-label="Move down">${ICON.down}</button></div></li>`; }).join('')}</ul></div>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="newcat">${ICON.plus}New section</button></div>`;
  return {title:'Sections', eyebrow:'Set-up', html:h, back:'more', tab:'more'};
}
function vPlaces(){
  const L = locs();
  const storeNames = [...new Set(live(S.items).flatMap(storesOf))];
  let h = `<p class="fine">Places are where equipment is (Parlour 1, Parlour 2, Dairy…). Use them to filter the lists and rounds.</p>`;
  h += `<div class="card"><ul class="list">${L.map((l,i)=>`<li><div class="li"><span class="thumb">${ICON.pin}</span><button style="all:unset;flex:1;min-width:0;cursor:pointer" data-act="editloc" data-id="${l.id}"><span class="name">${esc(l.name)}</span><span class="sub">Short name: ${esc(l.short||'')}${(l.pointSets||[]).length?' · '+esc(l.pointSets.map(x=>(x.labels||[]).length ? `${x.name} ${x.labels.map(lblKey).join(' ')}` : `${x.name} ${(x.rows||[]).length>1?x.rows.length+' × ':''}${x.count}`).join(', ')):''} · ${plural(live(S.items).filter(it=>ownLocs(it).includes(l.id)).length,'part')}</span></button>
    <button class="iconbtn" data-act="locmove" data-id="${l.id}" data-d="-1" ${i===0?'disabled':''} aria-label="Move up">${ICON.up}</button><button class="iconbtn" data-act="locmove" data-id="${l.id}" data-d="1" ${i===L.length-1?'disabled':''} aria-label="Move down">${ICON.down}</button></div></li>`).join('')}</ul></div>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="editloc">${ICON.plus}New place</button></div>
    <div class="sec"><h2>Stores in use</h2></div><p class="fine">${storeNames.length?storeNames.map(esc).join(' · '):'None yet.'} Stores are typed on each spare (Edit → In stock).</p>`;
  return {title:'Places & stores', eyebrow:'Set-up', html:h, back:'more', tab:'more'};
}
let helpAvailable = null;
function vHelp(){
  if(helpAvailable===null){ fetch('support.html', {method:'HEAD'}).then(r=>{ helpAvailable=r.ok; render(); }).catch(()=>{ helpAvailable=false; render(); }); }
  let h = helpAvailable ? `<div class="card pad"><p>The Dairymaster troubleshooting search is installed on this phone.</p><a class="btn" href="support.html">${ICON.help}Open Dairymaster help</a></div>`
    : `<div class="card pad"><p><b>The Dairymaster help pages aren't on this phone.</b></p><p class="fine">They are built from the licensed manuals, so they're kept out of the public web version. In the Android build, put <span class="mono">support.html</span> and <span class="mono">dm-data.js</span> next to this app's <span class="mono">index.html</span> and they show up here.</p></div>`;
  h += `<div class="sec"><h2>Search your own notes</h2></div><p class="fine">Equipment search also looks through every check's instructions and every part's notes.</p><a class="btn ghost" href="#equip">${ICON.search}Search equipment</a>`;
  return {title:'Dairymaster help', eyebrow:'Help', html:h, back:'more', tab:'more'};
}

function qtyHTML(it, s, vid){ const low=lowOne(s);
  return `<div class="qty"><button data-act="qty" data-id="${it.id}" ${vid?`data-var="${vid}"`:''} data-d="-1" aria-label="One less">−</button><input class="input ${low?'low':''}" inputmode="numeric" data-qty="${it.id}" ${vid?`data-var="${vid}"`:''} value="${s.qty==null?'':esc(s.qty)}" aria-label="Count"><button data-act="qty" data-id="${it.id}" ${vid?`data-var="${vid}"`:''} data-d="1" aria-label="One more">+</button></div>`; }
function variantRow(it, v){
  const ph = photosOfVariant(v.id)[0];
  return `<li><div class="li"><button style="all:unset;cursor:pointer;display:flex;gap:12px;align-items:center;flex:1;min-width:0" data-act="editvariant" data-item="${it.id}" data-var="${v.id}">
    ${ph?`<img class="thumb" src="${thumbURL(ph)}" alt="">`:`<span class="thumb">${ICON.part}</span>`}<span class="main"><span class="name">${esc(v.name)}</span>
    <span class="sub">${[v.partNo, v.store, v.bin, v.unit&&v.unit!=='each'?v.unit:''].filter(Boolean).map(esc).join(' · ')||'Tap to add details'}</span>
    ${lowOne(v)?'<span class="badges"><span class="tag over">Order more</span></span>':''}</span></button>${qtyHTML(it, v, v.id)}</div></li>`;
}
function sheetVariant(itemId, vid, keep){
  const it = ITEM(itemId), v = keep ? keep.v : vid ? variantsOf(it).find(x=>x.id===vid) : {id:uid(), name:'', partNo:'', qty:null, min:null, unit:(it.stock&&it.stock.unit)||'each', store:(it.stock&&it.stock.store)||'', bin:'', notes:''};
  const first = !variantsOf(it).length && it.stock && it.stock.qty!=null;
  const ph = photosOfVariant(v.id);
  const body = `<p class="fine">${esc(pathText(it))}</p>
    <label class="f"><span>Variant name</span><input id="v_name" class="input" value="${esc(v.name)}" placeholder="e.g. Bent hook, Round hook, Old model"></label>
    <label class="f"><span>Part no. / model</span><input id="v_pn" class="input" value="${esc(v.partNo||'')}"></label>
    <div class="three"><label class="f"><span>Count</span><input id="v_qty" class="input" inputmode="decimal" value="${v.qty==null?'':esc(v.qty)}"></label><label class="f"><span>Order at</span><input id="v_min" class="input" inputmode="decimal" value="${v.min==null?'':esc(v.min)}"></label><label class="f"><span>Unit</span><input id="v_unit" class="input" value="${esc(v.unit||'')}" list="unitList2"></label></div>
    <datalist id="unitList2"><option value="each"><option value="m"><option value="l"><option value="set"><option value="box"><option value="roll"></datalist>
    <div class="two"><label class="f"><span>Store</span><input id="v_store" class="input" value="${esc(v.store||'')}" list="storeList2"></label><label class="f"><span>Shelf / bin</span><input id="v_bin" class="input" value="${esc(v.bin||'')}"></label></div>
    <datalist id="storeList2">${[...new Set(live(S.items).flatMap(storesOf).concat(locs().map(l=>l.name)))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>
    <label class="f"><span>How to tell it apart / notes</span><textarea id="v_notes" class="input" placeholder="Shape, size, which units it fits">${esc(v.notes||'')}</textarea></label>
    <div class="gallery" style="margin-top:10px">${ph.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt=""></button>`).join('')}<button class="addph" data-act="varphoto" data-cam="1">${ICON.cam}Photo</button><button class="addph" data-act="varphoto">${ICON.img}Gallery</button></div>
    ${first?`<p class="fine">This part already has a count of ${esc(it.stock.qty)}. Once it has variants, stock is counted per variant: give each variant its own count.</p>`:''}
    ${vid||(keep&&!keep.isNew)?`<button class="btn bad small" style="margin-top:16px" data-act="delvariant">${ICON.trash}Remove this variant</button>`:''}`;
  openSheet(vid ? 'Edit variant' : 'Add variant', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="savevariant">Save</button>`);
  sheetState = keep || {kind:'variant', itemId, v, isNew:!vid, cleanup:()=>{ if(!sheetState || !sheetState.saved){ if(!vid) photosOfVariant(v.id).forEach(p=>deletePhoto(p.id,true)); } }};
}
function readVariantForm(){ const st=sheetState, v=st.v, num = x => x==='' ? null : (isNaN(+x.replace(',','.')) ? null : +x.replace(',','.'));
  Object.assign(v, {name:val('v_name'), partNo:val('v_pn'), qty:num(val('v_qty')), min:num(val('v_min')), unit:val('v_unit'), store:val('v_store'), bin:val('v_bin'), notes:($('#v_notes')||{value:''}).value.trim()}); }
async function saveVariantSheet(){
  readVariantForm(); const st=sheetState, it=ITEM(st.itemId), v=st.v;
  if(!v.name){ toast('Give the variant a name, e.g. Bent hook.'); return; }
  it.variants = it.variants || [];
  const i = it.variants.findIndex(x=>x.id===v.id), old = i>=0 ? it.variants[i].qty : undefined;
  if(i>=0) it.variants[i] = Object.assign({}, v); else it.variants.push(Object.assign({}, v));
  st.saved = true; await saveItem(it);
  if(v.qty!=null && old!==v.qty) await saveLog({id:uid(), itemId:it.id, kind:'stock', at:nowISO(), by:S.settings.name||'', note:`${v.name}: count ${old==null?'set':'changed from '+old} to ${v.qty}`});
  closeSheet(); render(); toast(st.isNew ? 'Variant added' : 'Variant saved');
}

/* ---- where exactly: place, kind of point (clusters, feeding bays…), numbers, free text ----
   A place has point sets, e.g. Clusters (Left/Right × 30) and Feeding bays (Left/Right × 30).
   A point id is "<set>:<row letter><n>", e.g. "cl:L7"; with one row just "cl:7".
   Sets marked "pair" share one pulsator between two clusters (1–2, 3–4…): pulsation parts show the pairs outlined. */
function setsOf(loc){ const l=LOC(loc); if(!l) return []; return (l.pointSets||[]).filter(x=>x && ((x.labels||[]).length || (x.count>0 && (x.rows||[]).length))); }
const lblKey = t => String(t).trim().split(/\s+/)[0];
const lblRest = t => String(t).trim().split(/\s+/).slice(1).join(' ');
const rowKey = row => row.trim().charAt(0).toUpperCase();
const ptId = (ps, r, n) => `${ps.id}:${ps.rows.length>1 ? rowKey(ps.rows[r]) : ''}${n}`;
function ptLabel(loc, ids, it){ if(!ids || !ids.length) return '';
  const sets = setsOf(loc), out = [];
  const bySet = {}; ids.forEach(id=>{ const k = id.includes(':') ? id.split(':')[0] : (sets[0]?sets[0].id:'cl'); (bySet[k]=bySet[k]||[]).push(id.includes(':') ? id.split(':')[1] : id); });
  for(const [k, list] of Object.entries(bySet)){
    const ps = sets.find(x=>x.id===k) || {name:'Point', rows:['Left','Right']};
    let txt;
    if((ps.labels||[]).length){ const all = list.includes('*'); const ks = list.filter(x=>x!=='*');
      out.push(all && !ks.length ? `${ps.name} – general` : `${singular(ps.name)} ${ks.join(', ')}${all?' (+ general)':''}`); continue; }
    if(ps.rows.length>1){ txt = ps.rows.map(row=>{ const ns=list.filter(x=>x.charAt(0)===rowKey(row)).map(x=>x.slice(1)); return ns.length ? `${row} ${ns.join(', ')}` : ''; }).filter(Boolean).join('; '); }
    else txt = list.join(', ');
    let extra = '';
    if(ps.pair && it && itemCat(it)==='pul'){ const pul=[...new Set(list.map(x=>Math.ceil(+x.replace(/^\D/,'')/2)))].filter(n=>n>0); if(pul.length) extra = ` (pulsator${pul.length>1?'s':''} ${pul.join(', ')})`; }
    out.push(`${singular(ps.name)} ${txt}${extra}`);
  }
  return out.join(' · ');
}
const singular = n => /ies$/i.test(n) ? n.replace(/ies$/i,'y') : /s$/i.test(n) ? n.slice(0,-1) : n;
function whereText(o){ const bits=[]; if(o.loc && LOC(o.loc)) bits.push(LOC(o.loc).short||LOC(o.loc).name); const it=o.itemId?S.items.get(o.itemId):null; const pl=ptLabel(o.loc, o.points, it); if(pl) bits.push(pl); else if(o.pset==='none' && o.loc) bits.push('General'); if(o.pos) bits.push(o.pos); return bits.join(' · '); }
function defaultSet(sets, it){ if(!sets.length) return null; const c = it ? itemCat(it) : '';
  const want = c==='feed' ? /bay|feed/i : c==='cool' ? /tank/i : /cluster|point/i; return (sets.find(x=>want.test(x.name)) || sets[0]).id; }
function whereHTML(o, it){
  const own = it ? itemLocs(it) : [], opts = own.concat(locs().map(l=>l.id).filter(id=>!own.includes(id)));
  const sets = o.loc ? setsOf(o.loc) : [], sel = new Set(o.points||[]);
  if(sets.length && o.pset!=='none' && !sets.some(x=>x.id===o.pset)) o.pset = defaultSet(sets, it);
  const ps = sets.find(x=>x.id===o.pset);
  let h = `<div class="sec"><h2>Where</h2></div>`;
  if(opts.length>1 || !o.loc) h += `<div class="seg">${opts.map(id=>`<button class="${o.loc===id?'on':''}" data-act="wloc" data-v="${id}">${esc((LOC(id)||{}).name||'')}</button>`).join('')}</div>`;
  else h += `<p class="fine" style="margin:0">${esc((LOC(o.loc)||{}).name||'')}</p>`;
  if(sets.length) h += `<div class="seg" style="margin-top:8px">${sets.map(x=>{ const n=[...sel].filter(id=>id.startsWith(x.id+':')).length; return `<button class="${ps&&x.id===ps.id?'on':''}" data-act="wset" data-v="${x.id}">${esc(x.name)}${n?` (${n})`:''}</button>`; }).join('')}<button class="${o.pset==='none'?'on':''}" data-act="wset" data-v="none">General / other part</button></div>`;
  if(sets.length && o.pset==='none') h += `<p class="fine">Not one of the ${esc(sets.map(x=>x.name.toLowerCase()).join(' or '))}: a part for the ${esc((LOC(o.loc)||{}).name||'place')} as a whole. Use “Exact spot” to say where.</p>`;
  if(ps && (ps.labels||[]).length){
    h += `<p class="fine">Which ${esc(ps.name.toLowerCase())}? Tap all that apply, or “General” for a problem with the ${esc(ps.name.toLowerCase())} in general.</p>`;
    if(sel.size) h += `<p class="fine" style="margin-top:-2px"><b>${esc(ptLabel(o.loc,[...sel], it))}</b></p>`;
    h += `<div class="pts lbl">${ps.labels.map(t=>{ const id=ps.id+':'+lblKey(t); return `<button class="${sel.has(id)?'on':''}" data-act="wpt" data-v="${esc(id)}"><b>${esc(lblKey(t))}</b>${lblRest(t)?`<small>${esc(lblRest(t))}</small>`:''}</button>`; }).join('')}
      <button class="${sel.has(ps.id+':*')?'on':''}" data-act="wpt" data-v="${esc(ps.id)}:*" style="width:auto;padding:0 12px"><b>General</b></button></div>`;
    if(sel.size) h += `<button class="btn small ghost" data-act="wclear" style="margin-top:4px">Clear</button>`;
  }
  else if(ps){
    const pairs = ps.pair && it && itemCat(it)==='pul';
    h += `<p class="fine">Which ${esc(ps.name.toLowerCase())}? Tap all that apply.${pairs?' Dotted boxes = clusters that share a pulsator.':''}${ps.note?` <span class="muted">${esc(ps.note)}</span>`:''}</p>`;
    if(sel.size) h += `<p class="fine" style="margin-top:-2px"><b>${esc(ptLabel(o.loc,[...sel], it))}</b></p>`;
    ps.rows.forEach((row,r)=>{
      const btn = n => { const id=ptId(ps,r,n); return `<button class="${sel.has(id)?'on':''}" data-act="wpt" data-v="${id}" aria-label="${esc(row)} ${n}">${n}</button>`; };
      let cells = '';
      if(pairs){ for(let n=1;n<=ps.count;n+=2){ cells += `<span class="pair" title="Pulsator ${Math.ceil(n/2)}">${btn(n)}${n+1<=ps.count?btn(n+1):''}</span>`; } }
      else for(let n=1;n<=ps.count;n++) cells += btn(n);
      h += `<div class="ptrow">${ps.rows.length>1?`<span class="ptname">${esc(row)}</span>`:''}<div class="pts">${cells}</div></div>`; });
    if(sel.size) h += `<button class="btn small ghost" data-act="wclear" style="margin-top:4px">Clear</button>`;
  }
  h += `<label class="f"><span>Exact spot (optional)</span><input id="w_pos" class="input" value="${esc(o.pos||'')}" placeholder="e.g. first two units, above the receiver"></label>`;
  return h;
}
const PARLOUR_LAYOUTS = {
  l1: [{id:'cl', name:'Clusters', rows:['Left','Right'], count:30, pair:true, note:'One cluster per bay.'},
       {id:'bay', name:'Feeding bays', rows:['Left','Right'], count:30},
       {id:'tank', name:'Milk tanks', labels:['B 6 000 l','C 8 000 l','E 9 000 l','G 5 000 l','H 5 000 l']}],
  l2: [{id:'cl', name:'Clusters', rows:['Cluster'], count:30, pair:true, note:'Swing-over: cluster n serves Left n and Right n.'},
       {id:'bay', name:'Feeding bays', rows:['Left','Right'], count:30},
       {id:'tank', name:'Milk tanks', labels:['J 5 000 l','K 5 000 l','I 6 000 l','L 8 000 l']}],
};
function whereTarget(){ return sheetState && (sheetState.draft || sheetState.f); }
function whereSync(){ const o=whereTarget(); if(!o) return; if(sheetState.draft) syncLogDraft(); else { o.note = val('fl_note'); const a=$('#fl_action'); if(a) o.action=a.value; } const w=$('#w_pos'); if(w) o.pos=w.value.trim(); }
function whereRedraw(){ if(sheetState.draft) drawLog(); else drawFault(); }

/* ================= sheets ================= */
let sheetState = null;
function openSheet(title, body, foot, onRender){
  const L = $('#layer');
  L.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="iconbtn" data-act="closesheet" aria-label="Close">${ICON.close}</button></header><div class="body">${body}</div>${foot?`<footer>${foot}</footer>`:''}</div>`;
  L.hidden = false; document.documentElement.classList.add('locked');
  if(onRender) onRender(L);
}
function closeSheet(){ const L=$('#layer'); L.hidden=true; L.innerHTML=''; document.documentElement.classList.remove('locked'); if(sheetState && sheetState.cleanup) sheetState.cleanup(); sheetState=null; }
const opt = (v, label, cur) => `<option value="${esc(v)}" ${String(cur)===String(v)?'selected':''}>${esc(label)}</option>`;
const val = id => { const el=document.getElementById(id); return el ? el.value.trim() : ''; };

function sheetItem(id, preset={}){
  const it = id ? ITEM(id) : null, parent = preset.parentId ? ITEM(preset.parentId) : (it && it.parentId ? ITEM(it.parentId) : null);
  const d = it || {name:preset.name||'', catId: preset.catId || (parent?itemCat(parent):(cats()[0]||{}).id), loc: parent ? '' : (ui.loc!=='all'?ui.loc:''), ref:'', cls:'', partNo:'', supplier:'', notes:'', stock:{}};
  const st = d.stock || {};
  let body = `<label class="f"><span>Name</span><input id="f_name" class="input" value="${esc(d.name)}" placeholder="e.g. Vacuum pump belts" autocomplete="off"></label>`;
  if(parent) body += `<p class="fine">Sub-part of <b>${esc(pathText(parent))}</b></p>`;
  else body += `<label class="f"><span>Section</span><select id="f_cat" class="input">${cats().map(c=>opt(c.id,c.name,d.catId)).join('')}</select></label>`;
  const cur = it ? ownLocs(it) : (parent ? [] : (ui.loc!=='all'?[ui.loc]:[]));
  body += `<div class="f" style="margin-top:12px"><span style="display:block;font-weight:600;font-size:14px;margin-bottom:4px;color:var(--ink-2)">Place – tick every place it's used</span>
    <div class="seg" id="f_locs">${locs().map(l=>`<button type="button" class="${cur.includes(l.id)?'on':''}" data-act="floc" data-v="${l.id}">${esc(l.name)}</button>`).join('')}</div>
    <p class="fine" style="margin-top:4px">${parent?'Leave all off to use the same place as the part above.':'For example tick Parlour 1 and Parlour 2 for a part used in both.'}</p></div>`;
  body += `<div class="two"><label class="f"><span>List no.</span><input id="f_ref" class="input" value="${esc(d.ref||'')}" placeholder="e.g. 2.3"></label>
    <label class="f"><span>Spare type</span><select id="f_cls" class="input">${opt('','—',d.cls)}${opt('A','A – online redundant',d.cls)}${opt('B','B – exchange spare',d.cls)}${opt('C','C – consumable',d.cls)}</select></label></div>`;
  body += `<div class="two"><label class="f"><span>Part no. / model</span><input id="f_pn" class="input" value="${esc(d.partNo||'')}"></label><label class="f"><span>Supplier</span><input id="f_sup" class="input" value="${esc(d.supplier||'')}" list="supList"></label></div>`;
  body += `<datalist id="supList">${[...new Set(live(S.items).map(x=>x.supplier).filter(Boolean))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist>`;
  body += `<label class="f"><span>Notes</span><textarea id="f_notes" class="input" placeholder="Size, settings, where it sits, who to call…">${esc(d.notes||'')}</textarea></label>`;
  if(it && variantsOf(it).length) body += `<p class="fine" style="margin-top:14px">Stock is counted per variant (${esc(variantsOf(it).map(v=>v.name).join(', '))}). Change counts on the part page.</p>`;
  else body += `<details class="more" ${st.qty!=null||st.track?'open':''}><summary>In stock (spares)</summary>
    <div class="three"><label class="f"><span>Count</span><input id="f_qty" class="input" inputmode="decimal" value="${st.qty==null?'':esc(st.qty)}"></label><label class="f"><span>Order at</span><input id="f_min" class="input" inputmode="decimal" value="${st.min==null?'':esc(st.min)}"></label><label class="f"><span>Unit</span><input id="f_unit" class="input" value="${esc(st.unit||'')}" placeholder="each, m, l" list="unitList"></label></div>
    <datalist id="unitList"><option value="each"><option value="m"><option value="l"><option value="set"><option value="box"><option value="roll"></datalist>
    <div class="two"><label class="f"><span>Store</span><input id="f_store" class="input" value="${esc(st.store||'')}" list="storeList"></label><label class="f"><span>Shelf / bin</span><input id="f_bin" class="input" value="${esc(st.bin||'')}"></label></div>
    <datalist id="storeList">${[...new Set(live(S.items).map(x=>x.stock&&x.stock.store).filter(Boolean).concat(locs().map(l=>l.name)))].map(s=>`<option value="${esc(s)}">`).join('')}</datalist></details>`;
  if(!it) body += `<label class="f"><span>First check (optional)</span><input id="f_task" class="input" placeholder="e.g. Check for wear and cracks"></label>
    <div class="two"><label class="f"><span>Every</span><input id="f_every" class="input" type="number" min="1" value="1"></label><label class="f"><span>&nbsp;</span><select id="f_unit2" class="input">${Object.entries(UNITS).map(([k,v])=>opt(k, v, 'month')).join('')}</select></label></div>`;
  openSheet(it ? 'Edit part' : parent ? 'Add sub-part' : 'Add part', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="saveitem">Save</button>`);
  sheetState = {kind:'item', id, parentId: parent ? parent.id : null};
  if(!it) setTimeout(()=>{ const n=$('#f_name'); if(n) n.focus(); }, 50);
}
async function saveItemSheet(){
  const s = sheetState, name = val('f_name');
  if(!name){ toast('Give it a name first.'); return; }
  const num = v => v==='' ? null : (isNaN(+v.replace(',','.')) ? null : +v.replace(',','.'));
  const it = s.id ? ITEM(s.id) : {id:uid(), parentId:s.parentId||null, tasks:[], createdAt:nowISO(), by:S.settings.name||''};
  it.name = name;
  if(!it.parentId) it.catId = val('f_cat') || it.catId;
  else it.catId = itemCat(ITEM(it.parentId));
  it.locs = $$('#f_locs button.on').map(b=>b.dataset.v); it.loc = it.locs[0] || ''; it.ref = val('f_ref'); it.cls = val('f_cls'); it.partNo = val('f_pn'); it.supplier = val('f_sup'); it.notes = $('#f_notes').value.trim();
  const q = num(val('f_qty')), mn = num(val('f_min'));
  const st = {qty:q, min:mn, unit:val('f_unit'), store:val('f_store'), bin:val('f_bin')};
  if(variantsOf(it).length) {}
  else if(q!=null || mn!=null || st.store) { const old = it.stock && it.stock.qty; it.stock = st; if(s.id && old!==q && q!=null) await saveLog({id:uid(), itemId:it.id, kind:'stock', at:nowISO(), by:S.settings.name||'', note:`Count ${old==null?'set':'changed from '+old} to ${q}`}); }
  else it.stock = null;
  if(!s.id){ const tw = val('f_task'); if(tw) it.tasks.push({id:uid(), what:tw, every:+val('f_every')||1, unit:val('f_unit2')||'month'}); }
  await saveItem(it);
  closeSheet();
  if(!s.id){ if(it.parentId) ui.open.add(it.parentId); go('item/'+it.id); toast('Saved. Add a photo while you’re there.'); } else render();
}

function sheetTask(itemId, taskId){
  const it = ITEM(itemId), t = taskId ? (it.tasks||[]).find(x=>x.id===taskId) : {what:'', every:1, unit:'month', how:'', who:''};
  const body = `<p class="fine">${esc(pathText(it))}</p>
    <label class="f"><span>What to check or do</span><input id="t_what" class="input" value="${esc(t.what)}" placeholder="e.g. Check belt tension and wear" list="taskSugg"></label>
    <datalist id="taskSugg">${['Check for wear and cracks','Check for leaks','Clean','Lubricate / grease','Replace','Check tension','Check oil level','Change oil','Test operation','Inspect and tighten connections','Calibrate','Drain water'].map(s=>`<option value="${s}">`).join('')}</datalist>
    <div class="two"><label class="f"><span>Every</span><input id="t_every" class="input" type="number" min="1" value="${esc(t.every||1)}"></label>
    <label class="f"><span>&nbsp;</span><select id="t_unit" class="input">${Object.entries(UNITS).map(([k,v])=>opt(k, v==='as needed'?v:v+'(s)', t.unit)).join('')}</select></label></div>
    <label class="f"><span>How / what good looks like (optional)</span><textarea id="t_how" class="input" placeholder="Steps, settings, limits">${esc(t.how||'')}</textarea></label>
    <label class="f"><span>Who does it (optional)</span><input id="t_who" class="input" value="${esc(t.who||'')}" placeholder="Me, dealer, electrician…" list="whoList"></label>
    <datalist id="whoList"><option value="Me"><option value="Dealer"><option value="Electrician"><option value="Refrigeration contractor"><option value="Approved inspector"></datalist>
    ${taskId?`<button class="btn bad small" style="margin-top:16px" data-act="deltask">${ICON.trash}Remove this check</button>`:''}`;
  openSheet(taskId ? 'Edit check' : 'Add check', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="savetask">Save</button>`);
  sheetState = {kind:'task', itemId, taskId};
}
async function saveTaskSheet(){
  const s=sheetState, it=ITEM(s.itemId), what=val('t_what'); if(!what){ toast('Say what needs to be checked.'); return; }
  it.tasks = it.tasks || [];
  let t = s.taskId ? it.tasks.find(x=>x.id===s.taskId) : null;
  if(!t){ t = {id:uid()}; it.tasks.push(t); }
  Object.assign(t, {what, every:Math.max(1, +val('t_every')||1), unit:val('t_unit')||'month', how:$('#t_how').value.trim(), who:val('t_who')});
  await saveItem(it); closeSheet(); render();
}

function sheetLog(itemId, taskId, rowLoc){
  const it = ITEM(itemId); if(!it) return;
  const tasks = it.tasks||[];
  const draft = {id:uid(), itemId, taskIds: taskId ? [taskId] : tasks.map(t=>t.id), result:'ok', at:new Date(), takeStock:false, loc: rowLoc || (itemLocs(it).length===1 ? itemLocs(it)[0] : ui.loc!=='all' && itemLocs(it).includes(ui.loc) ? ui.loc : ''), points:[], pos:''};
  sheetState = {kind:'log', draft, cleanup: ()=>{ if(!draft.saved) photosOfLog(draft.id).forEach(p=>deletePhoto(p.id, true)); }};
  drawLog();
}
function drawLog(){
  const {draft} = sheetState, it = ITEM(draft.itemId), tasks = it.tasks||[], ph = photosOfLog(draft.id);
  const VS = variantsOf(it), canTake = VS.length ? VS.some(v=>v.qty!=null) : (it.stock && it.stock.qty!=null);
  const body = `<p class="fine" style="margin-top:8px"><b>${esc(pathText(it))}</b></p>
    ${tasks.length?`<div class="sec" style="margin-top:8px"><h2>Checks done</h2></div><div class="card"><ul class="list">${tasks.map(t=>`<li><label class="li" style="min-height:48px"><input type="checkbox" data-tsel="${t.id}" ${draft.taskIds.includes(t.id)?'checked':''} style="width:22px;height:22px"><span class="main"><span class="name">${esc(t.what)}</span><span class="sub">${esc(everyText(t))}</span></span></label></li>`).join('')}</ul></div>`:''}
    <div class="sec"><h2>Result</h2></div><div class="seg">${Object.entries(RESULTS).map(([k,r])=>`<button class="${draft.result===k?'on '+r.cls:''}" data-act="lres" data-v="${k}">${esc(r.label)}</button>`).join('')}</div>
    ${draft.result==='replaced'&&canTake&&!VS.length?`<label class="li" style="padding:10px 0;min-height:0"><input type="checkbox" id="l_stock" ${draft.takeStock?'checked':''} style="width:22px;height:22px"><span>Take one out of stock (${esc(it.stock.qty)} left)</span></label>`:''}
    ${draft.result==='replaced'&&canTake&&VS.length?`<div class="sec"><h2>Which variant did you use?</h2></div><div class="seg">${VS.map(v=>`<button class="${draft.takeStock&&draft.takeVar===v.id?'on':''}" data-act="vtake" data-v="${v.id}">${esc(v.name)} (${esc(v.qty??'—')})</button>`).join('')}<button class="${!draft.takeStock?'on':''}" data-act="vtake" data-v="">Don't take from stock</button></div>`:''}
    ${whereHTML(draft, it)}
    ${draft.result==='bad'?`<p class="fine">A fault will also be opened so it stays on the list until it's fixed.</p>`:''}
    <label class="f"><span>Notes</span><textarea id="l_note" class="input" placeholder="What you found, readings, parts used">${esc(draft.note||'')}</textarea></label>
    <div class="gallery" style="margin-top:10px">${ph.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt=""></button>`).join('')}<button class="addph" data-act="logphoto" data-cam="1">${ICON.cam}Photo</button><button class="addph" data-act="logphoto">${ICON.img}Gallery</button></div>
    <label class="f"><span>When</span><input id="l_at" class="input" type="datetime-local" value="${localDateInput(draft.at)}"></label>`;
  const keepNote = $('#l_note') ? $('#l_note').value : null; if(keepNote!=null) draft.note = keepNote;
  openSheet('Log check', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="savelog">Save</button>`);
}
function syncLogDraft(){ const d=sheetState.draft; d.taskIds = $$('[data-tsel]').filter(x=>x.checked).map(x=>x.dataset.tsel); const n=$('#l_note'); if(n) d.note=n.value; const a=$('#l_at'); if(a && a.value) d.at=new Date(a.value); const s=$('#l_stock'); if(s) d.takeStock=s.checked; const w=$('#w_pos'); if(w) d.pos=w.value.trim(); }
async function saveLogSheet(){
  syncLogDraft(); const d = sheetState.draft, it = ITEM(d.itemId);
  if((it.tasks||[]).length && !d.taskIds.length && d.result!=='bad'){ toast('Tick at least one check.'); return; }
  const by = S.settings.name||'';
  const log = {id:d.id, itemId:d.itemId, taskIds:d.taskIds, kind:'check', result:d.result, note:(d.note||'').trim(), at:new Date(d.at).toISOString(), by, loc:d.loc||'', points:d.points||[], pos:d.pos||'', pset:d.pset==='none'?'none':''};
  d.saved = true;
  await saveLog(log);
  if(d.result==='bad'){ await saveLog({id:uid(), itemId:d.itemId, kind:'fault', status:'open', urgency:'week', note:log.note || 'Found faulty during check', at:log.at, by, fromLog:log.id, loc:log.loc, points:log.points, pos:log.pos, pset:log.pset}); }
  const tk = d.takeStock ? (variantsOf(it).length ? stockOf(it, d.takeVar) : it.stock) : null;
  if(tk && tk.qty!=null){ tk.qty = Math.max(0, tk.qty-1); await saveItem(it); await saveLog({id:uid(), itemId:it.id, kind:'stock', at:nowISO(), by, note:`${tk.name?tk.name+': ':''}Used 1 (replaced). ${tk.qty} left`}); }
  closeSheet(); render(); toast('Check saved', [['Undo', ()=>undoLog(log.id)]]);
}
async function quickDone(itemId, taskId, rowLoc){
  const it = ITEM(itemId), t = (it.tasks||[]).find(x=>x.id===taskId); if(!t) return;
  const x = taskState(it, t, rowLoc||'');
  if(x.st==='ok' && x.last && sod(x.last.at).getTime()===sod(new Date()).getTime() && x.last.taskIds.length===1){ await undoLog(x.last.id, true); return; }
  const here = rowLoc || (route().name==='rounds' ? ui.roundsLoc : ui.loc);
  const log = {id:uid(), itemId, taskIds:[taskId], kind:'check', result:'ok', note:'', at:nowISO(), by:S.settings.name||'', loc: here!=='all' && itemLocs(it).length>1 && itemLocs(it).includes(here) ? here : ''};
  await saveLog(log); render();
  toast(`Done: ${t.what}`, [['Add note', ()=>{ sheetLogEdit(log.id); }], ['Undo', ()=>undoLog(log.id)]]);
}
async function undoLog(id, quiet){ const l=S.logs.get(id); if(!l) return; l.deleted=true; await saveLog(l); render(); if(!quiet) toast('Removed'); else toast('Tick removed'); }
function sheetLogEdit(id){ const l=S.logs.get(id); if(!l) return; sheetState={kind:'log', draft:{id:l.id, itemId:l.itemId, taskIds:l.taskIds||[], result:l.result, note:l.note, at:new Date(l.at), saved:true, existing:true, loc:l.loc||'', points:l.points||[], pos:l.pos||'', pset:l.pset||''}}; drawLog(); }

function sheetFault(itemId, faultId){
  const it0 = itemId ? ITEM(itemId) : null;
  const f = faultId ? S.logs.get(faultId) : {id:uid(), itemId:itemId||null, kind:'fault', status:'open', urgency:'week', note:'', at:nowISO(), by:S.settings.name||'', loc: it0 && itemLocs(it0).length===1 ? itemLocs(it0)[0] : (ui.loc!=='all'?ui.loc:''), points:[], pos:''};
  sheetState = {kind:'fault', f, isNew:!faultId, cleanup:()=>{ if(!sheetState||!sheetState.saved){ if(!faultId) photosOfLog(f.id).forEach(p=>deletePhoto(p.id,true)); } }};
  drawFault();
}
function drawFault(){
  const {f, isNew} = sheetState, it = f.itemId ? ITEM(f.itemId) : null, ph = photosOfLog(f.id);
  const n=$('#fl_note'); if(n){ f.note=n.value; const a=$('#fl_action'); if(a) f.action=a.value; }
  const body = `<div class="sec" style="margin-top:8px"><h2>Part</h2></div>
    <button class="li card" data-act="faultpick" style="border:1px solid var(--line)">${thumbHTML(it)}<span class="main"><span class="name">${esc(it?it.name:'Pick the part (optional)')}</span><span class="sub">${esc(it?pathText(it,true):'Leave empty if you don’t know')}</span></span>${ICON.chev}</button>
    <label class="f"><span>What's wrong</span><textarea id="fl_note" class="input" placeholder="What you saw or heard">${esc(f.note||'')}</textarea></label>
    ${whereHTML(f, it)}
    <div class="sec"><h2>How urgent</h2></div><div class="seg">${[['now','Urgent – stops milking'],['week','This week'],['later','When possible']].map(([k,l])=>`<button class="${f.urgency===k?'on '+(k==='now'?'r-bad':k==='week'?'r-warn':''):''}" data-act="furg" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="gallery" style="margin-top:12px">${ph.map(p=>`<button data-act="viewphoto" data-id="${p.id}"><img src="${thumbURL(p)}" alt=""></button>`).join('')}<button class="addph" data-act="faultphoto" data-cam="1">${ICON.cam}Photo</button><button class="addph" data-act="faultphoto">${ICON.img}Gallery</button></div>
    ${!isNew?`<div class="sec"><h2>Status</h2></div><div class="seg">${[['open','Open'],['waiting','Waiting for part'],['closed','Fixed']].map(([k,l])=>`<button class="${f.status===k?'on'+(k==='closed'?' r-ok':''):''}" data-act="fstat" data-v="${k}">${l}</button>`).join('')}</div>
    <label class="f"><span>What was done</span><textarea id="fl_action" class="input" placeholder="Repair, parts used">${esc(f.action||'')}</textarea></label>
    <p class="fine">Reported ${esc(fmtWhen(f.at))}${f.by?' by '+esc(f.by):''}${f.closedAt?` · fixed ${esc(fmtWhen(f.closedAt))}${f.closedBy?' by '+esc(f.closedBy):''}`:''}</p>
    ${f.itemId?`<button class="btn small ghost" data-act="fshare">${ICON.share}Send as order request</button>`:''}`:''}`;
  openSheet(isNew ? 'Report fault' : 'Fault', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="savefault">Save</button>`);
}
async function saveFaultSheet(){
  const s = sheetState, f = s.f; f.note = val('fl_note'); const a=$('#fl_action'); if(a) f.action = a.value.trim(); const w=$('#w_pos'); if(w) f.pos = w.value.trim();
  if(!f.note && !f.itemId){ toast('Say what is wrong, or pick the part.'); return; }
  if(f.status==='closed' && !f.closedAt){ f.closedAt = nowISO(); f.closedBy = S.settings.name||''; }
  if(f.status!=='closed'){ f.closedAt = null; }
  s.saved = true; await saveLog(f); closeSheet(); render(); toast(s.isNew ? 'Fault reported' : 'Fault updated');
}

function sheetPickItem(title, onPick, opts={}){
  const prev = sheetState;
  sheetState = {kind:'pick', onPick, prev, q:'', opts};
  openSheet(title, `<div class="search" style="margin-top:10px">${ICON.search}<input id="pq" class="input" type="search" placeholder="Search for the part" autocomplete="off"></div><div id="pres"></div>`, opts.allowNone?`<button class="btn ghost" data-act="picknone">${esc(opts.allowNone)}</button>`:'');
  drawPick(); setTimeout(()=>{ const q=$('#pq'); if(q) q.focus(); }, 60);
}
function drawPick(){
  const q = sheetState.q.trim(), ex = sheetState.opts.exclude || new Set();
  let list = q ? searchItems(q) : live(S.items).filter(it=>!it.parentId);
  list = list.filter(it=>!ex.has(it.id)).slice(0,80);
  $('#pres').innerHTML = (sheetState.opts.top ? `<div class="card" style="margin-bottom:8px"><ul class="list">${sheetState.opts.top}</ul></div>` : '') +
    (list.length ? `<div class="card"><ul class="list">${list.map(it=>`<li><button class="li" data-act="pickone" data-id="${it.id}">${thumbHTML(it)}<span class="main"><span class="name">${it.ref?`<span class="ref">${esc(it.ref)}</span>`:''}${esc(it.name)}</span><span class="sub">${esc(pathText(it,true)||(CAT(itemCat(it))||{}).name||'')}${locShort(it)?' · '+esc(locShort(it)):''}</span></span></button></li>`).join('')}</ul></div>` : `<div class="card empty">Nothing found.</div>`);
}

function sheetCat(id){
  const c = id ? CAT(id) : {name:'', color:COLORS[cats().length % COLORS.length], notes:''};
  const n = id ? topOf(id).reduce((s,t)=>s+1+descendants(t).length,0) : 0;
  const body = `<label class="f"><span>Section name</span><input id="c_name" class="input" value="${esc(c.name)}" placeholder="e.g. Generator & power"></label>
    <div class="sec"><h2>Colour</h2></div><div class="colors">${COLORS.map(col=>`<button style="background:${col}" class="${c.color===col?'on':''}" data-act="ccol" data-v="${col}" aria-label="Colour ${col}"></button>`).join('')}</div>
    <label class="f"><span>Notes (optional)</span><textarea id="c_notes" class="input">${esc(c.notes||'')}</textarea></label>
    ${id?`<div class="sec"><h2>Remove section</h2></div><p class="fine">${n?`It holds ${plural(n,'part')}. Choose where they go:`:'It is empty.'}</p>
      ${n?`<select id="c_moveto" class="input"><option value="">Delete its parts too</option>${cats().filter(x=>x.id!==id).map(x=>opt(x.id,'Move parts to '+x.name,'')).join('')}</select>`:''}
      <button class="btn bad small" style="margin-top:8px" data-act="delcat">${ICON.trash}Remove section</button>`:''}`;
  openSheet(id ? 'Edit section' : 'New section', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="savecat">Save</button>`);
  sheetState = {kind:'cat', id, color:c.color};
}
function sheetLoc(id){
  const l = id ? LOC(id) : {name:'', short:''};
  sheetState = {kind:'loc', id, name:l.name, short:l.short||'', sets: JSON.parse(JSON.stringify(l.pointSets||[]))};
  drawLocSheet();
}
function readLocSheet(){ const st=sheetState; if(!$('#p_name')) return; st.name=val('p_name'); st.short=val('p_short');
  st.sets.forEach((x,k)=>{ x.name=val('ps_name_'+k)||x.name; x.rows=val('ps_rows_'+k).split(',').map(r=>r.trim()).filter(Boolean).slice(0,4); x.count=Math.max(0, Math.min(99, +val('ps_count_'+k)||0)); const pr=$('#ps_pair_'+k); x.pair=!!(pr&&pr.checked); x.note=val('ps_note_'+k); x.labels=val('ps_labels_'+k).split(',').map(t=>t.trim()).filter(Boolean).slice(0,60); if(!x.labels.length) delete x.labels; }); }
function drawLocSheet(){
  const st = sheetState, id = st.id;
  const body = `<label class="f"><span>Name</span><input id="p_name" class="input" value="${esc(st.name)}" placeholder="e.g. Parlour 2"></label>
    <label class="f"><span>Short name (for tags)</span><input id="p_short" class="input" value="${esc(st.short)}" placeholder="e.g. P2" maxlength="12"></label>
    <div class="sec"><h2>Numbered points</h2></div>
    <p class="fine" style="margin-top:0">Clusters, feeding bays or anything else with numbers, so you can log exactly where you worked (e.g. Left cluster 7 and 8).</p>
    ${st.sets.map((x,k)=>`<div class="card pad" style="margin-top:8px">
      <div class="row"><b class="grow">${esc(x.name||'New kind')}</b><button class="iconbtn" data-act="psdel" data-i="${k}" aria-label="Remove">${ICON.trash}</button></div>
      <div class="two"><label class="f" style="margin-top:4px"><span>Name</span><input id="ps_name_${k}" class="input" value="${esc(x.name||'')}" placeholder="Clusters"></label>
      <label class="f" style="margin-top:4px"><span>How many per row</span><input id="ps_count_${k}" class="input" type="number" min="0" max="99" value="${x.count||''}"></label></div>
      <label class="f"><span>Rows (comma between; one row if shared)</span><input id="ps_rows_${k}" class="input" value="${esc((x.rows||[]).join(', '))}" placeholder="Left, Right"></label>
      <label class="li" style="padding:10px 0 0;min-height:0"><input type="checkbox" id="ps_pair_${k}" ${x.pair?'checked':''} style="width:22px;height:22px"><span>Two share one pulsator (1–2, 3–4…)</span></label>
      <label class="f"><span>Names instead of numbers (optional, comma between)</span><input id="ps_labels_${k}" class="input" value="${esc((x.labels||[]).join(', '))}" placeholder="e.g. B 6 000 l, C 8 000 l"></label>
      <label class="f"><span>Note (optional)</span><input id="ps_note_${k}" class="input" value="${esc(x.note||'')}" placeholder="e.g. swing-over: cluster n serves Left n and Right n"></label></div>`).join('')}
    <div class="row" style="margin-top:8px"><button class="btn small ghost" data-act="psadd">${ICON.plus}Add a kind of point</button></div>
    ${id?`<button class="btn bad small" style="margin-top:16px" data-act="delloc">${ICON.trash}Remove place</button><p class="fine">Parts in this place keep their details; their place becomes “not set”.</p>`:''}`;
  openSheet(id ? 'Edit place' : 'New place', body, `<button class="btn ghost" data-act="closesheet">Cancel</button><button class="btn" data-act="saveloc">Save</button>`);
}
function sheetItemMenu(id){
  const it = ITEM(id);
  const li = (act, icon, name, sub, extra='') => `<li><button class="li" data-act="${act}" data-id="${id}" ${extra}><span class="thumb">${icon}</span><span class="main"><span class="name">${name}</span><span class="sub">${sub}</span></span></button></li>`;
  openSheet(it.name, `<div class="card menu" style="margin-top:10px"><ul class="list">
    ${li('dupitem', ICON.copy, 'Copy this part', 'With its sub-parts and checks, e.g. for the other parlour')}
    ${li('moveitem', ICON.move, 'Move', 'Under another part, or to the top of a section')}
    ${li('shareitem', ICON.share, 'Share details', 'Send name, part no. and photo, e.g. to order it')}
    ${li('delitem', ICON.trash, 'Remove', kidsOf(it).length ? `Also removes ${plural(descendants(it).length,'sub-part')}` : 'Remove from the list')}
  </ul></div>`);
  sheetState = {kind:'menu', id};
}
function sheetPhoto(pid){
  const p = S.photos.get(pid); if(!p) return;
  const it = p.itemId ? S.items.get(p.itemId) : null;
  const L=$('#layer'); L.hidden=false; document.documentElement.classList.add('locked');
  const src = p.blob ? fullURL(p) : thumbURL(p);
  L.innerHTML = `<div class="viewer" role="dialog" aria-modal="true" aria-label="Photo"><img src="${src}" alt="">
    <div class="bar"><span class="grow" style="font-size:14px">${esc(it?it.name:'Unsorted')} · ${esc(fmtWhen(p.takenAt))}${p.driveId?' · on Drive':''}${!p.blob?' · small copy on phone':''}</span>
    ${p.driveId?`<a class="btn small ghost" href="https://drive.google.com/file/d/${encodeURIComponent(p.driveId)}/view" target="_blank" rel="noopener">Drive</a>`:''}
    ${!p.logId?`<button class="btn small ghost" data-act="assignphoto" data-id="${pid}">${it?'Move to part':'Which part?'}</button>`:''}
    ${it&&!p.logId?`<button class="btn small ghost" data-act="coverphoto" data-id="${pid}">Main photo</button>`:''}
    <button class="btn small ghost" data-act="delphoto" data-id="${pid}">Delete</button><button class="btn small" data-act="closesheet">Close</button></div></div>`;
  sheetState = Object.assign(sheetState||{}, {viewerFor: pid, prevSheet: sheetState && sheetState.kind!=='viewer' ? sheetState : null, kind:'viewer'});
}
async function deletePhoto(id, quiet){ const p=S.photos.get(id); if(!p) return; p.deleted=true; p.blob=null; p.thumb=null; S.photos.set(id,p); await put('photos', p); markDirty(); if(p.driveId) queueDriveTrash(p.driveId); if(!quiet) render(); }

/* ---- item operations ---- */
async function dupItem(id){
  const src = ITEM(id); const loc = src.loc;
  const copyOne = async (it, parentId) => { const n = JSON.parse(JSON.stringify(Object.assign({}, it, {blob:undefined})));
    n.id = uid(); n.parentId = parentId; n.createdAt = nowISO(); n.tasks = (it.tasks||[]).map(t=>Object.assign({}, t, {id:uid()})); if(n.stock) n.stock = null;
    if(!parentId) n.name = it.name + ' (copy)';
    touch(n); S.items.set(n.id, n); await put('items', n);
    for(const k of kidsOf(it)) await copyOne(k, n.id);
    return n; };
  const n = await copyOne(src, src.parentId || null);
  rebuild(); markDirty(); closeSheet(); go('item/'+n.id);
  toast(`Copied${loc?'. Change the place and name':''}.`);
  setTimeout(()=>sheetItem(n.id), 300);
}
async function delItem(id){
  const it = ITEM(id), all=[it, ...descendants(it)];
  for(const x of all){ x.deleted = true; touch(x); await put('items', x); }
  rebuild(); markDirty(); closeSheet();
  go(it.parentId ? 'item/'+it.parentId : 'cat/'+itemCat(it));
  toast(`Removed ${plural(all.length,'part')}`, [['Undo', async ()=>{ for(const x of all){ x.deleted=false; touch(x); await put('items',x); } rebuild(); markDirty(); render(); }]]);
}
function moveItem(id){
  const it = ITEM(id), ex = new Set([id, ...descendants(it).map(x=>x.id)]);
  const top = cats().map(c=>`<li><button class="li" data-act="movetocat" data-id="${c.id}"><span class="swatch" style="background:${esc(c.color)}"></span><span class="main"><span class="name">Top of ${esc(c.name)}</span></span></button></li>`).join('');
  sheetPickItem('Move “'+it.name+'” under…', async (target)=>{
    if(target.cat){ it.parentId=null; it.catId=target.cat; } else { it.parentId=target.id; it.catId=itemCat(target); }
    for(const d of descendants(it)) { d.catId = it.catId; touch(d); await put('items', d); }
    await saveItem(it); closeSheet(); render(); toast('Moved');
  }, {exclude:ex, top});
}
async function shareText(text, title){
  if(navigator.share){ try{ await navigator.share({title, text}); return; }catch(e){ if(e && e.name==='AbortError') return; } }
  location.href = 'https://wa.me/?text='+encodeURIComponent(text);
}
async function shareItem(id){
  const it = ITEM(id), p = coverOf(it);
  const text = [`${it.name}${it.ref?' ('+it.ref+')':''}`, pathText(it,true), it.partNo?'Part no: '+it.partNo:'', it.supplier?'Supplier: '+it.supplier:'', locNames(it), it.notes||'', ...variantsOf(it).map(v=>`Variant: ${v.name}${v.partNo?' ('+v.partNo+')':''}`)].filter(Boolean).join('\n');
  if(p && p.blob && navigator.canShare){ const f = new File([p.blob], `${it.name}.jpg`.replace(/[\\/:*?"<>|]/g,'-'), {type:'image/jpeg'});
    if(navigator.canShare({files:[f]})){ try{ await navigator.share({files:[f], text, title:it.name}); return; }catch(e){ if(e && e.name==='AbortError') return; } } }
  shareText(text, it.name);
}

/* ================= quick add (FAB) ================= */
function sheetFab(){
  const r = route();
  const here = r.name==='item' ? ITEM(r.arg) : null, cat = r.name==='cat' ? r.arg : null;
  const li = (act, icon, name, sub, data='') => `<li><button class="li" data-act="${act}" ${data}><span class="thumb">${icon}</span><span class="main"><span class="name">${name}</span><span class="sub">${sub}</span></span></button></li>`;
  openSheet('Quick add', `<div class="card menu" style="margin-top:10px"><ul class="list">
    ${here?li('addphoto', ICON.cam, 'Photo of '+esc(here.name), 'Adds it to this part', `data-item="${here.id}" data-cam="1"`):''}
    ${here?li('log', ICON.check, 'Log a check on '+esc(here.name), 'Ticks its checks, with notes and photos', `data-item="${here.id}"`):''}
    ${li('fablog', ICON.check, 'Log a check', 'Pick the part, then what you checked')}
    ${li('newitem', ICON.plus, 'Add a part', 'New equipment or spare', cat?`data-cat="${cat}"`:'')}
    ${here?li('newitem', ICON.plus, 'Add a sub-part to '+esc(here.name), '', `data-parent="${here.id}"`):''}
    ${li('newfault', ICON.warn, 'Report a fault', 'Breakdown, leak, damage', here?`data-item="${here.id}"`:'')}
    ${li('addphoto', ICON.cam, 'Quick photo', 'Sort it to a part later', 'data-cam="1"')}
  </ul></div>`);
  sheetState = {kind:'fab'};
}

/* ================= toast ================= */
let toastTimer = 0;
function toast(msg, acts){
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${(acts||[]).map((a,i)=>`<button data-toast="${i}">${esc(a[0])}</button>`).join('')}`;
  t._acts = acts||[]; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove('show'), acts&&acts.length ? 6000 : 3000);
}
$('#toast').addEventListener('click', e=>{ const b=e.target.closest('[data-toast]'); if(!b) return; const a=$('#toast')._acts[+b.dataset.toast]; $('#toast').classList.remove('show'); if(a) a[1](); });

/* ================= events ================= */
document.addEventListener('click', async e=>{
  const el = e.target.closest('[data-act]'); if(!el) return;
  const a = el.dataset.act, d = el.dataset;
  if(el.tagName==='A' && a==='scrollto'){ e.preventDefault(); const t=document.getElementById(d.to); if(t) t.scrollIntoView({behavior:'smooth'}); return; }
  switch(a){
    case 'back': go(d.to||'today'); break;
    case 'go': go(d.to); break;
    case 'fab': sheetFab(); break;
    case 'closesheet': if(sheetState && sheetState.kind==='viewer' && sheetState.prevSheet){ const prev=sheetState.prevSheet; sheetState=prev; if(prev.kind==='log') drawLog(); else if(prev.kind==='fault') drawFault(); else if(prev.kind==='variant') sheetVariant(prev.itemId, null, prev); else closeSheet(); } else closeSheet(); break;
    case 'setloc': ui.loc = d.v; render(); break;
    case 'setrloc': ui.roundsLoc = d.v; render(); break;
    case 'setstore': ui.stockStore = d.v; render(); break;
    case 'faulttab': ui.faultTab = d.v; render(); break;
    case 'toggle': ui.open.has(d.id) ? ui.open.delete(d.id) : ui.open.add(d.id); render(); break;
    case 'expandall': { const all = topOf(d.cat).flatMap(t=>[t,...descendants(t)]); const anyClosed = all.some(x=>kidsOf(x).length && !ui.open.has(x.id)); all.forEach(x=>anyClosed?ui.open.add(x.id):ui.open.delete(x.id)); el.textContent = anyClosed?'Collapse all':'Expand all'; render(); break; }
    case 'newitem': closeSheet(); sheetItem(null, {catId:d.cat, parentId:d.parent, name:d.name}); break;
    case 'edititem': sheetItem(d.id); break;
    case 'saveitem': saveItemSheet(); break;
    case 'itemmenu': sheetItemMenu(d.id); break;
    case 'dupitem': dupItem(d.id); break;
    case 'delitem': delItem(d.id); break;
    case 'moveitem': moveItem(d.id); break;
    case 'movetocat': if(sheetState && sheetState.onPick) sheetState.onPick({cat:d.id}); break;
    case 'shareitem': closeSheet(); shareItem(d.id); break;
    case 'edittask': sheetTask(d.item, d.task); break;
    case 'savetask': saveTaskSheet(); break;
    case 'deltask': { const s=sheetState, it=ITEM(s.itemId); it.tasks=it.tasks.filter(t=>t.id!==s.taskId); await saveItem(it); closeSheet(); render(); toast('Check removed'); break; }
    case 'quickdone': quickDone(d.item, d.task, d.loc); break;
    case 'log': closeSheet(); sheetLog(d.item, d.task, d.loc); break;
    case 'fablog': sheetPickItem('Which part did you check?', it=>{ closeSheet(); sheetLog(it.id); }); break;
    case 'lres': syncLogDraft(); sheetState.draft.result = d.v; if(d.v==='replaced'){ const it=ITEM(sheetState.draft.itemId), VS=variantsOf(it); if(VS.length){ const pick=VS.find(v=>(+v.qty||0)>0); sheetState.draft.takeStock=!!pick; sheetState.draft.takeVar=pick?pick.id:''; } else sheetState.draft.takeStock = true; } drawLog(); break;
    case 'logphoto': syncLogDraft(); { const st=sheetState; pickPhoto({itemId:st.draft.itemId, logId:st.draft.id, then:()=>{ sheetState=st; drawLog(); }}, !!d.cam); } break;
    case 'savelog': saveLogSheet(); break;
    case 'newfault': closeSheet(); sheetFault(d.item||null); break;
    case 'openfault': sheetFault(null, d.id); break;
    case 'furg': sheetState.f.note = val('fl_note'); sheetState.f.urgency = d.v; drawFault(); break;
    case 'fstat': sheetState.f.note = val('fl_note'); { const ac=$('#fl_action'); if(ac) sheetState.f.action=ac.value; } sheetState.f.status = d.v; drawFault(); break;
    case 'faultphoto': { const st=sheetState; st.f.note=val('fl_note'); pickPhoto({itemId:st.f.itemId, logId:st.f.id, then:()=>{ sheetState=st; drawFault(); }}, !!d.cam); break; }
    case 'faultpick': { const st=sheetState; st.f.note=val('fl_note'); sheetPickItem('Which part?', it=>{ st.f.itemId=it.id; photosOfLog(st.f.id).forEach(p=>{ p.itemId=it.id; savePhoto(p); }); sheetState=st; drawFault(); }); break; }
    case 'fshare': { const f=sheetState.f, it=ITEM(f.itemId); shareText(`Part needed: ${it.name}${it.partNo?' ('+it.partNo+')':''}\nFor: ${pathText(it)}${locNames(it)?' – '+locNames(it):''}\nWhere: ${whereText(f)||'—'}\nProblem: ${f.note}`, 'Part request'); break; }
    case 'savefault': saveFaultSheet(); break;
    case 'pickone': { const it=ITEM(d.id); if(sheetState && sheetState.onPick) sheetState.onPick(it); break; }
    case 'picknone': if(sheetState && sheetState.onPick) sheetState.onPick(null); break;
    case 'addphoto': closeSheet(); pickPhoto({itemId:d.item||null, then: d.item ? null : (ps)=>{ toast(ps.length===1?'Photo saved to Unsorted':'Photos saved to Unsorted', [['Sort now', ()=>go('inbox')]]); render(); }}, !!d.cam); break;
    case 'viewphoto': sheetPhoto(d.id); break;
    case 'delphoto': { const p=S.photos.get(d.id); const prev = sheetState && sheetState.prevSheet; await deletePhoto(d.id, true); if(prev){ sheetState=prev; prev.kind==='log'?drawLog():prev.kind==='variant'?sheetVariant(prev.itemId,null,prev):drawFault(); } else { closeSheet(); render(); } toast('Photo deleted'); break; }
    case 'coverphoto': { const p=S.photos.get(d.id); photosOf(p.itemId).forEach(x=>{ if(x.cover){ x.cover=false; savePhoto(x); } }); p.cover=true; await savePhoto(p); closeSheet(); render(); toast('Set as the main photo'); break; }
    case 'assignphoto': { const pid=d.id; sheetPickItem('Which part is in the photo?', async it=>{ const p=S.photos.get(pid); p.itemId=it.id; await savePhoto(p); closeSheet(); render(); toast(`Photo added to ${it.name}`, [['Open', ()=>go('item/'+it.id)]]); }, {top:`<li><button class="li" data-act="newfromphoto" data-id="${pid}"><span class="thumb">${ICON.plus}</span><span class="main"><span class="name">It's a new part</span><span class="sub">Add it to the list with this photo</span></span></button></li>`}); break; }
    case 'newfromphoto': { const pid=d.id; closeSheet(); sheetItem(null, {}); const orig=saveItemSheet; sheetState.afterSave = pid; break; }
    case 'newcat': sheetCat(null); break;
    case 'editcat': sheetCat(d.id); break;
    case 'ccol': sheetState.color = d.v; $$('.colors button').forEach(b=>b.classList.toggle('on', b.dataset.v===d.v)); break;
    case 'savecat': { const name=val('c_name'); if(!name){ toast('Give the section a name.'); break; } let c = sheetState.id ? CAT(sheetState.id) : null;
      if(!c){ c={id:uid(), order:(Math.max(0,...cats().map(x=>x.order||0))+1)}; S.cats.push(c); }
      Object.assign(c, {name, color:sheetState.color, notes:val('c_notes')}); touch(c); await saveCats(); closeSheet(); render(); break; }
    case 'delcat': { const id=sheetState.id, to=val('c_moveto'), tops=topOf(id);
      for(const t of tops){ if(to){ t.catId=to; touch(t); await put('items',t); for(const x of descendants(t)){ x.catId=to; touch(x); await put('items',x); } } else { for(const x of [t,...descendants(t)]){ x.deleted=true; touch(x); await put('items',x); } } }
      const c=CAT(id); c.deleted=true; touch(c); await saveCats(); rebuild(); closeSheet(); go('sections'); render(); toast('Section removed'); break; }
    case 'catmove': { const C=cats(), i=C.findIndex(c=>c.id===d.id), j=i+(+d.d); if(j<0||j>=C.length) break; C.forEach((c,k)=>c.order=k); [C[i].order, C[j].order]=[C[j].order, C[i].order]; C.forEach(touch); await saveCats(); render(); break; }
    case 'editloc': sheetLoc(d.id); break;
    case 'saveloc': { readLocSheet(); const st=sheetState; if(!st.name){ toast('Give the place a name.'); break; } let l=st.id?LOC(st.id):null; if(!l){ l={id:uid(), order:locs().length}; S.locs.push(l); }
      const used = new Set(); const sets = st.sets.filter(x=>(x.count>0 || (x.labels||[]).length) && x.name).map(x=>{ let k = x.id || (/tank/i.test(x.name)?'tank':/cluster/i.test(x.name)?'cl':/bay|feed/i.test(x.name)?'bay':x.name.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,6)||'p'); while(used.has(k)) k+='x'; used.add(k); return Object.assign({}, x, {id:k, rows:x.rows.length?x.rows:['Row']}); });
      Object.assign(l, {name:st.name, short:st.short||st.name, pointSets:sets}); delete l.points; touch(l); await saveLocs(); closeSheet(); render(); break; }
    case 'psadd': readLocSheet(); sheetState.sets.push({id:'', name:'', rows:['Left','Right'], count:30, pair:false}); drawLocSheet(); break;
    case 'psdel': readLocSheet(); sheetState.sets.splice(+d.i,1); drawLocSheet(); break;
    case 'delloc': { const l=LOC(sheetState.id); l.deleted=true; touch(l); await saveLocs(); closeSheet(); render(); break; }
    case 'locmove': { const L=locs(), i=L.findIndex(c=>c.id===d.id), j=i+(+d.d); if(j<0||j>=L.length) break; L.forEach((c,k)=>c.order=k); [L[i].order,L[j].order]=[L[j].order,L[i].order]; L.forEach(touch); await saveLocs(); render(); break; }
    case 'qty': { const it=ITEM(d.id), st=stockOf(it, d.var); if(!st) break; const old=+st.qty||0; st.qty=Math.max(0, old+(+d.d)); await saveItem(it); await saveLog({id:uid(), itemId:it.id, kind:'stock', at:nowISO(), by:S.settings.name||'', note:`${d.var?st.name+': ':''}${+d.d>0?'Added':'Used'} 1. ${st.qty} left`}); render(); break; }
    case 'floc': el.classList.toggle('on'); break;
    case 'editvariant': sheetVariant(d.item, d.var||null); break;
    case 'savevariant': saveVariantSheet(); break;
    case 'delvariant': { const st=sheetState, it=ITEM(st.itemId); const v=(it.variants||[]).find(x=>x.id===st.v.id); if(v){ v.deleted=true; } st.saved=true; await saveItem(it); photosOfVariant(st.v.id).forEach(p=>deletePhoto(p.id,true)); closeSheet(); render(); toast('Variant removed'); break; }
    case 'varphoto': { readVariantForm(); const st=sheetState; pickPhoto({itemId:st.itemId, variantId:st.v.id, then:()=>{ sheetState=st; sheetVariant(st.itemId, null, st); }}, !!d.cam); break; }
    case 'wloc': { whereSync(); const o=whereTarget(); if(o.loc!==d.v){ o.points=[]; } o.loc = o.loc===d.v ? '' : d.v; whereRedraw(); break; }
    case 'wpt': { whereSync(); const o=whereTarget(); const set=new Set(o.points||[]); set.has(d.v)?set.delete(d.v):set.add(d.v); o.points=[...set].sort((a,b)=>collator.compare(a,b)); whereRedraw(); break; }
    case 'wset': { whereSync(); const o=whereTarget(); o.pset = d.v; if(d.v==='none') o.points=[]; whereRedraw(); break; }
    case 'wclear': { whereSync(); whereTarget().points=[]; whereRedraw(); break; }
    case 'vtake': { syncLogDraft(); sheetState.draft.takeVar = d.v; sheetState.draft.takeStock = true; drawLog(); break; }
    case 'stocktake': ui.inStocktake = !ui.inStocktake; render(); break;
    case 'newstock': sheetItem(null, {}); setTimeout(()=>{ const det=$('#layer details.more'); if(det) det.open=true; }, 30); break;
    case 'orderlist': { const lines=[];
      for(const it of live(S.items).filter(isLow)){ const VS=variantsOf(it);
        if(VS.length){ VS.filter(lowOne).forEach(v=>lines.push(`• ${it.name} – ${v.name}${v.partNo||it.partNo?' ('+(v.partNo||it.partNo)+')':''}: have ${v.qty||0}, order at ${v.min}${it.supplier?' – '+it.supplier:''}`)); if(it.stock&&it.stock.min!=null&&(stockTotal(it)||0)<=it.stock.min) lines.push(`• ${it.name} (all variants): have ${stockTotal(it)||0}, order at ${it.stock.min}`); }
        else lines.push(`• ${it.name}${it.partNo?' ('+it.partNo+')':''}: have ${it.stock.qty||0}, order at ${it.stock.min}${it.supplier?' – '+it.supplier:''}`); }
      shareText('Spares to order:\n'+lines.join('\n'), 'Spares to order'); break; }
    case 'setname': { const n = prompt('Your name (shown on checks you log):', S.settings.name||''); if(n!=null){ S.settings.name=n.trim(); await saveSettings(); render(); } break; }
    case 'reload': location.reload(); break;
    case 'loadstarter': loadStarter(); break;
    case 'import': $('#fileIn').value=''; $('#fileIn').click(); break;
    case 'exportjson': exportData(false); break;
    case 'exportzip': exportData(true); break;
    case 'exportcsv': exportCSV(); break;
    case 'driveconnect': Drive.connect(true); break;
    case 'drivesync': Drive.sync(true); break;
    case 'driverestore': Drive.restore(); break;
    case 'driveforget': S.settings.drive={}; S.settings.clientId=S.settings.clientId; Drive.token=null; await saveSettings(); render(); break;
    case 'saveclient': S.settings.clientId = val('clientId'); await saveSettings(); render(); toast('Saved. Now tap Connect Google Drive.'); break;
    case 'freespace': freeSpace(); break;
  }
});
// "It's a new part" from a photo: after the item is saved, attach the photo.
const _saveItemSheet = saveItemSheet;
saveItemSheet = async function(){ const pid = sheetState && sheetState.afterSave; const before = new Set(S.items.keys()); await _saveItemSheet(); if(pid){ const added=[...S.items.keys()].find(k=>!before.has(k)); if(added){ const p=S.photos.get(pid); p.itemId=added; await savePhoto(p); render(); } } };

document.addEventListener('input', e=>{
  const el = e.target;
  if(el.id==='q'){ ui.q = el.value; render(); }
  else if(el.id==='pq' && sheetState){ sheetState.q = el.value; drawPick(); }
});
document.addEventListener('change', async e=>{
  const el = e.target;
  if(el.id==='camIn' || el.id==='galIn'){ const fs=[...(el.files||[])]; if(fs.length) await takeFiles(fs); else photoTarget=null; }
  else if(el.id==='fileIn'){ const f=el.files&&el.files[0]; if(f) importFile(f); }
  else if(el.dataset && el.dataset.qty){ const it=ITEM(el.dataset.qty), st=stockOf(it, el.dataset.var); if(!st) return; const v=el.value.trim()===''?null:+el.value.replace(',','.'); if(v!=null && isNaN(v)) return; const old=st.qty; st.qty=v; await saveItem(it); await saveLog({id:uid(), itemId:it.id, kind:'stock', at:nowISO(), by:S.settings.name||'', note:`${el.dataset.var?st.name+' – ':''}${ui.inStocktake?'Stocktake':'Count'}: ${old==null?'—':old} → ${v==null?'—':v}`}); render(); }
  else if(el.id==='soonDays'){ S.settings.soonDays = Math.max(0, Math.min(60, +el.value||0)); await saveSettings(); D.dueCache=null; }
  else if(el.id==='autoSync'){ S.settings.autoSync = el.checked; await saveSettings(); }
});
window.addEventListener('hashchange', ()=>{ if(!$('#layer').hidden) closeSheet(); render(); });
window.addEventListener('popstate', ()=>{});

/* ================= import / export ================= */
function snapshot(withBlobs){
  return {kind:'farm-maint-data', v:1, app:APP_VERSION, exportedAt:nowISO(), by:S.settings.name||'',
    cats:S.cats, locs:S.locs, items:[...S.items.values()], logs:[...S.logs.values()],
    photos:[...S.photos.values()].map(p=>{ const {blob, thumb, ...m} = p; return m; })};
}
function download(blob, name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 20000); }
const stamp = () => { const d=new Date(); return `${d.getFullYear()}-${z2(d.getMonth()+1)}-${z2(d.getDate())}`; };
async function exportData(withPhotos){
  const snap = snapshot();
  S.settings.lastBackup = nowISO(); saveSettings();
  if(!withPhotos){ download(new Blob([JSON.stringify(snap)], {type:'application/json'}), `farm-maintenance-${stamp()}.json`); toast('Backup saved to Downloads'); return; }
  if(!window.JSZip){ toast('The zip tool didn’t load. Open the app once with signal.'); return; }
  toast('Packing photos…');
  const zip = new JSZip(); zip.file('farm-maintenance.json', JSON.stringify(snap));
  for(const p of live(S.photos)){ if(p.blob) zip.file(`photos/${p.id}.jpg`, p.blob, {binary:true}); }
  const blob = await zip.generateAsync({type:'blob', compression:'STORE'});
  download(blob, `farm-maintenance-${stamp()}.zip`); toast(`Backup with photos saved (${fmtKB(blob.size)})`);
}
function exportCSV(){
  const cell = v => { const s=String(v==null?'':v); return /[",\n;]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s; };
  const rows = [['Section','Part path','List no.','Place','Spare type','Part no.','Supplier','Check','Interval','Last done','Last result','Next due','Status','In stock','Store','Variants']];
  for(const it of live(S.items).sort((a,b)=>collator.compare(pathText(a),pathText(b)))){
    const base = [(CAT(itemCat(it))||{}).name, pathText(it), it.ref, locNames(it), it.cls, it.partNo, it.supplier];
    const stock = [stockTotal(it)??'', storesOf(it).join(' / '), variantsOf(it).map(v=>`${v.name}: ${v.qty??'—'}${v.store?' @ '+v.store:''}`).join('; ')];
    if(!(it.tasks||[]).length) rows.push([...base, '', '', '', '', '', '', ...stock]);
    for(const t of (it.tasks||[])){ const x=taskState(it,t); rows.push([...base, t.what, everyText(t), x.last?fmtDate(x.last.at):'', x.last?(RESULTS[x.last.result]||{}).label:'', x.next?fmtDate(x.next):'', {over:'Overdue',due:'Due',ok:'OK',new:'Not done yet',none:'As needed'}[x.st], ...stock]); }
  }
  download(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')], {type:'text/csv'}), `maintenance-list-${stamp()}.csv`);
  toast('Spreadsheet (CSV) saved to Downloads');
}
async function loadStarter(){
  try{ const r = await fetch('farm-starter.json', {cache:'no-store'}); if(r.ok){ const s = await r.json(); await mergeData(s, null); return; } }catch(e){}
  $('#fileIn').value=''; $('#fileIn').click();
}
async function importFile(f){
  try{
    if(/\.zip$/i.test(f.name) || f.type.includes('zip')){
      if(!window.JSZip){ toast('The zip tool didn’t load. Open the app once with signal.'); return; }
      const zip = await JSZip.loadAsync(f);
      if(zip.file('farm-maintenance.json')){ const s = JSON.parse(await zip.file('farm-maintenance.json').async('string')); await mergeData(s, zip); return; }
      if(zip.file('parts-camera.json')){ await importPartsCamera(zip); return; }
      toast('That zip isn’t a backup from this app or Parts Camera.'); return;
    }
    const s = JSON.parse(await f.text());
    if(s.kind==='farm-maint-data') await mergeData(s, null);
    else toast('That file isn’t a backup or starter list for this app.');
  }catch(e){ console.error(e); toast('That file couldn’t be read.'); }
}
/* Merge by id: the newest updatedAt wins, so loading the same backup twice changes nothing. */
async function mergeData(s, zip){
  if(!s || s.kind!=='farm-maint-data'){ toast('That isn’t a file from this app.'); return; }
  let added=0, changed=0;
  const newer = (a,b) => !a || (b.updatedAt||'') > (a.updatedAt||'');
  const mergeArr = (mine, theirs) => { for(const t of theirs||[]){ const i=mine.findIndex(x=>x.id===t.id); if(i<0){ mine.push(t); added++; } else if(newer(mine[i], t)){ mine[i]=t; changed++; } } };
  mergeArr(S.cats, s.cats); mergeArr(S.locs, s.locs);
  await put('meta', S.cats, 'cats'); await put('meta', S.locs, 'locs');
  for(const [store, map, list] of [['items', S.items, s.items], ['logs', S.logs, s.logs]]){
    for(const t of list||[]){ const m=map.get(t.id); if(!m || newer(m,t)){ map.set(t.id, t); await put(store, t); m?changed++:added++; } }
  }
  let ph=0;
  for(const p of s.photos||[]){ const m=S.photos.get(p.id);
    if(m && !newer(m,p)) continue;
    const rec = Object.assign({}, p, {blob: m?m.blob:null, thumb: m?m.thumb:null});
    if(zip && !rec.blob && zip.file(`photos/${p.id}.jpg`)){ rec.blob = await zip.file(`photos/${p.id}.jpg`).async('blob'); try{ const r = await shrink(rec.blob, 320, 0.7); rec.thumb = r.thumb; }catch(e){} ph++; }
    if(!rec.deleted && !rec.blob && !rec.thumb && !rec.driveId) continue;
    S.photos.set(p.id, rec); await put('photos', rec);
  }
  if(s.settingsHint && !S.settings.name && s.settingsHint.name) S.settings.name = s.settingsHint.name;
  needRebuild = true; D.dueCache=null; S.settings.dirty=true; await saveSettings(); render();
  toast(`Loaded: ${added} new, ${changed} updated${ph?`, ${ph} photos`:''}`);
}
/* Photos from the Parts Camera app: matched to parts by list no. and parlour. */
async function importPartsCamera(zip){
  const m = JSON.parse(await zip.file('parts-camera.json').async('string'));
  const placeMap = {p1:locs().find(l=>/1/.test(l.short||l.name)), p2:locs().find(l=>/2/.test(l.short||l.name))};
  let linked=0, loose=0;
  for(const ph of m.photos||[]){
    if(S.photos.has('pc-'+ph.id)) continue;
    const f = zip.file(ph.file); if(!f) continue;
    const blob = await f.async('blob'); let thumb=null; try{ thumb=(await shrink(blob,320,0.7)).thumb; }catch(e){}
    let it = null;
    if(ph.part){ const cands = live(S.items).filter(x=>x.ref===ph.part); const want = placeMap[ph.parlour]; it = (want && cands.find(x=>itemLocs(x).includes(want.id))) || cands[0] || null; }
    const rec = {id:'pc-'+ph.id, itemId:it?it.id:null, logId:null, takenAt:ph.takenAt||nowISO(), caption:[ph.part, ph.caption, ph.point].filter(Boolean).join(' · '), blob, thumb, w:ph.w, h:ph.h, bytes:blob.size, by:'Parts Camera', driveId:null, pick:ph.pick};
    if(ph.pick && it) rec.cover = true;
    touch(rec); S.photos.set(rec.id, rec); await put('photos', rec); it?linked++:loose++;
  }
  for(const [code, n] of Object.entries(m.notes||{})){ const it = live(S.items).find(x=>x.ref===code); if(it && n && n.note && !(it.notes||'').includes(n.note)){ it.notes = ((it.notes?it.notes+'\n':'')+n.note).trim(); await saveItem(it); } }
  markDirty(); render();
  toast(`Parts Camera: ${linked} photos linked to parts${loose?`, ${loose} in Unsorted`:''}`);
}
async function freeSpace(){
  const old = live(S.photos).filter(p=>p.driveId && p.blob && (Date.now()-new Date(p.takenAt))>30*DAY);
  if(!old.length){ toast('Nothing to free yet: only photos already on Drive and older than 30 days are cleared.'); return; }
  if(!confirm(`Remove the full-size copies of ${old.length} photos that are already on Google Drive? Small previews stay on the phone.`)) return;
  for(const p of old){ p.blob=null; urlCache.delete(p.id+':f'); await put('photos', p); }
  render(); toast(`Freed space from ${old.length} photos`);
}

/* ================= Google Drive ================= */
const Drive = {
  token:null, exp:0, busy:false, lib:null, queueTrash:[],
  ready(){ return this.token && Date.now() < this.exp - 60000; },
  loadLib(){ if(this.lib) return this.lib; this.lib = new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='https://accounts.google.com/gsi/client'; s.async=true; s.onload=ok; s.onerror=()=>{ this.lib=null; no(new Error('gsi')); }; document.head.appendChild(s); }); return this.lib; },
  async connect(interactive){
    if(!S.settings.clientId){ toast('Add your Google client ID first (see the steps below).'); go('sync'); return false; }
    if(!navigator.onLine){ toast('No signal. Photos will wait on the phone.'); return false; }
    try{ await this.loadLib(); }catch(e){ toast('Could not reach Google. Try again with signal.'); return false; }
    return new Promise(res=>{
      const client = google.accounts.oauth2.initTokenClient({client_id:S.settings.clientId, scope:'https://www.googleapis.com/auth/drive.file',
        callback: async r=>{ if(r && r.access_token){ this.token=r.access_token; this.exp=Date.now()+(+r.expires_in||3600)*1000; S.settings.drive.connected=true; await saveSettings(); renderPill(); if(interactive) toast('Google Drive connected'); res(true); this.sync(false); } else { res(false); } },
        error_callback: err=>{ if(interactive) toast('Google sign-in was cancelled or blocked.'); res(false); } });
      client.requestAccessToken({prompt: S.settings.drive.connected ? '' : 'consent'});
    });
  },
  async api(url, opts={}){
    const r = await fetch(url, Object.assign({}, opts, {headers:Object.assign({Authorization:'Bearer '+this.token}, opts.headers||{})}));
    if(r.status===401){ this.token=null; throw new Error('auth'); }
    if(!r.ok) throw new Error('drive '+r.status+' '+(await r.text()).slice(0,200));
    return r;
  },
  async folder(name, parent){
    const key = (parent||'root')+'/'+name, cache = S.settings.drive.folders = S.settings.drive.folders || {};
    if(cache[key]) return cache[key];
    const q = `name='${name.replace(/'/g,"\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false and '${parent||'root'}' in parents`;
    const r = await (await this.api('https://www.googleapis.com/drive/v3/files?fields=files(id)&q='+encodeURIComponent(q))).json();
    let id = r.files && r.files[0] && r.files[0].id;
    if(!id){ id = (await (await this.api('https://www.googleapis.com/drive/v3/files?fields=id', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name, mimeType:'application/vnd.google-apps.folder', parents:[parent||'root']})})).json()).id; }
    cache[key] = id; await saveSettings(); return id;
  },
  multipart(meta, blob, type){
    const b = 'fm'+uid();
    return {body:new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`, blob, `\r\n--${b}--`]), type:`multipart/related; boundary=${b}`};
  },
  async upload(meta, blob, type, fileId){
    const m = this.multipart(meta, blob, type);
    const url = fileId ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id` : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';
    return (await (await this.api(url, {method: fileId?'PATCH':'POST', headers:{'Content-Type':m.type}, body:m.body})).json()).id;
  },
  pending(){ return live(S.photos).filter(p=>!p.driveId && p.blob).length + (S.settings.dirty?1:0); },
  async sync(interactive){
    if(this.busy) return;
    if(!navigator.onLine){ if(interactive) toast('No signal right now. Everything is safe on the phone.'); return; }
    if(!this.ready()){ if(interactive){ const ok = await this.connect(true); if(!ok) return; } else return; }
    this.busy = true; renderPill();
    let sent = 0;
    try{
      const root = await this.folder(S.settings.driveFolder || 'Farm Maintenance');
      const photosRoot = await this.folder('Photos', root);
      for(const p of live(S.photos).filter(p=>!p.driveId && p.blob)){
        const it = p.itemId ? S.items.get(p.itemId) : null, c = it ? CAT(itemCat(it)) : null;
        const folder = await this.folder(c ? c.name.replace(/[\\/]/g,'-') : 'Unsorted', photosRoot);
        const vv = it && p.variantId ? variantsOf(it).find(x=>x.id===p.variantId) : null;
        const d = new Date(p.takenAt), name = `${it?pathText(it).replace(/[\\/:*?"<>|]+/g,'-')+(vv?' - '+vv.name.replace(/[\\/:*?"<>|]+/g,'-'):''):'Unsorted'} ${d.getFullYear()}-${z2(d.getMonth()+1)}-${z2(d.getDate())} ${z2(d.getHours())}${z2(d.getMinutes())} ${p.id.slice(-4)}.jpg`;
        p.driveId = await this.upload({name, parents:[folder], description: [it?pathText(it):'', p.caption||'', p.by?'By '+p.by:''].filter(Boolean).join('\n'), appProperties:{fmId:p.id}}, p.blob, 'image/jpeg');
        p.driveAt = nowISO(); S.photos.set(p.id, p); await put('photos', p); sent++; renderPill();
        S.settings.dirty = true;
      }
      while(this.queueTrash.length){ const id=this.queueTrash.shift(); try{ await this.api(`https://www.googleapis.com/drive/v3/files/${id}`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({trashed:true})}); }catch(e){} }
      if(S.settings.dirty){
        const blob = new Blob([JSON.stringify(snapshot())], {type:'application/json'});
        let fid = S.settings.drive.dataFileId;
        try{ fid = await this.upload(fid ? {} : {name:'farm-maintenance-data.json', parents:[root]}, blob, 'application/json', fid); }
        catch(e){ if(fid && /404/.test(e.message)){ fid = await this.upload({name:'farm-maintenance-data.json', parents:[root]}, blob, 'application/json'); } else throw e; }
        S.settings.drive.dataFileId = fid; S.settings.dirty = false; S.settings.lastDataUpload = nowISO();
      }
      S.settings.lastSync = nowISO(); await saveSettings();
      if(interactive) toast(sent ? `Sent ${plural(sent,'photo')} and the list to Google Drive` : 'Google Drive is up to date');
    }catch(e){
      console.warn(e);
      if(e.message==='auth'){ if(interactive) toast('Google sign-in expired. Tap Sync again.'); }
      else if(interactive) toast('Sync stopped part-way. It will carry on next time.');
      if(/drive 404/.test(e.message)) { S.settings.drive.folders = {}; await saveSettings(); }
    }finally{ this.busy=false; renderPill(); if(route().name==='sync') render(); }
  },
  async restore(){
    if(!this.ready()){ const ok = await this.connect(true); if(!ok) return; }
    try{
      const root = await this.folder(S.settings.driveFolder || 'Farm Maintenance');
      const q = `name='farm-maintenance-data.json' and '${root}' in parents and trashed=false`;
      const r = await (await this.api('https://www.googleapis.com/drive/v3/files?orderBy=modifiedTime desc&fields=files(id,modifiedTime)&q='+encodeURIComponent(q))).json();
      const f = r.files && r.files[0]; if(!f){ toast('No saved list found in the Farm Maintenance folder on Drive.'); return; }
      const s = await (await this.api(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)).json();
      S.settings.drive.dataFileId = f.id;
      // photos come back as small copies on demand: fetch thumbnails for ones we don't have
      await mergeData(s, null);
      let got = 0;
      for(const p of (s.photos||[])){ const m=S.photos.get(p.id); if(p.deleted || !p.driveId || (m && (m.blob||m.thumb))) continue;
        try{ const b = await (await this.api(`https://www.googleapis.com/drive/v3/files/${p.driveId}?alt=media`)).blob(); const sh = await shrink(b, 320, 0.7);
          const rec = Object.assign({}, p, {blob:b, thumb:sh.thumb}); S.photos.set(p.id, rec); await put('photos', rec); got++; }catch(e){} }
      render(); toast(`Restored from Drive${got?`, ${got} photos`:''}`);
    }catch(e){ console.warn(e); toast('Restore failed: '+(e.message==='auth'?'sign in again':'check the signal')); }
  },
};
function queueDriveTrash(id){ Drive.queueTrash.push(id); }
let syncTimer = 0;
function scheduleSync(){ renderPill(); if(!S.settings.autoSync) return; clearTimeout(syncTimer); syncTimer = setTimeout(()=>{ if(Drive.ready()) Drive.sync(false); }, 15000); }
window.addEventListener('online', ()=>{ renderPill(); if(S.settings.autoSync && Drive.ready()) Drive.sync(false); });
window.addEventListener('offline', renderPill);
function renderPill(){
  const pill = $('#syncPill'); if(!pill) return;
  const n = live(S.photos).filter(p=>!p.driveId && p.blob).length;
  const on = navigator.onLine, conn = !!S.settings.drive.connected;
  let dot='off', text = on ? 'Online' : 'Offline';
  if(Drive.busy){ dot='wait'; text='Syncing…'; }
  else if(conn && (n || S.settings.dirty)){ dot='wait'; text = n ? `${n} to send` : 'Changes to send'; }
  else if(conn && on){ dot='on'; text='Synced'; }
  else if(!on){ dot='off'; text = n ? `Offline · ${n} waiting` : 'Offline'; }
  pill.innerHTML = `<span class="dot ${dot}"></span>${esc(text)}`;
}
function vSync(){
  const s = S.settings, n = live(S.photos).filter(p=>!p.driveId && p.blob).length, onDrive = live(S.photos).filter(p=>p.driveId).length;
  let h = `<div class="card pad"><div class="row"><span class="grow"><b>Google Drive</b><br><span class="muted">${s.drive.connected ? (Drive.ready()?'Connected':'Connected before · signs in again when you sync') : 'Not connected'}</span></span>${s.drive.connected?`<button class="btn" data-act="drivesync" ${Drive.busy?'disabled':''}>${ICON.drive}${Drive.busy?'Syncing…':'Sync now'}</button>`:''}</div>
    <dl class="kv" style="margin-top:10px"><dt>Waiting on phone</dt><dd>${plural(n,'photo')}${s.dirty?' + list changes':''}</dd><dt>Photos on Drive</dt><dd>${onDrive}</dd><dt>Last sync</dt><dd>${s.lastSync?esc(fmtWhen(s.lastSync)):'Never'}</dd><dt>Drive folder</dt><dd>My Drive › Farm Maintenance</dd></dl>
    <label class="li" style="padding:10px 0 0;min-height:0"><input type="checkbox" id="autoSync" ${s.autoSync?'checked':''} style="width:22px;height:22px"><span>Send automatically when there's signal (while signed in)</span></label>
    ${s.clientId?`<div class="row" style="margin-top:10px">${!s.drive.connected?`<button class="btn hivis" data-act="driveconnect">${ICON.drive}Connect Google Drive</button>`:''}<button class="btn ghost small" data-act="driverestore">Restore from Drive</button>${s.drive.connected?'<button class="btn ghost small" data-act="driveforget">Disconnect</button>':''}</div>`:''}</div>`;
  h += `<details class="more" ${s.clientId?'':'open'}><summary>Google set-up (once)</summary><div class="card pad">
    <p class="fine" style="margin-top:0">Google needs a free “client ID” so this app may save into your Drive. It only gets access to files this app makes.</p>
    <ol class="fine" style="padding-left:18px"><li>On a computer, open <a href="https://console.cloud.google.com/" target="_blank" rel="noopener">console.cloud.google.com</a> and make a project (e.g. “Farm Maintenance”).</li>
    <li>APIs &amp; Services → Library → enable <b>Google Drive API</b>.</li>
    <li>OAuth consent screen (Google Auth Platform): External, app name “Farm Maintenance”, your email. Under Audience add yourself as a test user.</li>
    <li>Clients → Create client → <b>Web application</b>. Under Authorised JavaScript origins add <span class="mono">${esc(location.origin)}</span>.</li>
    <li>Copy the Client ID (ends in <span class="mono">.apps.googleusercontent.com</span>) and paste it here.</li></ol>
    <label class="f"><span>Client ID</span><input id="clientId" class="input mono" value="${esc(s.clientId||'')}" placeholder="1234…apps.googleusercontent.com" autocomplete="off"></label>
    <div class="row" style="margin-top:8px"><button class="btn small" data-act="saveclient">Save</button></div>
    <p class="fine">Sign-in works in Chrome and in the app installed from Chrome (Add to Home screen). Google blocks sign-in inside the Android Studio build, so use Backup files there.</p></div></details>`;
  h += `<div class="sec"><h2>Backup files</h2></div><div class="card pad">
    <p class="fine" style="margin-top:0">Save a copy to the phone (then share it to Drive, WhatsApp or a computer), or load one.</p>
    <div class="row"><button class="btn ghost small" data-act="exportzip">${ICON.box}Backup with photos (.zip)</button><button class="btn ghost small" data-act="exportjson">${ICON.file}List only (.json)</button><button class="btn ghost small" data-act="exportcsv">${ICON.list}Spreadsheet (.csv)</button></div>
    <div class="row" style="margin-top:8px"><button class="btn small" data-act="import">${ICON.file}Load a file…</button></div>
    <p class="fine">Load takes this app's backups and starter list, and Parts Camera zips (photos are matched to parts by list number and parlour). Loading never deletes anything: newer changes win.</p></div>`;
  h += `<div class="sec"><h2>Phone storage</h2></div><div class="card pad"><p class="fine" style="margin-top:0" id="usage">Checking…</p><button class="btn ghost small" data-act="freespace">Free space (photos already on Drive)</button></div>`;
  if(navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e=>{ const u=$('#usage'); if(u) u.textContent=`Using ${fmtKB(e.usage||0)} of about ${fmtKB(e.quota||0)} available to this app.`; });
  return {title:'Sync & backup', eyebrow:'Set-up', html:h, back:'more', tab:'more'};
}

/* ================= start ================= */
async function start(){
  db = await idbOpen();
  if(!db){ $('#main').innerHTML = '<div class="card empty"><b>This browser won’t let the app save.</b>Open it in Chrome (not a private tab).</div>'; return; }
  const [items, logs, photos, settings, cs, ls] = await Promise.all([getAll('items'), getAll('logs'), getAll('photos'), getMeta('settings'), getMeta('cats'), getMeta('locs')]);
  items.forEach(i=>S.items.set(i.id, i)); logs.forEach(l=>S.logs.set(l.id, l)); photos.forEach(p=>S.photos.set(p.id, p));
  if(settings) Object.assign(S.settings, settings); S.settings.drive = S.settings.drive || {};
  S.cats = cs || []; S.locs = ls || [];
  const OLD = '2000-01-01T00:00:00.000Z';
  if(!S.cats.length){ S.cats = DEFAULT_CATS.map((c,i)=>({id:c[0], name:c[1], color:c[2], order:i, updatedAt:OLD})); await put('meta', S.cats, 'cats'); }
  if(!S.locs.length){ S.locs = [['l1','Parlour 1','P1'],['l2','Parlour 2','P2'],['l3','Dairy & milk tanks','Dairy'],['l4','Farm / site','Site']].map((l,i)=>({id:l[0], name:l[1], short:l[2], order:i, updatedAt:OLD})); await put('meta', S.locs, 'locs'); }
  let mig = false;
  for(const l of S.locs){ if(l.pointSets) continue;
    const isDefault = !l.points || (l.points.count===16 && (l.points.rows||[]).join()==='Left,Right');
    if(PARLOUR_LAYOUTS[l.id] && isDefault) l.pointSets = JSON.parse(JSON.stringify(PARLOUR_LAYOUTS[l.id]));
    else if(l.points && l.points.count) l.pointSets = [{id:'cl', name:'Clusters', rows:l.points.rows, count:l.points.count}];
    else l.pointSets = [];
    delete l.points; mig = true; }
  for(const id of ['l1','l2']){ const l=LOC(id); if(l && l.pointSets && !S.settings.tanksAdded && !l.pointSets.some(x=>x.id==='tank')){ l.pointSets.push(JSON.parse(JSON.stringify(PARLOUR_LAYOUTS[id].find(x=>x.id==='tank')))); mig = true; } }
  if(!S.settings.tanksAdded){ S.settings.tanksAdded = true; await saveSettings(); }
  if(mig) await put('meta', S.locs, 'locs');
  needRebuild = true; render();
  if('serviceWorker' in navigator && (location.protocol==='https:' || location.hostname==='localhost')){
    navigator.serviceWorker.register('sw.js').then(reg=>{ reg.addEventListener('updatefound', ()=>{ const w=reg.installing; w && w.addEventListener('statechange', ()=>{ if(w.state==='installed' && navigator.serviceWorker.controller){ S.settings.updateReady=true; render(); } }); }); }).catch(()=>{});
  }
  S.settings.updateReady = false;
  // refresh due states at midnight / when the app comes back to the front
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden){ D.dueCache=null; render(); if(S.settings.autoSync && Drive.ready()) Drive.sync(false); } });
}
const DEFAULT_CATS = [
  ['cl','Milking cluster','#1B5A87'],['vac','Vacuum system','#6A4C93'],['pul','Pulsation','#0F7C80'],['mt','Milk transfer','#25639E'],
  ['cip','Cleaning (CIP) & hot water','#2B784B'],['cool','Milk cooling','#3D6B1F'],['el','Electrical & control','#8E5C08'],
  ['inf','Parlour infrastructure','#4E5E6A'],['feed','Feeding','#C2571A'],['id','Cow ID & drafting','#A33A72'],['air','Compressed air','#7A5C3A'],
  ['water','Water & boreholes','#25639E'],['pow','Power & generator','#B4352B'],['it','IT, network & PCs','#0F7C80'],['bld','Buildings & yard','#4E5E6A'],
];
start();
