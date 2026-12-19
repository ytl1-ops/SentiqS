#!/usr/bin/env node
// Banc du geste « glisser pour fermer » (19/12/2026, outil de chantier, retiré
// à la mise en ligne). Téléphone 390 px, vrais événements tactiles (CDP).
//   node scripts/banc-glisser.js <dossier web> <dossier sortie> [port]
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const RACINE=path.resolve(process.argv[2]);const OUT=path.resolve(process.argv[3]);const PORT=+(process.argv[4]||8831);
fs.mkdirSync(OUT,{recursive:true});
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/json'};
const srv=http.createServer((req,res)=>{const f=path.join(RACINE,decodeURIComponent(req.url.split('?')[0]));
 if(!f.startsWith(RACINE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f));});
(async()=>{await new Promise(r=>srv.listen(PORT,r));const base='http://localhost:'+PORT;
 const nav=await chromium.launch({args:['--no-sandbox']});
 const ctx=await nav.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await ctx.addInitScript(()=>{try{sessionStorage.setItem('sentinel_intro_vue','1');localStorage.removeItem('sentinel_toast_suppress_until');}catch(_){}});
 const page=await ctx.newPage();const err=[];page.on('pageerror',e=>err.push(String(e)));
 await page.route(u=>!u.href.startsWith(base),r=>r.abort());
 await page.goto(base+'/SentiqS_Web.html',{waitUntil:'load'});await page.waitForTimeout(1500);
 await page.evaluate(()=>{window.__vues=[];const o=window.switchView;window.switchView=function(){window.__vues.push(arguments[0]);};document.querySelectorAll('#toastContainer > *').forEach(e=>e.remove());});
 const cdp=await ctx.newCDPSession(page);
 async function carte(){await page.evaluate(()=>{document.querySelectorAll('#toastContainer > *').forEach(e=>e.remove());toastShowing=false;renderToast({type:'infos',infos:[{cy:'ML'},{cy:'BF'},{cy:'NE'}]});});
  await page.waitForTimeout(700);return page.evaluate(()=>{const c=document.querySelector('#toastContainer .alerte-pop');if(!c)return null;const r=c.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,id:c.id};});}
 async function glisser(p,dx,dy,photo){const pas=8;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
  for(let i=1;i<=pas;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+dx*i/pas,y:p.y+dy*i/pas}]});await page.waitForTimeout(16);
   if(photo&&i===Math.round(pas*0.6))await page.screenshot({path:path.join(OUT,photo)});}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(700);}
 const present=(id)=>page.evaluate(i=>!!document.getElementById(i),id);
 const vues=()=>page.evaluate(()=>window.__vues.length);
 const res={};
 let c=await carte();res.carteAffichee=!!c;
 if(c){await page.screenshot({path:path.join(OUT,'1-alerte.png')});
  await glisser(c,-160,0,'2-glisse-gauche.png');res.gauche={fermee:!(await present(c.id)),ouverte:await vues()};
  c=await carte();await glisser(c,0,-90,'3-glisse-haut.png');res.haut={fermee:!(await present(c.id)),ouverte:await vues()};
  c=await carte();await glisser(c,-30,0);res.court={reste:await present(c.id)};
  c=await carte();await glisser(c,150,0);res.droite={reste:await present(c.id)};
  c=await carte();await glisser(c,0,120);res.bas={reste:await present(c.id)};
  c=await carte();await page.touchscreen.tap(c.x,c.y);await page.waitForTimeout(700);res.toucher={fermee:!(await present(c.id)),ouverte:await vues()};
  res.pause30min=await page.evaluate(()=>localStorage.getItem('sentinel_toast_suppress_until'));
  await page.evaluate(()=>{document.querySelectorAll('#toastContainer > *').forEach(e=>e.remove());_toastRapide('Lien copié');});await page.waitForTimeout(400);
  const b=await page.evaluate(()=>{const e=document.querySelector('#toastContainer .ap-court');const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  await glisser(b,-160,0);res.breve={fermee:await page.evaluate(()=>!document.querySelector('#toastContainer .ap-court'))};}
 res.erreurs=err.slice(0,5);
 fs.writeFileSync(path.join(OUT,'resultats.json'),JSON.stringify(res,null,1));console.log(RACINE,JSON.stringify(res));
 await nav.close();srv.close();})();
