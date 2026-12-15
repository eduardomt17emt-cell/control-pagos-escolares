// ══════════════════════════════════════════════════════════════
//  LÓGICA DEL SISTEMA (cálculos, folios, fechas, adeudos)
//  Funciones puras: no tocan Firebase ni la pantalla.
// ══════════════════════════════════════════════════════════════

export const NIVELES   = ["Preescolar","Primaria","Secundaria"];
export const GRADOS    = {Preescolar:["1°","2°","3°"],Primaria:["1°","2°","3°","4°","5°","6°"],Secundaria:["1°","2°","3°"]};
export const MESES     = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
export const METODOS   = ["Efectivo","Transferencia","Tarjeta","Cheque"];
export const CONCEPTOS = ["Mensualidad","Inscripción","Material didáctico","Uniforme","Evento escolar","Papelería","Otro"];
export const BECAS     = ["Sin beca","Beca académica","Beca económica","Beca hermanos","Beca docente","Otra"];

// Orden escolar: Preescolar 1°…3°, Primaria 1°…6°, Secundaria 1°…3°; dentro del mismo grado, por nombre.
const idx = (lista, v) => { const i = lista.indexOf(v); return i<0 ? 99 : i; };
export const ordenEscolar = (a, b) =>
  (idx(NIVELES, a?.nivel) - idx(NIVELES, b?.nivel)) ||
  (idx(GRADOS[a?.nivel]||[], a?.grado) - idx(GRADOS[b?.nivel]||[], b?.grado)) ||
  (a?.nombre||"").localeCompare(b?.nombre||"", "es");

export const DEF_CFG = {
  nombreEscuela:"Mi Institución Educativa",
  cobrarRecargo:true,
  // Tarifa por fecha: precio de pronto pago hasta cierto día del mes y precio normal después.
  // Cuando está activa, sustituye al recargo y a la mensualidad de cada alumno.
  tarifaPorFecha:true,
  precioPronto:1000,
  diaProntoPago:5,
  precioNormal:1300,
  porcentajeRecargo:10,
  diaLimite:10,
  ciclo:"2025-2026",
  mesInicioCiclo:9,   // Septiembre
  mesFinCiclo:6,      // Junio
};

// ── Utilidades generales ─────────────────────────────────────
export const uid    = () => Date.now().toString(36)+Math.random().toString(36).slice(2);
export const pad    = (n,l=5) => String(n).padStart(l,"0");
export const fmt    = n => new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",minimumFractionDigits:0,maximumFractionDigits:2}).format(n||0);
export const fmtD   = s => s?s.split("-").reverse().join("/"):"";
export const mesLabel = s => { if(!s) return ""; const[y,m]=s.split("-"); return `${MESES[+m-1]} ${y}`; };
export const mesCorto = s => { if(!s) return ""; const[y,m]=s.split("-"); return `${MESES[+m-1].slice(0,3)} ${y.slice(2)}`; };
export const norm   = s => (s||"").toString().normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();

// Fechas en la hora LOCAL del equipo (antes se usaba la hora de Londres
// y después de las 6 pm los pagos quedaban con la fecha del día siguiente).
const dos = n => String(n).padStart(2,"0");
export const hoyLocal  = (d=new Date()) => `${d.getFullYear()}-${dos(d.getMonth()+1)}-${dos(d.getDate())}`;
export const mesActual = (d=new Date()) => `${d.getFullYear()}-${dos(d.getMonth()+1)}`;
export const mesDeFecha = f => (f||"").slice(0,7);

export const opcionesMes = (d=new Date()) => {
  const out=[];
  for (let y=2024; y<=d.getFullYear()+2; y++)
    for (let m=1; m<=12; m++) out.push({v:`${y}-${dos(m)}`,l:`${MESES[m-1]} ${y}`});
  return out;
};

// ── Pagos ────────────────────────────────────────────────────
export const vigentes = pgs => (pgs||[]).filter(p=>!p.cancelado);

export const usaTarifa  = cfg => !!cfg?.tarifaPorFecha;
export const usaRecargo = cfg => !!cfg?.cobrarRecargo && !usaTarifa(cfg);
// ¿Le toca precio de pronto pago? Mes ya vencido = normal; mes adelantado = pronto;
// mismo mes = según el día de la fecha de pago.
export const tarifaDe = (cfg, fecha, mes) => {
  const f = fecha || hoyLocal(), mf = mesDeFecha(f);
  if (mes && mes < mf) return "normal";
  if (mes && mes > mf) return "pronto";
  return Number(f.slice(8,10)) <= (Number(cfg?.diaProntoPago)||5) ? "pronto" : "normal";
};

// opc: {fecha, mes, tarifa} — sólo se usan con la tarifa por fecha.
export const calcPago = (al, conRecargo, cfg, opc={}) => {
  if (usaTarifa(cfg)) {
    const t     = opc.tarifa || tarifaDe(cfg, opc.fecha, opc.mes);
    const base  = Number(t==="pronto" ? cfg.precioPronto : cfg.precioNormal)||0;
    const desc  = Math.round(base*((Number(al?.beca?.porcentaje)||0)/100));
    return {base, desc, rec:0, total: base-desc, tarifa:t};
  }
  const base  = Number(al?.mensualidad)||0;
  const pBeca = Number(al?.beca?.porcentaje)||0;
  const desc  = Math.round(base*(pBeca/100));
  const rec   = conRecargo && cfg.cobrarRecargo ? Math.round(base*((Number(cfg.porcentajeRecargo)||0)/100)) : 0;
  return {base, desc, rec, total: base-desc+rec};
};

// ── Estado de una mensualidad (pagos completos y abonos) ─────
// Una mensualidad cuenta como PAGADA sólo cuando lo abonado cubre el precio:
//  · con tarifa por fecha: el precio de pronto pago si se completa a tiempo
//    (hasta el día límite de pronto pago del mes, o por adelantado); si no, el precio normal;
//  · sin tarifa: la mensualidad del alumno (menos su beca).
// Cada pago nuevo guarda "esperado" (el precio que aplicaba en ese momento), así un cambio
// de precios posterior no altera meses ya liquidados. "completa": se dio por pagada con un
// descuento especial aunque el monto fuera menor.
const r2 = n => Math.round((Number(n)||0)*100)/100;
export const estadoMensualidad = (al, mes, pgs, cfg, hoy=hoyLocal()) => {
  const pagos = (pgs||[]).filter(p=>!p.cancelado && p.alumnoId===al?.id && p.concepto==="Mensualidad" && p.mes===mes)
                          .sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")||(a.registrado||"").localeCompare(b.registrado||""));
  const objetivo = (fecha) => usaTarifa(cfg)
    ? calcPago(al, false, cfg, {fecha, mes}).total
    : calcPago(al, false, {...cfg, tarifaPorFecha:false}).total;
  let acumulado = 0, completo = false;
  for (const p of pagos) {
    acumulado = r2(acumulado + (Number(p.monto)||0));
    // Pagos registrados antes de los abonos (sin "esperado") se tomaban siempre como
    // mensualidad completa; se respetan igual para no cambiar meses ya cobrados.
    if (p.esperado==null || p.completa || acumulado >= Number(p.esperado) - 0.005) completo = true;
  }
  const esperado = objetivo(hoy);
  const falta = completo ? 0 : Math.max(0, r2(esperado - acumulado));
  return {pagos, abonado:acumulado, completo, parcial:!completo && acumulado>0, falta, esperado};
};

export const esPagoTardio = (mes, cfg, d=new Date()) => {
  const actual = mesActual(d);
  if (mes < actual) return true;
  if (mes === actual && d.getDate() > (Number(cfg.diaLimite)||0)) return true;
  return false;
};

// Desglose que se muestra en el recibo. Usa lo que se guardó al cobrar,
// así un recibo viejo no cambia si después se modifica la beca o la mensualidad.
export const desglosePago = (pago, alumno, cfg) => {
  // Otros conceptos (uniforme, inscripción…) no llevan beca ni recargo.
  // Versiones anteriores guardaban ahí la mensualidad como "base" por error.
  if (pago.concepto!=="Mensualidad") return {base:Number(pago.monto)||0, desc:0, rec:0, ajuste:0};
  let base, desc, rec;
  if (pago.base!=null) { base=Number(pago.base)||0; desc=Number(pago.descuento)||0; rec=Number(pago.recargo)||0; }
  else ({base,desc,rec} = calcPago(alumno, pago.recargo>0, {...cfg, tarifaPorFecha:false}));
  const ajuste = Math.round(((Number(pago.monto)||0)-(base-desc+rec))*100)/100;
  return {base, desc, rec, ajuste};
};

const RE_FOLIO = /^FOL-(\d{4})-(\d+)$/;
export const siguienteFolio = (pgs, consecutivos={}, d=new Date()) => {
  const y = d.getFullYear();
  let max = Number(consecutivos?.[y])||0;
  for (const p of pgs||[]) {
    const m = RE_FOLIO.exec(p.folio||"");
    if (m && +m[1]===y) max = Math.max(max, +m[2]);
  }
  return {folio:`FOL-${y}-${pad(max+1)}`, numero:max+1, anio:y};
};

const PREF = {Preescolar:"PRE",Primaria:"PRI",Secundaria:"SEC"};
export const siguienteMatricula = (als, nivel, d=new Date()) => {
  const y = d.getFullYear();
  const p = PREF[nivel];
  const re = new RegExp(`^${p}-${y}-(\\d+)$`);
  let max = 0;
  for (const a of als||[]) { const m = re.exec(a.matricula||""); if (m) max = Math.max(max, +m[1]); }
  return `${p}-${y}-${pad(max+1,3)}`;
};

// ── Adeudos ──────────────────────────────────────────────────
// Meses del ciclo escolar (por ejemplo "2025-2026", de septiembre a junio).
export const mesesDelCiclo = cfg => {
  const m = /(\d{4})/.exec(cfg?.ciclo||"");
  if (!m) return [];
  const y0 = +m[1];
  const ini = Number(cfg.mesInicioCiclo)||9;
  const fin = Number(cfg.mesFinCiclo)||6;
  const out = [];
  let y=y0, mm=ini;
  for (let i=0; i<24; i++) {
    out.push(`${y}-${dos(mm)}`);
    if (mm===fin && (y>y0 || fin>=ini)) break;
    mm++; if (mm>12) { mm=1; y++; }
  }
  return out;
};

// Meses del ciclo cuyo pago ya venció (antes del mes actual, o el mes actual pasado el día límite).
export const mesesVencidos = (cfg, d=new Date()) =>
  mesesDelCiclo(cfg).filter(m => m < mesActual(d) || (m===mesActual(d) && d.getDate() > (Number(cfg.diaLimite)||0)));

export const adeudosDe = (al, pgs, cfg, d=new Date()) => {
  const desde = al.alta ? mesDeFecha(al.alta) : "";
  const hoy = hoyLocal(d);
  return mesesVencidos(cfg, d).filter(m => m>=desde && !estadoMensualidad(al, m, pgs, cfg, hoy).completo);
};

// Cuánto debe un alumno en total por sus mensualidades vencidas (descontando abonos).
export const montoAdeudo = (al, pgs, cfg, d=new Date()) => {
  const hoy = hoyLocal(d);
  return adeudosDe(al, pgs, cfg, d).reduce((s,m)=>s+estadoMensualidad(al, m, pgs, cfg, hoy).falta, 0);
};

// ── Teléfono / WhatsApp ──────────────────────────────────────
export const linkWhatsApp = (tel, texto) => {
  let n = (tel||"").replace(/\D/g,"");
  if (n.length===10) n = "52"+n;
  if (n.length<11) return null;
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
};

// ── Importe con letra (para el recibo) ───────────────────────
const UNI = ["","UNO","DOS","TRES","CUATRO","CINCO","SEIS","SIETE","OCHO","NUEVE","DIEZ","ONCE","DOCE","TRECE","CATORCE","QUINCE","DIECISÉIS","DIECISIETE","DIECIOCHO","DIECINUEVE","VEINTE","VEINTIUNO","VEINTIDÓS","VEINTITRÉS","VEINTICUATRO","VEINTICINCO","VEINTISÉIS","VEINTISIETE","VEINTIOCHO","VEINTINUEVE"];
const DEC = ["","","","TREINTA","CUARENTA","CINCUENTA","SESENTA","SETENTA","OCHENTA","NOVENTA"];
const CEN = ["","CIENTO","DOSCIENTOS","TRESCIENTOS","CUATROCIENTOS","QUINIENTOS","SEISCIENTOS","SETECIENTOS","OCHOCIENTOS","NOVECIENTOS"];
const apocope = s => s.replace(/VEINTIUNO$/,"VEINTIÚN").replace(/UNO$/,"UN");
const menorMil = n => {
  if (n===0) return "";
  if (n===100) return "CIEN";
  const c=Math.floor(n/100), r=n%100;
  let s = CEN[c];
  if (r) s += (s?" ":"") + (r<30 ? UNI[r] : DEC[Math.floor(r/10)]+(r%10?" Y "+UNI[r%10]:""));
  return s;
};
const enteroALetras = n => {
  if (n===0) return "CERO";
  const mill=Math.floor(n/1e6), miles=Math.floor((n%1e6)/1000), resto=n%1000;
  const p=[];
  if (mill)  p.push(mill===1 ? "UN MILLÓN" : apocope(menorMil(mill))+" MILLONES");
  if (miles) p.push(miles===1 ? "MIL" : apocope(menorMil(miles))+" MIL");
  if (resto) p.push(menorMil(resto));
  return p.join(" ");
};
export const importeEnLetra = monto => {
  const v = Math.round((Number(monto)||0)*100);
  const ent = Math.floor(v/100), cent = v%100;
  const palabras = apocope(enteroALetras(ent));
  const de = (ent%1e6===0 && ent>0) ? " DE" : "";
  return `${palabras}${de} ${ent===1?"PESO":"PESOS"} ${dos(cent)}/100 M.N.`;
};
