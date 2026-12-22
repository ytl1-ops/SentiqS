#!/usr/bin/env node
// Banc de l'allègement (22/12/2026, temporaire, retiré à la mise en ligne), repris du banc mobile. Repris du banc du design (19/12/2026) : fluidité et première impression, mesurées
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

const MODULES=(process.env.VUES||'dashboard,alertes,flux,analyse,agenda,rapports,params').split(',');
const MESURE=()=>{const W=document.documentElement.clientWidth,H=innerHeight;let deb=0,petits=[],minus=0;
  document.querySelectorAll('body *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;
   if(r.right>W+1&&cs.position!=='fixed'&&!e.closest('.nav,.flashinfo-piste,[style*="overflow-x"],.vm-chips,.ff-chips'))deb++;
   if(r.bottom>0&&r.top<H&&e.matches('button,a,[role=button],[role=tab],select,input,.ntab,[onclick]')&&!e.closest('[aria-hidden=true]')&&(r.height<40||r.width<40))petits.push((e.id||e.className||e.tagName).toString().slice(0,30)+' '+Math.round(r.width)+'x'+Math.round(r.height));
   if(r.bottom>0&&r.top<H&&e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim())&&parseFloat(cs.fontSize)<12)minus++;});
  const fixes=[...document.querySelectorAll('body *')].filter(e=>{const p=getComputedStyle(e).position;return (p==='fixed'||p==='sticky')&&e.getBoundingClientRect().height>0&&getComputedStyle(e).display!=='none'}).map(e=>{const r=e.getBoundingClientRect();return (e.id||e.className).toString().slice(0,25)+' y'+Math.round(r.top)+' h'+Math.round(r.height)});
  const vue=document.querySelector('.view.on');let premier=null;if(vue){const c=[...vue.querySelectorAll('h1,h2,h3,.art,.dash-resume,.kpi-tile,.al-carte,.ag-ev,.rp-carte')].find(e=>e.getBoundingClientRect().height>0);if(c)premier=Math.round(c.getBoundingClientRect().top+scrollY);}
  return {largeur:W,debordements:deb,petitesCibles:petits.length,exemplesPetites:petits.slice(0,8),textesSous12px:minus,barresFixes:fixes,hautDuContenu:premier,classesHtml:document.documentElement.className.slice(0,120)};};
(async()=>{await new Promise(r=>srv.listen(PORT,r));const base='http://localhost:'+PORT;
 const nav=await chromium.launch({args:['--no-sandbox']});
 const rapport={};
 const scenarios=[{n:'tel',w:412,h:915,mode:'auto',vues:['dashboard','alertes','flux','recherche','agenda','rapports','analyse']},{n:'pc',w:1440,h:900,mode:'web',pc:true,vues:['dashboard','alertes','rapports','analyse']}];
 for(const sc of scenarios){
  const ctx=await nav.newContext(sc.pc?{viewport:{width:sc.w,height:sc.h},deviceScaleFactor:1}:{viewport:{width:sc.w,height:sc.h},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});
  const page=await ctx.newPage();const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.route('**',r=>{const u=r.request().url();if(u.startsWith(base)||['font','stylesheet'].includes(r.request().resourceType()))return r.continue();return r.abort();});
  await page.addInitScript((mode)=>{try{sessionStorage.setItem('sentinel_intro_vue','1');localStorage.setItem('sentinel_intro_jour',new Date().toISOString().slice(0,10));localStorage.setItem('sentinel_lang','fr');localStorage.setItem('sentinel_aff_images','non');localStorage.setItem('sentinel_display_mode',mode);localStorage.setItem('sentiqs_theme','dark');localStorage.setItem('sentinel_theme','dark');}catch(_){}},sc.mode);
  await page.addInitScript(FIGER);
  const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.goto(base+'/SentiqS_Web.html#collecteur-'+TOKEN,{waitUntil:'domcontentloaded'});await page.waitForTimeout(3500);
  const vues={};
  for(const v of sc.vues){
   await page.evaluate(async({v,arts})=>{figerCache(arts);try{if(typeof fermerModulePleinEcran==='function')fermerModulePleinEcran();}catch(_){}const tab=document.querySelector('.ntab[data-view="'+v+'"]');switchView(v,tab);try{renderFeed();updStats();if(typeof recalcAlertes==='function')recalcAlertes();if(v==='analyse'&&typeof updSynthese==='function')updSynthese();}catch(e){}
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));window.scrollTo(0,0);},{v,arts:ARTS});
   await page.waitForTimeout(1500);
   vues[v]=await page.evaluate(MESURE);
   await page.screenshot({path:path.join(OUT,sc.n+'-'+v+'.jpg'),type:'jpeg',quality:82});
   if(sc.n==='tel'){await page.evaluate(()=>window.scrollTo(0,700));await page.waitForTimeout(500);await page.screenshot({path:path.join(OUT,sc.n+'-'+v+'-defile.jpg'),type:'jpeg',quality:82});await page.evaluate(()=>window.scrollTo(0,0));}
  }
  // Parcours au doigt : la barre du bas si elle existe, sinon l'onglet du haut.
  if(sc.n==='tel'){try{
    const sel=await page.evaluate(()=>document.querySelector('.barre-bas [data-vue="flux"]')?'.barre-bas [data-vue="flux"]':'.ntab[data-view="flux"]');
    await page.tap(sel);await page.waitForTimeout(1500);
    vues['doigt-flux']=await page.evaluate(MESURE);
    vues['doigt-flux'].pleinEcran=await page.evaluate(()=>document.body.classList.contains('plein-ecran-module'));
    await page.screenshot({path:path.join(OUT,sc.n+'-doigt-flux.jpg'),type:'jpeg',quality:82});
    const plus=await page.$('.barre-bas [data-vue="plus"]');if(plus){await plus.tap();await page.waitForTimeout(800);await page.screenshot({path:path.join(OUT,sc.n+'-doigt-plus.jpg'),type:'jpeg',quality:82});}
  }catch(e){vues['doigt-erreur']=e.message.split('\n')[0];}}
  rapport[sc.n]={vues,err:err.slice(0,5)};await ctx.close();
 }
 fs.writeFileSync(OUT+'/rapport.json',JSON.stringify(rapport,null,1));console.log(JSON.stringify(rapport,null,1));
 await nav.close();srv.close();})();
