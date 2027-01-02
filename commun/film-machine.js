/* Le film « La machine » (page « Expliquer ») : un billet de 100 € suivi à travers l'économie, en 1 min 36, avec des sous-titres.
   Chargé seulement quand on le regarde. Rien n'est filmé : chaque image est dessinée à partir de l'instant t, avec les rouages de commun/rouages.js.
     const f = FILM_MACHINE.poser(boite, { large, plan })   large : format 16/9, sinon 9/16 ; plan() : le dessin du plan de la page, qui prend le relais à la fin
     f.seek(t)   dessine l'instant t, en secondes ; f.DUREE : durée du film
   Les chiffres viennent du modèle, hypothèses moyennes : point d'indice relevé en 2028, effets lus en 2030, pour 100 € (plan 9 : +10 % pour tous les agents publics, effets en 2032). À recalculer si le modèle change. */
(function () {
'use strict';
const PHRASES = [
  "Voici la machine de l'économie. Cinq acteurs, et entre eux des tuyaux, où l'argent circule.",
  "Suivons un billet. L'État augmente le salaire d'une infirmière. Coût total : 100 €.",
  "38 € repartent aussitôt en cotisations et en CSG. Il reste 62 € pour elle.",
  "Elle met 28 € de côté. Et elle dépense le reste : 34 €.",
  "Mais tout ne reste pas en France : 8 € paient des produits venus d'ailleurs.",
  "Le boulanger vend plus. Si les clients suivent, il embauche, et son salarié dépense à son tour.",
  "À chaque achat, à chaque salaire, l'État récupère des impôts : 26 € de plus.",
  "Mais il manque encore 36 €. L'État les emprunte, et il paiera des intérêts chaque année.",
  "Et 10 % de plus pour tous les agents publics ? Des emplois, mais aussi de la dette et des prix un peu plus hauts.",
  "Annulons cette hausse. L'infirmière dépense moins, le boulanger vend moins. Et l'État n'économise pas 100 €, mais 36.",
  "Donner ce billet ou le garder, c'est un choix politique. La machine montre ce qu'il déclenche. À vous de la faire tourner."];
const CSS = `.fm-boite{position:relative;overflow:hidden;background:#10205C}.fm-ecran{position:absolute;left:0;top:0;transform-origin:0 0}.fm-ecran svg{display:block}
.fm-ecran svg text{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700}
.fm-ecran p{position:absolute;margin:0;text-align:center}.fm-st{color:#fff;font:700 66px/1.24 Inter,sans-serif;letter-spacing:-.018em;text-wrap:balance}.fm-no{color:rgba(232,238,255,.78);font:500 28px/1.3 Inter,sans-serif}`;
const feuille = document.createElement('style'); feuille.textContent = CSS; document.head.appendChild(feuille);
function poser(boite,o){
boite.classList.add('fm-boite');
const L=!!o.large,W=L?1920:1080,H=L?1080:1920,N='#0B1747';boite.style.aspectRatio=W+'/'+H;
const J='#FFD35C',R='#FF5A4E',B='#8FB2FF',T='#E8EEFF',V='#BFEFC6'; // jaune, rouge, bleu, trait : les couleurs de la machine du site
const ND=L?{mar:[250,60],apu:[960,60],men:[250,590],ent:[1600,590],rdm:[1600,1130]}:{mar:[540,40],apu:[540,530],men:[190,1050],ent:[890,1050],rdm:[890,1580]};
const NOM={mar:'Marchés et BCE',apu:'Administrations',men:'Ménages',ent:'Entreprises',rdm:'Reste du monde'};
const FX={emprunt:['mar','apu',221],interets:['apu','mar',158],impM:['men','apu',949],presta:['apu','men',1356],impE:['ent','apu',658],commandes:['apu','ent',449],conso:['men','ent',1914],revenus:['ent','men',1746],importations:['ent','rdm',1284],exportations:['rdm','ent',1233],epargne:['men','mar',169]};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=(t,a,b)=>{const u=cl((t-a)/(b-a));return u*u*(3-2*u);},pop=u=>{u=cl(u);return u===0?0:1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);},mix=(a,b,u)=>a+(b-a)*u;
// horaires : chaque plan, puis chaque phrase de sous-titre à l'intérieur
let cum=0;const mots=s=>s.split(/\s+/).filter(w=>/[\wÀ-ÿ€%]/.test(w)).length;
const SC=PHRASES.map(t=>{const p={t,d:Math.round(mots(t)/2.5+2)},q=(t.match(/[^.?!]+[.?!]+/g)||[t]).map(s=>s.trim()).reduce((a,s)=>{const d=a[a.length-1];if(d&&mots(d+' '+s)<=9)a[a.length-1]=d+' '+s;else a.push(s);return a;},[]),w=q.map(s=>mots(s)+1.5),som=w.reduce((a,b)=>a+b);let x=cum;const c=q.map((s,i)=>{const o={s,a:x,b:x+=p.d*w[i]/som};return o;});const o={a:cum,b:cum+=p.d,c};return o;});
const DUREE=cum+1.2;const A=n=>SC[n-1].a,Z=n=>SC[n-1].b,C=(n,i)=>SC[n-1].c[i].a;
// caméras [x, y, échelle]
const CAM=L?[[925,602,.52],[605,370,.7],[605,370,.7],[925,370,.7],[1250,867,.68],[925,600,.86],[925,370,.7],[605,80,1.02],[925,602,.435],[925,370,.7],[925,602,.52]]:[[540,905,.62],[365,800,1.16],[365,800,1.16],[490,590,.84],[690,1310,1],[540,1020,.98],[540,820,.96],[540,310,1.22],[540,830,.58],[540,810,.84],[540,905,.62]];
const CY=L?[420,508,508,508,508,455,508,540,508,508,420]:[800,870,870,870,870,800,870,870,850,850,800];
// tuyaux allumés [tuyau, début, fin, couleur]
const D2=A(2)+1.5;
const F=[['presta',D2-.3,A(3)+1],['impM',A(3)+.3,Z(3)+.1],['epargne',A(4)+.2,Z(4)+.3],['conso',C(4,1)-.1,Z(4)+.5],
['conso',A(5)+.1,A(5)+1.4],['importations',A(5)+2,Z(5)+.2],['conso',A(6),Z(6)],['revenus',C(6,1)+1.3,Z(6)],['impM',A(7)+.2,Z(7)+.1],['impE',A(7)+1.2,Z(7)+.1],
['emprunt',A(8)+1.6,Z(8)+.1],['interets',A(8)+4.4,Z(8)+.1],...Object.keys(FX).map((k,i)=>[k,A(9)+.9+(k==='presta'?-.7:i*.12),Z(9)]),
['presta',A(10)+.2,Z(10),R],['conso',C(10,1)+.1,Z(10),R],['revenus',C(10,1)+1.6,Z(10),R],['impM',C(10,1)+2.2,Z(10),R],['impE',C(10,1)+2.6,Z(10),R]];
// rouages qui tournent [acteur, début, fin, sens, couleur] : chacun quand on parle de lui
const G=[['apu',A(2)+.7,A(3)+.4],['men',D2+2.8,C(4,1)+1],['apu',A(3)+1.6,Z(3)+.1],['mar',A(4)+1.6,Z(4)],['men',C(4,1)+1,Z(4)+.3],['ent',C(4,1)+1.6,Z(5)],['rdm',A(5)+3.4,Z(5)+.2],
['ent',A(6),Z(6)],['men',A(6)+.5,Z(6)],['men',A(7),Z(7)],['ent',A(7)+.8,Z(7)],['apu',A(7)+1.6,Z(7)+.3],['apu',A(8)+.3,Z(8)],['mar',A(8)+1.4,Z(8)],
...Object.keys(ND).map(k=>[k,A(9)+(k==='apu'?0:1.2),Z(9)]),['apu',A(10)+.2,Z(10),-1,R],['men',A(10)+1,Z(10),-1,R],['ent',C(10,1)+1.5,Z(10),-1,R]];
const on=(e,t)=>ss(t,e[1],e[1]+.35)*(1-ss(t,e[2]-.35,e[2]));
const elan=(e,t)=>{const u=cl(t,e[1],e[2])-e[1];return u<.6?u*u/1.2:u-.3;}; // mise en route progressive
function etat(list,k,t){let v=0,col=J;list.forEach(e=>{if(e[0]!==k)return;const o=on(e,t);if(o>v){v=o;col=e[list===G?4:3]||J;}});return[v,col];}
function pts(k){const[a,b]=FX[k],P0=ND[a],P1=ND[b];if(k==='epargne'&&!L)return{c:[[50,890],[-10,420],[90,40],[362,40]]};
 const dx=P1[0]-P0[0],dy=P1[1]-P0[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],v=[u[1],-u[0]],o=36,r0=u[1]>.9?200:178,r1=u[1]<-.9?205:192;return{l:[[P0[0]+u[0]*r0+v[0]*o,P0[1]+u[1]*r0+v[1]*o],[P1[0]-u[0]*r1+v[0]*o,P1[1]-u[1]*r1+v[1]*o]]};}
const PT=Object.fromEntries(Object.keys(FX).map(k=>[k,pts(k)]));
const at=(k,t)=>{const p=PT[k];if(p.c){const q=p.c,m=1-t;return[0,1].map(i=>m*m*m*q[0][i]+3*m*m*t*q[1][i]+3*m*t*t*q[2][i]+t*t*t*q[3][i]);}return[0,1].map(i=>mix(p.l[0][i],p.l[1][i],t));};
const ch=k=>{const p=PT[k];return p.c?`M${p.c[0]} C${p.c[1]} ${p.c[2]} ${p.c[3]}`:`M${p.l[0]} L${p.l[1]}`;};
function tuyau(k,t,fin){const[v,col]=etat(F,k,t),moins=col===R&&(k!=='presta'||t>A(10)+2.9),w0=Math.sqrt(FX[k][2])*.46,w=w0*mix(1,moins?.55:1.35,v);
 let off=Math.max(0,t-3)*26;F.forEach(e=>{if(e[0]===k)off+=elan(e,t)*(e[3]===R?(k==='presta'?-170:-10):95);});
 const d=ch(k),tr=(c,o,m)=>o<.01?'':`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w.toFixed(2)}" stroke-linecap="round" marker-end="url(#fm-m${m})" opacity="${(o*fin).toFixed(3)}"/>`;
 return tr(T,.5*(1-v),'t')+(v>.01&&col===J?`<path d="${d}" fill="none" stroke="${J}" stroke-width="${w+16}" stroke-linecap="round" opacity="${(.16*v*fin).toFixed(3)}"/>`:'')+tr(col,v,col===R?'r':'j')+`<path d="${d}" fill="none" stroke="${N}" stroke-width="${(w*.36).toFixed(2)}" stroke-dasharray="3 25" stroke-dashoffset="${(-off).toFixed(1)}" stroke-linecap="round" opacity="${fin}"/>`;}
const DENTS=ROUAGES.DENTS;
const EMP=`<path d="M-104 130C-104 48-58 28 0 28S104 48 104 130Z" fill="#DCE3F2"/><path d="M-48 62H48V130H-48Z" fill="#8FB2FF"/><path d="M-20 4H20V34Q0 50-20 34Z" fill="#8A5A3C"/><path d="M-46 -56C-46 -92-24 -100 0 -100S46 -92 46 -56C46 -10 22 16 0 16S-46 -10-46 -56Z" fill="#A06C48"/><path d="M-50 -60C-54 -124 54 -124 50 -60L40 -74H-40Z" fill="#1F1830"/><path d="M-56 -78Q0 -100 56 -78V-96Q40 -136 0 -136T-56 -96Z" fill="#fff"/><circle cx="-17" cy="-46" r="5.5" fill="#1B1020"/><circle cx="17" cy="-46" r="5.5" fill="#1B1020"/><path d="M-15 -18Q0 -4 15 -18" fill="none" stroke="#5E3020" stroke-width="6" stroke-linecap="round"/>`;
function noeud(k,t,gs,m){const[x0,y0]=ND[k],[v,col]=etat(G,k,t);let rot=0;G.forEach(e=>{if(e[0]===k)rot+=elan(e,t)*(e[3]||1)*38;});if(k==='apu'||k==='rdm')rot=-rot;
 // la boîte du site : fond bleu nuit, filet clair, nom en blanc ; filet jaune quand on en parle. À la fin, tout rejoint sa place sur le vrai plan.
 const f0=48*gs,sub=k==='apu',c=cible(k),x=mix(x0,c.x,m),y=mix(y0,c.y,m),e=mix(1,c.e,m),w=mix(NOM[k].length*f0*.43+44,c.w,m),h=mix(f0*(sub?2.05:1.45),c.h,m),by=y+mix(118,c.haut,m),fs=mix(f0,c.fs,m);
 const saut=v>.01?Math.sin(t*5.2+x0)*3.5*v:0,emp=k==='ent'?pop((t-C(6,1)-.9)/.5)*(1-ss(t,Z(6)+.1,Z(6)+.6)):0;
 return [`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${e.toFixed(4)})"><g transform="rotate(${rot.toFixed(2)})"><path d="${DENTS}" fill="#16266B" stroke="${T}" stroke-opacity=".38" stroke-width="5" stroke-linejoin="round"/>${v>.01?`<path d="${DENTS}" fill="#2B3C8A" stroke="${col}" stroke-width="9" stroke-linejoin="round" opacity="${v.toFixed(3)}"/>`:''}<circle r="134" fill="#13226A" stroke="${v>.3?col:T}" stroke-opacity=".3" stroke-width="4"/>${ROUAGES.RIVETS.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="6" fill="${v>.3?col:T}" opacity="${v>.3?.9:.35}"/>`).join('')}</g>
 <g transform="translate(0 ${(-saut).toFixed(1)})">${emp>.01?`<g transform="translate(-98 ${(70-34*emp).toFixed(1)}) scale(${(.62*emp).toFixed(3)})">${EMP}</g>`:''}<use href="#fm-${k}"/></g></g>`,`<rect x="${(x-w/2).toFixed(1)}" y="${by.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${N}" stroke="${T}" stroke-width="3.5"/>${v>.01?`<rect x="${x-w/2}" y="${by}" width="${w}" height="${h}" fill="none" stroke="${col}" stroke-width="7" opacity="${v.toFixed(3)}"/>`:''}<text x="${x}" y="${by+fs*1.05}" text-anchor="middle" font-size="${fs}" fill="#fff" opacity="1">${NOM[k]}</text>${sub?`<text x="${x}" y="${by+fs*1.75}" text-anchor="middle" font-size="${fs*.68}" fill="${T}" opacity="${.85*(1-m)}">État, Sécu, collectivités</text>`:''}`];}
// la place du vrai plan du site à la fin du film, en repère de l'écran puis du décor
const PF=ROUAGES.PLANS[L?'w':'m'],IM=L?{x:460,y:36,s:1}:{x:255,y:60,s:1.58};
let cam=[0,0,1,0];
const cible=k=>{const b=ROUAGES.boite(L?'w':'m',k),n=PF.n[k],s=IM.s,z=cam[2];return{x:(IM.x+n[0]*s-W/2)/z+cam[0],y:(IM.y+n[1]*s-cam[3])/z+cam[1],e:PF.e*s/z,haut:PF.haut*s/z,w:b.w*s/z,h:b.h*s/z,fs:PF.fs*s/z};};
function billet(x,y,txt,s=1,o=1,col,rot=-4){if(o<.01||s<.02)return'';const f=col||V,e=col?'#8E2A22':'#3E9A5B',w=txt?Math.max(132,txt.length*26+62):96,h=txt?88:54;return`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})" opacity="${o.toFixed(3)}"><rect x="${-w/2+6}" y="${-h/2+9}" width="${w}" height="${h}" rx="9" fill="#070E33" opacity=".45"/><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="9" fill="${f}"/><rect x="${-w/2+7}" y="${-h/2+7}" width="${w-14}" height="${h-14}" rx="5" fill="none" stroke="${e}" stroke-width="4"/>${txt?`<text y="20" text-anchor="middle" font-size="58" fill="#0E2A1A">${txt}</text>`:`<circle r="11" fill="${e}"/>`}</g>`;}
// trajet d'un billet : il ralentit au milieu du tuyau, le temps de lire la somme
const lent=u=>{const z=2*u-1;return .5+Math.sign(z)*Math.pow(Math.abs(z),2.1)/2;};
function passe(k,t,a,d,txt,o={}){const u=(t-a)/d;if(u<0||u>1)return'';let q=lent(u);if(o.inv)q=1-q;let p=at(k,q);const bord=Math.min(u,1-u);
 // part du personnage et finit sur lui
 const S=ND[FX[k][o.inv?1:0]],E=o.fin||ND[FX[k][o.inv?0:1]],g=.6+.4*ss(u,0,.2),f=(o.fin?1:.4)*ss(u,o.fin?.55:.8,1);p=[mix(mix(S[0],p[0],g),E[0],f),mix(mix(S[1],p[1],g),E[1],f)];
 const e=o.fin?u:bord;return billet(p[0],p[1],txt,(o.s||1)*(.35+.65*ss(e,0,.17)),ss(e,0,.07),o.col,-4+Math.sin(t*3+a)*3);}
const flot=(k,t,a,b,pas,d=1.5,o={})=>{let r='';for(let x=a;x+d<=b;x+=pas)r+=passe(k,t,x,d,'',Object.assign({s:.85},o));return r;};
const pose=(x,y,txt,t,a,b,rot,net)=>billet(x,y,txt,(net?+(t>a):pop((t-a)/.4))*(1-ss(t,b-.25,b)),1,null,rot+Math.sin(t*2.4)*1.5);
const LB={presta:['Prestations et|salaires publics',L?[.5,60,50,'start']:[.5,104,40,'start']],impM:['Impôts',L?[.72,-60,-42,'end']:[.5,-92,-34,'end']],impM3:['Cotisations|et CSG',L?[.72,-60,-62,'end']:[.5,-104,-62,'end']],epargne:['Épargne',L?[.5,100,14,'start']:[.5,104,16,'start']],conso:['Consommation',[.5,0,-66,'middle']],revenus:['Salaires',[.5,0,96,'middle']],importations:['Importations',[.5,-104,16,'end']],impE:['Impôts',L?[.5,60,-52,'start']:[.5,92,-34,'start']],emprunt:['Emprunts',L?[.5,0,-76,'middle']:[.5,118,16,'start']],interets:['Intérêts',L?[.5,0,110,'middle']:[.5,-112,16,'end']]};
function nom(k,t,a,b,col=J,dy=0){const q=LB[k],o=ss(t,a,a+.35)*(1-ss(t,b-.3,b));if(o<.01)return'';const p=at(k.replace('3',''),q[1][0]);return q[0].split('|').map((s,i)=>`<text x="${p[0]+q[1][1]}" y="${p[1]+q[1][2]+dy+i*48}" text-anchor="${q[1][3]}" font-size="46" fill="${col}" stroke="#10205C" stroke-width="12" paint-order="stroke" stroke-linejoin="round" opacity="${o.toFixed(3)}">${s}</text>`).join('');}
const mid=[(ND.men[0]+ND.ent[0])/2,ND.men[1]];
function dessus(t){let o='';const X=ND.men[0]+(L?190:165),Y=ND.men[1]-(L?150:128),EX=ND.ent[0]-(L?300:290),EY=ND.ent[1];
 // 2 : le billet de 100 € descend vers l'infirmière ; 3 : il se coupe en 38 et 62
 o+=nom('presta',t,D2,A(3)+.5)+passe('presta',t,D2,4.2,'100 €',{fin:[X,Y]})+pose(X,Y,'100 €',t,D2+4.2,A(3)+.7,-4,1);
 o+=nom('impM3',t,A(3)+.9,Z(3))+passe('impM',t,A(3)+.6,3.6,'38 €')+flot('impM',t,A(3)+3.4,Z(3),.8)+pose(X,Y,'62 €',t,A(3)+.6,A(4)+.6,7);
 // 4 : 28 et 34
 o+=nom('epargne',t,A(4)+.6,Z(4)+.1)+passe('epargne',t,A(4)+.3,3.4,'28 €')+nom('conso',t,C(4,1)+.2,Z(4)+.1)+passe('conso',t,C(4,1)+.1,Z(4)-C(4,1)+.3,'34 €')+pose(X,Y,'34 €',t,A(4)+.5,C(4,1)+.3,7);
 // 5 : 8 partent, 26 restent
 o+=pose(EX,EY,'34 €',t,A(5)+.3,A(5)+1.9,-5)+pose(EX,EY,'26 €',t,A(5)+1.8,Z(5)+.2,-5)+nom('importations',t,A(5)+2.2,Z(5))+passe('importations',t,A(5)+1.9,4.2,'8 €');
 const r5=ss(t,A(5)+2.2,A(5)+2.6)*(1-ss(t,Z(5)-.2,Z(5)+.1));if(r5>.01)o+=`<text x="${EX}" y="${EY+112}" text-anchor="middle" font-size="46" fill="${J}" stroke="#10205C" stroke-width="12" paint-order="stroke" opacity="${r5}">restent ici</text>`;
 // 6 : la boucle
 o+=nom('conso',t,A(6)+.2,Z(6),J,-58)+nom('revenus',t,C(6,1)+1.3,Z(6),J,46)+flot('conso',t,A(6)+.1,Z(6),.75,1.7)+flot('revenus',t,C(6,1)+1.3,Z(6),.75,1.7);
 const r6=pop((t-C(6,1)-.5)/.5)*(1-ss(t,Z(6)-.35,Z(6)));if(r6>.02)o+=`<g transform="translate(${mid[0]} ${mid[1]}) scale(${r6.toFixed(3)})"><circle r="112" fill="${N}" stroke="${J}" stroke-width="7"/><text y="14" text-anchor="middle" font-size="82" fill="${J}">+${Math.round(35*ss(t,C(6,1)+.7,C(6,1)+3.4))} €</text><text y="54" text-anchor="middle" font-size="34" fill="#fff">de richesse</text></g>`;
 // 7 : l'impôt remonte des deux côtés
 o+=nom('impM',t,A(7)+.4,Z(7))+nom('impE',t,A(7)+1.3,Z(7))+flot('impM',t,A(7)+.2,Z(7)+.1,.62,1.5)+flot('impE',t,A(7)+1.2,Z(7)+.1,.62,1.5);
 const r7=pop((t-C(7,0)-3.6)/.5)*(1-ss(t,Z(7)-.3,Z(7)));if(r7>.02)o+=`<g transform="translate(${ND.apu[0]} ${ND.apu[1]+(L?385:335)}) scale(${r7.toFixed(3)})"><text text-anchor="middle" font-size="116" fill="${J}" stroke="#10205C" stroke-width="14" paint-order="stroke">+${Math.round(26*ss(t,A(7)+3.6,A(7)+5.6))} €</text><text y="50" text-anchor="middle" font-size="44" fill="#fff">pour l'État</text></g>`;
 // 8 : l'emprunt descend, les intérêts remontent
 o+=nom('emprunt',t,A(8)+1.8,Z(8))+passe('emprunt',t,A(8)+1.6,3.4,'36 €')+flot('emprunt',t,A(8)+4.6,Z(8),1,1.6)+nom('interets',t,A(8)+4.6,Z(8))+passe('interets',t,A(8)+4.5,Z(8)-A(8)-4.5,'5 €');
 // 9 : tous les agents publics
 if(t>A(9)&&t<Z(9)){const q={presta:[.1,.3],conso:[1.6,.55],revenus:[2.4,.6],impM:[1.8,.7],impE:[2.6,.8],importations:[2.8,.9],epargne:[2,1],emprunt:[3.4,.7],interets:[4,1.3],commandes:[3.2,1.1],exportations:[3.5,1.2]};for(const k in q)o+=flot(k,t,A(9)+q[k][0],Z(9)+.1,q[k][1],1.7,{s:1.05});}
 // 10 : le billet repart en arrière, tout rétrécit
 o+=passe('presta',t,A(10)+.3,2.6,'−100 €',{inv:1,col:'#FFC2B8'})+flot('conso',t,C(10,1)+.4,Z(10),1.9,2.2,{s:.6})+flot('revenus',t,C(10,1)+1.8,Z(10),1.9,2.2,{s:.6});
 const r10=pop((t-C(10,1)-1.4)/.5)*(1-ss(t,Z(10)-.3,Z(10)));if(r10>.02)o+=`<g transform="translate(${ND.apu[0]+(L?0:0)} ${ND.apu[1]+(L?385:335)}) scale(${r10.toFixed(3)})"><text text-anchor="middle" font-size="96" fill="${R}" stroke="#10205C" stroke-width="14" paint-order="stroke">−${Math.round(35*ss(t,C(10,1)+1.4,C(10,1)+3.4))} €</text><text y="46" text-anchor="middle" font-size="42" fill="#fff">de richesse</text></g>`;
 // 11 : le billet, entre les mains du pays
 const u=ss(t,A(11)+.5,A(11)+1)*(1-ss(t,C(11,1)-.3,C(11,1)+.1));if(u>.01)o+=billet(...(L?[mid[0]+35,mid[1]-40]:[mid[0],mid[1]-45]),'100 €',u*1.7,1,null,Math.sin(t*2)*6);
 return o;}
const bx=L?360:72,bw=L?1200:936,by=L?74:170;
function barre(t){let o='',ti='',vis=ss(t,D2+.5,D2+.9)*(1-ss(t,A(6)-.3,A(6)))+ss(t,A(7)+.1,A(7)+.5)*(1-ss(t,A(9)-.4,A(9)))+ss(t,A(10)+.3,A(10)+.7)*(1-ss(t,A(11)-.4,A(11)));if(vis<.01)return'';
 let q;if(t<A(6)){ti='Où passent les 100 €';const a=ss(t,A(3)+.5,A(3)+1.2),b=ss(t,A(4)+.3,A(4)+1),c=ss(t,A(5)+1.8,A(5)+2.5);q=t<A(3)+.5?[['100 €',100,V]]:t<A(4)+.3?[["38 € pour l'État",38*a,J],['62 € pour elle',100-38*a,V]]:t<A(5)+1.8?[['38 € État',38,J],['28 € épargne',28*b,B],['34 € achats',62-28*b,V]]:[['38 € État',38,J],['28 € épargne',28,B],['8 €',8*c,'#FF8E80'],['26 € ici',34-8*c,V]];}
 else if(t<A(9)){ti="100 € dépensés : ce qui revient à l'État";const a=38+26*ss(t,A(7)+3.6,A(7)+5.6),b=ss(t,A(8)+2.4,A(8)+4.6);q=[[Math.round(a)+" € revenus à l'État",a,J],[t<A(8)+.2?'':t<A(8)+3.4?'il manque 36 €':'36 € empruntés',100-a,null,b]];}
 else{ti="100 € repris : ce que l'État y gagne";const a=64*ss(t,C(10,1)+1.2,C(10,2)+1.6);q=[[a>38?Math.round(a)+' € de recettes perdues':'',a,'#FF8E80'],[Math.round(100-a)+' € gagnés',100-a,J]];}
 let x=bx;q.forEach(([s,v,c,r])=>{const w=bw*v/100-6;if(w<2)return;o+=`<rect x="${x}" y="${by}" width="${w}" height="84" fill="${c||'none'}" stroke="${c||T}" stroke-width="4" ${c?'':'stroke-dasharray="14 12"'}/>`;if(r)o+=`<rect x="${x}" y="${by}" width="${w*r}" height="84" fill="#FF8E80"/>`;if(w>s.length*(v<30?15:17))o+=`<text x="${x+w/2}" y="${by+56}" text-anchor="middle" font-size="${v<30?38:44}" fill="${c||r>.7?N:'#fff'}">${s}</text>`;x+=bw*v/100;});
 return`<g opacity="${cl(vis).toFixed(3)}"><rect width="${W}" height="${L?182:290}" fill="${N}"/><rect y="${L?180:288}" width="${W}" height="2" fill="${T}" opacity=".35"/><text x="${W/2}" y="${by-26}" text-anchor="middle" font-size="46" fill="#fff">${ti}</text>${o}</g>`;}
function chiffres(t){if(t<A(9)||t>A(10)+.1)return'';const w=L?360:300,g=L?30:18,x0=(W-3*w-2*g)/2,y=L?24:90,t0=C(9,1)+.1;return[[0,J,u=>'+'+(Math.round(74*u)*1000).toLocaleString('fr-FR'),'emplois'],[1.7,'#FF8E80',u=>'+'+(u<1?(u).toFixed(1).replace('.',','):'1')+' point','de dette (en % du PIB)'],[3.2,'#FF8E80',u=>'+'+(.2*u).toFixed(1).replace('.',',')+' %','sur les prix']].map(([d,c,f,s],i)=>{const k=pop((t-t0-d)/.45)*(1-ss(t,Z(9)-.3,Z(9)));return k<.02?'':`<g transform="translate(${x0+i*(w+g)+w/2} ${y+84}) scale(${k.toFixed(3)})"><rect x="${-w/2}" y="-84" width="${w}" height="164" fill="${N}" stroke="${c}" stroke-width="5"/><text y="0" text-anchor="middle" font-size="80" fill="${c}">${f(ss(t,t0+d,t0+d+1.1))}</text><text y="50" text-anchor="middle" font-size="35" fill="#fff">${s}</text></g>`;}).join('');}
const DEFS=`<defs><pattern id="fm-g" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#E8EEFF" stroke-opacity=".07" stroke-width="2"/></pattern>${[['t',T],['j',J],['r',R]].map(m=>`<marker id="fm-m${m[0]}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${m[1]}"/></marker>`).join('')}<linearGradient id="fm-bas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${N}" stop-opacity="0"/><stop offset=".22" stop-color="${N}" stop-opacity=".96"/><stop offset="1" stop-color="${N}"/></linearGradient>${Object.keys(NOM).map(k=>`<g id="fm-${k}">${ROUAGES.PERSOS[k]}</g>`).join('')}</defs>`;
boite.innerHTML=`<div class="fm-ecran" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${DEFS}<rect width="${W}" height="${H}" fill="#10205C"/><rect width="${W}" height="${H}" fill="url(#fm-g)"/><g class="d"></g><g class="p mm-pl${L?' large':''}" transform="translate(${IM.x} ${IM.y}) scale(${IM.s})" display="none"></g><rect y="${L?818:1385}" width="${W}" height="${L?262:535}" fill="url(#fm-bas)"/><g class="h"></g></svg><p class="fm-st"></p><p class="fm-no"></p></div>`;
const q=s=>boite.querySelector(s),ecran=q('.fm-ecran'),st=q('.fm-st'),no=q('.fm-no'),gd=q('.d'),gp=q('.p'),gh=q('.h');let pose_=false;
st.style.cssText=L?'left:240px;right:240px;top:888px;font-size:52px':'left:54px;right:54px;top:1480px';no.style.cssText=L?'left:0;right:0;top:1034px;font-size:25px':'left:60px;right:60px;top:1800px';
const seek=t=>{
 const te=Math.min(t,cum-.01),n=SC.findIndex(s=>te<s.b),u=n?ss(t,SC[n].a-.1,SC[n].a+1.1):1,a=CAM[Math.max(0,n-1)],b=CAM[n];
 cam=[mix(a[0],b[0],u),mix(a[1],b[1],u),a[2]*Math.pow(b[2]/a[2],u),mix(CY[Math.max(0,n-1)],CY[n],u)];
 const m=ss(t,C(11,1)+.1,C(11,1)+1.7),fin=1-ss(t,C(11,1),C(11,1)+.7),im=ss(t,C(11,1)+1.5,C(11,1)+2.2),gs=cl(.98/cam[2],1,1.62);
 let w=`<g transform="translate(${(W/2-cam[0]*cam[2]).toFixed(2)} ${(cam[3]-cam[1]*cam[2]).toFixed(2)}) scale(${cam[2].toFixed(4)})">`;
 if(fin>.01)w+=Object.keys(FX).sort((x,y)=>etat(F,x,t)[0]-etat(F,y,t)[0]).map(k=>tuyau(k,t,fin)).join('');
 const nd=Object.keys(ND).map(k=>noeud(k,t,gs,m));gd.innerHTML=im<.99?w+nd.map(x=>x[0]).join('')+dessus(t)+nd.map(x=>x[1]).join('')+'</g>':'';
 if(im>.01&&!pose_){gp.innerHTML=o.plan();pose_=true;}gp.setAttribute('display',im>.01?'inline':'none');gp.setAttribute('opacity',im.toFixed(3)); // le vrai plan de la page prend le relais
 const tt=1-ss(t,A(2)-.5,A(2)-.1);
 gh.innerHTML=barre(t)+chiffres(t)+(!L&&tt>.01?`<text x="540" y="140" text-anchor="middle" font-size="104" fill="#fff" opacity="${tt}">La machine</text>`:'')+`<rect y="${H-8}" width="${(W*cl(t/DUREE)).toFixed(1)}" height="8" fill="${J}"/>`;
 const c=SC[n].c.find(x=>te<x.b)||SC[n].c[SC[n].c.length-1],der=n===10&&c===SC[10].c[SC[10].c.length-1];if(st.textContent!==c.s)st.textContent=c.s;st.style.opacity=(c.a===0?1:ss(t,c.a,c.a+.22))*(der?1:1-ss(t,c.b-.18,c.b));
 const nt=n<1||n>9?'':n===8?"Calcul d'un modèle, hypothèses moyennes. Effets en 2032.":"Calcul d'un modèle, hypothèses moyennes, troisième année."+(n===9?' Pour un salaire : supprimer un poste rapporte moins, 21 € sur 100.':'');if(no.textContent!==nt)no.textContent=nt;
};
const caler=()=>{ecran.style.transform=`scale(${boite.clientWidth/W})`;};new ResizeObserver(caler).observe(boite);caler();seek(0);
return{seek,DUREE};
}
window.FILM_MACHINE = { poser };
})();
