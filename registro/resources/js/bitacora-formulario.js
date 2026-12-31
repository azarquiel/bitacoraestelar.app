/* ===========================================================================
 * BITÁCORA MESSIER · Formulario de registro de observaciones
 * ---------------------------------------------------------------------------
 * Este archivo va SUBIDO POR FTP a /wp-content/uploads/bitacora/
 * y NO se pega en el editor de WordPress.
 *
 * Motivo: el editor de bloques escapa los caracteres "&" del código
 * (convierte && en &#038;&#038;), lo que rompe el JavaScript. Sirviéndolo
 * como archivo .js, el servidor lo entrega intacto.
 * =========================================================================== */

(function(){
  'use strict';

  // Espera a que el HTML del formulario exista antes de tocarlo. Sin esto, si
  // el script corre demasiado pronto, getElementById devuelve null y todo falla.
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }

  function arrancar(){
   try{

  // ═══════════════════════════════════════════════════════════════════════
  // CATÁLOGO MESSIER (M1–M110) · coordenadas J2000, RA/Dec en grados
  // ═══════════════════════════════════════════════════════════════════════
  var MESSIER = {
    1:{n:'Nebulosa del Cangrejo',ra:83.6287,de:22.0147,c:'Tau'},
    2:{n:'',ra:323.3626,de:-0.8233,c:'Aqr'},
    3:{n:'',ra:205.5484,de:28.3773,c:'CVn'},
    4:{n:'',ra:245.8967,de:-26.5256,c:'Sco'},
    5:{n:'',ra:229.6384,de:2.0810,c:'Ser'},
    6:{n:'Cúmulo de la Mariposa',ra:265.0833,de:-32.2533,c:'Sco'},
    7:{n:'Cúmulo de Ptolomeo',ra:268.4633,de:-34.7928,c:'Sco'},
    8:{n:'Nebulosa de la Laguna',ra:270.9042,de:-24.3867,c:'Sgr'},
    9:{n:'',ra:259.7992,de:-18.5164,c:'Oph'},
    10:{n:'',ra:254.2877,de:-4.1003,c:'Oph'},
    11:{n:'Cúmulo del Pato Salvaje',ra:282.7700,de:-6.2711,c:'Sct'},
    12:{n:'',ra:251.8092,de:-1.9483,c:'Oph'},
    13:{n:'Gran Cúmulo de Hércules',ra:250.4235,de:36.4613,c:'Her'},
    14:{n:'',ra:264.4008,de:-3.2458,c:'Oph'},
    15:{n:'',ra:322.4930,de:12.1670,c:'Peg'},
    16:{n:'Nebulosa del Águila',ra:274.7000,de:-13.8067,c:'Ser'},
    17:{n:'Nebulosa Omega',ra:275.1963,de:-16.1772,c:'Sgr'},
    18:{n:'',ra:274.9983,de:-17.1017,c:'Sgr'},
    19:{n:'',ra:255.6571,de:-26.2678,c:'Oph'},
    20:{n:'Nebulosa Trífida',ra:270.6742,de:-23.0300,c:'Sgr'},
    21:{n:'',ra:275.9225,de:-22.5000,c:'Sgr'},
    22:{n:'',ra:279.0997,de:-23.9047,c:'Sgr'},
    23:{n:'',ra:269.2667,de:-19.0167,c:'Sgr'},
    24:{n:'Nube Estelar de Sagitario',ra:274.2083,de:-18.5500,c:'Sgr'},
    25:{n:'',ra:277.9375,de:-19.1153,c:'Sgr'},
    26:{n:'',ra:281.3208,de:-9.3861,c:'Sct'},
    27:{n:'Nebulosa Dumbbell',ra:299.9015,de:22.7212,c:'Vul'},
    28:{n:'',ra:276.1370,de:-24.8697,c:'Sgr'},
    29:{n:'',ra:305.9917,de:38.5228,c:'Cyg'},
    30:{n:'',ra:325.0922,de:-23.1799,c:'Cap'},
    31:{n:'Galaxia de Andrómeda',ra:10.6847,de:41.2687,c:'And'},
    32:{n:'',ra:10.6743,de:40.8652,c:'And'},
    33:{n:'Galaxia del Triángulo',ra:23.4621,de:30.6600,c:'Tri'},
    34:{n:'',ra:40.5313,de:42.7614,c:'Per'},
    35:{n:'',ra:92.2708,de:24.3358,c:'Gem'},
    36:{n:'',ra:84.0846,de:34.1353,c:'Aur'},
    37:{n:'',ra:88.0742,de:32.5453,c:'Aur'},
    38:{n:'',ra:81.9250,de:35.8342,c:'Aur'},
    39:{n:'',ra:322.9375,de:48.4344,c:'Cyg'},
    40:{n:'Winnecke 4',ra:185.5521,de:58.0828,c:'UMa'},
    41:{n:'',ra:101.5042,de:-20.7167,c:'CMa'},
    42:{n:'Nebulosa de Orión',ra:83.8221,de:-5.3911,c:'Ori'},
    43:{n:'',ra:83.8804,de:-5.2700,c:'Ori'},
    44:{n:'El Pesebre',ra:130.0958,de:19.6722,c:'Cnc'},
    45:{n:'Las Pléyades',ra:56.7500,de:24.1167,c:'Tau'},
    46:{n:'',ra:115.4375,de:-14.8167,c:'Pup'},
    47:{n:'',ra:114.1479,de:-14.4989,c:'Pup'},
    48:{n:'',ra:123.4292,de:-5.7500,c:'Hya'},
    49:{n:'',ra:187.4447,de:8.0004,c:'Vir'},
    50:{n:'',ra:105.6708,de:-8.3378,c:'Mon'},
    51:{n:'Galaxia del Remolino',ra:202.4696,de:47.1952,c:'CVn'},
    52:{n:'',ra:351.2000,de:61.5931,c:'Cas'},
    53:{n:'',ra:198.2304,de:18.1681,c:'Com'},
    54:{n:'',ra:283.7638,de:-30.4797,c:'Sgr'},
    55:{n:'',ra:294.9988,de:-30.9647,c:'Sgr'},
    56:{n:'',ra:289.1483,de:30.1834,c:'Lyr'},
    57:{n:'Nebulosa del Anillo',ra:283.3963,de:33.0293,c:'Lyr'},
    58:{n:'',ra:189.4315,de:11.8181,c:'Vir'},
    59:{n:'',ra:190.5097,de:11.6469,c:'Vir'},
    60:{n:'',ra:190.9166,de:11.5526,c:'Vir'},
    61:{n:'',ra:185.4788,de:4.4736,c:'Vir'},
    62:{n:'',ra:255.3033,de:-30.1122,c:'Oph'},
    63:{n:'Galaxia del Girasol',ra:198.9556,de:42.0292,c:'CVn'},
    64:{n:'Galaxia del Ojo Negro',ra:194.1821,de:21.6828,c:'Com'},
    65:{n:'',ra:169.7331,de:13.0923,c:'Leo'},
    66:{n:'',ra:170.0625,de:12.9916,c:'Leo'},
    67:{n:'',ra:132.8250,de:11.8139,c:'Cnc'},
    68:{n:'',ra:189.8666,de:-26.7442,c:'Hya'},
    69:{n:'',ra:277.8463,de:-32.3481,c:'Sgr'},
    70:{n:'',ra:280.8030,de:-32.2921,c:'Sgr'},
    71:{n:'',ra:298.4438,de:18.7792,c:'Sge'},
    72:{n:'',ra:313.3654,de:-12.5372,c:'Aqr'},
    73:{n:'',ra:314.7500,de:-12.6333,c:'Aqr'},
    74:{n:'',ra:24.1741,de:15.7836,c:'Psc'},
    75:{n:'',ra:301.5202,de:-21.9223,c:'Sgr'},
    76:{n:'Nebulosa Little Dumbbell',ra:25.5821,de:51.5753,c:'Per'},
    77:{n:'',ra:40.6696,de:-0.0133,c:'Cet'},
    78:{n:'',ra:86.6908,de:0.0792,c:'Ori'},
    79:{n:'',ra:81.0442,de:-24.5242,c:'Lep'},
    80:{n:'',ra:244.2600,de:-22.9761,c:'Sco'},
    81:{n:'Galaxia de Bode',ra:148.8882,de:69.0653,c:'UMa'},
    82:{n:'Galaxia del Cigarro',ra:148.9684,de:69.6797,c:'UMa'},
    83:{n:'',ra:204.2538,de:-29.8656,c:'Hya'},
    84:{n:'',ra:186.2656,de:12.8870,c:'Vir'},
    85:{n:'',ra:186.3503,de:18.1912,c:'Com'},
    86:{n:'',ra:186.5492,de:12.9463,c:'Vir'},
    87:{n:'',ra:187.7059,de:12.3911,c:'Vir'},
    88:{n:'',ra:187.9967,de:14.4204,c:'Com'},
    89:{n:'',ra:188.9160,de:12.5563,c:'Vir'},
    90:{n:'',ra:189.2076,de:13.1629,c:'Vir'},
    91:{n:'',ra:188.8600,de:14.4964,c:'Com'},
    92:{n:'',ra:259.2808,de:43.1361,c:'Her'},
    93:{n:'',ra:116.1167,de:-23.8567,c:'Pup'},
    94:{n:'',ra:192.7213,de:41.1203,c:'CVn'},
    95:{n:'',ra:160.9902,de:11.7037,c:'Leo'},
    96:{n:'',ra:161.6906,de:11.8199,c:'Leo'},
    97:{n:'Nebulosa del Búho',ra:168.6987,de:55.0190,c:'UMa'},
    98:{n:'',ra:183.4514,de:14.9003,c:'Com'},
    99:{n:'',ra:184.7067,de:14.4164,c:'Com'},
    100:{n:'',ra:185.7286,de:15.8225,c:'Com'},
    101:{n:'Galaxia del Molinete',ra:210.8025,de:54.3488,c:'UMa'},
    102:{n:'Galaxia del Huso',ra:226.6231,de:55.7633,c:'Dra'},
    103:{n:'',ra:23.3417,de:60.6583,c:'Cas'},
    104:{n:'Galaxia del Sombrero',ra:189.9976,de:-11.6231,c:'Vir'},
    105:{n:'',ra:161.9569,de:12.5817,c:'Leo'},
    106:{n:'',ra:184.7397,de:47.3040,c:'CVn'},
    107:{n:'',ra:248.1329,de:-13.0537,c:'Oph'},
    108:{n:'',ra:167.8792,de:55.6742,c:'UMa'},
    109:{n:'',ra:179.4001,de:53.3747,c:'UMa'},
    110:{n:'',ra:10.0919,de:41.6853,c:'And'}
  };
  // ═══════════════════════════════════════════════════════════════════════
  // ASTRONOMÍA DE POSICIÓN
  // ═══════════════════════════════════════════════════════════════════════
  // Los algoritmos de Meeus (día juliano, Sol, Luna, alt/az, refracción) y la
  // conversión de hora local de la base a UTC viven en BitacoraAstro
  // (bitacora-astro.js), fuente única con el formulario de la ficha. Antes
  // estaban duplicados aquí y allí, y las dos copias habían divergido en la
  // refracción del Sol y la Luna. Test: scripts/test_astro.js.
  function rev(x){ return ((x%360)+360)%360; }

  // ═══════════════════════════════════════════════════════════════════════
  // PARSERS DE COORDENADAS Y NOMBRE DE OBJETO
  // ═══════════════════════════════════════════════════════════════════════
  // "M30", "Messier 30", "m 30" -> 30 ; si no es Messier -> null
  function messierNumber(txt){
    var m=txt.trim().toLowerCase().replace(/\s+/g,'').match(/^(?:m|messier)(\d{1,3})$/);
    return m ? parseInt(m[1],10) : null;
  }
  // Parsers/formatos de RA/Dec: fuente única en BitacoraBase (compartida con el
  // simulador de ocular). base.js se carga antes que este archivo.
  var parseRA   = BitacoraBase.parseRA,
      parseDec  = BitacoraBase.parseDec,
      formatRA  = BitacoraBase.formatRA,
      formatDec = BitacoraBase.formatDec;

  // ═══════════════════════════════════════════════════════════════════════
  // CATÁLOGO DE ESTRELLAS DE CARBONO (Astronomical League)
  // ═══════════════════════════════════════════════════════════════════════
  // Se carga desde estrellas-carbono-datos.js (window.BITACORA_CARBONO). Sus
  // coordenadas vienen en sexagesimal ("HH MM SS" / "±DD MM SS"); aquí se pasan
  // a GRADOS, que es como el formulario maneja RA/Dec internamente. Así una
  // estrella de carbono se resuelve con NUESTRAS coordenadas, sin depender de
  // SIMBAD ni de tener sesión iniciada (funciona en la página pública).
  function sxRAaGrados(s){ var p=String(s).trim().split(/\s+/).map(parseFloat); return rev(((p[0]||0)+(p[1]||0)/60+(p[2]||0)/3600)*15); }
  function sxDecaGrados(s){ var t=String(s).trim(), sg=/^-/.test(t)?-1:1, p=t.replace(/^[+-]/,'').split(/\s+/).map(parseFloat); return sg*((p[0]||0)+(p[1]||0)/60+(p[2]||0)/3600); }
  var CARBONO = (window.BITACORA_CARBONO||[]).map(function(e){
    return { nombre:e.nombre, id:e.id, cons:e.constelacion, ra:sxRAaGrados(e.ra), dec:sxDecaGrados(e.dec), mag:e.mag, subtipo:e.tipo };
  });
  // Busca una estrella de carbono por su nombre o identificador exacto.
  function carbonoPorNombre(txt){
    var q=(txt||'').trim().toLowerCase(); if(!q) return null;
    for(var i=0;i<CARBONO.length;i++){
      if(CARBONO[i].nombre.toLowerCase()===q || String(CARBONO[i].id).toLowerCase()===q) return CARBONO[i];
    }
    return null;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ESTADO Y REFERENCIAS AL DOM
  // ═══════════════════════════════════════════════════════════════════════
  var $=function(id){return document.getElementById(id);};
  var objInput=$('obj'), suggestBox=$('suggest'), objStatus=$('objStatus'),
      radecBox=$('radecBox'), raManual=$('raManual'), decManual=$('decManual'),
      submitBtn=$('submitBtn'), jsonOut=$('jsonOut'), jsonArea=$('jsonArea');

  var resolved=null; // {tipo:'messier'|'carbono'|'otro', num, nombre, ra, dec, cons, etiqueta}

  // ═══════════════════════════════════════════════════════════════════════
  // RESOLUCIÓN + VALIDACIÓN DEL OBJETO
  // ═══════════════════════════════════════════════════════════════════════
  function setStatus(el,cls,txt){ el.className='status '+cls; el.textContent=txt; }

  function resolveObject(){
    var txt=objInput.value.trim();
    resolved=null; radecBox.classList.remove('show');
    // Las que trajo SIMBAD son de otro nombre: ya no valen para este.
    if(coordsAuto && coordsDe!==txt){ raManual.value=''; decManual.value=''; coordsAuto=false; }
    // Messier, carbono o vacío no consultan SIMBAD: se cancela lo que vaya en camino.
    if(txt===''){ resolutorCoords.programar(''); setStatus(objStatus,'info','Escribe un objeto Messier (M1–M110), una estrella de carbono o un NGC/IC.'); recompute(); return; }

    var mn=messierNumber(txt);
    if(mn!==null){
      resolutorCoords.programar('');
      if(mn>=1 && mn<=110 && MESSIER[mn]){
        var o=MESSIER[mn];
        var et='M'+mn+(o.n?' · '+o.n:'')+' ('+o.c+')';
        resolved={tipo:'messier',num:mn,nombre:o.n,ra:o.ra,dec:o.de,cons:o.c,etiqueta:et};
        setStatus(objStatus,'ok','✓ '+et);
      } else {
        setStatus(objStatus,'err','✗ M'+mn+' no existe: el catálogo Messier llega hasta M110.');
      }
      recompute(); return;
    }
    // ¿Es una estrella de carbono del catálogo? Si el nombre coincide, se
    // resuelve con NUESTRAS coordenadas (sin SIMBAD ni login) y se deja la caja
    // de RA/Dec oculta, igual que con un Messier.
    var carb=carbonoPorNombre(txt);
    if(carb){
      resolutorCoords.programar('');
      var etc='estrella de carbono'+(carb.cons?' · '+carb.cons:'');
      resolved={tipo:'carbono',num:null,nombre:carb.nombre,ra:carb.ra,dec:carb.dec,cons:carb.cons,etiqueta:carb.nombre,mag:carb.mag};
      setStatus(objStatus,'ok','✓ '+carb.nombre+' — '+etc+(carb.mag!=null?' · mag ≈ '+String(carb.mag).replace('.',','):'')+'.');
      recompute(); return;
    }
    // No es Messier ni estrella de carbono: aceptamos como NGC/IC/otro y pedimos RA/Dec
    radecBox.classList.add('show');
    var ra=parseRA(raManual.value), dec=parseDec(decManual.value);
    if(ra!==null && dec!==null){
      resolved={tipo:'otro',num:null,nombre:txt,ra:ra,dec:dec,cons:null,etiqueta:txt+' (coordenadas manuales)'};
      setStatus(objStatus,'ok','✓ '+txt+' — usando las coordenadas introducidas.');
    } else {
      setStatus(objStatus,'info','“'+txt+'” no es Messier. Introduce su RA y Dec para poder calcular su posición.');
      // Autocompletado: si las cajetillas están vacías, se buscan sus RA/Dec en
      // SIMBAD (con una pequeña espera para no consultar en cada tecla).
      resolutorCoords.programar(txt);
    }
    recompute();
  }

  // ── Autocompletado de RA/Dec desde SIMBAD (para objetos no-Messier) ──
  // El ciclo (espera, deduplicado y consulta a Sesame) vive en
  // BitacoraBase.resolutorNombre, compartido con el simulador de oculares. Va
  // directo al CDS; si no contesta, pregunta a /coordenadas del plugin, que no
  // depende de SIMBAD.
  var coordsAuto=false, coordsDe='';   // coordsDe: nombre al que pertenecen
  // ¿Podemos rellenar las cajetillas? Sí si están vacías o si las rellenamos
  // nosotros (coordsAuto); NO si el usuario ha escrito coordenadas a mano.
  function cajetillasLibres(){
    return coordsAuto || (raManual.value.trim()==='' && decManual.value.trim()==='');
  }
  var resolutorCoords = BitacoraBase.resolutorNombre({
    puedeEscribir: cajetillasLibres,
    onResuelto: function(d){
      // El nombre cambió a uno que no consulta SIMBAD (Messier, carbono, vacío).
      if(d.q!==objInput.value.trim()) return;
      raManual.value  = formatRA(d.ra);
      decManual.value = formatDec(d.dec);
      coordsAuto=true; coordsDe=d.q;   // marcadas como auto: se pueden sustituir si cambia el nombre
      BitacoraBase.precalentarObjeto(d.q);   // el servidor consulta los catálogos ahora, no al guardar (#468)
      resolveObject();   // re-resuelve ya con las coordenadas puestas
      setStatus(objStatus,'ok','✓ Coordenadas de “'+d.q+'” encontradas (puedes ajustarlas).');
    },
    onEstado: function(estado, q){
      if(estado==='buscando'){ setStatus(objStatus,'info','Buscando las coordenadas de “'+q+'”…'); }
      else if(estado==='nada'){ setStatus(objStatus,'info','“'+q+'” no se ha encontrado. Introduce su RA y Dec a mano.'); }
      else { setStatus(objStatus,'info','No se pudieron consultar las coordenadas de “'+q+'”. Introduce su RA y Dec a mano.'); }
    }
  });

  // ── Autocompletado ──
  var activeIdx=-1, currentMatches=[];
  function buildSuggestions(){
    var txt=objInput.value.trim().toLowerCase();
    suggestBox.style.display='none'; currentMatches=[]; activeIdx=-1;
    if(txt.length<1) return;
    var num=txt.replace(/[^0-9]/g,'');
    var matches=[];
    // Objetos Messier (por número o nombre), hasta 7.
    for(var k=1;k<=110;k++){
      var o=MESSIER[k], label='M'+k, hay=(o.n||'').toLowerCase();
      if((num && String(k).indexOf(num)===0) ||
         (hay && hay.indexOf(txt)>=0) ||
         label.toLowerCase().indexOf(txt.replace(/\s/g,''))===0){
        matches.push({valor:'M'+k, label:'M'+k+(o.n?' · '+o.n:''), cons:o.c});
        if(matches.length>=7) break;
      }
    }
    // Estrellas de carbono (por nombre o constelación), hasta completar 12.
    var qc=txt.replace(/\s+/g,' ');
    for(var i=0;i<CARBONO.length && matches.length<12;i++){
      var c=CARBONO[i];
      if(c.nombre.toLowerCase().indexOf(qc)>=0 || (c.cons||'').toLowerCase().indexOf(qc)>=0){
        matches.push({valor:c.nombre, label:c.nombre+' · estrella de carbono', cons:c.cons||''});
      }
    }
    if(!matches.length) return;
    currentMatches=matches;
    suggestBox.innerHTML='';
    matches.forEach(function(m,i){
      var b=document.createElement('button'); b.type='button';
      b.innerHTML='<span>'+m.label+'</span><span class="cons">'+(m.cons||'')+'</span>';
      b.addEventListener('mousedown',function(e){ e.preventDefault(); objInput.value=m.valor;
        suggestBox.style.display='none'; resolveObject(); });
      suggestBox.appendChild(b);
    });
    suggestBox.style.display='block';
  }
  objInput.addEventListener('input',function(){ buildSuggestions(); resolveObject(); });
  objInput.addEventListener('keydown',function(e){
    if(suggestBox.style.display!=='block') return;
    var btns=suggestBox.querySelectorAll('button');
    if(e.key==='ArrowDown'){e.preventDefault();activeIdx=Math.min(activeIdx+1,btns.length-1);}
    else if(e.key==='ArrowUp'){e.preventDefault();activeIdx=Math.max(activeIdx-1,0);}
    else if(e.key==='Enter'&&activeIdx>=0){e.preventDefault();btns[activeIdx].dispatchEvent(new MouseEvent('mousedown'));return;}
    else if(e.key==='Escape'){suggestBox.style.display='none';return;}
    btns.forEach(function(b,i){b.classList.toggle('active',i===activeIdx);});
  });
  objInput.addEventListener('blur',function(){ setTimeout(function(){suggestBox.style.display='none';},150); });
  // Al escribir RA/Dec a mano se desactiva el autocompletado (no las pisamos).
  raManual.addEventListener('input',function(){ coordsAuto=false; resolveObject(); });
  decManual.addEventListener('input',function(){ coordsAuto=false; resolveObject(); });

  // (El mapa, la fecha y el cálculo del cielo se han movido al formulario de
  // datos de ficha. Aquí solo se registra el CONTENIDO de la observación.)

  // ═══════════════════════════════════════════════════════════════════════
  // CÁLCULO EN TIEMPO REAL
  // ═══════════════════════════════════════════════════════════════════════
  // Tramo de audio (ADR 0005): hh:mm:ss (hh opcional) ↔ segundos enteros.
  function audioHhmmssASegundos(txt){
    var t=String(txt||'').trim();
    if(t==='') return null;
    var p=t.split(':').map(function(x){ return parseInt(x,10); });
    if(p.length<2||p.length>3||p.some(isNaN)) return null;
    if(p.length===2) return p[0]*60+p[1];
    return p[0]*3600+p[1]*60+p[2];
  }
  function audioSegundosAHhmmss(seg){
    if(seg==null) return '';
    var s=Math.max(0,parseInt(seg,10)||0);
    var h=Math.floor(s/3600), m=Math.floor((s%3600)/60), sg=s%60;
    var mmss=(m<10?'0':'')+m+':'+(sg<10?'0':'')+sg;
    return h>0 ? h+':'+mmss : mmss;
  }
  function fmtDeg(v){ return (v>=0?'+':'−')+Math.abs(v).toFixed(1)+'°'; }
  function fmtAz(v){
    var dirs=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSO','SO','OSO','O','ONO','NO','NNO'];
    return v.toFixed(1)+'° <small>'+dirs[Math.round(v/22.5)%16]+'</small>';
  }
  // Viaje elegido (la sesión de esa noche) y base elegida a mano, solo si el
  // viaje no registró la suya.
  var viajeSel=null;
  var baseSel=null, basesCargadas=false, listaBases=[];
  var astroActual=null;   // {lat,lon,objAlt,objAz,sunAlt,moonAlt,fechaHoraUTC,fechaHoraLocal} o null

  // El lugar es del VIAJE: se sale una noche desde un sitio, no se cambia de
  // sitio objeto a objeto. La regla (y la excepción del viaje sin base) vive en
  // BitacoraBase, probada en scripts/test_lugar_observacion.js.
  function lugarActual(){ return BitacoraBase.lugarDeObservacion(viajeSel, baseSel); }

  // Calcula alt/az del objeto, el Sol y la Luna desde la base + fecha + hora, y
  // pinta la previsualización. Devuelve el objeto de astrometría o null.
  function calcularAstro(){
    var prev=$('astroPreview');
    var base=lugarActual().base;
    astroActual=null;
    if(prev) prev.hidden=true;
    if(!base || !resolved) return null;
    var fecha=$('fechaObs')?$('fechaObs').value:'', hora=$('horaObs')?$('horaObs').value:'';
    if(!fecha) return null;
    var fechaHoraLocal = fecha+'T'+(hora||'00:00');
    // El módulo devuelve null si falta cualquier dato (base a medias, objeto sin
    // coordenadas): aquí no hace falta volver a comprobarlos.
    var p = BitacoraAstro.posiciones({
      fechaHoraLocal: fechaHoraLocal, tz: base.tz||'',
      lat: base.lat, lon: base.lon, ra: resolved.ra, dec: resolved.dec
    });
    if(!p) return null;
    astroActual={
      lat:parseFloat(base.lat), lon:parseFloat(base.lon),
      objAlt:p.objeto.alt, objAz:p.objeto.az,
      sunAlt:p.sol.alt, moonAlt:p.luna.alt,
      fechaHoraLocal: fechaHoraLocal,
      fechaHoraUTC: p.utc
    };
    if(prev){
      $('apObj').innerHTML = fmtDeg(astroActual.objAlt)+' / '+fmtAz(astroActual.objAz);
      $('apSun').innerHTML = fmtDeg(astroActual.sunAlt);
      $('apMoon').innerHTML= fmtDeg(astroActual.moonAlt);
      prev.hidden=false;
    }
    return astroActual;
  }

  var lastComputed=null;
  // Observación lista cuando hay objeto resuelto, observador, fecha, telescopio
  // y VIAJE: toda observación pertenece a una salida, y sin salida no se guarda.
  // El lugar sigue siendo OPCIONAL: si lo hay (del viaje, o del selector cuando
  // el viaje no lo registró) se calcula y adjunta la astrometría; si no, se
  // registra sin altitud/azimut.
  function recompute(){
    if(typeof actualizarExplNombre==='function') actualizarExplNombre();
    refrescarAvisoViaje();   // el aviso no espera al objeto ni al telescopio
    var lugar=lugarActual();
    // El selector de base solo asoma cuando el viaje no dice desde dónde se
    // observaba: es la única forma de seguir calculando alt/az en ese caso.
    if($('baseCampo')) $('baseCampo').hidden = !lugar.pedirBase;
    lastComputed=null; submitBtn.disabled=true; jsonOut.classList.remove('show');
    var haveObj=resolved!==null, haveObs=$('observer').value.trim()!=='';
    var haveFecha=(!!$('fechaObs') && $('fechaObs').value!=='');
    var haveTele=telescopioNombre!=='';   // telescopio SIEMPRE de la flota (o heredado)
    // Con el botón gris, decir qué falta: si no, parece roto (auditoría UX F5).
    var falta=[[haveObj,'objeto'],[haveObs,'observador'],[haveFecha,'fecha'],
               [haveTele,'telescopio de tu flota'],[!lugar.faltaViaje,'viaje']]
      .filter(function(c){ return !c[0]; }).map(function(c){ return c[1]; });
    if($('faltaNote')) $('faltaNote').textContent = falta.length ? 'Falta: '+falta.join(', ')+'.' : '';
    if(falta.length){ return; }
    var cielo = cieloCtrl ? cieloCtrl.leer() : { sqm:null, clase:null, etiqueta:null };
    var transp = transpCtrl ? transpCtrl.leer() : { ir:null, etiqueta:null };
    var astro = calcularAstro();   // null si no hay base
    lastComputed={
      objeto:resolved.etiqueta, tipo:resolved.tipo, num:resolved.num,
      cons:resolved.cons||'', nombre:resolved.nombre||'',
      ra:resolved.ra, dec:resolved.dec,
      observador:$('observer').value.trim(), telescopio:telescopioNombre,
      telescopioId: telescopioIdSel,
      viajeId: viajeSel ? viajeSel.id : null,
      baseId: lugar.base ? lugar.base.id : null,
      fechaObservacion:($('fechaObs')?$('fechaObs').value:''),
      horaObservacion:($('horaObs')?$('horaObs').value:''),
      cieloSqm: cielo.sqm, cieloBortle: cielo.clase, cieloBortleEtiqueta: cielo.etiqueta,
      cieloIr: transp.ir, cieloTransparencia: transp.etiqueta,
      seeing: ($('seeing') && $('seeing').value !== '') ? parseInt($('seeing').value, 10) : null,
      audioUrl: $('audioUrl') ? $('audioUrl').value.trim() : '',
      audioEpisodioUrl: $('audioEpisodioUrl') ? $('audioEpisodioUrl').value.trim() : '',
      audioInicio: $('audioInicio') ? audioHhmmssASegundos($('audioInicio').value) : null,
      audioFin: $('audioFin') ? audioHhmmssASegundos($('audioFin').value) : null
    };
    // Astrometría (solo si hay base): el servidor la usa para sembrar la ficha.
    if(astro){
      lastComputed.lat=astro.lat; lastComputed.lon=astro.lon;
      lastComputed.objAlt=astro.objAlt; lastComputed.objAz=astro.objAz;
      lastComputed.sunAlt=astro.sunAlt; lastComputed.moonAlt=astro.moonAlt;
      lastComputed.fechaHoraLocal=astro.fechaHoraLocal; lastComputed.fechaHoraUTC=astro.fechaHoraUTC;
    }
    Object.assign(lastComputed, BitacoraBase.serializarResultado(resultadoEstado));
    submitBtn.disabled=false;
  }

  // ── Resultado: Visto / No visto (#395) ──
  // El estado vive en resultadoEstado (la lógica, en BitacoraBase) y los radios
  // solo lo pintan. Los campos de «No visto» se ocultan con `hidden`, sin
  // animación ni foco movido, y siguen en el DOM: volver a «Visto» y de nuevo a
  // «No visto» no pierde lo marcado, y al guardar solo viaja lo que diga el estado.
  var resultadoBloque=$('resultadoBloque'), noVistoCampos=$('noVistoCampos');
  var tituloOculares=$('tituloOculares'), ayudaExploracion=$('ayudaExploracion');
  var resultadoEstado=BitacoraBase.resultadoInicial();
  function radioResultado(nombre,valor){
    return resultadoBloque.querySelector('input[name="'+nombre+'"][value="'+valor+'"]');
  }
  function pintarResultado(){
    if(!resultadoBloque) return;
    var est=resultadoEstado, t=BitacoraBase.textosResultado(est.visto, !!editandoId);
    radioResultado('resultado', est.visto?'visto':'no_visto').checked=true;
    radioResultado('subtipo', est.subtipo).checked=true;
    var marcado=resultadoBloque.querySelector('input[name="motivo"]:checked');
    if(marcado) marcado.checked=false;
    if(est.motivo) radioResultado('motivo', est.motivo).checked=true;
    noVistoCampos.hidden=est.visto;
    submitBtn.textContent=t.boton;
    if(tituloOculares) tituloOculares.textContent=t.tituloOculares;
    if(ayudaExploracion) ayudaExploracion.textContent=t.ayudaExploracion;
  }
  function aplicarResultado(est){ resultadoEstado=est; pintarResultado(); recompute(); }
  if(resultadoBloque){
    resultadoBloque.addEventListener('click',function(e){
      var i=e.target;
      if(!i || i.tagName!=='INPUT') return;
      if(i.name==='motivo'){
        // Un radio no se desmarca solo: otro clic sobre el marcado lo quita.
        resultadoEstado.motivo = (resultadoEstado.motivo===i.value) ? null : i.value;
      } else if(i.name==='subtipo'){ resultadoEstado.subtipo=i.value; }
      else if(i.name==='resultado'){ resultadoEstado.visto=(i.value==='visto'); }
      else return;
      pintarResultado(); recompute();
    });
  }
  $('observer').addEventListener('input',recompute);
  if($('fechaObs')) $('fechaObs').addEventListener('change',recompute);
  if($('horaObs')) $('horaObs').addEventListener('change',recompute);
  ['audioUrl','audioEpisodioUrl','audioInicio','audioFin'].forEach(function(id){
    if($(id)) $(id).addEventListener('input',recompute);
  });

  // Cielo de la sesión: selector Bortle enlazado al SQM (widget compartido).
  var cieloCtrl = (window.BitacoraBase && $('cieloBortle') && $('cieloSqm'))
    ? BitacoraBase.montarCielo($('cieloBortle'), $('cieloSqm')) : null;
  if ($('cieloSqm')) $('cieloSqm').addEventListener('change', recompute);

  // Transparencia (IR) enlazada a su escala etiquetada (widget compartido).
  var transpCtrl = (window.BitacoraBase && BitacoraBase.montarTransparencia && $('transpSel') && $('cieloIr'))
    ? BitacoraBase.montarTransparencia($('transpSel'), $('cieloIr')) : null;
  if ($('cieloIr')) $('cieloIr').addEventListener('change', recompute);

  // Seeing (Antoniadi 1–5): se anota por observación, no por viaje, porque se
  // mide con el ocular puesto y cambia a lo largo de la noche.
  if ($('seeing')) $('seeing').addEventListener('change', recompute);

  // ── Bases de observación (lugares reutilizables del observador) ──
  // Se cargan de /bases (mías + públicas + compartidas conmigo) y se agrupan en el
  // selector. Al elegir una, se recalcula la astrometría (alt/az, Sol, Luna).
  var baseSelect = $('baseSelect');
  function basePorId(id){
    for(var i=0;i<listaBases.length;i++){ if(String(listaBases[i].id)===String(id)) return listaBases[i]; }
    return null;
  }
  function poblarBases(){
    if(!baseSelect) return;
    var mias=[], comp=[];
    listaBases.forEach(function(b){ (b.es_mia?mias:comp).push(b); });
    function opt(b){
      var extra=[]; if(b.altitud_m!=null&&b.altitud_m!=='') extra.push(Math.round(b.altitud_m)+' m');
      if(!b.es_mia&&b.dueno) extra.push(b.dueno);
      return '<option value="'+b.id+'">'+BitacoraBase.esc(b.nombre)+(extra.length?' ('+BitacoraBase.esc(extra.join(' · '))+')':'')+'</option>';
    }
    var html='<option value="">— Sin base (no se calcula altitud/azimut) —</option>';
    if(mias.length){ html+='<optgroup label="Mis bases">'+mias.map(opt).join('')+'</optgroup>'; }
    if(comp.length){ html+='<optgroup label="Compartidas / públicas">'+comp.map(opt).join('')+'</optgroup>'; }
    baseSelect.innerHTML=html;
    if(baseSel) baseSelect.value=String(baseSel.id);
  }
  if(baseSelect){
    baseSelect.addEventListener('change', function(){
      baseSel = baseSelect.value ? basePorId(baseSelect.value) : null;
      recompute();
    });
  }

  // Datos que WordPress inyecta en la página (ver el plugin). Si no existen, el
  // formulario funciona en modo local: solo muestra el JSON, sin guardar.
  //
  // Va aquí arriba y no junto al envío porque el bloque del viaje lo lee al
  // cargar el módulo: `var` se iza sin su valor, así que declararlo más abajo
  // dejaba WP en `undefined` justo en esas líneas y el aviso nacía null.
  var WP = window.BITACORA_WP || null;
  // Guardar o dar de alta un objeto puede encadenar varias consultas del
  // servidor a SIMBAD/VizieR (20 s cada una): el timeout por defecto de api()
  // abortaría guardados que sí terminan. Igual con la subida de imágenes.
  var ESCRITURA_MS = 120000;

  // ── Episodios del feed RSS del observador (issue #178) ──
  // Se piden solo al abrir el fieldset, una vez por carga de página (nunca por
  // cron). Elegir uno autorrellena las dos URLs manuales del tramo de audio.
  var audioDetails = $('audioDetails'), episodiosPedidos = false;
  if (audioDetails) {
    audioDetails.addEventListener('toggle', function(){
      if (!audioDetails.open || episodiosPedidos || !WP || !WP.observadorClave) return;
      episodiosPedidos = true;
      BitacoraBase.api(WP.observadores + '/' + encodeURIComponent(WP.observadorClave) + '/episodios')
        .then(function(res){ return res.ok ? res.data : { episodios: [] }; })
        .then(function(d){
          var episodios = (d && d.episodios) || [];
          if (!episodios.length) { if ($('audioFeedAviso')) $('audioFeedAviso').hidden = false; return; }
          var sel = $('audioFeedSelect');
          episodios.forEach(function(ep, i){
            var opt = document.createElement('option');
            opt.value = i; opt.textContent = ep.titulo || ep.episodioUrl;
            sel.appendChild(opt);
          });
          if ($('audioFeedCampo')) $('audioFeedCampo').hidden = false;
          sel.addEventListener('change', function(){
            if (sel.value === '') return;
            var ep = episodios[parseInt(sel.value, 10)];
            if ($('audioEpisodioUrl')) $('audioEpisodioUrl').value = ep.episodioUrl || '';
            if ($('audioUrl')) $('audioUrl').value = ep.audioUrl || '';
            recompute();
          });
        })
        .catch(function(){ if ($('audioFeedAviso')) $('audioFeedAviso').hidden = false; });
    });
  }

  // ── Viaje de la noche (sesión de observación) ──
  // Toda observación pertenece a una salida, y la salida es OBLIGATORIA: es
  // ella la que dice desde dónde se observaba y la que da casa a la crónica, la
  // meteo y la tripulación. Con la fecha se le pregunta al servidor qué viajes
  // tiene esa noche (la regla del mediodía es suya); si no tiene ninguno, se
  // ofrece darlo de alta aquí mismo. El ciclo (cuándo preguntar, respuestas
  // rezagadas, alta) es de BitacoraBase.
  var viajeBox = $('viajeAviso'), viajeBtn = $('viajeAvisoBtn');
  var listaViajes = [], viajePendiente = null;   // pendiente: id a recuperar en modo edición
  var VIAJES_API = WP ? BitacoraBase.ruta('viajes/de-la-noche') : '';
  function pedirViaje(datos, metodo){
    var q = '?fecha='+encodeURIComponent(datos.fecha)+'&hora='+encodeURIComponent(datos.hora);
    return BitacoraBase.api(VIAJES_API+q, { method:metodo })
      .then(function(res){ if(!res.ok) throw new Error('viaje'); return res.data; });
  }
  function etiquetaViaje(v){
    var nombre = v.nombre || ('Viaje del '+(v.noche||''));
    var partes = [];
    if(v.base_nombre) partes.push(v.base_nombre);
    var m=v.num_no_confirmados||0;   // solo lo visto cuenta como objeto (#396)
    partes.push(v.num_objetos||m ? v.num_objetos+(v.num_objetos===1?' confirmado':' confirmados')+(m?' · '+m+(m===1?' no confirmado':' no confirmados'):'') : 'todavía sin objetos');
    return nombre+' — '+partes.join(' · ');
  }
  // La salida no se elige: el servidor manda la que contiene la hora, así que
  // viene una y esa es. Si vienen dos, sus fichas se pisan —el observador no
  // estuvo en las dos— y la observación se queda SIN viaje hasta que se arreglen
  // las horas: colgarla de una de ellas sería inventarse cuál.
  //
  // En modo edición, el viaje que ya tenía la observación manda sobre la ventana:
  // lo que se guardó es un hecho, no una deducción.
  function elegirViaje(){
    viajeSel = null;
    for(var i=0;i<listaViajes.length;i++){
      if(viajePendiente!=null && String(listaViajes[i].id)===String(viajePendiente)) viajeSel=listaViajes[i];
    }
    if(!viajeSel && listaViajes.length===1) viajeSel = listaViajes[0];
    viajePendiente = null;
  }
  var avisoViaje = (WP && window.BitacoraBase && BitacoraBase.avisoViaje && viajeBox)
    ? BitacoraBase.avisoViaje({
        consultar: function(d){ return pedirViaje(d,'GET').then(function(j){ return j.viajes||[]; }); },
        alta:      function(d){ return pedirViaje(d,'POST').then(function(j){ return j.viaje; }); },
        onEstado: function(estado, viajes){
          listaViajes = viajes || [];
          viajeSel = null;
          if(estado==='con-viaje') elegirViaje();
          // Qué se dice y con qué cara lo decide BitacoraBase, en el mismo
          // lenguaje que el objeto que resuelve SIMBAD: línea .status y un ✓.
          var m = BitacoraBase.mensajeViaje(estado, listaViajes.map(etiquetaViaje));
          if(viajeBtn) viajeBtn.hidden = !m.alta;
          viajeBox.hidden = m.oculto;
          if(m.oculto) return;
          viajeBox.className = 'status '+m.clase;
          viajeBox.textContent = m.texto;   // texto plano: nada que escapar
          // Solo con respuesta firme: recompute() vuelve a preguntar, y en
          // 'error' la pregunta se rearma —dos estados que se llamarían entre sí
          // sin parar. Sin viaje el formulario ya queda bloqueado por sí solo.
          if(estado==='con-viaje' || estado==='sin-viaje') recompute();
        }
      })
    : null;
  if(viajeBtn && avisoViaje){
    viajeBtn.addEventListener('click', function(){
      viajeBtn.disabled = true;
      avisoViaje.registrar()
        .catch(function(){
        viajeBox.className='status err';
        viajeBox.textContent='No se pudo dar de alta el viaje. Inténtalo de nuevo.';
      })
        .then(function(){ viajeBtn.disabled = false; });
    });
  }
  // La fecha y la hora son lo único que sitúa la observación en una noche; este
  // es el punto por el que pasan las dos, así que aquí se refresca el selector.
  function refrescarAvisoViaje(){
    if(!avisoViaje) return;
    avisoViaje.actualizar(
      $('fechaObs') ? $('fechaObs').value : '',
      $('horaObs') ? $('horaObs').value : ''
    );
  }
  function cargarBases(){
    if(!WP) return;
    var API = BitacoraBase.ruta('bases');
    BitacoraBase.api(API)
      .then(function(res){
        var d = res.ok ? res.data : null;
        if(!Array.isArray(d)) return;
        listaBases=d; basesCargadas=true;
        if(basePendiente!=null){ baseSel=basePorId(basePendiente); basePendiente=null; }
        poblarBases(); recompute();
      })
      .catch(function(){ /* sin bases: se registra sin ubicación */ });
  }
  var basePendiente=null;   // id a preseleccionar en modo edición

  // Selector de telescopio: SIEMPRE de la flota (sin texto libre). Al elegir uno,
  // guarda su id/nombre y recalcula la óptica de todas las entradas. La opción
  // "__legacy__" (registros antiguos con telescopio fuera de la flota) conserva el
  // nombre sin id, y en esas entradas "Generar" queda deshabilitado.
  var scopeSelect = $('scopeSelect');
  if (scopeSelect) {
    scopeSelect.addEventListener('change', function () {
      if (scopeSelect.value === '__legacy__') {
        telescopioSel = null; telescopioIdSel = null;   // se conserva telescopioNombre
      } else if (scopeSelect.value) {
        telescopioSel = piezaPorId('telescopios', scopeSelect.value);
        // Sin pieza en la lista es la opción «(ya no disponible)»: conserva su id y nombre.
        telescopioIdSel = telescopioSel ? telescopioSel.id : scopeSelect.value;
        telescopioNombre = telescopioSel ? nombrePieza(telescopioSel) : telescopioNombre;
      } else {
        telescopioSel = null; telescopioIdSel = null; telescopioNombre = '';
      }
      avisarPrestadas();
      recompute();
      if (entradasBox) {
        Array.prototype.forEach.call(entradasBox.querySelectorAll('.entry'), function (el) { recalcEntrada(el, false); });
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENVÍO: por ahora, genera el bloque de datos de la observación
  // ═══════════════════════════════════════════════════════════════════════
  // ═══════════════════════════════════════════════════════════════════════
  // EQUIPO DEL OBSERVADOR ("Mi flota"): telescopio + oculares + auxiliares.
  // Al elegir telescopio y, por entrada, ocular (y opcionalmente hasta
  // dos auxiliares), se autocalculan aumento, pupila de salida y campo real
  // (todos editables).
  //   aumentos = focal_efectiva / focal_ocular     (la efectiva la da BitacoraEquipo)
  //   pupila   = apertura / aumentos     campo_real = campo_aparente / aumentos
  // ═══════════════════════════════════════════════════════════════════════
  var flota = { telescopios: [], oculares: [], auxiliares: [] };
  var flotaCargada = false;
  var telescopioSel = null;             // telescopio elegido (objeto) o null
  var telescopioIdSel = null;           // su id (para guardar en la observación)
  var telescopioNombre = '';            // nombre a guardar (de la flota o heredado)
  var telescopioIdPendiente = null;     // id a preseleccionar (modo edición)

  function piezaPorId(cat, id) {
    var arr = flota[cat] || [];
    for (var i = 0; i < arr.length; i++) { if (String(arr[i].id) === String(id)) return arr[i]; }
    return null;
  }
  // Nombre, etiquetas del selector y grupos: fuente única en BitacoraEquipo (#496).
  var nombrePieza = BitacoraEquipo.nombrePieza;

  // Rellena un <select> con una categoría de la flota (value = id). `noDisp`
  // ({id, nombre}): pieza guardada que ya no está en la lista, para no perderla.
  function llenarSelect(sel, cat, placeholder, noDisp) {
    if (!sel) return;
    sel.innerHTML = BitacoraEquipo.opcionesHtml(cat, flota[cat], placeholder, noDisp);
  }

  // Cálculo óptico. 'auxs' es la lista de ópticas auxiliares montadas, EN ORDEN
  // (la primera, la más cercana al telescopio); los huecos vacíos se ignoran.
  // Devuelve { aumento, pupila, campoReal(grados) } o null.
  function calcularOptica(tele, ocular, auxs) {
    if (!tele || !ocular) return null;
    var Ftel = parseFloat(tele.focal_mm), fo = parseFloat(ocular.focal_mm);
    if (!(Ftel > 0) || !(fo > 0)) return null;
    var D = parseFloat(tele.apertura_mm), afov = parseFloat(ocular.campo_aparente);
    // La focal efectiva sale del helper compartido con el simulador: es el único
    // sitio donde vive la regla de encadenarlas (y el que tiene en cuenta la
    // extensión fija en mm, no solo el factor).
    var Fef = BitacoraEquipo.focalConAuxiliares(Ftel, auxs || []);
    if (!(Fef > 0)) return null;
    var aumento = Fef / fo;
    return {
      aumento: Math.round(aumento),
      pupila: (D > 0) ? Math.round((D / aumento) * 10) / 10 : null,
      campoReal: (afov > 0) ? Math.round((afov / aumento) * 100) / 100 : null
    };
  }

  // Las dos ópticas auxiliares de una entrada, EN ORDEN de montaje. Devuelve la
  // lista con sus huecos (null donde no hay nada): así el orden de los elegidos se
  // respeta, que es lo que decide el resultado cuando alguna trae extensión fija.
  function auxsDe(el) {
    var s1 = el.querySelector('.e-auxiliar'), s2 = el.querySelector('.e-auxiliar2');
    return [
      (s1 && s1.value) ? piezaPorId('auxiliares', s1.value) : null,
      (s2 && s2.value) ? piezaPorId('auxiliares', s2.value) : null
    ];
  }

  // Recalcula (y rellena) los campos ópticos de una entrada a partir de su
  // ocular/auxiliares y del telescopio elegido. Con 'ponerTitulo', también fija el
  // nombre del ocular. Solo actúa cuando hay telescopio y ocular seleccionados.
  function recalcEntrada(el, ponerTitulo) {
    var so = el.querySelector('.e-ocular');
    var ocular = (so && so.value) ? piezaPorId('oculares', so.value) : null;
    if (ponerTitulo && ocular) {
      var tit = el.querySelector('.e-titulo');
      if (tit) tit.value = nombrePieza(ocular);
    }
    if (!telescopioSel || !ocular) return;
    var r = calcularOptica(telescopioSel, ocular, auxsDe(el));
    if (!r) return;
    el.querySelector('.e-aumento').value = (r.aumento != null) ? r.aumento : '';
    if (r.campoReal != null) el.querySelector('.e-campo').value = fmtCampo(r.campoReal);
    if (r.pupila != null) el.querySelector('.e-pupila').value = r.pupila;
    if (typeof recompute === 'function') recompute();
  }

  // Rellena (una sola vez) los selects de equipo de una entrada y aplica la
  // preselección guardada (modo edición: en._ocuPre / _auxPre / _aux2Pre).
  function poblarEntrada(el) {
    if (!flotaCargada) return;
    var pob = function (sel, cat, placeholder, pre) {
      if (!sel || sel._pob) return;
      llenarSelect(sel, cat, placeholder, sinDisponible(cat, pre, function () {
        var t = el.querySelector('.e-titulo');
        return (t && t.value.trim()) || (cat === 'oculares' ? 'Ocular' : 'Auxiliar');
      }));
      sel._pob = true;
      if (pre) sel.value = String(pre);
    };
    var so = el.querySelector('.e-ocular'), nueva = !so._pob;
    pob(so, 'oculares', '— Elige un ocular —', el._ocuPre);
    // Ocular heredado al encadenar (el nombre no viaja entre campos): por defecto,
    // el nombre comercial. Solo al poblar, para no pisar lo que se borre a mano.
    var tit = el.querySelector('.e-titulo');
    if (nueva && so.value && tit && !tit.value.trim() && !editandoId) {
      var oc = piezaPorId('oculares', so.value);
      if (oc) tit.value = nombrePieza(oc);
    }
    pob(el.querySelector('.e-auxiliar'), 'auxiliares', '— Sin auxiliar —', el._auxPre);
    pob(el.querySelector('.e-auxiliar2'), 'auxiliares', '— Sin segundo auxiliar —', el._aux2Pre);
    avisarPrestadas();
  }

  // Pieza guardada que la lista cargada ya no trae (su dueño dejó de compartir o la
  // borró): se conserva como opción «(ya no disponible)» en vez de vaciar el
  // selector sin avisar (#496). Solo se juzga si la categoría llegó entera.
  function sinDisponible(cat, id, nombre) {
    if (!id || flotaParcial[cat] || piezaPorId(cat, id)) return undefined;
    return { id: id, nombre: nombre() };
  }

  // El <select> que tiene elegida esta pieza ({tipo, id}), para llevarle el foco.
  function selectorDePieza(pieza) {
    if (pieza.tipo === 'telescopio') return $('scopeSelect');
    var q = pieza.tipo === 'ocular' ? '.e-ocular' : '.e-auxiliar, .e-auxiliar2';
    var hallado = null;
    if (entradasBox) Array.prototype.forEach.call(entradasBox.querySelectorAll(q), function (sel) {
      if (!hallado && String(sel.value) === String(pieza.id)) hallado = sel;
    });
    return hallado;
  }

  // Línea bajo cada selector de equipo cuando lo elegido es de otro (UX-3). Un único
  // sitio la repinta: el selector de telescopio, y cada entrada con sus oculares.
  function avisarPrestadas() {
    var pinta = function (nodo, piezas) { if (nodo) nodo.textContent = BitacoraEquipo.avisoPrestada(piezas); };
    pinta(scopePrestado, [telescopioSel]);
    if (!entradasBox) return;
    Array.prototype.forEach.call(entradasBox.querySelectorAll('.entry'), function (el) {
      pinta(el.querySelector('.e-prestado'), ['.e-ocular', '.e-auxiliar', '.e-auxiliar2'].map(function (q) {
        var sel = el.querySelector(q);
        return sel && sel.value ? piezaPorId(q === '.e-ocular' ? 'oculares' : 'auxiliares', sel.value) : null;
      }));
    });
  }

  // Rellena el select de telescopios y aplica la preselección pendiente.
  //
  // OJO con el orden: la observación y la flota son DOS peticiones en carrera, y
  // esta función la llaman las dos (por sincronizarFlota). Poblar el select se
  // hace una sola vez, pero la preselección puede llegar después —cuando gana la
  // flota, aquí todavía no se sabe qué telescopio tenía la observación—, así que
  // el "ya poblado" no puede cortar la función entera: cortaba la preselección y
  // el telescopio se quedaba sin cargar al editar.
  function poblarTelescopios() {
    var sel = $('scopeSelect');
    if (!sel) return;
    var vacia = !(flota.telescopios && flota.telescopios.length);
    var noDisp = telescopioIdPendiente != null
      ? sinDisponible('telescopios', telescopioIdPendiente, function () { return telescopioNombre || 'Telescopio'; })
      : undefined;
    if (!sel._pob || noDisp) {
      llenarSelect(sel, 'telescopios', vacia ? '— No tienes telescopios en tu flota —' : '— Elige un telescopio de tu flota —', noDisp);
      sel._pob = true;
    }
    // Preselección pendiente (modo edición): telescopio de la flota por id. Si ya
    // no está disponible, la opción «(ya no disponible)» queda elegida y su id se
    // conserva: guardar sin tocarla no la vacía ni la sustituye.
    if (telescopioIdPendiente != null) {
      sel.value = String(telescopioIdPendiente);
      if (sel.value) {
        telescopioSel = piezaPorId('telescopios', telescopioIdPendiente);
        telescopioIdSel = telescopioSel ? telescopioSel.id : (noDisp ? noDisp.id : null);
        telescopioNombre = telescopioSel ? nombrePieza(telescopioSel) : telescopioNombre;
      }
    }
    // Registro antiguo con telescopio fuera de la flota: opción para no perder el
    // nombre (sin id → "Generar" queda deshabilitado en sus entradas). Se añade
    // una sola vez aunque se pase por aquí dos veces (ver la carrera de arriba).
    if ((!sel.value || sel.value === '') && telescopioNombre && !sel.querySelector('option[value="__legacy__"]')) {
      var op = document.createElement('option');
      op.value = '__legacy__'; op.textContent = telescopioNombre + ' (fuera de tu flota)';
      sel.appendChild(op); sel.value = '__legacy__';
    }
    var hint = $('scopeHint');
    if (vacia) {
      if (hint) hint.innerHTML = 'No tienes telescopios en tu flota. Añádelos en <a href="/mi-flota/">Mi flota</a> para poder registrar (y generar la imagen con el simulador).';
    } else if (hint && BitacoraEquipo.hayCompartido(flota)) {
      hint.innerHTML = 'Elige un telescopio de tu flota o de una flota que te hayan compartido, y en cada ocular, una pieza de la lista: los aumentos, la pupila y el campo real se calculan solos. Gestiona tu equipo en <a href="/mi-flota/">Mi flota</a>.';
    }
    telescopioIdPendiente = null;
    avisarPrestadas();
    recompute();
  }

  // Vuelca la flota en la interfaz cuando ya está cargada (y hay DOM listo).
  function sincronizarFlota() {
    if (!flotaCargada) return;
    poblarTelescopios();
    if (entradasBox) {
      Array.prototype.forEach.call(entradasBox.querySelectorAll('.entry'), poblarEntrada);
    }
  }

  // Categorías de la respuesta de /equipo que NO llegaron como lista (carga parcial):
  // de ellas no se puede decir que una pieza «ya no está disponible».
  var flotaParcial = { telescopios: true, oculares: true, auxiliares: true };
  var flotaError = $('flotaError');
  var scopePrestado = $('scopePrestado');   // selector cacheado (registro/)

  // Fallo de carga (UX-7): el formulario sigue con lo que haya y lo dice, con salida.
  function avisarFlota(texto) {
    if (!flotaError) return;
    flotaError.hidden = !texto;
    var t = flotaError.querySelector('.msg');
    if (t) t.textContent = texto || '';
  }

  function cargarFlota() {
    if (!WP) return;
    var API = BitacoraBase.ruta('equipo');
    BitacoraBase.api(API)
      .then(function (res) {
        var d = res.ok ? res.data : null;
        if (!d) { avisarFlota('No se pudo cargar tu equipo. Puedes seguir, pero no podrás elegir telescopio ni oculares de la lista.'); return; }
        var cats = ['telescopios', 'oculares', 'auxiliares'];
        flota = { telescopios: [], oculares: [], auxiliares: [] };
        var faltan = [];
        cats.forEach(function (c) {
          flotaParcial[c] = !Array.isArray(d[c]);
          if (!flotaParcial[c]) flota[c] = d[c]; else faltan.push(c);
        });
        flotaCargada = true;
        avisarFlota(faltan.length ? 'Solo se ha podido cargar parte de tu equipo (faltan: ' + faltan.join(', ') + ').' : '');
        sincronizarFlota();
      })
      .catch(function () { avisarFlota('No se pudo contactar con el servidor para cargar tu equipo.'); });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // MODO EDICIÓN
  // Si la URL trae ?editar=12, cargamos esa observación y el formulario
  // pasa a modificarla (PUT) en lugar de crear una nueva (POST).
  // ═══════════════════════════════════════════════════════════════════════
  // Con ?derivar=12 se carga la nº 12 para copiar lo del mismo campo (#318),
  // pero editandoId se queda a null a propósito: mientras llega esa carga el
  // formulario ya se puede rellenar y enviar, y si eso saliera como edición
  // machacaría la observación de origen, que es justo la que no se toca.
  var editandoId = null, derivandoId = null;
  (function detectarEdicion(){
    var m = window.location.search.match(/[?&]editar=(\d+)/);
    if(m) editandoId = parseInt(m[1],10);
    var d = window.location.search.match(/[?&]derivar=(\d+)/);
    if(d) derivandoId = parseInt(d[1],10);
  })();

  // Los rótulos de crear, tal como venían en el fragmento: derivar (#317) los
  // devuelve a su sitio, así que hay que quedárselos antes de pisarlos.
  var rotulosCrear = null;

  function aplicarModoEdicion(){
    if(!editandoId) return;
    var titulo = document.querySelector('#mw-obs-form h1');
    var sub = titulo ? titulo.querySelector('.sub') : null;
    rotulosCrear = {
      boton:  submitBtn.textContent,
      titulo: titulo ? titulo.childNodes[0].nodeValue : '',
      sub:    sub ? sub.textContent : ''
    };
    submitBtn.textContent = 'Guardar cambios';
    if(titulo){
      titulo.childNodes[0].nodeValue = 'Editar observación nº ' + editandoId + ' ';
      if(sub) sub.textContent = 'Modifica lo que necesites. El cielo se recalcula solo.';
    }
  }

  // Derivar NO es editar (#317): encadenar desde una observación guardada crea
  // una hermana, así que el formulario suelta el modo edición y vuelve a crear
  // (POST). La observación de origen se queda exactamente como estaba guardada.
  // Devuelve el número que se acaba de soltar, o 0 si no se estaba editando.
  function salirModoEdicion(){
    if(!editandoId) return 0;
    var origen = editandoId;
    editandoId = null;
    if(rotulosCrear){
      submitBtn.textContent = rotulosCrear.boton;
      var titulo = document.querySelector('#mw-obs-form h1');
      if(titulo){
        titulo.childNodes[0].nodeValue = rotulosCrear.titulo;
        var sub = titulo.querySelector('.sub');
        if(sub) sub.textContent = rotulosCrear.sub;
      }
    }
    pintarResultado();   // el botón de crear depende del resultado, no del que había
    return origen;
  }

  // Vuelca una observación del servidor en los campos del formulario.
  //
  // OJO con el campo del objeto: hay que escribir el IDENTIFICADOR limpio
  // ("M30"), no la etiqueta ("M30 · Cúmulo de la medusa (Cap)"). El validador
  // solo reconoce identificadores; con la etiqueta lo daría por no-Messier,
  // pediría RA/Dec y el botón nunca se activaría.
  function precargar(obs){
    objInput.value      = obs.objeto || '';
    $('observer').value = obs.observador || '';
    // Telescopio: nombre guardado + id de flota (se preselecciona al cargar la flota;
    // si no casa con la flota, se ofrece como opción heredada "(fuera de tu flota)").
    telescopioNombre = obs.telescopio || '';
    telescopioIdPendiente = obs.telescopio_id ? obs.telescopio_id : null;
    // Detalle (#499): qué equipo ajeno lleva y por qué no calibra. Editar es solo del autor.
    var ajeno = $('equipoAjenoObs');
    if (ajeno) {
      var et = BitacoraEquipo.etiquetasEquipoAjeno(obs).map(function (e) { return '⇄ ' + e.texto; }).join(' · ');
      ajeno.textContent = et ? et + '. ' + BitacoraEquipo.motivoExclusion(obs, true) : '';
    }
    if($('fechaObs') && obs.fecha_observacion) $('fechaObs').value = obs.fecha_observacion;
    if($('horaObs') && obs.hora_observacion) $('horaObs').value = obs.hora_observacion;
    if($('cieloSqm') && obs.cielo_sqm != null && obs.cielo_sqm !== '') {
      $('cieloSqm').value = obs.cielo_sqm;
      if (cieloCtrl) $('cieloSqm').dispatchEvent(new Event('input', { bubbles: true }));
    }
    if($('cieloIr') && obs.cielo_ir != null && obs.cielo_ir !== '') {
      $('cieloIr').value = obs.cielo_ir;
      if (transpCtrl) $('cieloIr').dispatchEvent(new Event('input', { bubbles: true }));
    }
    if($('seeing') && obs.seeing != null && obs.seeing !== '') $('seeing').value = String(obs.seeing);
    if(obs.audio_url) {
      if($('audioUrl')) $('audioUrl').value = obs.audio_url;
      if($('audioEpisodioUrl') && obs.audio_episodio_url) $('audioEpisodioUrl').value = obs.audio_episodio_url;
      if($('audioInicio') && obs.audio_inicio != null) $('audioInicio').value = audioSegundosAHhmmss(obs.audio_inicio);
      if($('audioFin') && obs.audio_fin != null) $('audioFin').value = audioSegundosAHhmmss(obs.audio_fin);
      if($('audioDetails')) $('audioDetails').open = true;
    }
    // Base: se preselecciona al cargar la lista de bases (basePendiente).
    if(obs.base_id){ basePendiente = obs.base_id; if(basesCargadas){ baseSel = basePorId(obs.base_id); if(baseSelect) baseSelect.value=String(obs.base_id); } }
    // Viaje: la lista de esa noche llega con la consulta que dispara la fecha,
    // así que aquí solo se apunta cuál era el suyo (viajePendiente).
    if(obs.viaje_id) viajePendiente = obs.viaje_id;

    // MySQL devuelve todo como texto; los campos de RA/Dec aceptan decimales.
    // Para los no-Messier hay que rellenarlos ANTES de resolver, porque
    // resolveObject() los lee para poder validar el objeto.
    if(obs.tipo !== 'messier'){
      // Se muestran con el formato habitual (sexagesimal), no el decimal crudo.
      raManual.value  = formatRA(obs.ra);
      decManual.value = formatDec(obs.decl);
    }
    resolveObject();

    // Entradas por ocular (crearEntrada/entradasBox se definen más abajo, pero
    // precargar se ejecuta al resolver el fetch, cuando ya están listos).
    if(entradasBox){
      entradasBox.innerHTML='';
      var explEl = document.getElementById('explDesc');
      if(explEl) explEl.innerHTML='';
      if(Array.isArray(obs.entradas)){
        obs.entradas.forEach(function(en){
          // La entrada de "Exploración" (botón fijo o sin datos de ocular) va a su
          // editor propio; el resto, a la lista de oculares.
          var esExpl = (en.boton==='Exploración') ||
                       (en.aumento==null && en.campo_real==null);
          if(esExpl && explEl){ explEl.innerHTML = en.descripcion||''; }
          else { crearEntrada(en); }
        });
      }
    }

    // Resultado: al editar, el guardado; al derivar de un fallo (reintentarlo),
    // de vuelta a «Visto» y sin motivo.
    aplicarResultado(BitacoraBase.resultadoDeObservacion(obs, !!derivandoId));
    // Si la flota ya está cargada, preselecciona telescopio/oculares/auxiliares.
    sincronizarFlota();
  }

  function cargarParaEditar(){
    // Las dos puertas cargan la misma observación: ?editar= para modificarla y
    // ?derivar= para copiar de ella sin tocarla (#318).
    var id = editandoId || derivandoId;
    if(!id || !WP) return;
    $('outNote').textContent = 'Cargando la observación nº ' + id + '…';
    BitacoraBase.api(WP.endpoint + '/' + id)
    .then(function(res){
      if(!res.ok){
        // id sale de la URL: texto, nunca HTML (XSS).
        var errF = document.createElement('span');
        errF.style.color = 'var(--rojo)';
        errF.textContent = '✗ No se pudo cargar la observación nº ' + id + '.';
        $('outNote').replaceChildren(errF);
        editandoId = null;
        return;
      }
      precargar(res.data);
      // ?derivar=12 (#318): ya está en pantalla lo que se copia, así que se
      // encadena sola por la vía del mismo campo. encadenar() suelta el modo
      // edición, vacía objeto y coordenadas y avisa de que la nº 12 no se toca.
      if(derivandoId){ encadenar(true); return; }
      // Esta observación ya existe: se puede derivar de ella el objeto que
      // compartía campo sin guardar nada antes (#317). Si la carga falla no se
      // destapan: no habría de dónde derivar.
      mostrarEncadenar(true);
      $('outNote').textContent = 'Observación cargada. Modifica lo que necesites, '
        + 'o encadena desde ella el siguiente objeto de esa noche.';
    })
    .catch(function(){
      $('outNote').innerHTML = '<span style="color:var(--rojo)">✗ No se pudo contactar con el servidor.</span>';
      editandoId = null;
    });
  }

  aplicarModoEdicion();
  pintarResultado();
  cargarParaEditar();
  cargarFlota();   // carga el equipo del observador y puebla los selectores
  if (flotaError) {
    flotaError.addEventListener('click', function (ev) {
      if (ev.target.closest('.reintentar')) { avisarFlota(''); cargarFlota(); }
    });
  }
  cargarBases();   // carga las bases (mías + públicas + compartidas) del selector

  // Precarga el observador con el nombre del usuario de WordPress (editable).
  // Solo al crear (en edición, precargar() pone el de la observación).
  if (WP && WP.observador && !editandoId) {
    var obsEl = $('observer');
    if (obsEl && obsEl.value.trim() === '') { obsEl.value = WP.observador; recompute(); }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENTRADAS POR OCULAR (una por aumento)
  //
  // Cada entrada: aumento y campo real (obligatorios), pupila de salida y
  // nombre del ocular (opcionales), descripción con formato (obligatoria),
  // varias imágenes principales (con etiqueta para pestañas) e imágenes de
  // apoyo (anexos, con título y posición). Las imágenes se suben a la
  // biblioteca de medios de WordPress; se guarda su id/URL.
  // ═══════════════════════════════════════════════════════════════════════
  var entradasBox = $('entradas'), addEntryBtn = $('addEntry');
  // Un solo manejador delegado para el aviso de equipo prestado de todas las entradas.
  if (entradasBox) {
    entradasBox.addEventListener('change', function (ev) {
      if (ev.target.closest('.e-ocular, .e-auxiliar, .e-auxiliar2')) avisarPrestadas();
    });
  }

  /* Precalentado de la consulta a Gaia. Apuntar al botón "Generar con el
     simulador" ya es intención de generar, así que la consulta sale mientras el
     observador termina de decidir y el modal la encuentra en vuelo o servida.
     Delegado en el contenedor, no un par de listeners por entrada: pointerover
     y focusin burbujean (pointerenter no). consultar() deduplica, así que pasar
     el ratón por encima varias veces no pide varias veces, y un fallo no se
     enseña: lo reintenta el render. */
  // El simulador (~840 KB) solo sirve a «Generar»: se inyecta al ir a usarlo.
  // async=false: bajan en paralelo y se ejecutan en el orden del HTML (ADR 0020).
  // Todo o nada: BitacoraGaiaRender existe antes de que llegue PS1, así que la
  // puerta es _simListo, y un fallo reinyecta el lote entero (gaia-render lee
  // gaia-color al evaluarse; los ya bajados salen de la caché HTTP).
  var _simCarga=null, _simListo=false;
  function cargarSimulador(){
    if(_simCarga) return _simCarga;
    var pend=document.querySelectorAll('script[data-sim-src]');
    _simCarga=Promise.all(Array.prototype.map.call(pend, function(t){
      return new Promise(function(fin){   // nunca rechaza: se espera a todos
        var s=document.createElement('script');
        s.src=t.getAttribute('data-sim-src'); s.async=false;
        s.onload=function(){ fin(true); };
        s.onerror=function(){ s.remove(); fin(false); };
        document.head.appendChild(s);
      });
    })).then(function(r){
      if(r.indexOf(false)>=0){ _simCarga=null; throw new Error('simulador'); }
      _simListo=true;
    });
    return _simCarga;
  }
  function precalentarSim(e){
    var btn = e.target && e.target.closest ? e.target.closest('.gen-img') : null;
    if(!btn) return;
    var entrada = btn.closest('.entry');
    if(!entrada) return;
    cargarSimulador().then(function(){
      if(!window.BitacoraGaiaRender || !BitacoraGaiaRender.precalentar) return;
      var d = datosSimEntrada(entrada);   // tras la carga: lee BitacoraCumulos
      if(d.error) return;   // sin objeto, tubo u ocular no hay nada que pedir
      BitacoraGaiaRender.precalentar(d);
    }, function(){});
  }
  if(entradasBox){
    entradasBox.addEventListener('pointerover', precalentarSim);
    entradasBox.addEventListener('focusin', precalentarSim);
  }

  // "1º 10′", "1 10", "70′", "1.17" -> grados decimales
  function parseCampo(txt){
    txt = String(txt==null?'':txt).trim(); if(txt==='') return null;
    var dm = txt.match(/^(-?\d+(?:[.,]\d+)?)\s*[°ºd]\s*(\d+(?:[.,]\d+)?)?\s*['′]?$/i);
    if(dm){ return parseFloat(dm[1].replace(',','.')) + parseFloat((dm[2]||'0').replace(',','.'))/60; }
    var mm = txt.match(/^(\d+(?:[.,]\d+)?)\s*['′]$/);
    if(mm){ return parseFloat(mm[1].replace(',','.'))/60; }
    var d = parseFloat(txt.replace(',','.')); return isNaN(d)?null:d;
  }
  function fmtCampo(deg){
    if(deg===null||isNaN(deg)) return '';
    var d=Math.floor(deg), m=Math.round((deg-d)*60);
    if(m===60){ d+=1; m=0; }
    return d+'º '+m+'′';
  }
  function textoPlano(html){ var d=document.createElement('div'); d.innerHTML=html||''; return (d.textContent||'').trim(); }
  // Pegar texto de un PDF: une los renglones cortados (BitacoraBase.htmlDeTextoPegado).
  function pegadoLimpio(ed){
    if(!ed || !window.BitacoraBase || !BitacoraBase.htmlDeTextoPegado) return;
    ed.addEventListener('paste', function(ev){
      var html=BitacoraBase.htmlDeTextoPegado(ev.clipboardData && ev.clipboardData.getData('text/plain'));
      if(html===null) return;
      ev.preventDefault();
      try{ document.execCommand('insertHTML', false, html); }catch(_e){}
    });
  }

  function renumerarEntradas(){
    var i=0;
    entradasBox.querySelectorAll('.entry').forEach(function(el){
      i++; var t=el.querySelector('.entry-title'); if(t) t.textContent='Ocular '+i;
    });
  }

  // Las imágenes legacy se guardan con nombre pelado ("m1_480x.webp") y viven en
  // /bitacora-mapa/images/{objeto}/ (el objeto es el prefijo antes del "_", p. ej.
  // "m1"). Las subidas por formulario llevan URL absoluta o con ruta: se dejan tal
  // cual. Solo afecta a la visualización; el valor guardado (data-img-url) no cambia.
  function resolverImagenVis(url){
    if(!url || /^https?:\/\//i.test(url) || url.indexOf('/')>=0) return url;
    return '/bitacora-mapa/images/' + url.split('_')[0] + '/' + url;
  }

  // Muestra la miniatura de una imagen ya asociada (subida o existente).
  function ponerMiniatura(rowEl, url){
    var t=rowEl.querySelector('.img-thumb');
    if(!t || !url) return;
    t.src=url; t.hidden=false;
  }

  // ── Subida de un archivo a la biblioteca de medios ──
  function subirImagen(file, rowEl, statusEl){
    if(!WP || !WP.media){ statusEl.textContent='(sin sesión de WordPress no se puede subir)'; return; }
    statusEl.textContent='Subiendo…';
    BitacoraBase.api(WP.media, {
      method:'POST', timeout:ESCRITURA_MS,
      headers:{
        'Content-Disposition':'attachment; filename="'+encodeURIComponent(file.name)+'"',
        'Content-Type': file.type||'application/octet-stream'
      },
      body:file
    })
    .then(function(res){
      if(res.ok && res.data && res.data.id){
        rowEl.setAttribute('data-img-id', res.data.id);
        rowEl.setAttribute('data-img-url', res.data.source_url||'');
        ponerMiniatura(rowEl, res.data.source_url||'');
        statusEl.innerHTML='<span style="color:var(--verde)">✓ subida</span>';
      } else {
        var msg=BitacoraBase.errorDe(res, 'No se pudo subir');
        statusEl.innerHTML='<span style="color:var(--rojo)">'+msg+'</span>';
      }
    })
    .catch(function(){ statusEl.innerHTML='<span style="color:var(--rojo)">sin conexión</span>'; });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // GENERAR LA IMAGEN DEL OCULAR CON EL SIMULADOR (Gaia DR3 o placa del DSS)
  // Reutiliza el motor del simulador (BitacoraGaiaRender) con el equipo de la
  // FLOTA de esta entrada + el objeto de la observación + el cielo de la sesión.
  // Dos fuentes, a elegir en el modal y comparables repintando: las estrellas de
  // Gaia (render) o la placa fotográfica del DSS (renderPlaca), que cuenta mucho
  // mejor la nebulosidad y las nebulosas oscuras (los Barnard).
  // La imagen se sube como un adjunto más, marcada origen:'simulada'.
  // ═══════════════════════════════════════════════════════════════════════
  var AFOV_REF_SIM = 110;   // campo aparente de referencia (igual que el simulador)
  var SQM_SIM_POR_DEFECTO = 21.4;   // cielo rural: solo si la observación no lo midió
  var _simModal = null, _simUsar = null, _simEntrada = null, _simPeticion = 0;
  // Encuadre del modal (épica #265): pasos ACUMULADOS del 10 % del campo
  // DIBUJADO. _simPasoX cuenta hacia el Este (la izquierda del lienzo) y
  // _simPasoY hacia el norte. El centro se pide siempre desde el del objeto con
  // centroDesplazado, nunca encadenando: el cos(dec) cambia con la declinación.
  // Son de ESTA imagen: abrir el modal los vuelve a poner a cero.
  var SIM_PASO_TOPE = 20;      // ±2 campos por eje: solo acota las consultas
  var SIM_ANTIRREBOTE = 250;   // ms: varios clics (o una flecha mantenida) = UNA consulta
  var _simPasoX = 0, _simPasoY = 0, _simPendiente = null, _simNodos = null;

  // Rótulo de la fuente de una imagen simulada. Sin fuente conocida (una imagen
  // ya guardada: la base solo distingue 'simulada' de 'subida') se queda en
  // «simulada» a secas, que es lo único cierto.
  function etiquetaFuente(fuente){ return fuente==='dss' ? 'DSS' : 'Gaia'; }

  // Reúne el equipo de una entrada para el render; {error} si falta algo (coords,
  // telescopio de flota, ocular de flota). Solo la flota trae apertura/focal/óptica.
  function datosSimEntrada(el){
    if(!resolved || resolved.ra==null || resolved.dec==null)
      return { error:'Elige un objeto con coordenadas conocidas.' };
    if(!telescopioSel || !(parseFloat(telescopioSel.apertura_mm)>0) || !(parseFloat(telescopioSel.focal_mm)>0))
      return { error:'Elige un telescopio de tu flota (con apertura y focal).' };
    var so=el.querySelector('.e-ocular');
    var ocular=(so&&so.value)?piezaPorId('oculares', so.value):null;
    if(!ocular || !(parseFloat(ocular.focal_mm)>0) || !(parseFloat(ocular.campo_aparente)>0))
      return { error:'Elige un ocular de tu flota en esta entrada.' };
    var opt=calcularOptica(telescopioSel, ocular, auxsDe(el));
    if(!opt || !(opt.campoReal>0) || !(opt.aumento>0)) return { error:'No se pudo calcular la óptica.' };
    var cielo=cieloCtrl?cieloCtrl.leer():{ sqm:null };
    var D=parseFloat(telescopioSel.apertura_mm);
    return {
      ra:resolved.ra, dec:resolved.dec, carbono:(resolved.tipo==='carbono'),
      // Globular del catálogo en esa posición: el mismo render que el simulador.
      cumulo:(window.BitacoraCumulos?BitacoraCumulos.globularEn(resolved.ra, resolved.dec):null),
      carbonoMag:(resolved.tipo==='carbono'?resolved.mag:null),
      apertura:D, aumentos:opt.aumento, afov:parseFloat(ocular.campo_aparente),
      arcmin:opt.campoReal*60,
      pupilaSalida:(opt.pupila!=null?opt.pupila:D/opt.aumento),
      optica:telescopioSel.optica||'',
      arana:(typeof telescopioSel.arana==='boolean')?telescopioSel.arana:undefined,
      // SQM de partida para la imagen: el de la observación si lo hay. Es lo
      // ÚNICO del render que cambia a lo largo de la noche (sale la Luna, entra
      // bruma), así que el modal deja retocarlo sin tocar el de la observación.
      sqm:(cielo.sqm!=null?cielo.sqm:SQM_SIM_POR_DEFECTO),
      objeto:resolved.etiqueta, telescopio:telescopioNombre, ocular:nombrePieza(ocular)
    };
  }

  function construirModalSim(){
    if(_simModal) return _simModal;
    var ov=document.createElement('div');
    ov.className='sim-gen-ov'; ov.style.display='none';
    ov.innerHTML =
      '<div class="sim-gen">'+
        '<div class="sim-gen-head"><strong>Imagen del simulador</strong>'+
          '<label class="sim-gen-fuente"><span>Fuente</span>'+
            '<select class="sim-gen-origen">'+
              '<option value="gaia">Estrellas de Gaia</option>'+
              '<option value="dss">DSS (placas fotográficas)</option>'+
            '</select></label>'+
          '<label class="sim-gen-fuente"><span>SQM</span>'+
            '<input type="number" class="sim-gen-sqm" min="14" max="22" step="0.05" '+
            'title="Brillo del cielo para esta imagen (no cambia el de la observación)"></label>'+
          '<button type="button" class="sim-gen-x" title="Cerrar">×</button></div>'+
        '<div class="sim-gen-info"></div>'+
        '<div class="sim-gen-vista"><canvas class="sim-gen-canvas" width="900" height="900" tabindex="0"></canvas>'+
          '<div class="sim-gen-spin">consultando estrellas de Gaia…</div>'+
          // Marca de borde (#269): cuando el desplazamiento saca el objeto del
          // campo, una punta apunta hacia él y dice a cuánto quedó del centro.
          // Es DOM, no píxel: lo que se sube sigue siendo solo el cielo.
          '<div class="sim-gen-marca" role="img" aria-label="" hidden>'+
          '<span class="punta" aria-hidden="true">&#10148;</span>'+
          '<span class="sep"></span></div></div>'+
        // Cruceta N/S/E/O, la misma del simulador: la imagen que se sube es el
        // campo que se vio, y ese campo casi nunca tiene el objeto en el centro.
        '<div class="sim-gen-cruceta" role="group" aria-label="Desplazar el campo">'+
          '<button type="button" class="paso paso-n" data-x="0" data-y="1" aria-label="desplazar al norte">N</button>'+
          '<button type="button" class="paso paso-e" data-x="1" data-y="0" aria-label="desplazar al este">E</button>'+
          '<button type="button" class="paso paso-centro" data-x="0" data-y="0" aria-label="recentrar en el objeto" title="Recentrar en el objeto">&#9679;</button>'+
          '<button type="button" class="paso paso-o" data-x="-1" data-y="0" aria-label="desplazar al oeste">O</button>'+
          '<button type="button" class="paso paso-s" data-x="0" data-y="-1" aria-label="desplazar al sur">S</button>'+
        '</div>'+
        '<div class="sim-gen-foot"><span class="sim-gen-badge">simulada (Gaia)</span>'+
          '<div class="sim-gen-btns"><button type="button" class="sim-gen-cancel">Cancelar</button>'+
          '<button type="button" class="sim-gen-usar" disabled>Usar esta imagen</button></div>'+
          '<div class="sim-gen-penumbra"></div></div>'+
      '</div>';
    // Se cuelga DENTRO de #mw-obs-form (no de <body>): la paleta (--ambar, --linea…)
    // está scoped a ese wrapper; fuera, var(--ambar) queda sin definir y el botón
    // "Usar esta imagen" pierde el dorado. Es position:fixed, así que el padre no
    // afecta al layout.
    ($('mw-obs-form') || document.body).appendChild(ov);
    // Cerrar invalida lo que esté en vuelo (_simPeticion): una placa que llegue
    // tarde no debe reactivar "Usar esta imagen" con el modal ya cerrado.
    function cerrar(){
      ov.style.display='none'; _simUsar=null; _simEntrada=null; _simPeticion++;
      clearTimeout(_simPendiente);   // un desplazamiento a medias no repinta un modal cerrado
    }
    ov.querySelector('.sim-gen-x').addEventListener('click', cerrar);
    ov.querySelector('.sim-gen-cancel').addEventListener('click', cerrar);
    ov.addEventListener('click', function(e){ if(e.target===ov) cerrar(); });
    ov.querySelector('.sim-gen-usar').addEventListener('click', function(){ if(_simUsar) _simUsar(); });
    // Cambiar de fuente REPINTA el mismo campo: el observador compara Gaia y DSS
    // sobre la marcha y se queda con la que mejor cuente lo que vio (las nebulosas
    // oscuras de Barnard, por ejemplo, salen mucho mejor en la placa).
    ov.querySelector('.sim-gen-origen').addEventListener('change', function(){ if(_simEntrada) pintarSim(); });
    // Igual con el SQM: es lo único del cielo que cambia durante la noche, así
    // que se retoca aquí hasta que la imagen se parezca a lo que se recuerda.
    // Va por 'change' (no 'input'): cada repintado consulta Gaia o el DSS y no
    // hay que dispararlo con cada tecla.
    ov.querySelector('.sim-gen-sqm').addEventListener('change', function(){ if(_simEntrada) pintarSim(); });
    // Cruceta: repinta por el mismo camino que la fuente y el SQM (pintarSim,
    // con su _simPeticion), así que un centro viejo que llegue tarde se descarta.
    var cruceta=ov.querySelector('.sim-gen-cruceta');
    cruceta.addEventListener('click', function(e){
      var b=e.target.closest('button[data-x]');
      if(!b || !_simEntrada) return;
      var dx=Number(b.getAttribute('data-x')), dy=Number(b.getAttribute('data-y'));
      if(!dx && !dy) recentrarSim(); else desplazarSim(dx, dy);
    });
    /* Teclado: SOLO con el foco en el lienzo o en la cruceta. El <select> de la
       fuente y el <input type="number"> del SQM ya usan las flechas para lo
       suyo, y escuchar en todo el modal se las robaría. La flecha IZQUIERDA va
       al Este, como el botón que tiene debajo: en el cielo el Este cae a la
       izquierda. */
    var TECLAS_SIM={ ArrowUp:[0,1], ArrowDown:[0,-1], ArrowLeft:[1,0], ArrowRight:[-1,0] };
    function teclado(ev){
      // Con modificador no es un desplazamiento: son atajos del navegador
      // (Ctrl/⌘+flecha, Alt+flecha para atrás…) que no hay que robar.
      if(!_simEntrada || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if(ev.key==='Home'){ ev.preventDefault(); recentrarSim(); return; }
      var d=TECLAS_SIM[ev.key];
      if(!d) return;
      ev.preventDefault();
      desplazarSim(d[0], d[1]);
    }
    ov.querySelector('.sim-gen-canvas').addEventListener('keydown', teclado);
    cruceta.addEventListener('keydown', teclado);
    // Nodos cacheados: deslizarSim y desplazarSim corren en CADA clic de la
    // cruceta y no deben rehacer el querySelector (igual que el simulador).
    _simNodos={
      vista:ov.querySelector('.sim-gen-vista'), canvas:ov.querySelector('.sim-gen-canvas'),
      spin:ov.querySelector('.sim-gen-spin'), usar:ov.querySelector('.sim-gen-usar'),
      info:ov.querySelector('.sim-gen-info'), badge:ov.querySelector('.sim-gen-badge'),
      origen:ov.querySelector('.sim-gen-origen'), sqm:ov.querySelector('.sim-gen-sqm'),
      marca:ov.querySelector('.sim-gen-marca'), penumbra:ov.querySelector('.sim-gen-penumbra'),
      marcaPunta:ov.querySelector('.sim-gen-marca .punta'),
      marcaSep:ov.querySelector('.sim-gen-marca .sep')
    };
    _simModal=ov; return ov;
  }

  // Diámetro del círculo dibujado en el lienzo de 900 px: ∝ campo aparente del
  // ocular, como el simulador en pantalla. Lo comparten pintarSim (para el
  // render) y deslizarSim (para saber cuánto es el 10 % del campo).
  function diametroSim(d){ return Math.max(60, Math.round(900*Math.min(1, d.afov/AFOV_REF_SIM))); }

  /* Desliza lo YA pintado un 10 % del campo por paso, para que el lienzo no
     parpadee en negro mientras llega el render nuevo. El contenido se mueve al
     CONTRARIO que la ventana: un paso al norte sube el centro, así que lo que
     se ve baja. */
  function deslizarSim(dx, dy){
    var canvas=_simNodos.canvas, ctx=canvas.getContext('2d');
    var D=diametroSim(_simEntrada.d);
    // 'copy' para que la franja que entra quede vacía en vez de repetir la
    // orilla del campo anterior.
    ctx.globalCompositeOperation='copy';
    ctx.drawImage(canvas, Math.round(0.10*D*dx), Math.round(0.10*D*dy));
    // El campo es un círculo de diámetro D dentro de un lienzo de 900: sin este
    // recorte, lo que se desplazaría es el diafragma entero, y con un ocular de
    // campo estrecho (D < 900) el círculo se vería descentrado mientras carga.
    ctx.globalCompositeOperation='destination-in';
    ctx.beginPath(); ctx.arc(450,450,D/2,0,7); ctx.fill();
    ctx.globalCompositeOperation='source-over';
  }

  /* Acumula pasos (tres clics = 30 %) y programa UNA consulta: encadenar clics
     —o mantener pulsada una flecha, que autorepite— es el uso real, y sin
     antirrebote saldría una consulta a Gaia o al DSS por pulsación. El estado
     (pasos, deslizamiento, botón deshabilitado) se fija aquí mismo. El tope no
     se pasa: ni se mueve ni se consulta. */
  function desplazarSim(dx, dy){
    var nx=Math.max(-SIM_PASO_TOPE, Math.min(SIM_PASO_TOPE, _simPasoX+dx));
    var ny=Math.max(-SIM_PASO_TOPE, Math.min(SIM_PASO_TOPE, _simPasoY+dy));
    if(nx===_simPasoX && ny===_simPasoY) return;
    deslizarSim(nx-_simPasoX, ny-_simPasoY);
    _simPasoX=nx; _simPasoY=ny;
    programarSim(true);
  }

  function recentrarSim(){
    if(!_simPasoX && !_simPasoY) return;
    _simPasoX=_simPasoY=0;
    programarSim(false);   // sin deslizar: el salto puede ser de dos campos
  }

  function programarSim(conservar){
    // Deshabilitado desde el primer clic, no cuando sale la consulta: entre
    // medias la vista ya no es la que se subiría. Y el rótulo, en el acto: el
    // lienzo ya se ha deslizado, así que esperar al antirrebote dejaría el
    // texto contando el encuadre anterior.
    _simNodos.usar.disabled=true;
    pintarInfoSim();
    clearTimeout(_simPendiente);
    _simPendiente=setTimeout(function(){ if(_simEntrada) pintarSim(conservar); }, SIM_ANTIRREBOTE);
  }

  function abrirModalGenerar(el){
    var st=el.querySelector('.gen-status');
    if(st){ st.textContent=''; st.className='gen-status'; }
    var d=datosSimEntrada(el);
    if(d.error){ if(st){ st.textContent=d.error; st.className='gen-status err'; } return; }
    if(!_simListo || !window.BitacoraGaiaRender){
      if(st) st.textContent='Cargando el simulador…';
      cargarSimulador().then(function(){
        if(_simListo && window.BitacoraGaiaRender) abrirModalGenerar(el);
        else if(st){ st.textContent='El módulo del simulador no está cargado.'; st.className='gen-status err'; }
      }, function(){
        if(st){ st.textContent='No se pudo cargar el simulador. Revisa la conexión y vuelve a pulsar.'; st.className='gen-status err'; }
      });
      return;
    }
    var ov=construirModalSim();
    _simEntrada={ el:el, d:d };
    // El encuadre es de ESTA imagen, no una preferencia: al abrir, centrado.
    _simPasoX=_simPasoY=0;
    ov.querySelector('.sim-gen-sqm').value = d.sqm;   // parte del cielo de la observación
    // La ventana se reutiliza: el aviso se vuelve a poner para que salga siempre plegado.
    if(window.BitacoraPenumbra) _simNodos.penumbra.innerHTML=BitacoraPenumbra.html();
    ov.style.display='flex';
    pintarSim();
  }

  /* La línea de información de la vista: objeto, equipo, aumentos, campo, SQM y
     el desplazamiento. Va aparte de pintarSim porque la cruceta la repinta EN
     EL ACTO, sin esperar al antirrebote: el lienzo ya se ha deslizado y el
     texto tiene que contar el mismo encuadre. Devuelve lo que también necesita
     el render (fuente, campo dibujado y SQM), que se calcula aquí una vez. */
  function pintarInfoSim(){
    var n=_simNodos, d=_simEntrada.d;
    var fuente=n.origen.value;
    // SkyView no sirve más de 3°: con un campo mayor la placa se recorta, y hay
    // que decirlo porque la imagen ya no cubre todo lo que se ve por el ocular.
    var arcmin=(fuente==='dss') ? Math.min(d.arcmin, BitacoraGaiaRender.dssMaxArcmin) : d.arcmin;
    // SQM de ESTA imagen: el del modal manda sobre el de la observación. Fuera
    // del rango de la escala (o en blanco) se vuelve al de partida, para no
    // pedirle al render un cielo imposible.
    var sqm=parseFloat(n.sqm.value);
    if(isNaN(sqm) || sqm<14 || sqm>22) sqm=d.sqm;
    var rotDespl=BitacoraGaiaRender.rotuloDesplazamiento({
      pasoX:_simPasoX, pasoY:_simPasoY, arcmin:arcmin
    });
    n.info.innerHTML =
      BitacoraBase.esc(d.objeto)+' · '+BitacoraBase.esc(d.telescopio)+' · '+BitacoraBase.esc(d.ocular)+
      ' · '+d.aumentos+'× · campo '+fmtCampo(arcmin/60)+
      ' · SQM '+String(sqm).replace('.', ',')+
      (arcmin<d.arcmin ? ' (recortado del máximo del DSS)' : '')+
      (rotDespl ? ' · '+rotDespl : '');
    pintarMarcaSim(arcmin, diametroSim(d));
    return { fuente:fuente, arcmin:arcmin, sqm:sqm };
  }

  /* Marca de borde (#269): mientras el objeto se vea no hay nada que pintar.
     El círculo no llena el lienzo —su diámetro es D dentro de los 900 px—, así
     que el ayudante recibe las dos medidas: el campo dibujado y la caja sobre
     la que se posiciona. El texto va en el aria-label y no en un title: la
     marca es pointer-events:none y ese title no llegaría a verse. */
  function pintarMarcaSim(arcmin, D){
    var n=_simNodos;
    if(!n || !n.marca) return;
    var m=BitacoraGaiaRender.marcaBorde({ pasoX:_simPasoX, pasoY:_simPasoY, arcmin:arcmin });
    n.marca.hidden=!m;
    if(!m) return;
    n.marcaSep.textContent=m.texto;
    n.marcaPunta.style.transform='rotate('+m.angulo.toFixed(1)+'deg)';
    n.marca.setAttribute('aria-label', 'El objeto quedó fuera del campo, a '+m.texto+' del centro');
    var caja=n.vista.clientWidth;
    var radio=BitacoraGaiaRender.radioMarca({
      ancho:n.marca.offsetWidth, alto:n.marca.offsetHeight, circulo:caja*(D/900), caja:caja
    });
    var rad=m.angulo*Math.PI/180;
    n.marca.style.left=(50+radio*Math.cos(rad)).toFixed(1)+'%';
    n.marca.style.top =(50+radio*Math.sin(rad)).toFixed(1)+'%';
  }

  // Pinta (o repinta) la vista con la fuente elegida en el modal. La imagen que
  // se sube es la que se está viendo: el observador decide DESPUÉS de verla.
  function pintarSim(conservar){
    var n=_simNodos, el=_simEntrada.el, d=_simEntrada.d;
    var vista=pintarInfoSim();
    var fuente=vista.fuente, arcmin=vista.arcmin, sqmSim=vista.sqm;
    var canvas=n.canvas, ctx=canvas.getContext('2d');
    var spin=n.spin, usar=n.usar;
    // El desplazamiento se cuenta contra el campo DIBUJADO (el recortado si es
    // el DSS), que es del que se toma el 10 % por paso.
    var centro=BitacoraGaiaRender.centroDesplazado({
      ra:d.ra, dec:d.dec, arcmin:arcmin, pasoX:_simPasoX, pasoY:_simPasoY
    });
    n.badge.textContent='simulada ('+etiquetaFuente(fuente)+')';
    usar.disabled=true; spin.style.display='flex';
    // Las flechas NO se deshabilitan mientras carga (encadenar es el uso real):
    // quien no ve el aviso se entera por aria-busy.
    n.vista.setAttribute('aria-busy', 'true');
    spin.textContent=(fuente==='dss') ? 'descargando la placa del DSS…' : 'consultando estrellas de Gaia…';
    // Al desplazar NO se borra el lienzo: deslizarSim ya movió lo pintado y el
    // aviso de carga se aparta al borde para no tapar el campo.
    spin.classList.toggle('suave', !!conservar);
    spin.classList.remove('provisional');
    if(!conservar){ ctx.fillStyle='#000'; ctx.fillRect(0,0,900,900); }
    var D=diametroSim(d);
    var off=document.createElement('canvas'); off.width=off.height=D;
    var pendiente=false;   // ¿ya avisó el campo denso? (alPendiente)
    // El círculo del ocular, recortado del lienzo de trabajo: lo usan la
    // provisional y la completa.
    function volcar(){
      BitacoraGaiaRender.volcarCirculo(ctx, off, D);   // sin drawImage (#587)
    }
    var opciones={
      ra:centro.ra, dec:centro.dec, arcmin:arcmin, apertura:d.apertura, aumentos:d.aumentos,
      optica:d.optica, arana:d.arana, sqm:sqmSim, pupilaSalida:d.pupilaSalida, pupilaOjo:7,
      // El campo aparente fija el tamaño de las estrellas: el lienzo se muestra a
      // un diámetro ∝ afov, así que el radio en píxeles va con 1/afov.
      afov:d.afov, carbono:d.carbono, carbonoMag:d.carbonoMag, cumulo:d.cumulo, conGlow:true,
      // Campo denso pedido por partes (#505): que el observador sepa por qué tarda.
      alPendiente:function(info){
        if(pet!==_simPeticion) return;
        pendiente=true;
        spin.textContent=BitacoraGaiaRender.textoPendiente(info);
      },
      /* Vista provisional del Avance de Gaia (#529, ADR 0033): las brillantes
         se enseñan ya, con el aviso centrado pero transparente y tenue. «Usar»
         sigue desactivado: lo que se sube es siempre la completa. Si el campo
         denso ya avisó, su texto manda. Solo la vista de Gaia la tiene. */
      alAvance:function(){
        if(pet!==_simPeticion) return;
        volcar();
        spin.classList.remove('suave');
        spin.classList.add('provisional');
        if(!pendiente) spin.textContent='cargando estrellas…';
      }
    };
    var pet=++_simPeticion;
    var promesa=(fuente==='dss')
      ? BitacoraGaiaRender.renderPlaca(off, opciones)
      : BitacoraGaiaRender.render(off, opciones);
    promesa.then(function(r){
      if(pet!==_simPeticion) return;   // el observador ya cambió de fuente
      // SkyView caído: el respaldo del ESO no pasa de 2° y hay que decirlo.
      if(fuente==='dss' && r.arcmin<arcmin) n.info.innerHTML+=' · placa del ESO recortada a '+fmtCampo(r.arcmin/60);
      volcar();
      spin.classList.remove('provisional');
      spin.style.display='none'; usar.disabled=false;
      n.vista.setAttribute('aria-busy', 'false');
      _simUsar=function(){ usarImagenGenerada(canvas, el, d, fuente); };
    }).catch(function(){
      if(pet!==_simPeticion) return;
      // La provisional ya no vale: el aviso de error vuelve a tapar el campo.
      spin.classList.remove('provisional');
      spin.style.display='flex';
      n.vista.setAttribute('aria-busy', 'false');
      spin.textContent=(fuente==='dss')
        ? 'No se pudo cargar la placa del DSS. Prueba con las estrellas de Gaia.'
        : 'Gaia no respondió. Prueba con el DSS o inténtalo de nuevo.';
    });
  }

  function usarImagenGenerada(canvas, el, d, fuente){
    var listaP=el.querySelector('.lista-principales');
    function subir(blob, ext){
      var nombre='sim-'+(resolved&&resolved.num?('m'+resolved.num):'obj')+'-'+d.aumentos+'x-'+fuente+'.'+ext;
      var file=new File([blob], nombre, { type:blob.type });
      var row=crearImagen(listaP, 'principal', { origen:'simulada', fuente:fuente });
      subirImagen(file, row, row.querySelector('.img-status'));
    }
    canvas.toBlob(function(b){
      if(b){ subir(b, 'webp'); }
      else { canvas.toBlob(function(p){ if(p) subir(p, 'png'); }, 'image/png'); }
    }, 'image/webp', 0.92);
    if(_simModal){ _simModal.style.display='none'; } _simUsar=null;
  }

  // ── Una fila de imagen (principal o anexo) ──
  function crearImagen(listEl, tipo, datos){
    datos = datos || {};
    var row = document.createElement('div');
    row.className='img-row'; row.setAttribute('data-tipo', tipo);
    if(datos.imagen_id) row.setAttribute('data-img-id', datos.imagen_id);
    if(datos.imagen_url) row.setAttribute('data-img-url', datos.imagen_url);
    var origen = datos.origen || 'subida';
    if(origen!=='subida') row.setAttribute('data-origen', origen);

    var posSel = (tipo==='anexo')
      ? '<select class="img-pos"><option value="right">Derecha</option><option value="left">Izquierda</option></select>'
      : '';
    var placeholder = (tipo==='anexo') ? 'Título del anexo' : 'Etiqueta (p. ej. Sin filtro)';
    row.innerHTML =
      '<img class="img-thumb" alt="" hidden>'+
      '<input type="file" class="img-file" accept="image/*">'+
      '<input type="text" class="img-etiqueta" placeholder="'+placeholder+'">'+
      posSel+
      '<button type="button" class="img-del" title="Quitar">×</button>'+
      '<div class="img-status"></div>';

    row.querySelector('.img-etiqueta').value = datos.etiqueta || '';
    if(tipo==='anexo' && datos.pos){ row.querySelector('.img-pos').value = datos.pos; }
    if(datos.imagen_url){
      var imgVis = resolverImagenVis(datos.imagen_url);
      ponerMiniatura(row, imgVis);
      row.querySelector('.img-status').innerHTML='<a href="'+imgVis+'" target="_blank" rel="noopener">imagen actual</a>';
    }

    if(origen==='simulada'){
      var badge=document.createElement('span');
      badge.className='img-origen';
      badge.textContent='simulada'+(datos.fuente ? ' ('+etiquetaFuente(datos.fuente)+')' : '');
      row.insertBefore(badge, row.firstChild);
    }

    row.querySelector('.img-del').addEventListener('click',function(){ row.remove(); });
    row.querySelector('.img-file').addEventListener('change',function(ev){
      var f=ev.target.files&&ev.target.files[0];
      if(f){ row.removeAttribute('data-origen'); var b=row.querySelector('.img-origen'); if(b) b.remove(); subirImagen(f, row, row.querySelector('.img-status')); }
    });
    listEl.appendChild(row);
    return row;
  }

  // ── Una entrada (ocular) completa ──
  function crearEntrada(datos){
    datos = datos || {};
    var el = document.createElement('div');
    el.className='entry';
    el.innerHTML =
      '<div class="entry-head"><span class="entry-title">Ocular</span>'+
        '<button type="button" class="entry-del">Quitar</button></div>'+
      '<div class="row entry-equipo">'+
        '<label class="field"><span class="lab">Ocular (de tu flota)</span>'+
          '<select class="e-ocular"><option value="">— Elige un ocular —</option></select></label>'+
        // Va en un <div> y no en un <label>: el "+" es un botón y, dentro de una
        // etiqueta, el clic se reenviaría al select y lo desplegaría.
        '<div class="field"><span class="lab">Auxiliar (opcional)</span>'+
          '<span class="aux-fila">'+
            '<select class="e-auxiliar" aria-label="Auxiliar"><option value="">— Sin auxiliar —</option></select>'+
            '<button type="button" class="e-aux-mas" title="Añadir un segundo auxiliar detrás">+</button>'+
          '</span></div>'+
        // El segundo hueco va DETRÁS del primero en el tren óptico (un Paracorr y
        // luego una Barlow, por ejemplo). Con factores puros el orden da igual;
        // con extensión fija en mm, no. Encadenar dos es raro, así que el hueco
        // nace oculto y lo saca el "+" de al lado del primero (o la propia
        // observación que se edita, si ya venía con dos).
        '<label class="field e-aux2-wrap" hidden><span class="lab">Segundo auxiliar (opcional)</span>'+
          '<select class="e-auxiliar2"><option value="">— Sin segundo auxiliar —</option></select></label>'+
      '</div>'+
      '<p class="hint e-prestado" role="status" style="margin:-8px 0 8px;font-size:12.5px;"></p>'+
      '<div class="row">'+
        '<label class="field"><span class="lab">Aumento (✕) *</span>'+
          '<input type="number" class="e-aumento" step="1" min="1" max="10000" placeholder="70"></label>'+
        '<label class="field"><span class="lab">Campo real *</span>'+
          '<input type="text" class="e-campo" placeholder="1º 10′ · ó 1.17 · ó 70′"></label>'+
        '<label class="field"><span class="lab">Pupila de salida (mm)</span>'+
          '<input type="number" class="e-pupila" step="0.1" min="0" max="15" placeholder="6.6"></label>'+
      '</div>'+
      '<label class="field"><span class="lab">Nombre del ocular</span>'+
        '<input type="text" class="e-titulo" placeholder="Nagler 31mm"></label>'+
      '<div class="field"><span class="lab">Descripción *</span>'+
        '<div class="rt-toolbar">'+
          '<button type="button" data-cmd="bold" title="Negrita"><b>B</b></button>'+
          '<button type="button" data-cmd="italic" title="Cursiva"><i>i</i></button>'+
          '<button type="button" data-cmd="insertUnorderedList" title="Lista">• lista</button>'+
          '<button type="button" data-cmd="formatBlock" data-arg="p" title="Párrafo">¶</button>'+
        '</div>'+
        '<div class="e-desc rt-editor" contenteditable="true"></div></div>'+
      '<div class="imgs-block">'+
        '<div class="imgs-head">Imágenes principales <span>(el boceto/foto a este aumento; varias = pestañas)</span></div>'+
        '<div class="lista-principales"></div>'+
        '<div class="imgs-btns">'+
          '<button type="button" class="add-img" data-tipo="principal">+ Añadir imagen</button>'+
          '<button type="button" class="gen-img">+ Generar con el simulador</button>'+
        '</div>'+
        '<div class="gen-status"></div>'+
      '</div>'+
      '<div class="imgs-block">'+
        '<div class="imgs-head">Imágenes de apoyo (anexos) <span>(refuerzan lo que describes)</span></div>'+
        '<div class="lista-anexos"></div>'+
        '<button type="button" class="add-img" data-tipo="anexo">+ Añadir anexo</button>'+
      '</div>';

    // Valores iniciales (modo edición)
    el.querySelector('.e-aumento').value = (datos.aumento!==undefined&&datos.aumento!==null)?datos.aumento:'';
    el.querySelector('.e-campo').value   = (datos.campo_real!==undefined&&datos.campo_real!==null&&datos.campo_real!=='')?fmtCampo(parseFloat(datos.campo_real)):'';
    el.querySelector('.e-pupila').value  = (datos.pupila_salida!==undefined&&datos.pupila_salida!==null&&datos.pupila_salida!=='')?datos.pupila_salida:'';
    el.querySelector('.e-titulo').value  = datos.titulo||'';
    el.querySelector('.e-desc').innerHTML = datos.descripcion||'';
    pegadoLimpio(el.querySelector('.e-desc'));

    // Equipo de la entrada: preselección guardada (modo edición) + poblado de los
    // selects (cuando la flota esté cargada) + recálculo al cambiar de pieza.
    if (datos.ocular_id) el._ocuPre = datos.ocular_id;
    if (datos.auxiliar_id) el._auxPre = datos.auxiliar_id;
    if (datos.auxiliar2_id) el._aux2Pre = datos.auxiliar2_id;

    // El segundo auxiliar solo aparece si se pide (el "+") o si la observación
    // que se edita ya lo traía.
    function mostrarAux2(){
      el.querySelector('.e-aux2-wrap').hidden = false;
      el.querySelector('.e-aux-mas').hidden = true;
    }
    el.querySelector('.e-aux-mas').addEventListener('click', mostrarAux2);
    if (datos.auxiliar2_id) mostrarAux2();

    poblarEntrada(el);
    el.querySelector('.e-ocular').addEventListener('change', function(){ recalcEntrada(el, true); });
    el.querySelector('.e-auxiliar').addEventListener('change', function(){ recalcEntrada(el, false); });
    el.querySelector('.e-auxiliar2').addEventListener('change', function(){ recalcEntrada(el, false); });

    // Editor con formato: Enter crea párrafos <p>.
    try{ document.execCommand('defaultParagraphSeparator', false, 'p'); }catch(_e){}
    el.querySelectorAll('.rt-toolbar button').forEach(function(btn){
      btn.addEventListener('mousedown', function(ev){
        ev.preventDefault();  // no perder el foco del editor
        var cmd=btn.getAttribute('data-cmd'), arg=btn.getAttribute('data-arg')||null;
        el.querySelector('.e-desc').focus();
        try{ document.execCommand(cmd, false, arg); }catch(_e){}
      });
    });

    // Botones de añadir imágenes
    var listaP=el.querySelector('.lista-principales'), listaA=el.querySelector('.lista-anexos');
    el.querySelectorAll('.add-img').forEach(function(btn){
      btn.addEventListener('click',function(){
        var tipo=btn.getAttribute('data-tipo');
        crearImagen(tipo==='anexo'?listaA:listaP, tipo);
      });
    });
    var genBtn=el.querySelector('.gen-img');
    if(genBtn) genBtn.addEventListener('click',function(){ abrirModalGenerar(el); });

    // Imágenes existentes (modo edición)
    if(Array.isArray(datos.imagenes)){
      datos.imagenes.forEach(function(img){
        crearImagen(img.tipo==='anexo'?listaA:listaP, img.tipo==='anexo'?'anexo':'principal', img);
      });
    }

    el.querySelector('.entry-del').addEventListener('click',function(){ el.remove(); renumerarEntradas(); });

    entradasBox.appendChild(el);
    renumerarEntradas();
    return el;
  }

  // ── Recogida y validación ──
  function recogerImagenes(el){
    var out=[];
    el.querySelectorAll('.img-row').forEach(function(row){
      var id=row.getAttribute('data-img-id'), url=row.getAttribute('data-img-url');
      if(!id && !url) return;
      var tipo=row.getAttribute('data-tipo')||'principal';
      var posSel=row.querySelector('.img-pos');
      out.push({
        tipo:tipo,
        imagenId: id?parseInt(id,10):null,
        imagenUrl: url||'',
        etiqueta: (row.querySelector('.img-etiqueta').value||'').trim(),
        pos: (tipo==='anexo' && posSel)?posSel.value:'',
        origen: row.getAttribute('data-origen')||'subida'
      });
    });
    return out;
  }

  function recogerEntradas(){
    var out=[];
    entradasBox.querySelectorAll('.entry').forEach(function(el){
      var aum=el.querySelector('.e-aumento').value.trim();
      var campo=el.querySelector('.e-campo').value.trim();
      var pup=el.querySelector('.e-pupila').value.trim();
      var titulo=el.querySelector('.e-titulo').value.trim();
      var descHtml=el.querySelector('.e-desc').innerHTML.trim();
      var imagenes=recogerImagenes(el);
      var idSel=function(cls){ var s=el.querySelector(cls); return (s&&s.value)?parseInt(s.value,10):null; };
      var ocuId=idSel('.e-ocular'), auxId=idSel('.e-auxiliar');
      var aux2Id=idSel('.e-auxiliar2');
      if(aum==='' && campo==='' && pup==='' && titulo==='' && textoPlano(descHtml)==='' && !imagenes.length) return;
      out.push({
        aumento: aum==='' ? null : parseFloat(aum),
        campoReal: parseCampo(campo),
        pupilaSalida: pup==='' ? null : parseFloat(pup),
        titulo: titulo,
        descripcion: descHtml,
        ocularId: ocuId,
        auxiliarId: auxId,
        auxiliar2Id: aux2Id,
        imagenes: imagenes
      });
    });
    return out;
  }

  // Mismos topes que BITACORA_TOPE_* en bitacora-registro.php (los fija un test).
  var TOPES={aumento:10000, campo:10, pupila:15};
  function validarEntradas(lista){
    for(var i=0;i<lista.length;i++){
      var e=lista[i], n=i+1;
      if(!(e.aumento>0) || e.aumento>TOPES.aumento) return {ok:false, error:'Ocular '+n+': el aumento debe ser mayor que 0 y de hasta '+TOPES.aumento+'.'};
      if(!(e.campoReal>0) || e.campoReal>TOPES.campo) return {ok:false, error:'Ocular '+n+': el campo real no es válido (p. ej. 1º 10′, 1.17 ó 70′; hasta '+TOPES.campo+'º).'};
      if(e.pupilaSalida!=null && !(e.pupilaSalida>0 && e.pupilaSalida<=TOPES.pupila)) return {ok:false, error:'Ocular '+n+': la pupila de salida debe estar entre 0 y '+TOPES.pupila+' mm.'};
      if(textoPlano(e.descripcion)==='') return {ok:false, error:'Ocular '+n+': falta la descripción.'};
    }
    return {ok:true};
  }

  // ── SECCIÓN "EXPLORACIÓN" (síntesis/retos, sin datos de ocular) ──
  // Es una entrada especial: se envía como { esExploracion:true, titulo:
  // "<objeto>. Exploración", descripcion }, sin aumento/campo/pupila ni imágenes.
  var explDesc = $('explDesc'), explToolbar = $('explToolbar'), explNombre = $('explNombre');
  pegadoLimpio(explDesc);
  if(explToolbar && explDesc){
    try{ document.execCommand('defaultParagraphSeparator', false, 'p'); }catch(_e){}
    explToolbar.querySelectorAll('button').forEach(function(btn){
      btn.addEventListener('mousedown', function(ev){
        ev.preventDefault();
        var cmd=btn.getAttribute('data-cmd'), arg=btn.getAttribute('data-arg')||null;
        explDesc.focus();
        try{ document.execCommand(cmd,false,arg); }catch(_e){}
      });
    });
  }
  // Identificador corto del objeto para el título ("M1", "NGC 253"…).
  function objetoCorto(){
    if(resolved && resolved.tipo==='messier') return 'M'+resolved.num;
    return objInput.value.trim();
  }
  function actualizarExplNombre(){ if(explNombre) explNombre.textContent = objetoCorto() || 'objeto'; }
  function recogerExploracion(){
    if(!explDesc) return null;
    var html = explDesc.innerHTML.trim();
    if(textoPlano(html)==='') return null;
    return { esExploracion:true, titulo:(objetoCorto()||'')+'. Exploración', descripcion:html, imagenes:[] };
  }

  if(addEntryBtn){ addEntryBtn.addEventListener('click',function(){ crearEntrada(); }); }
  // En modo creación arrancamos con una entrada vacía lista para rellenar.
  if(!editandoId && entradasBox){ crearEntrada(); }

  // ═══════════════════════════════════════════════════════════════════════
  // ENVÍO: crea (POST) o modifica (PUT) según el modo
  // ═══════════════════════════════════════════════════════════════════════
  // Clave de idempotencia (#464): nace al abrir el formulario y se conserva entre
  // reintentos, así que un envío que se perdió a medias y se repite no crea otra
  // fila. Solo se renueva cuando una creación sale bien.
  function nuevaClaveIdem(){
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
  var claveIdem = nuevaClaveIdem();

  $('obsForm').addEventListener('submit',function(e){
    e.preventDefault();
    if(!lastComputed) return;

    // Reúne y valida las entradas por ocular antes de enviar.
    var entradas = recogerEntradas();
    var ve = validarEntradas(entradas);
    if(!ve.ok){
      $('outNote').innerHTML='<span style="color:var(--rojo)">✗ '+ve.error+'</span>';
      return;
    }
    // La Exploración (si tiene contenido) se antepone como primera entrada.
    var expl = recogerExploracion();
    var todas = expl ? [expl].concat(entradas) : entradas;
    var payload = Object.assign({}, lastComputed, { entradas: todas });
    if(!editandoId) payload.clave_idem = claveIdem;

    // Siempre mostramos el bloque de datos: sirve de comprobante.
    jsonArea.value=JSON.stringify(payload,null,2);
    jsonOut.classList.add('show');

    if(!WP){
      $('outNote').textContent='Modo local: no hay conexión con WordPress, la observación no se ha guardado.';
      jsonOut.scrollIntoView({behavior:'smooth',block:'nearest'});
      return;
    }

    var editando = !!editandoId;
    var url      = editando ? (WP.endpoint + '/' + editandoId) : WP.endpoint;
    var metodo   = editando ? 'PUT' : 'POST';

    submitBtn.disabled=true;
    $('outNote').textContent = editando ? 'Guardando cambios…' : 'Guardando…';
    // Mientras se guarda no hay nada que encadenar, y si este envío falla tampoco:
    // los botones se tapan aquí para que no queden en pantalla los del guardado
    // anterior. Solo el éxito vuelve a destaparlos, y una vez.
    mostrarEncadenar(false);

    BitacoraBase.api(url, { method:metodo, body:payload, timeout:ESCRITURA_MS })
    .then(function(res){
      submitBtn.disabled=false;
      if(res.ok && res.data && res.data.ok){
        // Con nodos y textContent, no con HTML concatenado: los avisos son texto
        // del servidor (mensajes de error que pueden repetir el nombre del objeto).
        var nota = document.createElement('span'), enlace = document.createElement('a');
        nota.style.color = 'var(--verde)';
        nota.textContent = '✓ ' + BitacoraBase.avisoGuardado(payload.resultado==='visto', res.data.id, editando) + ' ';
        enlace.href = BitacoraBase.urlMapa(res.data.objeto || payload.objeto);
        enlace.textContent = 'Ver en el mapa';
        nota.appendChild(enlace);
        function avisoAmbar(t){
          var a = document.createElement('span');
          a.style.color = 'var(--ambar,#c88)';
          a.textContent = ' ' + t;
          nota.appendChild(a);
        }
        // Si el objeto no se pudo colocar en el mapa (p. ej. ninguna base de datos
        // tiene su distancia), se guarda igual, se avisa y se ofrece escribir a
        // mano lo que falta, que es lo único que separa al objeto del mapa.
        if(res.data.aviso){
          avisoAmbar('El objeto no se ha podido situar en el mapa automáticamente: ' + res.data.aviso);
          pedirDistancia(res.data.objeto, payload.ra, payload.dec);
        } else if(distCaja){
          distCaja.hidden = true;
        }
        if(res.data.aviso_ficha) avisoAmbar(res.data.aviso_ficha);
        $('outNote').replaceChildren(nota);
        if(!editando) claveIdem = nuevaClaveIdem();
        // Si esta observación ha dicho el lugar, el servidor lo sube al viaje: hay
        // que releerlo para que el selector de base desaparezca sin recargar. El
        // aviso descarta consultas repetidas de la misma noche, así que se le
        // borra la fecha antes de volver a pedírsela.
        if(avisoViaje){ avisoViaje.actualizar('',''); refrescarAvisoViaje(); }
        // Una noche se pasa saltando de objeto en objeto: al guardar uno se
        // ofrece encadenar el siguiente. En edición no: allí se modifica una
        // observación vieja, no se está observando.
        // El aviso de «no se ha podido situar en el mapa» no es un fallo del
        // guardado: la observación está en la base de datos y la noche sigue.
        if(!editando) mostrarEncadenar(true);
        return;
      }
      // Un 502/504 en HTML, un fatal de PHP o un timeout pueden llegar con el
      // INSERT ya hecho: reenviar es seguro porque la clave de idempotencia
      // hace que el servidor devuelva la observación ya creada.
      // Una pieza que su dueño dejó de compartir mientras se rellenaba (#496): se
      // nombra, no se toca nada de lo escrito y el foco va al selector de esa pieza.
      var pieza = res.status === 403 && res.data && res.data.data && res.data.data.pieza;
      if(pieza){
        var selPieza = selectorDePieza(pieza);
        $('outNote').innerHTML='<span role="alert" style="color:var(--rojo)">✗ '+BitacoraBase.esc(BitacoraEquipo.mensajeRechazo(pieza, flota))+'</span>';
        if(selPieza) selPieza.focus();
        return;
      }
      var msg=BitacoraBase.errorDe(res, 'No se pudo guardar la observación', {
        m401: 'Debes iniciar sesión para registrar observaciones.',
        m403: 'Solo puedes modificar tus propias observaciones.',
        mIncierto: 'El servidor falló y no se sabe si la observación se guardó. '
          + 'Vuelve a pulsar Guardar: si ya estaba guardada, no se duplicará.'
      });
      $('outNote').innerHTML='<span style="color:var(--rojo)">✗ '+msg+'</span>';
    })
    .catch(function(){
      submitBtn.disabled=false;
      $('outNote').innerHTML='<span style="color:var(--rojo)">✗ No se pudo contactar con el servidor.</span>';
    });

    jsonOut.scrollIntoView({behavior:'smooth',block:'nearest'});
  });

  // ═══════════════════════════════════════════════════════════════════════
  // DISTANCIA A MANO: lo único que le falta al objeto que no se pudo situar
  // Ni SIMBAD ni VizieR saben a qué distancia está buena parte de las nebulosas
  // galácticas, y sin distancia el mapa no tiene dónde pintarlas. El observador
  // la escribe y el objeto se da de alta por POST /objetos, que resuelve por su
  // cuenta el tipo y el color; las coordenadas van con la observación.
  // ═══════════════════════════════════════════════════════════════════════
  var distCaja = $('distCaja'), distBtn = $('distBtn'), distNota = $('distNota');
  var objetoSinSituar = '', coordsSinSituar = {};

  // ra/dec: las de la observación guardada. Sin ellas el servidor solo tiene
  // SIMBAD, y si no contesta el objeto no se puede situar.
  function pedirDistancia(objeto, ra, dec){
    objetoSinSituar = objeto || '';
    coordsSinSituar = { ra:ra, dec:dec };
    if(!distCaja || !WP || !WP.objetos) return;
    // Sin objeto pendiente no hay nada que situar: la caja se cierra en vez de
    // quedarse abierta con el objeto de la observación anterior.
    if(!objetoSinSituar){ distCaja.hidden = true; return; }
    $('distAl').value = '';
    distNota.textContent = '';
    distCaja.hidden = false;
  }

  if(distBtn){
    distBtn.addEventListener('click', function(){
      var al = parseFloat($('distAl').value);
      if(!(al > 0)){
        distNota.innerHTML='<span style="color:var(--rojo)">Escribe una distancia mayor que cero.</span>';
        return;
      }
      distBtn.disabled = true;
      distNota.textContent = 'Situando…';
      BitacoraBase.api(WP.objetos, {
        method:'POST', timeout:ESCRITURA_MS,
        body:{ id:objetoSinSituar, label:objetoSinSituar, dist_al:al, ra:coordsSinSituar.ra, dec:coordsSinSituar.dec }
      })
      .then(function(res){
        distBtn.disabled = false;
        if(res.ok){
          distNota.innerHTML='<span style="color:var(--verde)">✓ '+objetoSinSituar+' ya está en el mapa.</span>';
          return;
        }
        var msg=BitacoraBase.errorDe(res, 'No se pudo situar el objeto');
        distNota.innerHTML='<span style="color:var(--rojo)">✗ '+msg+'</span>';
      })
      .catch(function(){
        distBtn.disabled = false;
        distNota.innerHTML='<span style="color:var(--rojo)">✗ No se pudo contactar con el servidor.</span>';
      });
    });
  }

  // ═══════════════════════════════════════════════════════════════════════
  // ENCADENAR: el siguiente objeto de la misma noche, por dos vías
  // Lo que no cambia de un objeto al siguiente —viaje, fecha, telescopio,
  // observador, base y cielo— se queda tal cual; y tampoco cambia el ocular, que
  // una noche entera se pasa con el mismo tubo: la entrada nueva nace con la
  // óptica que ya se declaró (ocular, aumento, pupila y campo real).
  //
  // Lo que separa las dos vías es SOLO qué más se conserva, y eso lo decide
  // BitacoraBase.siguienteObjeto(), que es la fuente única de la regla; aquí se
  // le da lo que hay en pantalla y se pinta lo que devuelve. De ahí que los dos
  // botones compartan manejador y se diferencien en un parámetro:
  //   - mismo campo: M42 y M43 caen en el mismo campo del mismo ocular, se ven en
  //     el mismo instante y se describen en el mismo párrafo. Viaja la descripción
  //     (que es obligatoria por entrada), viajan las imágenes reapuntadas al mismo
  //     adjunto, viaja la exploración, y la hora NO avanza.
  //   - más tarde: otra observación. Solo la óptica, y la hora +20 minutos.
  // En las dos, el viaje sale de la fecha y la hora, así que la observación cae
  // sola en la misma sesión aunque dos compartan instante: el viaje es de la
  // noche, no del minuto.
  var otraBtn = $('otraBtn'), mismoCampoBtn = $('mismoCampoBtn');

  // Un solo sitio decide si se ofrece encadenar, para que no dependa de por dónde
  // haya salido el envío: se tapan al enviar y al encadenar, y solo los destapa
  // o un guardado que ha ido bien y no es una edición, o la carga de una
  // observación que ya existe (#317), que es de donde se deriva la hermana.
  function mostrarEncadenar(visible){
    if(otraBtn) otraBtn.hidden = !visible;
    if(mismoCampoBtn) mismoCampoBtn.hidden = !visible;
  }

  function encadenar(mismoCampo){
    // Lo primero: si se venía de ?editar=12, el formulario deja de modificar esa
    // observación y pasa a crear una nueva. Se lee lo que hay en pantalla —lo
    // copiado viaja— pero la nº 12 no se toca.
    var origen = salirModoEdicion();
    var sig = BitacoraBase.siguienteObjeto({
      fecha: $('fechaObs').value,
      hora:  $('horaObs').value,
      entradas: entradasBox ? recogerEntradas() : [],
      exploracion: explDesc ? explDesc.innerHTML : ''
    }, { mismoCampo:mismoCampo });

    $('fechaObs').value = sig.fecha;
    $('horaObs').value  = sig.hora;

    objInput.value=sig.objeto; raManual.value=sig.ra; decManual.value=sig.dec; coordsAuto=false;
    // La exploración viaja como texto pelado: su título lo rehace recogerExploracion()
    // con el objeto del momento, y arrastrarlo dejaría «M42. Exploración» colgando
    // de la ficha de M43.
    if(explDesc) explDesc.innerHTML=sig.exploracion;
    var conImagen = false;
    if(entradasBox){
      entradasBox.innerHTML='';
      // Sin entradas que heredar (se guardó y se vació todo a mano) sigue
      // haciendo falta una vacía: el formulario nunca se queda sin ninguna.
      if(!sig.entradas.length) crearEntrada();
      else sig.entradas.forEach(function(datos){
        if(datos.imagenes && datos.imagenes.length) conImagen = true;
        crearEntrada(datos);
      });
    }
    mostrarEncadenar(false);
    // Otro objeto, otro resultado: nace «Visto» y sin motivo (también al derivar
    // de un fallo, que es el flujo de reintentarlo).
    resultadoEstado = BitacoraBase.resultadoInicial();
    pintarResultado();
    // La distancia pendiente es del objeto que se acaba de guardar, no del que
    // viene: arrastrar la caja abierta la dejaría situando el objeto equivocado.
    if(distCaja) distCaja.hidden = true;
    objetoSinSituar = '';

    // Copiar no crea vínculo: lo que se edite a partir de aquí es de esta
    // observación y no toca la que ya se guardó. Por eso se avisa de qué ha
    // llegado copiado, en vez de dejar que parezca escrito de nuevo.
    var aviso = 'Listo para el siguiente objeto de la misma noche.';
    if(mismoCampo){
      aviso = 'Se ha copiado la descripción del objeto anterior; edítala si quieres.';
      if(conImagen) aviso += ' El dibujo es el mismo adjunto, no hace falta volver a subirlo.';
    }
    // Al derivar hay que decirlo aún más claro: si había cambios escritos sin
    // guardar en la de origen, se quedan sin guardar allí.
    if(origen){
      aviso += ' La observación nº ' + origen + ' se queda como estaba guardada: '
             + 'lo que se guarde ahora será una observación nueva.';
    }
    $('outNote').textContent = aviso;

    resolveObject();   // objeto vacío: rearma el estado y llama a recompute()
    // El foco va al nombre del objeto, nunca al texto copiado: lo primero que hay
    // que teclear sigue siendo de qué objeto se habla.
    objInput.focus();
    objInput.scrollIntoView({behavior:'smooth',block:'center'});
  }

  if(otraBtn){ otraBtn.addEventListener('click', function(){ encadenar(false); }); }
  if(mismoCampoBtn){ mismoCampoBtn.addEventListener('click', function(){ encadenar(true); }); }

   }catch(err){
     // Si algo falla, lo decimos en la página en vez de morir en silencio.
     console.error('[Bitácora] Error al iniciar el formulario:', err);
     var aviso=document.getElementById('outNote');
     if(aviso){ aviso.textContent='Error al iniciar el formulario: '+err.message; }
   }
  } // fin de arrancar()

})();
