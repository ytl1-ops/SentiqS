#!/usr/bin/env node
// Banc du chargement sur téléphone (19/12/2026, outil de chantier, retiré à la
// mise en ligne). Téléphone 390 px, processeur ralenti ×4, réseau « 4G lente »
// (150 ms aller-retour, 1,6 Mbit/s). Mesure, pour une première ouverture puis
// pour une seconde ouverture le même jour (nouvel onglet, comme le raccourci de
// l'écran d'accueil) : le temps jusqu'au champ de connexion utilisable (animation
// d'ouverture comprise), le premier affichage et le poids transféré.
//   node scripts/banc-chargement.js <dossier web> <fichier json> [port]
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const {chromium}=require('playwright');
const RACINE=path.resolve(process.argv[2]);const SORTIE=path.resolve(process.argv[3]);const PORT=+(process.argv[4]||8821);
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webm':'video/webm','.mp4':'video/mp4','.webmanifest':'application/json'};
const srv=http.createServer((req,res)=>{const f=path.join(RACINE,decodeURIComponent(req.url.split('?')[0]));
 if(!f.startsWith(RACINE)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end();}
 const ext=path.extname(f);const buf=fs.readFileSync(f);
 if(/\.(webm|mp4|png|jpg)$/.test(ext)){res.writeHead(200,{'content-type':TYPES[ext],'content-length':buf.length,'cache-control':'public, max-age=604800'});return res.end(buf);}
 res.writeHead(200,{'content-type':TYPES[ext]||'application/octet-stream','content-encoding':'gzip','cache-control':'no-cache'});res.end(zlib.gzipSync(buf));});
async function ouvrir(ctx,base){
 const page=await ctx.newPage();const cdp=await ctx.newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:750e3/8});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 let octets=0;cdp.on('Network.loadingFinished',e=>{octets+=e.encodedDataLength||0;});
 // Le réseau extérieur (Firebase, polices, CDN) est coupé : on mesure la page.
 await page.route(u=>!u.href.startsWith(base),r=>r.abort());
 const t0=Date.now();await page.goto(base+'/SentiqS_Web.html',{waitUntil:'commit'});
 let pret=null;
 try{await page.waitForFunction(()=>{const ov=document.getElementById('introVideoOverlay');const intro=!ov||ov.classList.contains('hidden');
   const e=document.getElementById('loginEmail');if(!intro||!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0;},null,{timeout:40000,polling:100});pret=Date.now()-t0;}catch(_){pret='> 40 s';}
 const intro=await page.evaluate(()=>{const v=document.getElementById('introVideoEl');return v?{joue:v.currentTime>0||v.played.length>0}:null;});
 const fcp=await page.evaluate(()=>{const p=performance.getEntriesByName('first-contentful-paint')[0];return p?Math.round(p.startTime):null;});
 await page.waitForTimeout(500);
 const r={pretMs:pret,premierAffichageMs:fcp,animationJouee:!!(intro&&intro.joue),koTransferes:Math.round(octets/1024)};
 await page.close();return r;}
(async()=>{await new Promise(r=>srv.listen(PORT,r));const base='http://localhost:'+PORT;
 const nav=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const ctx=await nav.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const res={premiere:await ouvrir(ctx,base),secondeMemeJour:await ouvrir(ctx,base)};
 fs.mkdirSync(path.dirname(SORTIE),{recursive:true});fs.writeFileSync(SORTIE,JSON.stringify(res,null,1));
 console.log(RACINE,JSON.stringify(res));await nav.close();srv.close();})();
