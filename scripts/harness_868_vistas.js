#!/usr/bin/env node
/* #868: IC 342, Draco y Ursa Minor por el ocular, sin su imagen (izquierda, como en main) y
   con ella (derecha). 300 mm, 150×, ocular de 52°, sqm 21,5, 720 px por lado. Sigue los pasos de
   vistaGaia y ps1CapaGalaxias con el lienzo software, el parche de HiPS y las estrellas de Gaia DR4 de la ESA.
   Sin el velo de campo denso (veloSB): solo entra si el proxy trunca, con más de 40 000 estrellas,
   y aquí hay 4051 como mucho.
   Uso:  node scripts/harness_868_vistas.js ['IC 342' …]   (red; NODE_USE_ENV_PROXY=1 en el sandbox) */
'use strict';
const R0=require('path').join(__dirname,'..'),LS=require(R0+'/scripts/lib_lienzo_software.js');LS.instalar();
for(const f of ['bitacora-gaia-color','bitacora-gaia-render','bitacora-ps1'])require(R0+'/resources/js/'+f+'.js');
require(R0+'/simulador_ocular/resources/js/galaxias-datos.js');require(R0+'/simulador_ocular/resources/js/nebulosas-datos.js');
const fs=require('fs'),PNG=require(R0+'/scripts/lib_png.js'),R=window.BitacoraGaiaRender,P=window.BitacoraPS1;
const B=require(R0+'/scripts/lib_bajar_parche.js')(R),L=require(R0+'/scripts/lib_parche_produccion.js')(R);
const S=720,D=300,M=150,AFOV=52,SQM=21.5,CAT=P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS,window.BITACORA_NEBULOSAS);
const arcmin=AFOV*60/M;
async function gaia(g){const q=`SELECT TOP 200000 ra, dec, phot_g_mean_mag, bp_rp FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ${P.cfg.mascaraProf} AND 1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${g.ra},${g.dec},0.26))`;
 for(let i=0;;i++){try{const r=await fetch('https://gea.esac.esa.int/tap-server/tap/sync',{method:'POST',signal:AbortSignal.timeout(60000),body:new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'json',QUERY:q})});if(!r.ok)throw new Error('HTTP '+r.status);return (await r.json()).data}catch(e){if(i>4)throw e;await new Promise(s=>setTimeout(s,3000))}}}
(async()=>{for(const n of ['IC 342','Draco','Ursa Minor'].filter(n=>process.argv.length<3||process.argv.includes(n))){
 const f=CAT.find(g=>g[0]===n),g=L.galDeFila(f),k=n.replace(/ /g,'');
 const est=(await gaia(g)).sort((a,b)=>a[2]-b[2]);
 const F=await B._interno.bajarHips(g.ra,g.dec,g.ladoArcmin,P.ps1SalidaParche(g.ladoArcmin),P.cfg.banda,true);
 const cielo={pupilaSalida:D/M,pupilaOjo:7,sqm:SQM,transmision:0.8,aumentos:M,perceptual:true};
 let mlim=R.magLimite({apertura:D,aumentos:M,transmision:0.8,sqm:SQM,pupilaOjo:7});
 const difuso=new Float32Array(S*S);let th=0;
 if(R.nieblaCampo&&R.mlimNiebla){const o={ra0:g.ra,dec0:g.dec,arcmin,size:S,mlim,cielo,apertura:D};mlim=R.mlimNiebla(est,o);o.mlim=mlim;R.nieblaCampo(difuso,est,o);th=o.thetaJuicioArcmin||0}
 const op={ra:g.ra,dec:g.dec,arcmin,mlim,afov:AFOV,apertura:D,conGlow:true,carbono:false,carbonoMag:null,arana:true};
 const lz=()=>{const c=LS.crearLienzo(S,S);return c.getContext('2d')};
 const a=lz();R.pintarFot(difuso,a,cielo,R.capaEstrellas(est,op,S),th);const A=a.getImageData(0,0,S,S).data;
 const cp=Object.assign({},cielo,{realceMax:P.cfg.realceMax});
 const parche=L.montar(F,g,est,CAT,mlim);
 P.ps1PintarParche(difuso,parche,{ra0:g.ra,dec0:g.dec,arcmin,size:S,cielo:cp,apertura:D});
 const b=lz();R.pintarFot(difuso,b,cp,R.capaEstrellas(est.filter(e=>!parche.enEscena.includes(e)),op,S));const Bb=b.getImageData(0,0,S,S).data;
 const W=2*S+10,rgb=Buffer.alloc(W*S*3,128);let dif=0,mx=0;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(let c=0;c<3;c++){const i=(y*S+x)*4+c;const dentro=Math.hypot(x-S/2,y-S/2)<S/2;rgb[(y*W+x)*3+c]=dentro?A[i]:0;rgb[(y*W+x+S+10)*3+c]=dentro?Bb[i]:0;if(c==0){const d=Bb[i]-A[i];if(d>3)dif++;mx=Math.max(mx,d)}}
 PNG.escribir(R0+'/simulador_ocular/docs/validacion/vistas_radio_mediana_868/'+k+'_300mm_150x.png',rgb,W,S);
 console.log(n,'mlim',mlim.toFixed(2),'px más claros',dif,'máx',mx,'conservadas',parche.enEscena.length);
}})().catch(e=>{console.error(e);process.exit(1)});
