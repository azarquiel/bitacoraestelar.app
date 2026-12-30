'use strict';
// Pinta una galaxia con su fila vieja (izquierda) y la nueva (derecha), y cuenta los píxeles que cambian (#886).
// NODE_USE_ENV_PROXY=1 node scripts/spike_886_vistas.js <galaxias-datos.js viejo> <aumentos> <nombre>...
const path=require('path'),R0=path.resolve(__dirname,'..'),[,,VIEJO,Ms,...NOMBRES]=process.argv,M=+Ms;
const LS=require(R0+'/scripts/lib_lienzo_software.js');LS.instalar();
for(const f of ['bitacora-gaia-color','bitacora-gaia-render','bitacora-ps1'])require(R0+'/resources/js/'+f+'.js');
require(R0+'/simulador_ocular/resources/js/nebulosas-datos.js');
require(R0+'/simulador_ocular/resources/js/galaxias-datos.js');const NUEVO=window.BITACORA_GALAXIAS;
require(path.resolve(VIEJO));const ANTES=window.BITACORA_GALAXIAS;
const PNG=require(R0+'/scripts/lib_png.js'),R=window.BitacoraGaiaRender,P=window.BitacoraPS1;
const B=require(R0+'/scripts/lib_bajar_parche.js')(R),L=require(R0+'/scripts/lib_parche_produccion.js')(R);
const S=720,D=300,AFOV=52,SQM=21.5,arcmin=AFOV*60/M;
async function gaia(g){const r=Math.max(g.ladoArcmin,arcmin)*0.75/60,q=`SELECT TOP 200000 ra, dec, phot_g_mean_mag, bp_rp FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ${P.cfg.mascaraProf} AND 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${g.ra},${g.dec},${r}))`;
 for(let i=0;;i++){try{const r=await fetch('https://gea.esac.esa.int/tap-server/tap/sync',{method:'POST',signal:AbortSignal.timeout(60000),body:new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'json',QUERY:q})});if(!r.ok)throw new Error('HTTP '+r.status);const d=(await r.json()).data;if(d.length>=200000)throw new Error('Gaia recortada');return d}catch(e){if(i>8)throw e;await new Promise(s=>setTimeout(s,4000))}}}
(async()=>{for(const n of NOMBRES){
 const busca=c=>c.find(g=>g[0]===n||g[1]===n),fn=busca(NUEVO),fv=busca(ANTES),g=L.galDeFila(fn);
 const est=(await gaia(g)).sort((a,b)=>a[2]-b[2]);
 const F=await B._interno.bajarHips(g.ra,g.dec,g.ladoArcmin,P.ps1SalidaParche(g.ladoArcmin),P.cfg.banda,true);
 const pinta=(tabla,f)=>{
  const cat=P.ps1CatalogoDifuso(tabla,window.BITACORA_NEBULOSAS),gal=f&&L.galDeFila(f);
  const cielo={pupilaSalida:D/M,pupilaOjo:7,sqm:SQM,transmision:0.8,aumentos:M,perceptual:true,realceMax:P.cfg.realceMax};
  const mlim=R.magLimite({apertura:D,aumentos:M,transmision:0.8,sqm:SQM,pupilaOjo:7}),dif=new Float32Array(S*S);let enEscena=[];
  if(gal){const p=L.montar(F,gal,est,cat,mlim);enEscena=p.enEscena;P.ps1PintarParche(dif,p,{ra0:g.ra,dec0:g.dec,arcmin,size:S,cielo,apertura:D})}
  const op={ra:g.ra,dec:g.dec,arcmin,mlim,afov:AFOV,apertura:D,conGlow:true,carbono:false,carbonoMag:null,arana:true};
  const c=LS.crearLienzo(S,S).getContext('2d');R.pintarFot(dif,c,cielo,R.capaEstrellas(est.filter(e=>!enEscena.includes(e)),op,S));
  return c.getImageData(0,0,S,S).data};
 const A=pinta(ANTES,fv),N=pinta(NUEVO,fn),W=2*S+10,rgb=Buffer.alloc(W*S*3,128);let dif=0,mx=0;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const d=Math.hypot(x-S/2,y-S/2)<S/2;let m=0;for(let c=0;c<3;c++){const i=(y*S+x)*4+c;rgb[(y*W+x)*3+c]=d?A[i]:0;rgb[(y*W+x+S+10)*3+c]=d?N[i]:0;if(d)m=Math.max(m,Math.abs(A[i]-N[i]))}if(m>3)dif++;mx=Math.max(mx,m)}
 PNG.escribir(path.join(require('os').tmpdir(),'v_'+n.replace(/ /g,'')+'_'+M+'.png'),rgb,W,S);
 console.log(n,M+'x','PA',fv?fv[6]:'fuera','->',fn[6],'| px que cambian mas de 3 niveles:',dif,'max',mx);
}})().catch(e=>{console.error(e);process.exit(1)});
