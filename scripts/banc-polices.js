#!/usr/bin/env node
// Banc des polices (19/12/2026), repris du banc du design : en plus des
// captures, il compte pour chaque module les polices et les tailles de texte
// réellement calculées par le navigateur. Outil de chantier, retiré à la
// mise en ligne.
// Banc du design (19/12/2026) : fluidité et première impression, mesurées
// dans Chromium sur les faits publiés de décembre (web/rapports/mensuel).
// Téléphone 390 px (processeur ralenti ×4) et bureau 1440 px : temps de
// chargement, temps d'affichage de chaque module, éléments qui débordent,
// hauteur des barres fixes, captures. Réseau extérieur refusé : rien n'est
// collecté ni publié.
//   node scripts/banc-design.js <dossier web> <dossier de sortie> [port]
// Audit fluidité + captures. usage: node audit.js <racine web> <dossier sortie> [port]
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const RACINE=path.resolve(process.argv[2]);const OUT=path.resolve(process.argv[3]);const PORT=+(process.argv[4]||8811);
fs.mkdirSync(OUT,{recursive:true});
const HTML=fs.readFileSync(RACINE+'/SentiqS_Web.html','utf8');
const TOKEN=HTML.match(/const COLLECTOR_TOKEN = '([^']+)'/)[1];
const ARTS=(function(racine){

  const d=JSON.parse(fs.readFileSync(racine+'/rapports/mensuel/faits-2026-12.json','utf8'));
  const out=[];let max=0;
  for(const [cy,l] of Object.entries(d.pays)) for(const f of l){max=Math.max(max,f.publieMs||0);}
  const decal=Date.now()-3600e3-max;
  const lv={crit:'critical',crit2:'critical',haut:'high',elev:'high',mod:'medium',norm:'low'};
  let i=0;
  for(const [cy,l] of Object.entries(d.pays)) for(const f of l){
    out.push({id:'t'+(i++),title:f.titre,analysis:f.resume||'',url:f.url,_srcNom:f.source,cy,cat:f.cat,_niv:f.niveau,pubDate:(f.publieMs||0)+decal,verified:f.cotation==='confirme',fromRSS:true,recos:[],crosses:[f.source]});
  }
  return out;
})(RACINE);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/json'};
const zlib=require('zlib');
const srv=http.createServer((req,res)=>{const f=path.join(RACINE,decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(RACINE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 const buf=fs.readFileSync(f);const gz=zlib.gzipSync(buf);res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream','content-encoding':'gzip'});res.end(gz);});
const FIGER=()=>{window.figerCache=(arts)=>{try{doCollect=async()=>{};}catch(_){}try{_appliquerArticlesPartages=()=>{};}catch(_){}try{preTraduireRapport=async()=>{};}catch(_){}
 const m={};(SRCS||[]).forEach(s=>{m[s.n]=s.id});ALL=arts.map(a=>Object.assign({},a,{primary:m[a._srcNom]||(SRCS[0]&&SRCS[0].id),srcs:[m[a._srcNom]||SRCS[0].id],level:a._niv,time:fmtAge(a.pubDate)}));};};
const MODULES=(process.env.VUES||'dashboard,flux,alertes,analyse,agenda,rapports,geopolitique,recherche').split(',');
(async()=>{await new Promise(r=>srv.listen(PORT,r));const base='http://localhost:'+PORT;
 const nav=await chromium.launch({args:['--no-sandbox']});
 const rapport={};
 for(const vp of [{n:'mobile',w:390,h:844,m:true},{n:'bureau',w:1440,h:900,m:false}]){
  const ctx=await nav.newContext({viewport:{width:vp.w,height:vp.h},deviceScaleFactor:vp.m?2:1,isMobile:vp.m,hasTouch:vp.m});
  // 1) Premier contact : visiteur sans compte, intro comprise
  {const page=await ctx.newPage();const err=[];page.on('pageerror',e=>err.push(e.message));
   await page.route('**',r=>{const u=r.request().url();if(u.startsWith(base)||['font','stylesheet'].includes(r.request().resourceType()))return r.continue();return r.abort();});
   const t0=Date.now();await page.goto(base+'/SentiqS_Web.html',{waitUntil:'load'});const tLoad=Date.now()-t0;
   const shots=[];for(const ms of [300,1500,3500,7000]){await page.waitForTimeout(ms-(shots.length?[300,1500,3500,7000][shots.length-1]:0));const p=path.join(OUT,vp.n+'-0-visiteur-'+ms+'.jpg');await page.screenshot({path:p,type:'jpeg',quality:80});shots.push(p);}
   await page.waitForTimeout(8000);const perf=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const pt=performance.getEntriesByType('paint').map(x=>x.name+':'+Math.round(x.startTime));return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),paint:pt,res:performance.getEntriesByType('resource').length,lourds:performance.getEntriesByType('resource').filter(r=>r.transferSize>40000).sort((a,b)=>b.transferSize-a.transferSize).slice(0,10).map(r=>r.name.replace(location.origin,'')+' '+Math.round(r.transferSize/1024)+' Ko'),bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+(r.transferSize||0),0)+n.transferSize};});
   rapport[vp.n+'-visiteur']={tLoad,perf,err:err.slice(0,3)};await page.close();}
  // 2) Appli avec données
  const page=await ctx.newPage();const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.route('**',r=>{const u=r.request().url();if(u.startsWith(base)||['font','stylesheet'].includes(r.request().resourceType()))return r.continue();return r.abort();});
  await page.addInitScript(()=>{try{sessionStorage.setItem('sentinel_intro_vue','1');localStorage.setItem('sentinel_lang','fr');localStorage.setItem('sentinel_aff_images','non');}catch(_){}});
  await page.addInitScript(FIGER);
  const cdp=vp.m?await ctx.newCDPSession(page):null;if(cdp)await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.goto(base+'/SentiqS_Web.html#collecteur-'+TOKEN,{waitUntil:'domcontentloaded'});await page.waitForTimeout(3000);
  await page.addStyleTag({content:'.proxy-bar,.cbar,#collecteBar{display:none!important}'});
  const vues={};
  for(const v of MODULES){
   const t=await page.evaluate(async({v,arts})=>{figerCache(arts);const t0=performance.now();switchView(v,document.querySelector('.ntab[data-view="'+v+'"]'));try{renderFeed();updStats();if(typeof recalcAlertes==='function')recalcAlertes();if(v==='analyse'&&typeof updSynthese==='function')updSynthese();}catch(e){}
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.scrollTo(0,0);return Math.round(performance.now()-t0);},{v,arts:ARTS});
   await page.waitForTimeout(1200);
   const mes=await page.evaluate(()=>{const W=document.documentElement.clientWidth;let deb=0;document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>W+1&&getComputedStyle(e).position!=='fixed')deb++;});
     const hd=[...document.querySelectorAll('header,.topbar,#topbar,.flash,.ntabs,.nav-tabs')].map(e=>e.className+':'+Math.round(e.getBoundingClientRect().height));
     const main=document.querySelector('.view.active,.vw.active,[data-vue].active');const rayon=sel=>{const e=document.querySelector(sel);return e?getComputedStyle(e).borderTopRightRadius+' '+getComputedStyle(e).backgroundImage.slice(0,30):null;};const polices={},tailles={};let nTxt=0;const tw=document.createTreeWalker(document.querySelector('.view.active,.vw.active,[data-vue].active')||document.body,NodeFilter.SHOW_TEXT);let nd;while((nd=tw.nextNode())){if(!nd.nodeValue.trim())continue;const el=nd.parentElement;if(!el||!el.getClientRects().length)continue;const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none')continue;nTxt++;const f=cs.fontFamily.split(',')[0].replace(/["']/g,'').trim();polices[f]=(polices[f]||0)+1;const t=Math.round(parseFloat(cs.fontSize)*2)/2+'px';tailles[t]=(tailles[t]||0)+1;}
     return {nTxt,polices,tailles,deb,hautPage:document.documentElement.scrollHeight,hd,rayonArt:rayon('#v-flux .art'),rayonUne:rayon('.une-carte'),fondBody:getComputedStyle(document.body).backgroundImage.slice(0,30)};});
   vues[v]={ms:t,...mes};
   await page.screenshot({path:path.join(OUT,vp.n+'-'+v+'.jpg'),type:'jpeg',quality:80});
   // Page entière bornée à 6 000 px : le JPEG ne dépasse pas 65 535 px et
   // le Flux complet est bien plus long.
   if(process.env.PLEIN){try{const H=Math.min(mes.hautPage,6000);await page.setViewportSize({width:vp.w,height:H});await page.screenshot({path:path.join(OUT,vp.n+'-'+v+'-plein.jpg'),type:'jpeg',quality:60});}catch(e){console.log('capture pleine '+v+' : '+e.message.split('\n')[0]);}await page.setViewportSize({width:vp.w,height:vp.h});}
  }
  rapport[vp.n]={vues,err:err.slice(0,5)};await ctx.close();
 }
 fs.writeFileSync(OUT+'/rapport.json',JSON.stringify(rapport,null,1));console.log(JSON.stringify(rapport,null,1));
 await nav.close();srv.close();})();
