'use strict';
// Para spike_896_vistas.js: lo que pide a la ESA lo contesta GAVO, que sirve la misma Gaia DR4, con el cono
// recortado a 0,35° del centro (el parche entero cabe). Sin tocar el guion:
// NODE_USE_ENV_PROXY=1 node -r ./scripts/spike_896_gavo.js scripts/spike_896_vistas.js <sus argumentos> (#896)
const f0=globalThis.fetch;
globalThis.fetch=async(u,o)=>{if(!String(u).includes('gea.esac.esa.int'))return f0(u,o);
 const QUERY=o.body.get('QUERY').replace('gaiadr4.gaia_source','gaia.dr4lite').replace(/,([\d.]+)\)\)$/,(m,x)=>','+Math.min(+x,0.35)+'))').replace('bp_rp','phot_bp_mean_mag-phot_rp_mean_mag AS bprp'),t=Date.now();
 const r=await f0('https://dc.g-vo.org/tap/sync',{method:'POST',signal:AbortSignal.timeout(60000),body:new URLSearchParams({REQUEST:'doQuery',LANG:'ADQL',FORMAT:'csv',MAXREC:'200000',QUERY})});
 const x=await r.text();if(!r.ok)throw new Error('GAVO '+r.status+' '+x.slice(0,300));
 const l=x.trim().split(/\r?\n/),cab=l.shift().split(',');if(cab.length!==4)throw new Error('GAVO cabecera '+cab);
 console.error('GAVO',l.length,'filas',((Date.now()-t)/1000).toFixed(0)+'s',QUERY.slice(95));
 if(l.length>=200000)throw new Error('GAVO recortada');
 return {ok:true,json:async()=>({data:l.map(s=>s.split(',').map(v=>v===''?null:+v))})}};
