// #780 · ADR 0057: predicción del anillo [corte, r_p] del ciego. Se corrió sobre ac3658c (render sin la ley): con la ley ya en pintarFot la aplicaría dos veces.
// Predicción del perfil radial del glow con la ley de ADR 0057 a D/2, desde el difuso de producción (sin parche).
// Cúmulo: máscara 1 ⇒ s=1 y realce con t=1 (gamma 1): el flujo pintado es difuso[i] tal cual.
global.window={};global.document=undefined;require('../scripts/lib_lienzo_software.js').instalar();
['bitacora-gaia-color','bitacora-gaia-render','lf-globulares-datos'].forEach(f=>require('../resources/js/'+f+'.js'));
require('../simulador_ocular/resources/js/globulares-datos.js');require('../resources/js/bitacora-cumulos.js');
const fs=require('fs'),R=global.window.BitacoraGaiaRender,SIZE=400,SQM=21,T=0.9,POJO=7,AFOV=52;
const enc=L=>L<=0?0:L>=1?255:255*(L<=0.0031308?12.92*L:1.055*Math.pow(L,1/2.4)-0.055);
const vF=(F,Fc)=>637.5*Math.log10(1+F/Fc)/11.5;
const C=[['M13','NGC 6205',200,3.86,'dr4_684/m13_dr4.csv'],['M13','NGC 6205',400,3.69,'dr4_684/m13_dr4.csv'],['M5','NGC 5904',200,4.34,'dr4_722/ngc5904_dr4.csv'],['M5','NGC 5904',400,4.15,'dr4_722/ngc5904_dr4.csv'],['M3','NGC 5272',200,3.25,'dr4_722/ngc5272_dr4.csv']];
for(const [nom,id,D,rp,cono] of C){const e=global.window.BITACORA_GLOBULARES.find(f=>f[0]===id);
 const cum={id:e[0],ra:e[2],dec:e[3],rc:e[4],rh:e[5],c:e[6],muV0:e[7],Vt:e[8],dkpc:e[9],ebv:e[10],feh:e[11],elip:e[12],pa:null,trager:e[13]||null};
 const filas=fs.readFileSync('simulador_ocular/docs/validacion/'+cono,'utf8').trim().split('\n').slice(1).map(l=>{const c=l.split(',');const f=[+c[0],+c[1],+c[2],c[3]===''?null:+c[3]];f.p56=c[4]==='1';f.release='dr4';return f});
 const M=D/2,arcmin=AFOV*60/M,cielo={pupilaSalida:2,pupilaOjo:POJO,sqm:SQM,transmision:T,aumentos:M,perceptual:true};
 const mlim=R.magLimite({apertura:D,aumentos:M,transmision:T,sqm:SQM,pupilaOjo:POJO});
 const dif=new Float32Array(SIZE*SIZE);R.pintarCumulo(dif,cum,{ra0:cum.ra,dec0:cum.dec,arcmin,size:SIZE,cielo,apertura:D,estrellas:filas,mlim,campoEstadistico:true});
 const c=R.ctxFotometrico(cielo),Fw=Math.pow(10,-0.4*16.5),Lc=c.Fcielo*c.dim*c.T/Fw,fondo=enc(Lc);
 const asPx=arcmin*60/SIZE,c0=(SIZE-1)/2,nb=40,sumN=new Array(nb).fill(0),sumO=new Array(nb).fill(0),n=new Array(nb).fill(0);
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const r=Math.hypot(x-c0,y-c0)*asPx/60/rp;const b=Math.floor(r*10);if(b>=nb)continue;const F=dif[y*SIZE+x];
  sumN[b]+=enc(Lc+F*c.dim*c.T/Fw)-fondo;sumO[b]+=vF(F,c.FcieloPintado);n[b]++;}
 const prof=sumN.map((s,i)=>s/n[i]),old=sumO.map((s,i)=>s/n[i]);
 let edge=null;for(let i=0;i<nb;i++)if(prof[i]>=1)edge=(i+1)/10;
 // anillo [f·rp, rp] y fuera del corte [f·rp, 2rp]
 const ring=(a,b,arr)=>{let s=0,k=0;for(let i=Math.round(a*10);i<Math.round(b*10);i++){s+=arr[i]*n[i];k+=n[i]}return s/k};
 console.log(nom,D,'fondo',fondo.toFixed(2),'| ley: borde 1DN a',edge,'r_p | perfil r/rp 0.1..1.5:',[0,2,4,5,6,7,8,9,10,12,14].map(i=>(i/10)+':'+prof[i].toFixed(1)).join(' '));
 console.log('   hoy perfil:',[0,2,4,5,6,7,8,9,10,12,14].map(i=>(i/10)+':'+old[i].toFixed(1)).join(' '));
 for(const f of [0.3,0.4,0.5,0.6,0.75])console.log('   corte',f,'anillo [f,1]·rp ley',ring(f,1,prof).toFixed(2),'| hoy',ring(f,1,old).toFixed(2),'| fuera [f,2] ley',ring(f,2,prof).toFixed(2));
}
