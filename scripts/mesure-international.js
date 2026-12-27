// Libellés « International » : la page de l'essai, sur une liste d'articles.
const fs=require('fs'),vm=require('vm'),path=require('path');
const R=process.argv[3]||path.join(__dirname,'..'); const noyau=require(path.resolve(R,'web/js/noyau.js'));
const H=fs.readFileSync(R+'/web/SentiqS_Web.html','utf8');
const tr=(a,b)=>{const i=H.indexOf(a),j=H.indexOf(b,i); if(i<0||j<0) throw new Error(a); return H.slice(i,j);};
const c={console,Date,LANG:'fr'}; Object.assign(c,noyau); vm.createContext(c);
vm.runInContext(tr('const PAYS_DETECT','function classify'),c);
vm.runInContext(tr('const VILLES_COMMUNES','\n};')+'\n};',c);
const SRCS=vm.runInNewContext(tr('const SRCS=[','\n];').replace('const SRCS=','(')+'\n])');
vm.runInContext(tr('const PAYS_INFO','\n};').replace('const PAYS_INFO','var PAYS_INFO')+'\n};',c);
vm.runInContext(tr('let _afriqueMotsRe','function concerneAfrique'),c);
vm.runInContext(tr('function lieuInternational','// En-tête d\'un groupe'),c);
const det=vm.runInContext('_detecterPaysCoeur',c), lieu=vm.runInContext('lieuInternational',c);
const liste=JSON.parse(fs.readFileSync(process.argv[2],'utf8')); const L=liste.articles||liste;
const par=new Map(SRCS.map(s=>[s.id,s])), parN=new Map(SRCS.map(s=>[s.n,s]));
let n=0; const cpt={}, flous=[], ex=[];
for(const a of L){ const src=par.get(a.primary)||parN.get(a.source); const titre=a.title||a.titre; const desc=a.analysis||a.resume||'';
  const cy=src?det(titre,desc,src.cy).cy:(a.cy||'INT'); if(cy!=='INT'&&vm.runInContext('PAYS_INFO',c)[cy]) continue; n++;
  const l=lieu({title:titre,analysis:desc,tr:a.tr}).fr; const k=/non précisé/.test(l)?'non précisé':l==='Afrique'?'Afrique':/^(Europe|Asie|Moyen-Orient|Amérique latine|Union européenne|Caraïbes|Océanie)$/.test(l)?'région':'pays';
  cpt[k]=(cpt[k]||0)+1; if(k==='non précisé'||k==='Afrique') flous.push(k+' | '+(a.primary||a.source)+' | '+titre.slice(0,100)); else ex.push(l+' | '+titre.slice(0,90)); }
console.log('articles',L.length,'international',n,JSON.stringify(cpt));
flous.filter(f=>/^non/.test(f)).slice(0,+process.env.MAX||60).forEach(x=>console.log(x));
console.log('--- exemples Afrique'); flous.filter(f=>/^Afr/.test(f)).slice(0,8).forEach(x=>console.log(x));
console.log('--- exemples pays'); for(let i=0;i<ex.length;i+=Math.max(1,Math.floor(ex.length/25))) console.log(ex[i]);
