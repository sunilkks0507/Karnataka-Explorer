/* Relevance filter for data/photos.js: keeps only photos whose file name names the place,
   drops street/station/shop shots and near-duplicate bursts. Run after scripts/add-photos.js.
   Usage: node scripts/filter-photos.js */
global.window=global;const fs=require("fs");process.chdir(require("path").join(__dirname,".."));
eval(fs.readFileSync('js/ka.js','utf8'));
for(const f of fs.readdirSync('data/districts'))eval(fs.readFileSync('data/districts/'+f,'utf8'));
eval(fs.readFileSync('data/photos.js','utf8'));
const GEN=new Set('temple temples lake fort park hill hills falls karnataka museum gallery national sanctuary wildlife reserve forest beach river group monuments complex the and with from near swamy swami sri shri town city district dam reservoir cave caves garden gardens palace market street road view mahal basadi betta durga gudi church math mutt island viewpoint point camp trek station memorial historic world happy stone underground tiger bird water system white rafting gold fields coffee academy research silk cocoon main conservation grasslands utsav toys heritage'.split(' '));
const CITY=new Set('bengaluru bangalore mysuru mysore hampi'.split(' '));
const SYN={mysuru:'mysore',bengaluru:'bangalore',vijayapura:'bijapur',belagavi:'belgaum',kalaburagi:'gulbarga',ballari:'bellary',shivamogga:'shimoga',tumakuru:'tumkur',hubballi:'hubli',chikkamagaluru:'chikmagalur',madikeri:'mercara'};
const KEEPALL=new Set(['bannerghatta-biological-park','bannerghatta-national-park','turuvekere-temples','kamalapura-archaeological-museum','hampi-utsav']);
const EXTRA={'savadatti-fort':['saundatti'],'someshwara-temple-kolar':['somnatheshwar','someshvara temple in kolar'],'hampi-bazaar':['hampi bazaar','virupaksha'],'mysuru-palace':['mysore palace','mysuru palace'],'bannerghatta-biological-park':['bannerghatta'],'bannerghatta-national-park':['bannerghatta'],'st-marys-basilica-shivajinagar':['basilica'],'magadi-bird-sanctuary':['magadi'],'unkal-lake':['unkal'],'vijayapura-fort':['bijapur fort','vijayapura fort','fort'],'matanga-hill-hampi':['matanga'],'vittala-temple-hampi':['vittala','vitthala','chariot'],'siddaganga-mutt':['siddaganga'],'mysuru-rail-museum':['rail museum','railway museum'],'kolaramma-temple-kolar':['kolaramma'],'elephant-stables-hampi':['elephant stable'],'queens-bath-hampi':['queen'],'happy-man-park-mysuru':['happy man'],'melody-world-wax-museum-mysuru':['wax'],'ron-historic-temples':['ron '],'church-street-bengaluru':['church street'],'kr-market-bengaluru':['kr market','k r market','city market']};
const norm=s=>' '+s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,' ')+' ';
const squash=s=>s.replace(/h/g,'').replace(/(.)\1+/g,'$1');
const fname=x=>{let u=decodeURIComponent(x.src||'').split('?')[0].split('/');let f=u.pop();if(/^\d+px-/.test(f))f=u.pop();return f;};
const WEAKW=new Set('krishna radha shiva rama lakshmi narasimha durga hanuman anjaneya ganesha ganapathi vishnu parvati jain hare'.split(' '));
const BAN=['station','bus stand','road','circle','shop','co operative','underpass','stadium','railway','metro','school','sedan','volkswagen','highrise','post office','hotel','express','intersection','advertisement','protest','consumer','aquarium','guest house','solar','bottle','college','campus','institute','government'];
const DROPPLACE=new Set(['tipu-sultan-gumbaz-srirangapatna','gulbarga-fort','manipal-lake','bhatkal-jain-basadis-and-old-town','dandeli-white-water-rafting','kolar-gold-fields-kgf','mulbagal-anjaneya-sripadaraja-mutt']);
const tokCount={};for(const d of KA.all()){const seen=new Set();for(const p of d.places)for(const t of new Set(norm(p.name).trim().split(' ')))tokCount[d.id+':'+t]=(tokCount[d.id+':'+t]||0)+1;}
const out={},log=[],keptLog=[];let kept=0,drop=0,zero=0;
for(const d of KA.all())for(const p of d.places){const arr=PHOTOS[p.id];if(!arr||DROPPLACE.has(p.id))continue;const list=Array.isArray(arr)?arr:[arr];
 let raw=norm(p.name).trim().split(' ').filter(t=>t.length>=4);
 let toks=raw.filter(t=>!GEN.has(t)&&!CITY.has(t));
 if(!toks.length)toks=[norm(p.name).trim()];   // e.g. "Bangalore Palace" -> full phrase
 const dn=norm((d.name||'')+' '+(d.hq||'')+' '+d.id);
 const weak=t=>WEAKW.has(t)||(tokCount[d.id+':'+t]||0)>=2||dn.includes(' '+t+' ');
 const base=norm(p.name.replace(/\(.*?\)/g,'')).trim().split(' ').filter(t=>t.length>=4&&!GEN.has(t)&&!CITY.has(t));
 const weak2=t=>weak(t)&&!(base.length&&base.every(b=>weak(b))&&base.includes(t));
 let strong=toks.filter(t=>!weak2(t));if(strong.length&&!EXTRA[p.id])toks=strong;
 toks=toks.concat(toks.map(t=>SYN[t]).filter(Boolean)).concat(EXTRA[p.id]||[]);
 const pn=norm(p.name);
 const seenStem={};
 const scored=list.map((x,i)=>{const fn=norm(fname(x));const sq=squash(fn);
   const m=toks.filter(t=>{const k=' '+t.slice(0,Math.min(t.length,7));return fn.includes(t.length>7?t.slice(0,7):t)||sq.includes(squash(t.length>7?t.slice(0,7):t));}).length;
   const banned=BAN.some(b=>fn.includes(' '+b)&&!pn.includes(' '+b));const stem=fn.replace(/\d+/g,'').replace(/\s+/g,' ');return {x,i,m,stem,fn,bn:banned};});
 const keep=[];for(const s of scored.filter(s=>(s.m>0||KEEPALL.has(p.id))&&!s.bn).sort((a,b)=>b.m-a.m||a.i-b.i)){if((seenStem[s.stem]=(seenStem[s.stem]||0)+1)>2)continue;keep.push(s.x);}
 kept+=keep.length;drop+=list.length-keep.length;
 if(!keep.length){zero++;log.push(p.id+' toks='+toks.join(',')+' :: '+scored.map(s=>s.fn.trim().slice(0,45)).join(' ; '));}
 else {out[p.id]=keep;keptLog.push(p.id+' :: '+keep.map(x=>fname(x).slice(0,45)).join(' ; '));}}
const head=fs.readFileSync('data/photos.js','utf8').split('window.PHOTOS')[0];
fs.writeFileSync('data/photos.js',head+'window.PHOTOS = '+JSON.stringify(out,null,1)+';\n');
if(process.argv.includes('--report')){console.log(log.join('\n'));}
console.log({places:Object.keys(out).length,kept,drop,emptied:zero});
