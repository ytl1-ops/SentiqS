#!/usr/bin/env node
// Banc du choix du profil (19/12/2026, outil de chantier, retiré à la mise en
// ligne). Captures de la fenêtre « Comment utilisez-vous SentiqS ? » sur
// téléphone (390 px) et ordinateur (1440 px), et contrôle que le choix règle
// la vue du Flux.   node scripts/banc-profils.js <dossier web> <dossier sortie> [port]
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const RACINE=path.resolve(process.argv[2]);const OUT=path.resolve(process.argv[3]);const PORT=+(process.argv[4]||8841);
fs.mkdirSync(OUT,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/json','.woff2':'font/woff2'};
const srv=http.createServer((req,res)=>{const f=path.join(RACINE,decodeURIComponent(req.url.split('?')[0]));
 if(!f.startsWith(RACINE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>srv.listen(PORT,r));const base='http://localhost:'+PORT;
 const nav=await chromium.launch({args:['--no-sandbox']});
 const res={};
 for(const [nom,vp,mob] of [['telephone',{width:390,height:844},true],['ordinateur',{width:1440,height:900},false]]){
  const ctx=await nav.newContext({viewport:vp,deviceScaleFactor:2,isMobile:mob,hasTouch:mob});
  await ctx.addInitScript(()=>{try{sessionStorage.setItem('sentinel_intro_vue','1');}catch(_){}});
  const page=await ctx.newPage();const err=[];page.on('pageerror',e=>err.push(String(e)));
  await page.route(u=>!u.href.startsWith(base),r=>r.abort());
  await page.goto(base+'/SentiqS_Web.html',{waitUntil:'load'});await page.waitForTimeout(1500);
  const existe=await page.evaluate(()=>typeof ouvrirChoixProfil==='function');
  if(!existe){res[nom]={fenetre:false,erreurs:err.slice(0,5)};await ctx.close();continue;}
  await page.evaluate(()=>{const ov=document.getElementById('authOverlay');if(ov)ov.classList.add('hidden');
   _MEM_SESSION={email:'essai@sentiqs.invalid',name:'Essai',role:'user'};_MEM_USERS=[{email:'essai@sentiqs.invalid',name:'Essai',role:'user',plan:'pro'}];
   document.querySelectorAll('#toastContainer > *').forEach(e=>e.remove());ouvrirChoixProfil();});
  await page.waitForTimeout(500);
  await page.screenshot({path:path.join(OUT,nom+'-1-choix.png')});
  const r={fenetre:!!(await page.$('#profilUsageOverlay')),cartes:await page.$$eval('#profilUsageOverlay .pu-carte',x=>x.length)};
  await page.click('#profilUsageOverlay .pu-btn[data-profil=finance]');await page.waitForTimeout(600);
  r.apresChoix={fermee:!(await page.$('#profilUsageOverlay')),vueFlux:await page.evaluate(()=>(document.getElementById('profilSel')||{}).value),
   profil:await page.evaluate(()=>profilUsageActuel()),compte:await page.evaluate(()=>_MEM_USERS[0].profilUsage)};
  await page.screenshot({path:path.join(OUT,nom+'-2-confirmation.png')});
  await page.evaluate(()=>{document.querySelectorAll('#toastContainer > *').forEach(e=>e.remove());ouvrirChoixProfil();});await page.waitForTimeout(400);
  await page.screenshot({path:path.join(OUT,nom+'-3-profil-actuel.png')});
  r.marqueActuel=await page.$eval('#profilUsageOverlay .pu-on .pu-nom',e=>e.textContent).catch(()=>null);
  await page.keyboard.press('Escape');await page.waitForTimeout(200);r.echapFerme=!(await page.$('#profilUsageOverlay'));
  // Mon abonnement : la ligne Profil et son bouton.
  await page.evaluate(()=>{let el=document.getElementById('monAbonnementBody');if(el)renderMonAbonnement();});
  r.monAbonnement=await page.evaluate(()=>{const el=document.getElementById('monAbonnementBody');return el?el.innerText.replace(/\s+/g,' ').slice(0,300):null;});
  r.erreurs=err.slice(0,5);res[nom]=r;await ctx.close();}
 fs.writeFileSync(path.join(OUT,'resultats.json'),JSON.stringify(res,null,1));console.log(RACINE,JSON.stringify(res));
 await nav.close();srv.close();})();
