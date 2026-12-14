// Predicción #780 (aprox. de medias) desde 779/resumen.txt, con FcieloPintado y FcieloEstrella como en ctxFotometrico.
const enc=L=>L<=0?0:L>=1?255:255*(L<=0.0031308?12.92*L:1.055*Math.pow(L,1/2.4)-0.055);
const R=11.5, vF=(F,Fc)=>637.5*Math.log10(1+F/Fc)/R, fV=(v,Fc)=>Fc*(Math.pow(10,v*R/637.5)-1);
const SQM=21,T=0.9,POJO=7,SBW=16.5,SUELO=25.08;
const lines=require("fs").readFileSync("simulador_ocular/docs/validacion/779/resumen.txt","utf8").split("\n");
let cab=null; const rows=[];
for(const l of lines){const m=l.match(/^(M\d+)\s+D(\d+)\s+M(\d+)/);if(m){cab={c:m[1],D:+m[2],M:+m[3]};continue}
 const g=l.match(/G ([\d.]+)\s+estrellas ([\d.]+).*glow solo \(sin estrellas\) ([\d.]+) sobre fondo ([\d.]+)/);
 if(g&&cab){rows.push({...cab,G:+g[1],S:+g[2],GS:+g[3]});cab=null}}
function pinta(d,s,c){const v=c.fondo+vF(d,c.FP)+vF(d+s,c.FE)-vF(d,c.FE);return Math.min(255,v)}
for(const r of rows){const p=Math.min(r.D/r.M,POJO),dim=(p/POJO)**2,Fc=Math.pow(10,-0.4*SQM);
 const SBe=SQM-2.5*Math.log10(dim)-2.5*Math.log10(T);
 const c={FP:SBe>SUELO?Math.pow(10,-0.4*SUELO)/(dim*T):Fc,FE:Fc,Lc:Fc*dim*T/Math.pow(10,-0.4*SBW)}; c.fondo=enc(c.Lc);
 const d=fV(r.GS,c.FP), s=fV(r.S,c.FE);
 const lum=F=>fV(enc(c.Lc+F*dim*T/Math.pow(10,-0.4*SBW))-c.fondo,c.FP); // ley: luminancia, devuelta a flujo equivalente
 const G0=pinta(d,s,c)-pinta(0,s,c), d1=lum(d), d2=lum(d*dim);
 r.v={G0, solo1:enc(c.Lc+d*dim*T/Math.pow(10,-0.4*SBW))-c.fondo, G1:pinta(d1,s,c)-pinta(0,s,c),
      soloDoble:enc(c.Lc+d*dim*dim*T/Math.pow(10,-0.4*SBW))-c.fondo, GDoble:pinta(d2,s,c)-pinta(0,s,c)};}
const k={};rows.forEach(r=>{(k[r.c+' D'+r.D]=k[r.c+' D'+r.D]||[]).push(r)});
const f=(a,key)=>a.map(r=>r.v[key].toFixed(1)).join('→')+' ('+(a[2].v[key]/a[0].v[key]).toFixed(3)+')';
for(const key in k){const a=k[key];if(a.length!==3)continue;
 console.log(key.padEnd(9),'G779',a.map(r=>r.G).join('→'),'| aprox',f(a,'G0'),'| ley G',f(a,'G1'),'solo',f(a,'solo1'),'| doble G',f(a,'GDoble'),'solo',f(a,'soloDoble'));}
