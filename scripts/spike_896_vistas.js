'use strict';
// Pinta una galaxia con la bitacora-ps1.js vieja (izquierda) y la nueva (derecha), con la misma foto y las
// mismas estrellas, y cuenta los píxeles que cambian por el umbral y por las estrellas que se quitan (#896).
// NODE_USE_ENV_PROXY=1 node scripts/spike_896_vistas.js <bitacora-ps1.js viejo> <mm>x<aumentos>[,...] <carpeta PNG> <nombre>...
const path=require('path'),R0=path.resolve(__dirname,'..'),[,,VIEJO,MONTAJES,SALIDA,...NOMBRES]=process.argv;
const LS=require(R0+'/scripts/lib_lienzo_software.js');LS.instalar();
for(const f of ['bitacora-gaia-color','bitacora-gaia-render'])require(R0+'/resources/js/'+f+'.js');
require(path.resolve(VIEJO));const ANTES=window.BitacoraPS1;
require(R0+'/resources/js/bitacora-ps1.js');const P=window.BitacoraPS1;
if(ANTES===P)throw new Error('las dos versiones son la misma');
if(!ANTES.ps1FotoSinEstrellas)ANTES.ps1FotoSinEstrellas=()=>null;   // anterior al #915: L.montar la llama siempre
require(R0+'/simulador_ocular/resources/js/nebulosas-datos.js');
require(R0+'/simulador_ocular/resources/js/galaxias-datos.js');
const PNG=require(R0+'/scripts/lib_png.js'),R=window.BitacoraGaiaRender;
const B=require(R0+'/scripts/lib_bajar_parche.js')(R),L=require(R0+'/scripts/lib_parche_produccion.js')(R);
const S=720,AFOV=52,SQM=21.5,montajes=MONTAJES.split(',').map(m=>m.split('x').map(Number)),cat=P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS,window.BITACORA_NEBULOSAS);
// Sin MAXREC la ESA corta en 50.000 filas sin avisar: se pide por tramos de G y se para si uno llega. Las de G > 17 no se
// ven con ningún montaje medido; solo hacen falta en el parche, para quitarlas de la foto.
const TRAMOS=[[-9,17],[17,18],[18,18.5],[18.5,19],[19,19.5],[19.5,P.cfg.mascaraProf]];
async function gaia(g){const out=[];for(const t of TRAMOS)out.push(...await tramo(g,t));return out}
async function tramo(g,[g0,g1]){const r=Math.max(g.ladoArcmin,...(g1>17?[]:montajes.map(m=>AFOV*60/m[1])))*0.75/60,q=`SELECT ra, dec, phot_g_mean_mag, bp_rp FROM gaiadr4.gaia_source WHERE phot_g_mean_mag > ${g0} AND phot_g_mean_mag <= ${g1} AND 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${g.ra},${g.dec},${r}))`;
 for(let i=0;;i++){try{const r=await fetch('https://gea.esac.esa.int/tap-server/tap/sync',{method:'POST',signal:AbortSignal.timeout(60000),body:new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'json',QUERY:q})});if(!r.ok)throw new Error('HTTP '+r.status);const d=(await r.json()).data;if(d.length>=50000)throw new Error('Gaia recortada');return d}catch(e){if(i>8)throw e;await new Promise(s=>setTimeout(s,4000))}}}
(async()=>{for(const n of NOMBRES){
 const g=L.galDeFila(cat.find(f=>f[0]===n||f[1]===n)),est=(await gaia(g)).sort((a,b)=>a[2]-b[2]);
 const F=await B._interno.bajarHips(g.ra,g.dec,g.ladoArcmin,P.ps1SalidaParche(g.ladoArcmin),P.cfg.banda,true);
 for(const [D,M] of montajes){const arcmin=AFOV*60/M;
 const mlim=R.magLimite({apertura:D,aumentos:M,transmision:0.8,sqm:SQM,pupilaOjo:7});
 const monta=ps1=>{window.BitacoraPS1=ps1;return L.montar(F,g,est,cat,mlim)};
 const pinta=(ps1,p,quitadas)=>{window.BitacoraPS1=ps1;const dif=new Float32Array(S*S);
  // Uno nuevo por pintado: ps1PintarParche acumula en él la luz del parche (difusoParcheDe)
  const cielo={pupilaSalida:D/M,pupilaOjo:7,sqm:SQM,transmision:0.8,aumentos:M,perceptual:true,realceMax:P.cfg.realceMax};
  if(p)ps1.ps1PintarParche(dif,p,{ra0:g.ra,dec0:g.dec,arcmin,size:S,cielo,apertura:D});
  const op={ra:g.ra,dec:g.dec,arcmin,mlim,afov:AFOV,apertura:D,conGlow:true,carbono:false,carbonoMag:null,arana:true};
  const c=LS.crearLienzo(S,S).getContext('2d');R.pintarFot(dif,c,cielo,R.capaEstrellas(est.filter(e=>!quitadas.includes(e)),op,S));
  return c.getImageData(0,0,S,S).data};
 const cambia=(a,b)=>{let k=0,mx=0;for(let y=0;y<S;y++)for(let x=0;x<S;x++)if(Math.hypot(x-S/2,y-S/2)<S/2){let m=0;for(let c=0;c<3;c++)m=Math.max(m,Math.abs(a[(y*S+x)*4+c]-b[(y*S+x)*4+c]));if(m>3)k++;mx=Math.max(mx,m)}return k+' (max '+mx+')'};
 const pa=monta(ANTES),pn=monta(P),luz=p=>p.enEscena.length+(p.enEscena.length?' (la más brillante, '+Math.min(...p.enEscena.map(e=>e[2])).toFixed(1)+')':'');
 // Luz de la galaxia, nueva entre vieja, píxel a píxel: baja si una estrella se queda en la foto, porque el
 // parche entero se ancla a la magnitud del catálogo (ps1AnclarACatalogo).
 const luces=Array.from(pn.datos,(v,i)=>v/pa.datos[i]).filter(v=>v>0&&isFinite(v)).sort((a,b)=>a-b);
 // U: la foto y las estrellas de antes con solo el tamaño nuevo, para separar el umbral de las estrellas.
 // «la galaxia pinta»: contra el mismo cielo sin ella. «ahora» sale de U y no de N, donde contarían como
 // galaxia las estrellas que se quedan en la foto.
 const A=pinta(ANTES,pa,pa.enEscena),U=pinta(P,Object.assign({},pa,{thetaIntArcmin:pn.thetaIntArcmin}),pa.enEscena),N=pinta(P,pn,pn.enEscena),sola=pinta(P,null,pa.enEscena);
 console.log([n,D+'mm',M+'x','th '+(pa.thetaIntArcmin||0).toFixed(2)+'->'+(pn.thetaIntArcmin||0).toFixed(2),
  '| la galaxia pinta: antes '+cambia(sola,A)+', ahora '+cambia(sola,U),
  '| antes->ahora '+cambia(A,N)+': por el umbral '+cambia(A,U)+', por las estrellas '+cambia(U,N),
  '| estrellas que se quedan en la foto: '+luz(pa)+' -> '+luz(pn)+', límite '+mlim.toFixed(1),'| luz de la galaxia ×'+luces[luces.length>>1].toFixed(3)].join(' '));
 const W=2*S+10,rgb=Buffer.alloc(W*S*3,128);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=Math.hypot(x-S/2,y-S/2)<S/2;for(let c=0;c<3;c++){const i=(y*S+x)*4+c;rgb[(y*W+x)*3+c]=d?A[i]:0;rgb[(y*W+x+S+10)*3+c]=d?N[i]:0}}
 PNG.escribir(path.join(SALIDA,'v_'+n.replace(/ /g,'')+'_'+D+'_'+M+'.png'),rgb,W,S);
}}})().catch(e=>{console.error(e);process.exit(1)});
