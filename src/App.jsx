import { useState, useEffect, useMemo, Fragment } from "react";
import {
  leer, escuchar, modificar, modificarUsuarios, entrar, salir, alCambiarSesion,
  crearMiCuenta, crearCuentaDeOtro, cambiarMiPassword, mensajeError, authNoActivado,
  limpiarUsuario, usuarioValido, reglasAbiertas, esDemo, CUENTAS_DEMO, reiniciarDemo,
} from "@backend";
import {
  NIVELES, GRADOS, MESES, METODOS, CONCEPTOS, BECAS, DEF_CFG,
  uid, fmt, fmtD, mesLabel, mesCorto, norm, hoyLocal, mesActual, mesDeFecha, opcionesMes,
  vigentes, calcPago, esPagoTardio, usaTarifa, usaRecargo, tarifaDe, desglosePago, siguienteFolio, siguienteMatricula,
  adeudosDe, montoAdeudo, estadoMensualidad, ordenEscolar, linkWhatsApp, importeEnLetra, mesesDelCiclo,
} from "./logica";
import reglasFirestore from "../firestore.rules?raw";
import LogoEscuela from "./LogoEscuela";

// ══════════════════════════════════════════════════════════════
//  ROLES Y PERMISOS
// ══════════════════════════════════════════════════════════════
const TABS_ROL = {
  director:      ["dashboard","estado","pago","alumnos","historial","reportes","maestros","config"],
  administracion:["dashboard","estado","pago","alumnos","historial","reportes"],
  caja:          ["dashboard","estado","pago","historial"],
  consulta:      ["dashboard","estado","historial"],
};
const PERMISOS = {
  write:    ["director","administracion","caja"],   // registrar cobros
  alumnos:  ["director","administracion"],          // altas y cambios de alumnos
  cancelar: ["director","administracion"],          // cancelar pagos
  reportes: ["director","administracion"],
  config:   ["director"],
};
const ROL_NAMES = {director:"Director",administracion:"Administración",caja:"Caja",consulta:"Consulta"};
const ROL_CLR   = {director:"bg-oro-100 text-oro-800 ring-1 ring-inset ring-oro-200",administracion:"bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200",caja:"bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",consulta:"bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200"};
const NVL       = {
  Preescolar:{bg:"bg-rose-50",text:"text-rose-700",dot:"bg-rose-400",ring:"ring-rose-200",av:"bg-rose-100 text-rose-700",bar:"from-rose-400 to-rose-300"},
  Primaria:  {bg:"bg-sky-50", text:"text-sky-700", dot:"bg-sky-400", ring:"ring-sky-200", av:"bg-sky-100 text-sky-700", bar:"from-sky-500 to-sky-300"},
  Secundaria:{bg:"bg-violet-50",text:"text-violet-700",dot:"bg-violet-400",ring:"ring-violet-200",av:"bg-violet-100 text-violet-700",bar:"from-violet-500 to-violet-300"},
};
const MONTH_OPTS = opcionesMes();
const DEMO_USUARIOS = ["director","admin","caja","consulta"];

// ══════════════════════════════════════════════════════════════
//  ICONOS (trazos simples, sin librerías externas)
// ══════════════════════════════════════════════════════════════
const ICONOS = {
  inicio:   "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  calendario:"M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 15l2 2 4-4",
  tarjeta:  "M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4",
  alumnos:  "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  recibo:   "M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2zM8 8h8M8 12h8M8 16h5",
  grafica:  "M3 3v18h18M7 16v-5M12 16V8M17 16v-8",
  ajustes:  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  llave:    "M15.5 7.5 19 4m2-2-9.6 9.6M7.5 21a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zM15.5 7.5l3 3L22 7l-3-3",
  salir:    "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  buscar:   "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  descargar:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  imprimir: "M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z",
  mas:      "M12 5v14M5 12h14",
  check:    "M20 6 9 17l-5-5",
  equis:    "M18 6 6 18M6 6l12 12",
  alerta:   "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01",
  candado:  "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4",
  escudo:   "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  ojo:      "M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  ojoNo:    "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22",
  usuario:  "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  disco:    "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8",
  mensaje:  "M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-5.1a8.4 8.4 0 0 1-.9-3.9A8.5 8.5 0 0 1 12.5 3a8.4 8.4 0 0 1 8.5 8.5z",
  flecha:   "M5 12h14M12 5l7 7-7 7",
  dinero:   "M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  reloj:    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  estrella: "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
  wifiNo:   "M1 1l22 22M16.72 11.06A10.94 10.94 0 0 1 19 12.55M5 12.55a10.94 10.94 0 0 1 5.17-2.39M10.71 5.05A16 16 0 0 1 22.58 9M1.42 9a15.91 15.91 0 0 1 4.7-2.88M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01",
  refrescar:"M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  copiar:   "M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1",
  lapiz:    "M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z",
  basura:   "M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2",
  birrete:  "M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5M22 10v6",
};
const Icon = ({n, className="w-5 h-5", sw=2}) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" className={`flex-none ${className}`} aria-hidden="true"><path d={ICONOS[n]}/></svg>
);

// Logo de la institución: dibujo vectorial en LogoEscuela.jsx.
// Logo sin fondo (para fondos oscuros) y marca de agua.
const LogoClaro = ({className=""}) => <LogoEscuela claro className={className}/>;
const MarcaAgua = ({className=""}) => <div aria-hidden="true" className={`pointer-events-none select-none ${className}`}><LogoEscuela claro conTexto={false} className="w-full h-auto"/></div>;
// Logo completo con el nombre.
const Logo = ({className="h-20"}) => <LogoEscuela className={className}/>;

// ══════════════════════════════════════════════════════════════
//  COMPONENTES BASE
// ══════════════════════════════════════════════════════════════
const iniciales = s => (s||"?").trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase();
const Avatar   = ({nombre, nivel, className="w-9 h-9 text-xs"}) => <div className={`rounded-full flex items-center justify-center font-bold flex-none ${NVL[nivel]?.av||"bg-brand-100 text-brand-700"} ${className}`}>{iniciales(nombre)}</div>;
const Badge    = ({nivel}) => { const c=NVL[nivel]||{bg:"bg-slate-100",text:"text-slate-600",dot:"bg-slate-400",ring:"ring-slate-200"}; return <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-semibold ring-1 ring-inset ${c.bg} ${c.text} ${c.ring}`}><span className={`w-1.5 h-1.5 rounded-full ${c.dot}`}/>{nivel}</span>; };
const RolBadge = ({rol})  => <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${ROL_CLR[rol]||"bg-slate-100 text-slate-600"}`}>{ROL_NAMES[rol]||rol}</span>;
const Etiqueta = ({children, c="slate"}) => { const t={slate:"bg-slate-100 text-slate-600",red:"bg-red-50 text-red-600 ring-1 ring-inset ring-red-200",green:"bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",amber:"bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",oro:"bg-oro-50 text-oro-800 ring-1 ring-inset ring-oro-200"}; return <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md ${t[c]}`}>{children}</span>; };
const Card     = ({children,className=""}) => <div className={`bg-white rounded-2xl border border-slate-200/70 shadow-suave ${className}`}>{children}</div>;
const ancho    = c => /(^|\s)w-(auto|\d|\[)/.test(c) ? "" : "w-full";
const Inp      = ({className="",...p}) => <input className={`${ancho(className)} border border-slate-200 bg-white rounded-xl px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-500 shadow-sm shadow-slate-900/[.02] transition focus:outline-none focus:ring-4 focus:ring-brand-500/15 focus:border-brand-500 disabled:bg-slate-50 disabled:text-slate-500 ${className}`}{...p}/>;
const Sel      = ({children,className="",...p}) => <select className={`${ancho(className)} border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm bg-white text-slate-800 shadow-sm shadow-slate-900/[.02] transition focus:outline-none focus:ring-4 focus:ring-brand-500/15 focus:border-brand-500 disabled:bg-slate-50 ${className}`}{...p}>{children}</select>;
const Lbl      = ({children}) => <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">{children}</label>;
const Buscador = ({className="",...p}) => <div className={`relative ${className}`}><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"><Icon n="buscar" className="w-4 h-4"/></span><Inp {...p} className="pl-10"/></div>;
const Toast    = ({msg,type}) => <div role="status" className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-[9999] flex items-start gap-3 pl-3 pr-4 py-3 rounded-2xl shadow-flota text-sm font-semibold bg-neutral-950 text-white pointer-events-none animate-aparece"><span className={`w-6 h-6 rounded-full flex items-center justify-center flex-none ${type==="ok"?"bg-emerald-500":"bg-red-500"}`}><Icon n={type==="ok"?"check":"equis"} className="w-3.5 h-3.5" sw={3}/></span><span className="pt-0.5">{msg}</span></div>;
const Chip     = ({children,onClick,active,className=""}) => <button type="button" onClick={onClick} className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border transition-all ${active?"bg-brand-800 border-brand-800 text-white shadow-sm":"bg-white border-slate-200 text-slate-600 hover:border-brand-300 hover:text-brand-700"} ${className}`}>{children}</button>;
const Aviso    = ({children, c="amber", icon="alerta", className=""}) => { const t={slate:"bg-slate-50 border-slate-200 text-slate-600",amber:"bg-amber-50 border-amber-200 text-amber-800",red:"bg-red-50 border-red-200 text-red-700",orange:"bg-orange-50 border-orange-200 text-orange-800",green:"bg-emerald-50 border-emerald-200 text-emerald-800",brand:"bg-brand-50 border-brand-200 text-brand-800"}; return <div className={`flex gap-2.5 items-start border rounded-xl px-3.5 py-2.5 text-xs font-medium ${t[c]} ${className}`}><Icon n={icon} className="w-4 h-4 mt-px"/><div className="min-w-0 flex-1">{children}</div></div>; };
const Vacio    = ({icon="recibo", titulo, texto, children}) => (
  <div className="text-center py-12 px-6">
    <div className="mx-auto w-14 h-14 rounded-2xl bg-brand-50 text-brand-400 flex items-center justify-center mb-3 ring-8 ring-brand-50/50"><Icon n={icon} className="w-7 h-7" sw={1.6}/></div>
    <p className="font-semibold text-slate-700 text-sm">{titulo}</p>
    {texto && <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">{texto}</p>}
    {children}
  </div>
);
// Encabezado de cada sección
const Titulo = ({titulo, sub, children}) => (
  <div className="flex items-end justify-between gap-3 flex-wrap mb-1">
    <div className="min-w-0">
      <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-neutral-950 tracking-tight leading-tight">{titulo}</h2>
      {sub && <p className="text-sm text-slate-500 mt-0.5">{sub}</p>}
    </div>
    {children && <div className="flex gap-2 flex-wrap">{children}</div>}
  </div>
);
// Encabezado de una tarjeta
const CabTarjeta = ({titulo, sub, icon, children, className=""}) => (
  <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 ${className}`}>
    <div className="flex items-center gap-3 min-w-0 flex-1 basis-[13rem]">
      {icon && <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-none"><Icon n={icon} className="w-[18px] h-[18px]"/></div>}
      <div className="min-w-0"><h3 className="font-bold text-slate-800 text-sm">{titulo}</h3>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>
    </div>
    {children}
  </div>
);
// Cifra grande con etiqueta
const Cifra = ({label, valor, nota, icon, tono="brand", className=""}) => {
  const t = {brand:"bg-brand-50 text-brand-600", green:"bg-emerald-50 text-emerald-600", red:"bg-red-50 text-red-500", oro:"bg-oro-50 text-oro-600", slate:"bg-slate-100 text-slate-500"};
  return (
    <Card className={`p-4 sm:p-5 transition-shadow hover:shadow-md ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        {icon && <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${t[tono]}`}><Icon n={icon} className="w-4 h-4"/></div>}
      </div>
      <p className="text-2xl sm:text-[28px] font-extrabold text-slate-900 font-mono mt-1 tracking-tight leading-none">{valor}</p>
      {nota && <p className="text-xs text-slate-500 mt-2">{nota}</p>}
    </Card>
  );
};
// Anillo de progreso
const Anillo = ({pct, size=120, grosor=12, children}) => {
  const r = (size-grosor)/2, c = 2*Math.PI*r;
  return (
    <div className="relative flex-none" style={{width:size,height:size}}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="currentColor" strokeWidth={grosor} className="text-slate-100"/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="url(#gradAnillo)" strokeWidth={grosor} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-Math.min(100,Math.max(0,pct))/100)} style={{transition:"stroke-dashoffset .8s ease"}}/>
        <defs><linearGradient id="gradAnillo" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#34d399"/><stop offset="100%" stopColor="#059669"/></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
};
const Barra = ({pct, className="h-2", color="bg-gradient-to-r from-emerald-400 to-emerald-600"}) => (
  <div className={`bg-slate-100 rounded-full overflow-hidden ${className}`}><div className={`h-full rounded-full transition-all duration-700 ${color}`} style={{width:`${Math.min(100,Math.max(0,pct))}%`}}/></div>
);
// Selector de precio de mensualidad (pronto pago / normal) cuando la tarifa por fecha está activa
const TarifaChips = ({cfg, valor, auto, onChange}) => !usaTarifa(cfg) ? null : (
  <div>
    <Lbl>Precio de la mensualidad</Lbl>
    <div className="grid grid-cols-2 gap-2">
      {[["pronto","Pronto pago",cfg.precioPronto,`Del día 1 al ${cfg.diaProntoPago}`],["normal","Normal",cfg.precioNormal,`Después del día ${cfg.diaProntoPago}`]].map(([id,l,precio,sub])=>{
        const on = (valor||auto)===id;
        return (
          <button key={id} type="button" onClick={()=>onChange(id)} className={`text-left rounded-xl border px-3.5 py-2.5 transition-all ${on?"border-brand-700 bg-brand-50 ring-2 ring-brand-700/15":"border-slate-200 bg-white hover:border-slate-300"}`}>
            <span className="flex items-center justify-between gap-1"><span className={`text-xs font-semibold ${on?"text-brand-800":"text-slate-500"}`}>{l}</span>{auto===id&&<span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-oro-100 text-oro-800">Sugerido</span>}</span>
            <span className="block font-mono font-extrabold text-lg text-slate-900 leading-tight mt-0.5">{fmt(precio)}</span>
            <span className="block text-[11px] text-slate-500">{sub}</span>
          </button>
        );
      })}
    </div>
  </div>
);
// Fila de desglose (recibo, cobro)
const Linea = ({l, v, className=""}) => <div className={`flex justify-between gap-2 ${className}`}><span>{l}</span><span className="font-mono">{v}</span></div>;

const Modal = ({title,onClose,children,size="max-w-sm",icon}) => {
  useEffect(() => {
    const f = e => e.key==="Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50 flex items-end sm:items-center justify-center sm:p-4" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className={`bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 w-full ${size} shadow-flota max-h-[92vh] overflow-y-auto animate-aparece pb-safe`}>
        <div className="flex justify-between items-center gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-none"><Icon n={icon} className="w-[18px] h-[18px]"/></div>}
            <h3 className="font-bold text-slate-900 text-base truncate">{title}</h3>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="text-slate-500 hover:text-slate-700 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 flex-shrink-0"><Icon n="equis" className="w-4 h-4"/></button>
        </div>
        {children}
      </div>
    </div>
  );
};

const Btn = ({children,onClick,v="primary",disabled,className="",...p}) => {
  const styles = {
    primary:"bg-brand-800 hover:bg-brand-900 text-white shadow-sm shadow-brand-900/20 active:scale-[.98]",
    oro:"bg-oro-400 hover:bg-oro-500 text-brand-950 shadow-sm shadow-oro-700/20 active:scale-[.98]",
    secondary:"border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 bg-white shadow-sm shadow-slate-900/[.03]",
    danger:"bg-red-600 hover:bg-red-700 text-white shadow-sm",
    ghost:"text-brand-600 hover:underline bg-transparent border-0 shadow-none p-0",
  };
  return <button onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${styles[v]} ${className}`}{...p}>{children}</button>;
};
// Botón pequeño de texto para acciones en filas
const Accion = ({children,onClick,c="brand",title,icon}) => { const t={brand:"text-slate-700 hover:bg-slate-100 [&>svg]:text-brand-600",red:"text-red-600 hover:bg-red-50",green:"text-emerald-700 hover:bg-emerald-50",slate:"text-slate-500 hover:bg-slate-100"}; return <button type="button" onClick={onClick} title={title} className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg transition-colors ${t[c]}`}>{icon&&<Icon n={icon} className="w-3.5 h-3.5"/>}{children}</button>; };

const Pantalla = ({children}) => (
  <div className="min-h-screen bg-gradient-to-br from-black via-neutral-950 to-neutral-900 flex items-center justify-center p-4">
    <div className="bg-white rounded-3xl p-7 shadow-flota w-full max-w-sm text-center animate-aparece">{children}</div>
  </div>
);
const Cargando = ({texto}) => (
  <div className="min-h-screen bg-gradient-to-br from-black via-neutral-950 to-neutral-900 flex flex-col items-center justify-center gap-6">
    <LogoClaro className="h-36 sm:h-44 drop-shadow-[0_10px_30px_rgba(0,0,0,.6)] animate-aparece"/>
    <div className="w-40 h-1 rounded-full bg-white/10 overflow-hidden"><div className="h-full w-1/3 rounded-full bg-gradient-to-r from-brand-600 to-oro-400 animate-[carga_1.2s_ease-in-out_infinite]"/></div>
    <div className="text-neutral-300 text-sm font-medium">{texto}</div>
  </div>
);

// Descarga un archivo de Excel (la librería se carga sólo cuando se usa).
async function descargarExcel(hojas, nombre) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  for (const [titulo, filas] of hojas) {
    const ws = XLSX.utils.json_to_sheet(filas.length?filas:[{"(sin datos)":""}]);
    const cols = Object.keys(filas[0]||{}).map(k=>({wch:Math.min(40,Math.max(k.length, ...filas.map(f=>String(f[k]??"").length))+2)}));
    ws["!cols"] = cols;
    XLSX.utils.book_append_sheet(wb, ws, titulo.slice(0,31));
  }
  XLSX.writeFile(wb, nombre);
}

const filaExcel = (p, a) => ({
  Folio:p.folio, Estado:p.cancelado?"CANCELADO":"Vigente",
  Matrícula:a?.matricula||"", Alumno:a?.nombre||"(no encontrado)", Nivel:a?.nivel||"", Grado:a?.grado||"", Tutor:a?.tutor||"",
  Concepto:p.concepto, "Mes/Periodo":p.mes?mesLabel(p.mes):"", Fecha:fmtD(p.fecha), "Forma de Pago":p.metodoPago,
  "Monto Base":Number(p.concepto==="Mensualidad"?(p.base??p.monto):p.monto)||0, "Descuento Beca":p.concepto==="Mensualidad"?Number(p.descuento)||0:0, Recargo:Number(p.recargo)||0, "Total Cobrado":Number(p.monto)||0,
  Tipo:p.concepto!=="Mensualidad"?"":p.abono?"Abono":p.completa?"Pagada con descuento":(Number(p.abonadoAntes)>0?"Liquidación":"Completa"), "Saldo pendiente al pagar":p.abono?Number(p.saldo)||0:0,
  Notas:p.notas||"", Atendió:p.cajero||"", "Motivo cancelación":p.motivoCancelacion||"",
});

// ══════════════════════════════════════════════════════════════
//  RECIBO (imprimible)
// ══════════════════════════════════════════════════════════════
const Dato = ({l, children, className=""}) => <div className={`flex justify-between gap-3 ${className}`}><span className="text-slate-500">{l}</span><span className="text-right font-semibold text-slate-700">{children}</span></div>;

function Recibo({pago, alumno, cfg, onClose}) {
  useEffect(() => {
    const s = document.createElement("style");
    s.id = "recibo-print-css";
    s.textContent = `@media print{@page{margin:12mm}html,body{height:100vh!important;overflow:hidden!important}body *{visibility:hidden}#recibo-zona,#recibo-zona *{visibility:visible}#recibo-zona{position:fixed;top:0;left:0;width:100%;padding:32px;background:white;z-index:99999;-webkit-print-color-adjust:exact;print-color-adjust:exact}#recibo-btns{display:none!important}}`;
    document.head.appendChild(s);
    return () => { const el=document.getElementById("recibo-print-css"); if(el)el.remove(); };
  }, []);

  const {base,desc,rec,ajuste} = desglosePago(pago, alumno, cfg);
  // Pagos nuevos de mensualidad guardan lo esperado, lo abonado antes y el saldo.
  const conSaldo = pago.concepto==="Mensualidad" && pago.esperado!=null;
  const antes    = Number(pago.abonadoAntes)||0;
  const especial = pago.completa ? Math.max(0, Math.round(((Number(pago.esperado)||0) - antes - (Number(pago.monto)||0))*100)/100) : 0;
  const excede   = conSaldo && !pago.abono ? Math.max(0, Math.round(((Number(pago.monto)||0) - ((Number(pago.esperado)||0) - antes))*100)/100) : 0;
  const esMens = pago.concepto==="Mensualidad";

  return (
    <Modal title="Recibo de pago" icon="recibo" onClose={onClose} size="max-w-md">
      <div id="recibo-zona" className="text-slate-800 text-sm font-sans relative bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {pago.cancelado && <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10"><span className="text-5xl font-black text-red-500/25 -rotate-12 border-4 border-red-500/25 rounded-xl px-4 py-1">CANCELADO</span></div>}
        <div className="h-1.5 flex"><div className="flex-1 bg-brand-600"/><div className="flex-1 bg-oro-400"/></div>
        <div className="px-5 pt-4 pb-4 flex items-center gap-3 border-b border-slate-100">
          <Logo className="h-14 w-auto"/>
          <div className="flex-1"/>
          <div className="text-right flex-none">
            <p className="text-[9px] uppercase tracking-[.2em] text-brand-600 font-bold">Recibo de pago</p>
            <p className="font-mono font-extrabold text-base text-slate-900">{pago.folio}</p>
            <p className="text-[10px] text-slate-500">Ciclo {cfg.ciclo}</p>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Fecha de pago</span><strong>{fmtD(pago.fecha)}</strong>
          </div>

          <div className="text-xs space-y-1.5">
            <p className="text-[10px] font-bold text-brand-700 uppercase tracking-widest mb-2">Alumno</p>
            <Dato l="Nombre">{alumno?.nombre||"—"}</Dato>
            <Dato l="Matrícula"><span className="font-mono">{alumno?.matricula||"—"}</span></Dato>
            <Dato l="Nivel / Grado">{alumno?alumno.nivel+" · "+alumno.grado:"—"}</Dato>
            <Dato l="Tutor">{alumno?.tutor||"—"}</Dato>
          </div>

          <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1.5">
            <p className="font-bold text-sm text-slate-800 pb-2 mb-1 border-b border-slate-200 flex items-center justify-between gap-2">
              <span>{pago.concepto}{esMens&&pago.mes?` · ${mesLabel(pago.mes)}`:""}</span>
              {conSaldo && pago.abono && <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">Abono</span>}
              {conSaldo && !pago.abono && antes>0 && <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">Liquidación</span>}
            </p>
            <Linea l={<span className="text-slate-500">Importe base</span>} v={fmt(base)}/>
            {desc>0 && <Linea className="text-emerald-600 font-semibold" l="Descuento por beca" v={`−${fmt(desc)}`}/>}
            {rec>0  && <Linea className="text-red-500 font-semibold" l="Recargo por pago tardío" v={`+${fmt(rec)}`}/>}
            {conSaldo ? <>
              {(desc>0||rec>0||Number(pago.esperado)!==Number(base)) && <Linea className="text-slate-700 font-semibold pt-1 border-t border-slate-200" l="Total de la mensualidad" v={fmt(pago.esperado)}/>}
              {antes>0 && <Linea className="text-slate-500" l="Abonos anteriores" v={`−${fmt(antes)}`}/>}
              {especial>0 && <Linea className="text-emerald-600 font-semibold" l="Descuento especial" v={`−${fmt(especial)}`}/>}
              {excede>0 && <Linea className="text-slate-500 font-semibold" l="Excedente (ajuste)" v={`+${fmt(excede)}`}/>}
            </> : ajuste!==0 && <Linea className="text-slate-500 font-semibold" l="Ajuste" v={`${ajuste>0?"+":"−"}${fmt(Math.abs(ajuste))}`}/>}
          </div>

          <div className="flex items-end justify-between gap-3 border-y-2 border-brand-700 py-3">
            <div>
              <p className="text-[10px] font-bold text-brand-700 uppercase tracking-widest">{conSaldo&&pago.abono?"Abono recibido":"Total cobrado"}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">({importeEnLetra(pago.monto)})</p>
            </div>
            <p className="text-2xl font-extrabold text-brand-800 font-mono">{fmt(pago.monto)}</p>
          </div>
          {conSaldo && pago.abono && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 ring-1 ring-inset ring-amber-200 px-3.5 py-2.5">
              <div>
                <p className="text-[10px] font-bold text-amber-800 uppercase tracking-widest">Saldo pendiente</p>
                <p className="text-[10px] text-amber-700 mt-0.5">Para liquidar {mesLabel(pago.mes)}{usaTarifa(cfg)?" (puede variar según la fecha en que se complete)":""}</p>
              </div>
              <p className="text-lg font-extrabold text-amber-800 font-mono">{fmt(pago.saldo)}</p>
            </div>
          )}

          <div className="text-xs space-y-1.5">
            <Dato l="Forma de pago">{pago.metodoPago}</Dato>
            {pago.notas  && <Dato l="Notas"><span className="italic font-medium">{pago.notas}</span></Dato>}
            {pago.cajero && <Dato l="Atendió">{pago.cajero}</Dato>}
            {pago.cancelado && <div className="flex justify-between gap-2 text-red-500 font-semibold"><span>Cancelado</span><span className="text-right">{fmtD(pago.fechaCancelacion)} · {pago.motivoCancelacion}</span></div>}
          </div>

          <div className="grid grid-cols-2 gap-6 pt-8 text-[10px] text-slate-500 text-center">
            <div className="border-t border-slate-300 pt-1.5">Firma de quien recibe</div>
            <div className="border-t border-slate-300 pt-1.5">Sello de la institución</div>
          </div>

          <p className="text-center text-[10px] text-slate-500 border-t border-dashed border-slate-200 pt-3">
            Este recibo es comprobante oficial de pago. Consérvelo.
          </p>
        </div>
      </div>

      <div id="recibo-btns" className="flex gap-3 mt-4">
        <Btn v="secondary" onClick={onClose} className="flex-1">Cerrar</Btn>
        <Btn onClick={()=>window.print()} className="flex-1"><Icon n="imprimir" className="w-4 h-4"/>Imprimir / PDF</Btn>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
//  RECIBO FAMILIAR (varios hermanos en un solo recibo, imprimible)
// ══════════════════════════════════════════════════════════════
function ReciboFamiliar({pagos, als, cfg, onClose}) {
  useEffect(() => {
    const s = document.createElement("style");
    s.id = "recibo-print-css";
    s.textContent = `@media print{@page{margin:12mm}html,body{height:100vh!important;overflow:hidden!important}body *{visibility:hidden}#recibo-zona,#recibo-zona *{visibility:visible}#recibo-zona{position:fixed;top:0;left:0;width:100%;padding:32px;background:white;z-index:99999;-webkit-print-color-adjust:exact;print-color-adjust:exact}#recibo-btns{display:none!important}}`;
    document.head.appendChild(s);
    return () => { const el=document.getElementById("recibo-print-css"); if(el)el.remove(); };
  }, []);
  const alMap = Object.fromEntries(als.map(a=>[a.id,a]));
  const vig = pagos.filter(p=>!p.cancelado);
  const total = vig.reduce((s,p)=>s+(Number(p.monto)||0),0);
  const p0 = pagos[0] || {};
  const tutor = pagos.map(p=>alMap[p.alumnoId]?.tutor).find(Boolean);
  const folios = pagos.map(p=>p.folio);
  const rango = folios.length>1 ? `${folios[0]} a ${folios[folios.length-1].split("-").pop()}` : folios[0];

  return (
    <Modal title="Recibo familiar" icon="alumnos" onClose={onClose} size="max-w-lg">
      <div id="recibo-zona" className="text-slate-800 text-sm font-sans relative bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="h-1.5 flex"><div className="flex-1 bg-brand-600"/><div className="flex-1 bg-oro-400"/></div>
        <div className="px-5 pt-4 pb-4 flex items-center gap-3 border-b border-slate-100">
          <Logo className="h-14 w-auto"/>
          <div className="flex-1"/>
          <div className="text-right flex-none">
            <p className="text-[9px] uppercase tracking-[.2em] text-brand-600 font-bold">Recibo familiar</p>
            <p className="font-mono font-extrabold text-sm text-slate-900">{rango}</p>
            <p className="text-[10px] text-slate-500">Ciclo {cfg.ciclo}</p>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <div className="text-xs space-y-1.5">
            <Dato l="Fecha de pago">{fmtD(p0.fecha)}</Dato>
            {tutor && <Dato l="Tutor">{tutor}</Dato>}
            <Dato l="Concepto">{p0.concepto}{p0.concepto==="Mensualidad"&&p0.mes?` · ${mesLabel(p0.mes)}`:""}</Dato>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="grid grid-cols-[1fr_auto] gap-2 px-3.5 py-2 bg-slate-50 text-[10px] font-bold uppercase tracking-widest text-slate-500"><span>Alumno</span><span>Importe</span></div>
            {pagos.map(p=>{
              const a = alMap[p.alumnoId];
              const {base,desc,rec,ajuste} = desglosePago(p, a, cfg);
              return (
                <div key={p.id} className={`px-3.5 py-3 border-t border-slate-100 text-xs ${p.cancelado?"opacity-50":""}`}>
                  <div className="flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 text-sm">{a?.nombre||"—"}{p.cancelado&&<span className="ml-1.5"><Etiqueta c="red">Cancelado</Etiqueta></span>}{p.abono&&!p.cancelado&&<span className="ml-1.5"><Etiqueta c="amber">Abono · saldo {fmt(p.saldo)}</Etiqueta></span>}</p>
                      <p className="text-slate-500">{a?`${a.nivel} ${a.grado} · `:""}<span className="font-mono">{a?.matricula}</span> · Folio <span className="font-mono">{p.folio}</span></p>
                    </div>
                    <p className={`font-mono font-bold text-sm ${p.cancelado?"line-through text-slate-500":""}`}>{fmt(p.monto)}</p>
                  </div>
                  {p.concepto==="Mensualidad" && p.esperado!=null && (Number(p.abonadoAntes)>0||p.abono||p.completa) && (
                    <p className="text-[11px] text-slate-500 mt-1 font-mono">Mensualidad {fmt(p.esperado)}{Number(p.abonadoAntes)>0?` · abonado antes ${fmt(p.abonadoAntes)}`:""}{p.completa?" · con descuento especial":""}</p>
                  )}
                  {p.concepto==="Mensualidad" && p.esperado==null && (desc>0||rec>0||ajuste!==0) && (
                    <p className="text-[11px] text-slate-500 mt-1 font-mono">{fmt(base)}{desc>0?` − beca ${fmt(desc)}`:""}{rec>0?` + recargo ${fmt(rec)}`:""}{ajuste!==0?` ${ajuste>0?"+":"−"} ajuste ${fmt(Math.abs(ajuste))}`:""}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-end justify-between gap-3 border-y-2 border-brand-700 py-3">
            <div>
              <p className="text-[10px] font-bold text-brand-700 uppercase tracking-widest">Total cobrado · {vig.length} alumno{vig.length!==1?"s":""}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-0.5">({importeEnLetra(total)})</p>
            </div>
            <p className="text-2xl font-extrabold text-brand-800 font-mono">{fmt(total)}</p>
          </div>

          <div className="text-xs space-y-1.5">
            <Dato l="Forma de pago">{p0.metodoPago}</Dato>
            {p0.notas  && <Dato l="Notas"><span className="italic font-medium">{p0.notas}</span></Dato>}
            {p0.cajero && <Dato l="Atendió">{p0.cajero}</Dato>}
          </div>

          <div className="grid grid-cols-2 gap-6 pt-8 text-[10px] text-slate-500 text-center">
            <div className="border-t border-slate-300 pt-1.5">Firma de quien recibe</div>
            <div className="border-t border-slate-300 pt-1.5">Sello de la institución</div>
          </div>
          <p className="text-center text-[10px] text-slate-500 border-t border-dashed border-slate-200 pt-3">
            Este recibo es comprobante oficial de pago. Cada alumno tiene su propio folio. Consérvelo.
          </p>
        </div>
      </div>
      <div id="recibo-btns" className="flex gap-3 mt-4">
        <Btn v="secondary" onClick={onClose} className="flex-1">Cerrar</Btn>
        <Btn onClick={()=>window.print()} className="flex-1"><Icon n="imprimir" className="w-4 h-4"/>Imprimir / PDF</Btn>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
//  PANTALLA DE LOGIN
// ══════════════════════════════════════════════════════════════
function Login({cfg, onEntrar, primeraVez, onCrearDirector}) {
  const [u,   setU]   = useState("");
  const [p,   setP]   = useState("");
  const [n,   setN]   = useState("");
  const [p2,  setP2]  = useState("");
  const [err, setErr] = useState("");
  const [cargando, setCargando] = useState(false);
  const [showP, setSP]= useState(false);

  const login = async () => {
    if (!u.trim()||!p) { setErr("Escribe tu usuario y contraseña."); return; }
    setCargando(true); setErr("");
    try { await onEntrar(u, p); }
    catch (e) { setErr(mensajeError(e)); setCargando(false); }
  };

  const crear = async () => {
    if (!n.trim()) { setErr("Escribe tu nombre."); return; }
    if (!usuarioValido(u)) { setErr("El usuario debe tener de 3 a 30 letras o números, sin espacios ni acentos."); return; }
    if (p.length<6) { setErr("La contraseña debe tener al menos 6 caracteres."); return; }
    if (p!==p2) { setErr("Las contraseñas no coinciden."); return; }
    setCargando(true); setErr("");
    try { await onCrearDirector(n.trim(), u, p); }
    catch (e) { setErr(mensajeError(e)); setCargando(false); }
  };

  const enter = e => e.key==="Enter" && (primeraVez?crear():login());

  return (
    <div className="min-h-screen bg-papel lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Panel institucional */}
      <div className="relative overflow-hidden bg-gradient-to-br from-black via-neutral-950 to-neutral-900 text-white px-6 pt-8 pb-24 lg:p-14 flex flex-col">
        <div className="absolute inset-0 patron opacity-50"/>
        <div className="absolute -left-32 -top-32 w-[28rem] h-[28rem] rounded-full bg-brand-600/20 blur-3xl"/>
        <div className="absolute right-0 bottom-0 w-80 h-80 rounded-full bg-oro-400/10 blur-3xl"/>
        <MarcaAgua className="absolute -right-16 -bottom-10 w-[300px] sm:w-[420px] lg:w-[620px] lg:-right-28 lg:-bottom-16 opacity-[.08] grayscale"/>
        <LogoClaro className="relative self-start h-24 lg:h-40 drop-shadow-[0_8px_24px_rgba(0,0,0,.5)]"/>
        <div className="relative mt-9 lg:mt-auto lg:mb-auto max-w-lg">
          <p className="text-[11px] uppercase tracking-[.25em] text-oro-300 font-bold">Ciclo Escolar {cfg.ciclo}</p>
          <h1 className="font-display text-[38px] leading-[1.05] lg:text-[68px] font-semibold tracking-tight mt-3">Control de<br className="hidden lg:block"/> pagos <span className="text-oro-400 italic">escolares</span></h1>
          <p className="text-neutral-300 mt-5 text-sm lg:text-base max-w-md hidden sm:block">Cobros, mensualidades, recibos y reportes del {cfg.nombreEscuela} en un solo lugar, seguros y siempre al día.</p>
          <div className="hidden sm:flex gap-2 mt-7 flex-wrap">
            {NIVELES.map(nv => <span key={nv} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm ring-1 ring-inset ring-white/20 text-white">{nv}</span>)}
          </div>
        </div>
        <p className="relative hidden lg:block text-xs text-neutral-500">© {new Date().getFullYear()} {cfg.nombreEscuela}</p>
      </div>

      {/* Formulario */}
      <div className="flex items-start lg:items-center justify-center px-4 -mt-16 lg:mt-0 pb-10 lg:p-10 relative">
        <div className="w-full max-w-sm lg:max-w-md bg-white rounded-3xl shadow-flota lg:shadow-suave lg:border lg:border-slate-200/70 p-6 sm:p-7 lg:p-10 animate-entra">
          <h2 className="font-display text-2xl lg:text-3xl font-semibold text-neutral-950">{primeraVez?"Crea la cuenta del Director":"Bienvenido"}</h2>
          <p className="text-sm text-slate-500 mt-1">{primeraVez?"No hay usuarios todavía. Esta será la cuenta principal.":"Ingresa con tu usuario para continuar."}</p>
          <div className="space-y-4 mt-6">
            {primeraVez && <div><Lbl>Tu nombre</Lbl><Inp value={n} onChange={e=>{setN(e.target.value);setErr("");}} placeholder="Nombre completo" onKeyDown={enter}/></div>}
            <div>
              <Lbl>Usuario</Lbl>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"><Icon n="usuario" className="w-4 h-4"/></span>
                <Inp value={u} onChange={e=>{setU(e.target.value);setErr("");}} placeholder="Nombre de usuario" autoComplete="username" autoCapitalize="none" autoCorrect="off" onKeyDown={enter} className="pl-10 py-3"/>
              </div>
            </div>
            <div>
              <Lbl>Contraseña</Lbl>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"><Icon n="candado" className="w-4 h-4"/></span>
                <Inp type={showP?"text":"password"} value={p} onChange={e=>{setP(e.target.value);setErr("");}} placeholder="Contraseña" autoComplete={primeraVez?"new-password":"current-password"} onKeyDown={enter} className="pl-10 pr-11 py-3"/>
                <button type="button" onClick={()=>setSP(!showP)} aria-label="Mostrar contraseña" className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100"><Icon n={showP?"ojoNo":"ojo"} className="w-4 h-4"/></button>
              </div>
            </div>
            {primeraVez && <div><Lbl>Repite la contraseña</Lbl><Inp type={showP?"text":"password"} value={p2} onChange={e=>{setP2(e.target.value);setErr("");}} placeholder="Contraseña" autoComplete="new-password" onKeyDown={enter}/></div>}
            {err && <Aviso c="red" icon="alerta">{err}</Aviso>}
          </div>
          <Btn onClick={primeraVez?crear:login} disabled={cargando} className="w-full mt-6 py-3.5 text-[15px]">
            {cargando ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Un momento...</> : <>{primeraVez?"Crear cuenta y entrar":"Entrar"}<Icon n="flecha" className="w-4 h-4"/></>}
          </Btn>
          {esDemo && !primeraVez && (
            <div className="mt-6 rounded-2xl bg-oro-50 ring-1 ring-inset ring-oro-200 p-4">
              <p className="text-xs font-bold text-oro-800">Modo demo · elige un rol para entrar</p>
              <p className="text-[11px] text-oro-700 mt-0.5">Todos los datos son ficticios y se guardan solo en tu navegador.</p>
              <div className="grid grid-cols-2 gap-2 mt-3">
                {CUENTAS_DEMO.map(c => (
                  <button key={c.usuario} type="button" onClick={()=>{setU(c.usuario);setP(c.password);setErr("");}}
                    className={`text-left rounded-xl px-3 py-2 ring-1 ring-inset transition-colors ${u===c.usuario?"bg-white ring-brand-400":"bg-white/60 ring-oro-200 hover:bg-white"}`}>
                    <span className="block text-xs font-bold text-slate-800">{ROL_NAMES[c.rol]}</span>
                    <span className="block text-[11px] text-slate-500 truncate">{c.usuario}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-oro-800 mt-2.5">Contraseña de todas las cuentas: <span className="font-semibold">{CUENTAS_DEMO[0]?.password}</span></p>
            </div>
          )}
          {!primeraVez && <p className="text-xs text-slate-500 text-center mt-5 leading-relaxed">¿Olvidaste tu contraseña? Pide a Dirección que te cree un acceso nuevo.</p>}
          <div className="flex items-center justify-center gap-1.5 mt-6 text-[11px] text-slate-500"><Icon n="escudo" className="w-3.5 h-3.5"/>Conexión segura</div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  APP PRINCIPAL
// ══════════════════════════════════════════════════════════════
const SIN_DATOS = {als:undefined,pgs:undefined,users:undefined,cfg:undefined};

export default function App() {
  // sesion: cargando | fuera | segura (cuenta de Firebase) | local (modo anterior, sin cuenta segura)
  const [sesion,   setSesion]   = useState({estado:"cargando"});
  const [datos,    setDatos]    = useState(SIN_DATOS);
  const [errDatos, setErrDatos] = useState(null);
  const [reintento,setReint]    = useState(0);
  const [cfgPub,   setCfgPub]   = useState(null);
  const [primeraVez,setPrimera] = useState(false);
  const [migrando, setMigrando] = useState(false);
  const [tab,      setTab]      = useState("dashboard");
  const [toast,    setToast]    = useState(null);
  const [online,   setOnline]   = useState(typeof navigator==="undefined"?true:navigator.onLine);
  const [verPwd,   setVerPwd]   = useState(false);
  const [hayVersion,setHayVersion]= useState(false);

  // Sesión de Firebase (se conserva aunque se recargue la página)
  useEffect(() => alCambiarSesion(u =>
    setSesion(s => u ? {estado:"segura", uid:u.uid} : (s.estado==="local" ? s : {estado:"fuera"}))
  ), []);

  // Nombre de la escuela para la pantalla de inicio y detección de "primer uso"
  useEffect(() => {
    leer("cfg").then(c => setCfgPub(c)).catch(()=>{});
    leer("users").then(l => setPrimera(!l || l.length===0)).catch(()=>{});
  }, []);

  // Internet
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  // Aviso de versión nueva: si se publicó una actualización mientras la
  // página estaba abierta, se ofrece recargar (así nadie trabaja con una versión vieja).
  useEffect(() => {
    if (import.meta.env.DEV) return;
    const actual = [...document.scripts].map(x=>x.src).find(x=>/\/assets\/index-[^/]+\.js$/.test(x));
    if (!actual) return;
    const revisar = async () => {
      try {
        const html = await (await fetch("/", {cache:"no-store"})).text();
        const m = html.match(/\/assets\/index-[^"']+\.js/);
        if (m && !actual.endsWith(m[0])) setHayVersion(true);
      } catch { /* sin internet: se revisa después */ }
    };
    const id = setInterval(revisar, 10*60*1000);
    const vis = () => document.visibilityState==="visible" && revisar();
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, []);

  // Al volver a la página (celular que se bloqueó, pestaña en segundo plano) o al
  // regresar el internet, se reconectan las escuchas para traer lo más reciente.
  useEffect(() => {
    let ultimo = Date.now();
    const refrescar = () => { if (Date.now()-ultimo > 5000) { ultimo = Date.now(); setReint(r=>r+1); } };
    const vis = () => document.visibilityState==="visible" && refrescar();
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("online", refrescar);
    window.addEventListener("focus", refrescar);
    return () => { document.removeEventListener("visibilitychange", vis); window.removeEventListener("online", refrescar); window.removeEventListener("focus", refrescar); };
  }, []);

  // Datos en tiempo real
  const claveSesion = sesion.estado==="segura" ? sesion.uid : sesion.estado==="local" ? "local:"+sesion.userId : "";
  useEffect(() => {
    if (!claveSesion) return;
    const subs = ["als","pgs","users","cfg"].map(k => escuchar(k,
      v => { setErrDatos(null); setDatos(d => ({...d, [k]: k==="cfg" ? {...DEF_CFG, ...(v||{})} : (Array.isArray(v)?v:[])})); },
      e => setErrDatos(e)));
    return () => subs.forEach(un => un());
  }, [claveSesion, reintento]);

  const cfg = datos.cfg || {...DEF_CFG, ...(cfgPub||{})};
  useEffect(() => { document.title = `Pagos · ${cfg.nombreEscuela}`; }, [cfg.nombreEscuela]);

  const listo  = datos.als!==undefined && datos.pgs!==undefined && datos.users!==undefined && datos.cfg!==undefined;
  const perfil = !listo ? null
    : sesion.estado==="segura" ? datos.users.find(u=>u.uid===sesion.uid)
    : sesion.estado==="local"  ? datos.users.find(u=>u.id===sesion.userId)
    : null;

  const notify = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null), type==="ok"?3000:6000); };
  const intentar = async (fn, okMsg) => {
    try { const r = await fn(); if (okMsg) notify(okMsg); return r ?? true; }
    catch (e) { notify(mensajeError(e),"err"); return null; }
  };

  // ── Inicio de sesión ───────────────────────────────────────
  const entrarModoLocal = async (usuario, password) => {
    const lista = await leer("users") || [];
    const f = lista.find(x => limpiarUsuario(x.usuario)===usuario && x.password && x.password===password);
    if (!f) throw new Error("Usuario o contraseña incorrectos.");
    if (!f.activo) throw new Error("Esta cuenta está desactivada.");
    setSesion({estado:"local", userId:f.id});
  };

  const iniciar = async (usuarioCrudo, password) => {
    const usuario = limpiarUsuario(usuarioCrudo);
    try { await entrar(usuario, password); setTab("dashboard"); return; }
    catch (e) {
      if (authNoActivado(e)) return entrarModoLocal(usuario, password);
      if (!/invalid-credential|user-not-found|wrong-password|invalid-login-credentials|invalid-email/.test(e.code||"")) throw e;
    }
    // ¿Es una cuenta del sistema anterior que aún no se ha vuelto segura?
    let lista;
    try { lista = await leer("users") || []; } catch { throw new Error("Usuario o contraseña incorrectos. Revisa mayúsculas y minúsculas; si el problema sigue, pide a Dirección que te cree un acceso nuevo."); }
    const viejo = lista.find(x => limpiarUsuario(x.usuario)===usuario && !x.uid && x.password && x.password===password);
    if (!viejo) throw new Error("Usuario o contraseña incorrectos.");
    if (!viejo.activo) throw new Error("Esta cuenta está desactivada.");
    if (password.length<6 || !usuarioValido(usuario)) throw new Error("Esta cuenta no se puede activar (contraseña muy corta o usuario con espacios). Pide a Dirección que te cree un acceso nuevo.");
    setMigrando(true);
    try {
      const cred = await crearMiCuenta(usuario, password);
      await modificarUsuarios(l => ({data: l.map(x => x.id===viejo.id ? {...x, uid:cred.user.uid} : x)}));
      setTab("dashboard");
    } catch (e) {
      if (authNoActivado(e)) return entrarModoLocal(usuario, password);
      throw e;
    } finally { setMigrando(false); }
  };

  const crearDirector = async (nombre, usuarioCrudo, password) => {
    const usuario = limpiarUsuario(usuarioCrudo);
    const nuevo = {id:uid(), nombre, usuario, rol:"director", activo:true};
    setMigrando(true);
    try {
      const cred = await crearMiCuenta(usuario, password);
      await modificarUsuarios(l => { if (l.length) throw new Error("Ya existen usuarios. Inicia sesión normalmente."); return {data:[{...nuevo, uid:cred.user.uid}]}; });
    } catch (e) {
      if (!authNoActivado(e)) throw e;
      await modificarUsuarios(l => { if (l.length) throw new Error("Ya existen usuarios. Inicia sesión normalmente."); return {data:[{...nuevo, password}]}; });
      setSesion({estado:"local", userId:nuevo.id});
    } finally { setMigrando(false); }
    setPrimera(false);
  };

  const cerrarSesion = async () => {
    if (sesion.estado==="segura") await salir().catch(()=>{});
    setSesion({estado:"fuera"}); setDatos(SIN_DATOS); setErrDatos(null); setTab("dashboard");
  };

  // ── Pantallas de espera / error ────────────────────────────
  if (sesion.estado==="cargando") return <Cargando texto="Cargando sistema..."/>;
  if (sesion.estado==="fuera")    return <Login cfg={cfg} onEntrar={iniciar} primeraVez={primeraVez} onCrearDirector={crearDirector}/>;
  if (errDatos) return (
    <Pantalla>
      <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mb-4"><Icon n="alerta" className="w-7 h-7"/></div>
      <h2 className="font-display text-xl font-semibold text-neutral-950 mb-2">No se pudieron cargar los datos</h2>
      <p className="text-sm text-slate-500 mb-5">{mensajeError(errDatos)} Si tu cuenta fue desactivada, habla con Dirección.</p>
      <div className="flex gap-3"><Btn v="secondary" onClick={cerrarSesion} className="flex-1">Salir</Btn><Btn onClick={()=>{setErrDatos(null);setDatos(SIN_DATOS);setReint(r=>r+1);}} className="flex-1">Reintentar</Btn></div>
    </Pantalla>
  );
  if (!listo || migrando) return <Cargando texto={migrando?"Activando tu cuenta segura...":"Cargando datos..."}/>;
  if (!perfil || !perfil.activo) return (
    <Pantalla>
      <div className="mx-auto w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4"><Icon n="candado" className="w-7 h-7"/></div>
      <h2 className="font-display text-xl font-semibold text-neutral-950 mb-2">{perfil?"Tu cuenta está desactivada":"Tu cuenta no tiene acceso"}</h2>
      <p className="text-sm text-slate-500 mb-5">Habla con Dirección para que revise tu usuario.</p>
      <Btn onClick={cerrarSesion} className="w-full">Salir</Btn>
    </Pantalla>
  );

  const user = perfil;
  const can  = what => (PERMISOS[what]||[]).includes(user.rol);
  const {als, pgs, users} = datos;

  // ── Operaciones que guardan en la nube ─────────────────────
  // Mensualidad: se revisa con la lista MÁS RECIENTE (dentro de la transacción) si el mes
  // ya está liquidado; si no, el pago se guarda como abono o como pago que la completa,
  // con lo abonado antes y el saldo que queda (para el recibo).
  const prepararMensualidad = (d, lista) => {
    if (d.concepto!=="Mensualidad") return d;
    const al = als.find(a=>a.id===d.alumnoId);
    const est = estadoMensualidad(al, d.mes, lista, cfg, d.fecha);
    if (est.completo) throw new Error(`${al?.nombre||"El alumno"} ya tiene pagado ${mesLabel(d.mes)} completo.`);
    const meta = Number(d.esperado ?? est.esperado) || 0;
    const restante = Math.max(0, Math.round((meta - est.abonado)*100)/100);
    const saldo = d.completa ? 0 : Math.max(0, Math.round((restante - (Number(d.monto)||0))*100)/100);
    return {...d, esperado:meta, abonadoAntes:est.abonado, saldo, abono:saldo>0};
  };

  const registrarPago = datos_ => intentar(() => modificar("pgs", (lista, completo) => {
    lista = Array.isArray(lista) ? lista : [];
    const d = prepararMensualidad(datos_, lista);
    const {folio, numero, anio} = siguienteFolio(lista, completo.consecutivos);
    const pago = {id:uid(), folio, ...d, cajero:user.nombre, registrado:new Date().toISOString()};
    return {data:[pago, ...lista], extra:{consecutivos:{...(completo.consecutivos||{}), [anio]:numero}}, result:pago};
  }), "Pago registrado ✓");

  // Varios hermanos en una sola operación: cada alumno recibe su propio pago y folio
  // (así cada uno queda al corriente), todos unidos por el mismo "grupo" para el recibo familiar.
  // Se guarda todo junto o nada: si uno falla (p. ej. mes ya pagado), no se registra ninguno.
  const registrarPagos = lista_ => intentar(() => modificar("pgs", (lista, completo) => {
    lista = Array.isArray(lista) ? lista : [];
    const grupo = uid();
    const registrado = new Date().toISOString();
    let consecutivos = {...(completo.consecutivos||{})};
    const nuevos = [];
    for (const d0 of lista_) {
      let d;
      try { d = prepararMensualidad(d0, [...nuevos, ...lista]); }
      catch (e) { throw new Error(`${e.message} No se registró ningún pago.`, {cause:e}); }
      const {folio, numero, anio} = siguienteFolio([...nuevos, ...lista], consecutivos);
      consecutivos = {...consecutivos, [anio]:numero};
      nuevos.push({id:uid(), folio, ...d, grupo, cajero:user.nombre, registrado});
    }
    return {data:[...nuevos, ...lista], extra:{consecutivos}, result:nuevos};
  }), lista_.length>1 ? `${lista_.length} pagos registrados ✓` : "Pago registrado ✓");

  const cancelarPago = (id, motivo) => intentar(() => modificar("pgs", lista => ({
    data:(lista||[]).map(p => p.id===id ? {...p, cancelado:true, motivoCancelacion:motivo, canceladoPor:user.nombre, fechaCancelacion:hoyLocal()} : p),
  })), "Pago cancelado");

  const eliminarPago = id => intentar(() => modificar("pgs", lista => ({
    data:(lista||[]).filter(p => !(p.id===id && p.cancelado)),
  })), "Pago eliminado definitivamente");

  const guardarAlumno = (form, eid) => intentar(() => modificar("als", lista => {
    lista = Array.isArray(lista) ? lista : [];
    if (eid) return {data: lista.map(a => a.id===eid ? {...a, ...form, id:eid, matricula:a.matricula} : a)};
    const nuevo = {...form, id:uid(), matricula:siguienteMatricula(lista, form.nivel), alta:hoyLocal()};
    return {data:[nuevo, ...lista], result:nuevo};
  }), eid ? "Alumno actualizado ✓" : "Alumno agregado ✓");

  const toggleAlumno = id => intentar(() => modificar("als", lista => ({
    data:(lista||[]).map(a => a.id===id ? {...a, activo:!a.activo} : a),
  })), "Alumno actualizado");

  const guardarCfg = c => intentar(() => modificar("cfg", () => ({data:c})), "Configuración guardada ✓");

  const ops = {registrarPago, registrarPagos, cancelarPago, eliminarPago, guardarAlumno, toggleAlumno, guardarCfg, intentar};

  const TABS = [
    {id:"dashboard",icon:"inicio",    label:"Inicio",        corto:"Inicio"},
    {id:"estado",   icon:"calendario",label:"Mensualidades", corto:"Mensual"},
    {id:"pago",     icon:"tarjeta",   label:"Cobrar",        corto:"Cobrar"},
    {id:"alumnos",  icon:"alumnos",   label:"Alumnos",       corto:"Alumnos"},
    {id:"historial",icon:"recibo",    label:"Historial",     corto:"Historial"},
    {id:"reportes", icon:"grafica",   label:"Reportes",      corto:"Reportes"},
    {id:"maestros", icon:"birrete",   label:"Maestros",      corto:"Maestros"},
    {id:"config",   icon:"ajustes",   label:"Configuración", corto:"Ajustes"},
  ].filter(t=>(TABS_ROL[user.rol]||[]).includes(t.id));
  const tabActual = TABS.some(t=>t.id===tab) ? tab : "dashboard";
  const irA = id => { setTab(id); window.scrollTo({top:0}); };

  const ctx = {als,pgs,users,cfg,ops,notify,can,user,setTab:irA,sesion,reintento};

  return (
    <div className="min-h-screen bg-papel font-sans lg:pl-64">
      {/* Barra lateral (computadora) */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-gradient-to-b from-black via-neutral-950 to-neutral-900 text-white flex-col z-40 overflow-hidden border-r border-white/5">
        <div className="absolute -left-20 -top-20 w-72 h-72 rounded-full bg-brand-600/15 blur-3xl pointer-events-none"/>
        <MarcaAgua className="absolute -left-16 bottom-24 w-[360px] opacity-[.06] grayscale"/>
        <div className="relative px-4 pt-6 pb-4 border-b border-white/10">
          <div className="flex justify-center"><LogoClaro className="h-[88px] w-auto"/></div>
          <p className="mt-3 text-center text-[10px] uppercase tracking-[.22em] text-oro-300 font-bold">Sistema de pagos</p>
          <p className="text-center text-[11px] text-neutral-400 mt-0.5">Ciclo escolar {cfg.ciclo}</p>
        </div>
        <nav className="relative flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.2em] text-neutral-500">Menú</p>
          {TABS.map(t=>{
            const on = tabActual===t.id;
            return (
              <button key={t.id} onClick={()=>irA(t.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${on?"bg-gradient-to-r from-brand-700 to-brand-600 text-white shadow-lg shadow-brand-900/40":"text-neutral-300 hover:bg-white/[.06] hover:text-white"}`}>
                <Icon n={t.icon} className={`w-[18px] h-[18px] ${on?"text-oro-300":""}`}/>
                <span className="flex-1 text-left">{t.label}</span>
                {t.id==="pago" && !on && <span className="w-1.5 h-1.5 rounded-full bg-oro-400 shadow-[0_0_8px] shadow-oro-400"/>}
              </button>
            );
          })}
        </nav>
        <div className="relative p-3 border-t border-white/10 bg-black/50 backdrop-blur-sm">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-9 h-9 rounded-full bg-oro-400 text-brand-950 ring-2 ring-white/20 flex items-center justify-center text-xs font-extrabold flex-none">{iniciales(user.nombre)}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold truncate">{user.nombre}</p>
              <p className="text-[11px] text-neutral-400 flex items-center gap-1.5">{ROL_NAMES[user.rol]||user.rol}<span className="text-neutral-600">·</span><span className={`inline-flex items-center gap-1 ${online?"text-emerald-400":"text-red-400"}`}><span className={`w-1.5 h-1.5 rounded-full ${online?"bg-emerald-400 animate-pulse":"bg-red-400"}`}/>{online?"En vivo":"Sin conexión"}</span></p>
            </div>
          </div>
          <div className="flex gap-1 mt-1">
            {sesion.estado==="segura" && <button onClick={()=>setVerPwd(true)} className="flex-1 flex items-center justify-center gap-1.5 text-xs text-neutral-400 hover:text-white hover:bg-white/[.07] rounded-lg py-2"><Icon n="llave" className="w-3.5 h-3.5"/>Contraseña</button>}
            <button onClick={cerrarSesion} className="flex-1 flex items-center justify-center gap-1.5 text-xs text-neutral-400 hover:text-white hover:bg-white/[.07] rounded-lg py-2"><Icon n="salir" className="w-3.5 h-3.5"/>Salir</button>
          </div>
        </div>
      </aside>

      {/* Encabezado (celular y tableta) */}
      <header className="lg:hidden bg-gradient-to-r from-black via-neutral-950 to-neutral-900 text-white px-4 pt-3 pb-3 sticky top-0 z-30 shadow-lg shadow-black/20 overflow-hidden">
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoEscuela conTexto={false} className="h-9 w-auto flex-none drop-shadow"/>
            <div className="min-w-0">
              <h1 className="font-display font-semibold text-sm leading-tight truncate">{cfg.nombreEscuela}</h1>
              <p className="text-neutral-400 text-[10px] flex items-center gap-1.5"><span className={`w-1.5 h-1.5 rounded-full flex-none ${online?"bg-emerald-400 animate-pulse":"bg-red-400"}`} title={online?"En vivo: los cambios llegan al instante":"Sin conexión"}/>Ciclo {cfg.ciclo} · {user.nombre}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {sesion.estado==="segura" && <button onClick={()=>setVerPwd(true)} title="Cambiar mi contraseña" aria-label="Cambiar mi contraseña" className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10"><Icon n="llave" className="w-[18px] h-[18px]"/></button>}
            <button onClick={cerrarSesion} title="Salir" aria-label="Salir" className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10"><Icon n="salir" className="w-[18px] h-[18px]"/></button>
          </div>
        </div>
      </header>

      {hayVersion && <div className="bg-oro-400 text-brand-950 text-xs font-semibold text-center px-4 py-2 flex items-center justify-center gap-2"><Icon n="refrescar" className="w-3.5 h-3.5"/>Hay una versión nueva del sistema. <button onClick={()=>location.reload()} className="underline font-bold">Recargar ahora</button></div>}
      {!online && <div className="bg-red-600 text-white text-xs font-semibold text-center px-4 py-2 flex items-center justify-center gap-2"><Icon n="wifiNo" className="w-3.5 h-3.5"/>Sin internet. Puedes consultar, pero los cobros no se guardarán hasta que vuelva la conexión.</div>}
      {esDemo && <div className="bg-oro-100 text-oro-900 text-xs font-semibold text-center px-4 py-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">Modo demo: escuela, alumnos y pagos ficticios, guardados solo en este navegador. <button onClick={()=>{ if (confirm("¿Borrar los cambios y volver a los datos de ejemplo?")) reiniciarDemo(); }} className="underline font-bold">Reiniciar datos</button></div>}
      {sesion.estado==="local" && user.rol==="director" && <div className="bg-amber-100 text-amber-800 text-xs font-semibold text-center px-4 py-2">Seguridad pendiente: activa el inicio de sesión seguro en Firebase. <button onClick={()=>irA("config")} className="underline font-bold">Ver pasos</button></div>}

      {toast && <Toast {...toast}/>}
      {verPwd && <CambiarPassword onClose={()=>setVerPwd(false)} notify={notify}/>}

      <main key={tabActual} className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-5 sm:py-8 pb-28 lg:pb-12 animate-entra">
        {tabActual==="dashboard" && <Dashboard {...ctx}/>}
        {tabActual==="estado"    && <EstadoMensual {...ctx}/>}
        {tabActual==="pago"      && <RegistrarPago {...ctx}/>}
        {tabActual==="alumnos"   && <Alumnos {...ctx}/>}
        {tabActual==="historial" && <Historial {...ctx}/>}
        {tabActual==="reportes"  && <Reportes {...ctx}/>}
        {tabActual==="maestros"  && <Maestros {...ctx}/>}
        {tabActual==="config"    && <Configuracion {...ctx}/>}
      </main>

      {/* Barra de pestañas inferior (celular y tableta) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 pb-safe">
        <div className="flex max-w-2xl mx-auto overflow-x-auto scroll-fino">
          {TABS.map(t=>{
            const on = tabActual===t.id;
            const cobrar = t.id==="pago";
            return (
              <button key={t.id} onClick={()=>irA(t.id)}
                className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-1 pt-2 pb-2 text-[9.5px] sm:text-[10px] font-semibold tracking-tight transition-colors ${on?"text-brand-800":"text-slate-500"}`}>
                {cobrar
                  ? <span className={`w-10 h-8 -mt-0.5 rounded-xl flex items-center justify-center ${on?"bg-brand-800 text-white":"bg-oro-400 text-brand-950"} shadow-sm`}><Icon n={t.icon} className="w-[18px] h-[18px]"/></span>
                  : <span className={`w-10 h-8 -mt-0.5 rounded-xl flex items-center justify-center ${on?"bg-brand-100":""}`}><Icon n={t.icon} className="w-5 h-5"/></span>}
                <span>{t.corto}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  CAMBIAR MI CONTRASEÑA
// ══════════════════════════════════════════════════════════════
function CambiarPassword({onClose, notify}) {
  const [a,setA]=useState(""), [n,setN]=useState(""), [n2,setN2]=useState("");
  const [err,setErr]=useState(""), [busy,setBusy]=useState(false);
  const guardar = async () => {
    if (n.length<6) { setErr("La nueva contraseña debe tener al menos 6 caracteres."); return; }
    if (n!==n2) { setErr("Las contraseñas nuevas no coinciden."); return; }
    setBusy(true); setErr("");
    try { await cambiarMiPassword(a, n); notify("Contraseña cambiada ✓"); onClose(); }
    catch (e) { setErr(mensajeError(e).replace("Usuario o contraseña","Contraseña actual")); setBusy(false); }
  };
  return (
    <Modal title="Cambiar mi contraseña" icon="llave" onClose={onClose}>
      <div className="space-y-3">
        <div><Lbl>Contraseña actual</Lbl><Inp type="password" value={a} onChange={e=>setA(e.target.value)} autoComplete="current-password"/></div>
        <div><Lbl>Nueva contraseña</Lbl><Inp type="password" value={n} onChange={e=>setN(e.target.value)} autoComplete="new-password"/></div>
        <div><Lbl>Repite la nueva</Lbl><Inp type="password" value={n2} onChange={e=>setN2(e.target.value)} autoComplete="new-password"/></div>
        {err && <Aviso c="red">{err}</Aviso>}
      </div>
      <div className="flex gap-3 mt-5"><Btn v="secondary" onClick={onClose} className="flex-1">Cancelar</Btn><Btn onClick={guardar} disabled={busy} className="flex-1">{busy?"Guardando...":"Guardar"}</Btn></div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════════
function Dashboard({als,pgs,cfg,setTab,can,user}) {
  const mes      = mesActual();
  const hoy      = hoyLocal();
  const vig      = vigentes(pgs);
  const activos  = als.filter(a=>a.activo);
  const estMes   = Object.fromEntries(activos.map(a=>[a.id, estadoMensualidad(a, mes, pgs, cfg, hoy)]));
  const pagados  = new Set(activos.filter(a=>estMes[a.id].completo).map(a=>a.id));
  const pendList = activos.filter(a=>!pagados.has(a.id)).sort((a,b)=>(estMes[b.id].parcial-estMes[a.id].parcial)||ordenEscolar(a,b));
  const nParc    = pendList.filter(a=>estMes[a.id].parcial).length;
  const cobradoMes = vig.filter(p=>mesDeFecha(p.fecha)===mes).reduce((s,p)=>s+(p.monto||0),0);
  const cobradoHoy = vig.filter(p=>p.fecha===hoy);
  const totalHoy   = cobradoHoy.reduce((s,p)=>s+(p.monto||0),0);
  const pct      = activos.length>0?Math.round(pagados.size/activos.length*100):0;
  const recientes= [...pgs].sort((a,b)=>(b.registrado||b.fecha||"").localeCompare(a.registrado||a.fecha||"")).slice(0,6);
  const conAdeudo= activos.filter(a=>adeudosDe(a,pgs,cfg).length>0).length;

  const hora   = new Date().getHours();
  const saludo = hora<12 ? "Buenos días" : hora<19 ? "Buenas tardes" : "Buenas noches";
  const fechaLarga = new Date().toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const nombreMes = MESES[+mes.slice(5)-1];
  // Dinero cobrado en los últimos 6 meses (por fecha de pago)
  const ultimos = Array.from({length:6},(_,i)=>{ const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()-(5-i)); return mesActual(d); });
  const serie   = ultimos.map(m=>({m, t:vig.filter(p=>mesDeFecha(p.fecha)===m).reduce((s,p)=>s+(p.monto||0),0)}));
  const maxSerie= Math.max(1, ...serie.map(x=>x.t));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Bienvenida */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-black via-neutral-950 to-neutral-900 text-white p-5 sm:p-7 shadow-flota ring-1 ring-white/5">
        <div className="absolute inset-0 patron opacity-50"/>
        <div className="absolute -left-24 -bottom-32 w-80 h-80 rounded-full bg-brand-600/25 blur-3xl"/>
        <MarcaAgua className="absolute -right-8 -top-6 w-72 sm:w-[26rem] opacity-[.08]"/>
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div>
            <p className="text-xs text-neutral-400 first-letter:uppercase">{fechaLarga}</p>
            <h2 className="font-display text-[26px] sm:text-[32px] font-semibold tracking-tight leading-tight mt-1">{saludo}, {(user?.nombre||"").split(" ")[0]}</h2>
            <p className="text-sm text-neutral-300 mt-1">Este es el resumen de cobros de la escuela.</p>
          </div>
          <div className="flex gap-2.5">
            {can("write") && <Btn v="oro" onClick={()=>setTab("pago")} className="px-5"><Icon n="tarjeta" className="w-4 h-4"/>Cobrar</Btn>}
            <button onClick={()=>setTab("estado")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 ring-1 ring-inset ring-white/15 transition-colors"><Icon n="calendario" className="w-4 h-4"/>Mensualidades</button>
          </div>
        </div>
        <div className="relative grid grid-cols-2 gap-3 mt-6">
          <div className="rounded-2xl bg-white/[.07] ring-1 ring-inset ring-white/10 p-4">
            <p className="text-[11px] text-neutral-400 font-semibold">Cobrado hoy</p>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono mt-1 tracking-tight">{fmt(totalHoy)}</p>
            <p className="text-[11px] text-neutral-400 mt-1">{cobradoHoy.length} cobro{cobradoHoy.length!==1?"s":""}</p>
          </div>
          <div className="rounded-2xl bg-white/[.07] ring-1 ring-inset ring-white/10 p-4">
            <p className="text-[11px] text-neutral-400 font-semibold">Cobrado en {nombreMes.toLowerCase()}</p>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono mt-1 tracking-tight text-oro-300">{fmt(cobradoMes)}</p>
            <p className="text-[11px] text-neutral-400 mt-1">Según fecha de pago</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-5 sm:gap-6">
        {/* Avance del mes */}
        <Card className="lg:col-span-3 p-5 sm:p-6">
          <div className="flex items-center gap-5 sm:gap-7">
            <Anillo pct={pct} size={116} grosor={11}>
              <span className="text-2xl font-extrabold text-slate-900">{pct}%</span>
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">cobrado</span>
            </Anillo>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">Mensualidades de {mesLabel(mes)}</p>
              <p className="text-3xl font-extrabold text-slate-900 mt-1">{pagados.size}<span className="text-xl text-slate-400 font-bold"> / {activos.length}</span></p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs">
                <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2 h-2 rounded-full bg-emerald-500"/>{pagados.size} pagadas</span>
                {nParc>0&&<span className="flex items-center gap-1.5 text-slate-600"><span className="w-2 h-2 rounded-full bg-amber-400"/>{nParc} con abono</span>}
                <span className="flex items-center gap-1.5 text-slate-600"><span className="w-2 h-2 rounded-full bg-slate-300"/>{pendList.length-nParc} sin pagar</span>
              </div>
            </div>
          </div>
          {conAdeudo>0 && <Aviso c="red" className="mt-5">{conAdeudo} alumno{conAdeudo!==1?"s":""} con mensualidades vencidas sin pagar.{can("reportes")&&<> <button onClick={()=>setTab("reportes")} className="underline font-bold">Ver adeudos</button></>}</Aviso>}
        </Card>

        {/* Alumnos por nivel */}
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-semibold text-slate-500">Alumnos activos</p>
            <p className="text-xl font-extrabold text-slate-900">{activos.length}</p>
          </div>
          <div className="space-y-3.5">
            {NIVELES.map(n=>{
              const c = activos.filter(a=>a.nivel===n).length;
              return (
                <div key={n}>
                  <div className="flex justify-between items-center mb-1.5"><Badge nivel={n}/><span className="text-sm font-bold text-slate-700">{c}</span></div>
                  <Barra pct={activos.length?c/activos.length*100:0} className="h-1.5" color={`bg-gradient-to-r ${NVL[n].bar}`}/>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Cobros por mes */}
      <Card className="overflow-hidden">
        <CabTarjeta titulo="Cobros de los últimos 6 meses" sub="Todos los conceptos, según la fecha de pago" icon="grafica">
          <span className="text-xs font-semibold text-slate-500 hidden sm:block">Total: <span className="font-mono text-slate-900">{fmt(serie.reduce((s,x)=>s+x.t,0))}</span></span>
        </CabTarjeta>
        <div className="px-5 pt-6 pb-4">
          <div className="flex items-end gap-2 sm:gap-4 h-40">
            {serie.map(({m,t},i)=>{
              const actual = i===serie.length-1;
              return (
                <div key={m} className="flex-1 flex flex-col items-center justify-end h-full group">
                  <span className={`text-[10px] sm:text-xs font-bold font-mono mb-1.5 ${actual?"text-brand-700":"text-slate-500"}`}>{t>0?fmt(t):"—"}</span>
                  <div className={`w-full max-w-[56px] rounded-t-xl transition-all duration-700 ${actual?"bg-gradient-to-t from-brand-700 to-brand-500 shadow-lg shadow-brand-700/20":"bg-gradient-to-t from-neutral-300 to-neutral-200 group-hover:from-neutral-400 group-hover:to-neutral-300"}`} style={{height:`${Math.max(4, t/maxSerie*100)}%`}}/>
                </div>
              );
            })}
          </div>
          <div className="flex gap-2 sm:gap-4 border-t border-slate-100 pt-2">
            {serie.map(({m},i)=><span key={m} className={`flex-1 text-center text-[11px] font-semibold capitalize ${i===serie.length-1?"text-brand-700":"text-slate-500"}`}>{MESES[+m.slice(5)-1].slice(0,3)}</span>)}
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-5 sm:gap-6">
        {/* Pendientes */}
        <Card className="overflow-hidden">
          <CabTarjeta titulo={`Sin pagar · ${mesLabel(mes)}`} sub={pendList.length?`${pendList.length} alumno${pendList.length!==1?"s":""} pendiente${pendList.length!==1?"s":""}`:"Todo al corriente"} icon="reloj">
            {pendList.length>0 && <Accion onClick={()=>setTab("estado")}>Ver todos<Icon n="flecha" className="w-3.5 h-3.5"/></Accion>}
          </CabTarjeta>
          {pendList.length===0
            ? <Vacio icon="check" titulo="¡Todas las mensualidades del mes están pagadas!"/>
            : <div className="divide-y divide-slate-100">
                {pendList.slice(0,5).map(a=>{ const e=estMes[a.id]; return (
                  <div key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar nombre={a.nombre} nivel={a.nivel}/>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800 truncate">{a.nombre}</p>
                      <p className="text-xs text-slate-500">{e.parcial?<span className="text-amber-700 font-semibold">Abonó {fmt(e.abonado)}</span>:<>{a.nivel} {a.grado} · <span className="font-mono">{a.matricula}</span></>}</p>
                    </div>
                    <span className={`text-sm font-bold font-mono ${e.parcial?"text-amber-700":"text-slate-600"}`}>{e.parcial&&<span className="text-[10px] font-semibold mr-1">faltan</span>}{fmt(e.falta)}</span>
                  </div>
                );})}
                {pendList.length>5&&<button onClick={()=>setTab("estado")} className="w-full text-xs text-brand-700 font-semibold py-3 hover:bg-slate-50">+{pendList.length-5} más pendientes</button>}
              </div>}
        </Card>

        {/* Últimos pagos */}
        <Card className="overflow-hidden">
          <CabTarjeta titulo="Últimos pagos registrados" sub="Actividad más reciente" icon="recibo">
            {recientes.length>0 && <Accion onClick={()=>setTab("historial")}>Historial<Icon n="flecha" className="w-3.5 h-3.5"/></Accion>}
          </CabTarjeta>
          {recientes.length===0
            ? <Vacio icon="tarjeta" titulo="Aún no hay pagos" texto="Usa «Cobrar» para registrar el primero.">{can("write")&&<Btn onClick={()=>setTab("pago")} className="mt-4"><Icon n="mas" className="w-4 h-4"/>Registrar un pago</Btn>}</Vacio>
            : <div className="divide-y divide-slate-100">
                {recientes.map(p=>{
                  const a=als.find(x=>x.id===p.alumnoId);
                  return (
                    <div key={p.id} className={`flex items-center gap-3 px-5 py-3 ${p.cancelado?"opacity-60":""}`}>
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-none ${p.cancelado?"bg-red-50 text-red-400":"bg-emerald-50 text-emerald-600"}`}><Icon n={p.cancelado?"equis":"check"} className="w-4 h-4" sw={2.5}/></div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800 truncate">{a?.nombre||"—"}{p.cancelado&&<span className="ml-2"><Etiqueta c="red">Cancelado</Etiqueta></span>}</p>
                        <p className="text-xs text-slate-500 truncate">{p.concepto}{p.concepto==="Mensualidad"&&p.mes?` · ${mesLabel(p.mes)}`:""} · {fmtD(p.fecha)}</p>
                      </div>
                      <p className={`text-sm font-bold font-mono ${p.cancelado?"text-slate-500 line-through":"text-slate-900"}`}>{fmt(p.monto)}</p>
                    </div>
                  );
                })}
              </div>}
        </Card>
      </div>
    </div>
  );
}

// Elegir si un pago menor a lo que falta es un abono o se da por pagada la mensualidad
const TipoPago = ({completa, setCompleta, saldo}) => (
  <div className="grid grid-cols-2 gap-2">
    {[[false,"Es un abono",`Quedan ${fmt(saldo)} pendientes`],[true,"Dar por pagada","Descuento especial; no queda saldo"]].map(([v,t,sub])=>{
      const on = completa===v;
      return (
        <button key={t} type="button" onClick={()=>setCompleta(v)} className={`text-left rounded-xl border px-3.5 py-2.5 transition-all ${on?(v?"border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/15":"border-amber-500 bg-amber-50 ring-2 ring-amber-500/20"):"border-slate-200 bg-white hover:border-slate-300"}`}>
          <span className={`block text-xs font-bold ${on?(v?"text-emerald-800":"text-amber-800"):"text-slate-600"}`}>{t}</span>
          <span className="block text-[11px] text-slate-500 mt-0.5">{sub}</span>
        </button>
      );
    })}
  </div>
);


// ══════════════════════════════════════════════════════════════
//  COBRO RÁPIDO DE MENSUALIDAD (ventana de confirmación)
// ══════════════════════════════════════════════════════════════
function CobroRapido({alumno, mes, cfg, estado, onClose, onConfirm}) {
  const hoy = hoyLocal();
  const tardio = esPagoTardio(mes, cfg);
  const [recargo, setRecargo] = useState(tardio && usaRecargo(cfg));
  const [metodo,  setMetodo]  = useState("Efectivo");
  const [notas,   setNotas]   = useState("");
  const [busy,    setBusy]    = useState(false);
  const [tarifa,  setTarifa]  = useState(null);
  const [manual,  setManual]  = useState(null);
  const [completa,setCompleta]= useState(false);
  const auto = tarifaDe(cfg, hoy, mes);
  const {base,desc,rec,total} = calcPago(alumno, recargo, cfg, {fecha:hoy, mes, tarifa});
  const abonado  = estado?.abonado || 0;
  const restante = Math.max(0, Math.round((total-abonado)*100)/100);
  const monto    = manual ?? restante;
  const m        = Math.round((+monto||0)*100)/100;
  const menor    = m>0 && m < restante;

  const confirmar = async () => {
    if (!(m>0)) return;
    setBusy(true);
    const ok = await onConfirm({alumnoId:alumno.id, concepto:"Mensualidad", mes, monto:m, base, descuento:desc, recargo:rec, esperado:total, ...(menor&&completa?{completa:true}:{}), fecha:hoy, metodoPago:metodo, notas});
    if (!ok) setBusy(false);
  };

  return (
    <Modal title={`Cobrar ${mesLabel(mes)}`} icon="tarjeta" onClose={onClose}>
      <div className="flex items-center gap-3 mb-4">
        <Avatar nombre={alumno.nombre} nivel={alumno.nivel} className="w-11 h-11 text-sm"/>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 truncate">{alumno.nombre}</p>
          <p className="text-xs text-slate-500">{alumno.nivel} {alumno.grado} · <span className="font-mono">{alumno.matricula}</span></p>
        </div>
      </div>
      <div className="space-y-3">
        <TarifaChips cfg={cfg} valor={tarifa} auto={auto} onChange={t=>{setTarifa(t);setManual(null);}}/>
        <div className="bg-slate-50 rounded-2xl p-4 text-xs space-y-1.5 text-slate-500">
          <Linea l="Mensualidad" v={fmt(base)}/>
          {desc>0&&<Linea className="text-emerald-600" l={`Beca (${alumno.beca?.porcentaje}%)`} v={`−${fmt(desc)}`}/>}
          {rec>0 &&<Linea className="text-orange-600" l={`Recargo tardío (${cfg.porcentajeRecargo}%)`} v={`+${fmt(rec)}`}/>}
          {abonado>0&&<Linea className="text-amber-700 font-semibold" l={`Ya abonado (${estado.pagos.length})`} v={`−${fmt(abonado)}`}/>}
          <div className="flex justify-between items-baseline font-extrabold text-slate-900 pt-2 mt-1 border-t border-slate-200"><span className="text-sm">{abonado>0?"Por pagar":"Total"}</span><span className="font-mono text-xl">{fmt(restante)}</span></div>
        </div>
        {tardio && usaRecargo(cfg) && (
          <label className="flex items-center gap-2.5 cursor-pointer bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5">
            <input type="checkbox" checked={recargo} onChange={e=>setRecargo(e.target.checked)} className="rounded accent-brand-700 w-4 h-4"/>
            <span className="text-xs font-semibold text-orange-700">Aplicar recargo por pago tardío ({cfg.porcentajeRecargo}%)</span>
          </label>
        )}
        <div>
          <Lbl>Monto que recibes (puedes cambiarlo)</Lbl>
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">$</span><Inp type="number" inputMode="decimal" min="0" value={monto} onChange={e=>setManual(e.target.value)} className="pl-8 font-mono font-bold text-lg"/></div>
        </div>
        {menor && <TipoPago completa={completa} setCompleta={setCompleta} saldo={restante-m}/>}
        <div><Lbl>Forma de pago</Lbl>
          <div className="grid grid-cols-2 gap-2">{METODOS.map(x=><Chip key={x} active={metodo===x} onClick={()=>setMetodo(x)} className="py-2">{x}</Chip>)}</div>
        </div>
        <div><Lbl>Notas (opcional)</Lbl><Inp value={notas} onChange={e=>setNotas(e.target.value)} placeholder="Ej. número de transferencia"/></div>
      </div>
      <div className="flex gap-3 mt-5"><Btn v="secondary" onClick={onClose} className="flex-1">Cancelar</Btn><Btn onClick={confirmar} disabled={busy||!(m>0)} className="flex-1"><Icon n="check" className="w-4 h-4" sw={2.5}/>{busy?"Guardando...":menor&&!completa?`Abonar ${fmt(m)}`:`Cobrar ${fmt(m)}`}</Btn></div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════
//  ESTADO MENSUAL
// ══════════════════════════════════════════════════════════════
function EstadoMensual({als,pgs,cfg,ops,can}) {
  const [mes,  setMes]  = useState(mesActual());
  const [nvl,  setNvl]  = useState("Todos");
  const [q,    setQ]    = useState("");
  const [cobro,setCobro]= useState(null);
  const [recibo,setRec] = useState(null);

  const hoy      = hoyLocal();
  const activos  = als.filter(a=>a.activo);
  const filtered = activos.filter(a=>(nvl==="Todos"||a.nivel===nvl)&&(!q||norm(a.nombre).includes(norm(q))||norm(a.matricula).includes(norm(q))))
                          .sort(ordenEscolar);
  const est      = Object.fromEntries(filtered.map(a=>[a.id, estadoMensualidad(a, mes, pgs, cfg, hoy)]));
  const pagados  = filtered.filter(a=>est[a.id].completo);
  const parciales= filtered.filter(a=>est[a.id].parcial);
  const pends    = filtered.filter(a=>!est[a.id].completo && !est[a.id].parcial);
  const totalCob = filtered.reduce((s,a)=>s+est[a.id].abonado,0);
  const porCobrar= [...parciales,...pends].reduce((s,a)=>s+est[a.id].falta,0);
  const pct      = filtered.length>0?Math.round(pagados.length/filtered.length*100):0;
  const tardio   = esPagoTardio(mes,cfg);

  const confirmar = async datos => {
    const p = await ops.registrarPago(datos);
    if (p) { const al = als.find(a=>a.id===datos.alumnoId); setCobro(null); setRec({pago:p,alumno:al}); }
    return p;
  };
  const ultimo = a => est[a.id].pagos[est[a.id].pagos.length-1];

  return (
    <div className="space-y-5">
      {recibo && <Recibo pago={recibo.pago} alumno={recibo.alumno} cfg={cfg} onClose={()=>setRec(null)}/>}
      {cobro && <CobroRapido alumno={cobro} mes={mes} cfg={cfg} estado={est[cobro.id] || estadoMensualidad(cobro, mes, pgs, cfg, hoy)} onClose={()=>setCobro(null)} onConfirm={confirmar}/>}
      <Titulo titulo="Mensualidades" sub="Quién ya pagó, quién abonó y quién falta en el mes que elijas."/>

      <Card className="p-4 sm:p-5">
        <div className="flex gap-2 flex-wrap">
          <Sel value={mes} onChange={e=>setMes(e.target.value)} className="flex-none w-auto font-semibold">
            {MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
          </Sel>
          <Sel value={nvl} onChange={e=>setNvl(e.target.value)} className="flex-none w-auto">
            <option>Todos</option>{NIVELES.map(n=><option key={n}>{n}</option>)}
          </Sel>
          <Buscador value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar nombre o matrícula..." className="flex-1 min-w-[12rem]"/>
        </div>
        {usaTarifa(cfg)&&<Aviso c="slate" icon="calendario" className="mt-3">Mensualidad de {fmt(cfg.precioPronto)} si se completa del día 1 al {cfg.diaProntoPago}, y de {fmt(cfg.precioNormal)} después. Se puede pagar en abonos: cuenta como pagada hasta que se cubre completa.</Aviso>}
        {tardio&&usaRecargo(cfg)&&<Aviso c="orange" icon="reloj" className="mt-3">Pago tardío: se sugiere recargo del {cfg.porcentajeRecargo}% (límite: día {cfg.diaLimite}). Puedes quitarlo al cobrar.</Aviso>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mt-4">
          <div className="rounded-2xl p-3 sm:p-4 bg-emerald-50 ring-1 ring-inset ring-emerald-100"><p className="text-[11px] font-semibold text-emerald-700">Pagadas</p><p className="text-2xl font-extrabold text-emerald-700 mt-0.5">{pagados.length}</p></div>
          <div className="rounded-2xl p-3 sm:p-4 bg-amber-50 ring-1 ring-inset ring-amber-200"><p className="text-[11px] font-semibold text-amber-700">Con abono</p><p className="text-2xl font-extrabold text-amber-700 mt-0.5">{parciales.length}</p></div>
          <div className="rounded-2xl p-3 sm:p-4 bg-red-50 ring-1 ring-inset ring-red-100"><p className="text-[11px] font-semibold text-red-600">Sin pagar</p><p className="text-2xl font-extrabold text-red-600 mt-0.5">{pends.length}</p></div>
          <div className="rounded-2xl p-3 sm:p-4 bg-slate-50 ring-1 ring-inset ring-slate-200/70"><p className="text-[11px] font-semibold text-slate-500">Cobrado del mes</p><p className="text-lg sm:text-2xl font-extrabold text-slate-900 font-mono mt-0.5 leading-8">{fmt(totalCob)}</p></div>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden mt-4 flex">
          <div className="h-full bg-emerald-500 transition-all duration-700" style={{width:`${filtered.length?pagados.length/filtered.length*100:0}%`}}/>
          <div className="h-full bg-amber-400 transition-all duration-700" style={{width:`${filtered.length?parciales.length/filtered.length*100:0}%`}}/>
        </div>
        <p className="text-xs text-slate-500 mt-1.5">{pct}% liquidadas{porCobrar>0?` · faltan aprox. ${fmt(porCobrar)} por cobrar`:""}</p>
      </Card>

      {parciales.length>0 && (
        <Card className="overflow-hidden ring-1 ring-amber-200">
          <div className="px-5 py-3.5 border-b border-amber-100 bg-amber-50/60 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 ring-4 ring-amber-100"/>
            <span className="text-sm font-bold text-amber-900">Con abono · falta completar</span>
            <span className="text-xs font-semibold text-amber-700">{parciales.length}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {parciales.map(a=>{
              const e = est[a.id], prog = e.abonado/(e.abonado+e.falta||1)*100;
              return (
                <div key={a.id} className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-4 sm:px-5 py-3.5">
                  <Avatar nombre={a.nombre} nivel={a.nivel} className="w-10 h-10 text-xs hidden sm:flex"/>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap"><p className="text-sm font-semibold text-slate-900">{a.nombre}</p><Etiqueta c="amber">Faltan {fmt(e.falta)}</Etiqueta></div>
                    <p className="text-xs text-slate-500 mt-0.5">{a.nivel} {a.grado} · abonó <strong className="font-mono text-slate-700">{fmt(e.abonado)}</strong> en {e.pagos.length} pago{e.pagos.length!==1?"s":""} · último {fmtD(ultimo(a)?.fecha)}</p>
                    <Barra pct={prog} className="h-1.5 mt-2 max-w-sm" color="bg-gradient-to-r from-amber-400 to-amber-500"/>
                  </div>
                  <div className="flex items-center gap-1 flex-none w-full sm:w-auto justify-end">
                    <Accion icon="recibo" onClick={()=>setRec({pago:ultimo(a),alumno:a})}>Recibo</Accion>
                    {can("write")&&<Btn v="oro" onClick={()=>setCobro(a)} className="px-3.5 py-2"><Icon n="dinero" className="w-4 h-4"/>Completar {fmt(e.falta)}</Btn>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {pends.length>0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-4 ring-red-100"/>
            <span className="text-sm font-bold text-slate-800">Sin pagar</span>
            <span className="text-xs font-semibold text-slate-500">{pends.length}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {pends.map(a=>{
              const {base,total,desc} = calcPago(a,false,cfg,{fecha:hoy, mes});
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-slate-50/60 transition-colors">
                  <Avatar nombre={a.nombre} nivel={a.nivel} className="w-10 h-10 text-xs hidden sm:flex"/>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{a.nombre}</p>
                    <div className="flex gap-1.5 mt-1 items-center flex-wrap">
                      <Badge nivel={a.nivel}/><span className="text-xs text-slate-500">{a.grado}</span>
                      <span className="text-xs font-mono text-slate-500">{a.matricula}</span>
                      {a.beca?.porcentaje>0&&<Etiqueta c="green">Beca {a.beca.porcentaje}%</Etiqueta>}
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-1">{desc>0?<>{fmt(base)} − beca {fmt(desc)} = </>:null}<strong className="text-slate-800">{fmt(total)}</strong>{tardio&&usaRecargo(cfg)?" + recargo":""}</p>
                  </div>
                  {can("write")&&<Btn onClick={()=>setCobro(a)} className="flex-shrink-0 px-3.5"><Icon n="check" className="w-4 h-4" sw={2.5}/>Cobrar</Btn>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {pagados.length>0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100"/>
            <span className="text-sm font-bold text-slate-800">Pagadas</span>
            <span className="text-xs font-semibold text-slate-500">{pagados.length}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {pagados.map(a=>{
              const e = est[a.id], p = ultimo(a);
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center flex-none hidden sm:flex"><Icon n="check" className="w-4 h-4" sw={2.5}/></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{a.nombre}{e.pagos.length>1&&<span className="ml-2"><Etiqueta>{e.pagos.length} abonos</Etiqueta></span>}{e.pagos.some(x=>x.completa)&&<span className="ml-2"><Etiqueta c="green">Con descuento</Etiqueta></span>}</p>
                    <p className="text-xs text-slate-500">{a.nivel} {a.grado} · {fmtD(p?.fecha)} · {p?.metodoPago} · <span className="font-mono">{p?.folio}</span></p>
                  </div>
                  <div className="flex items-center gap-1 flex-none">
                    <p className="text-sm font-bold text-emerald-700 font-mono mr-1">{fmt(e.abonado)}</p>
                    <Accion icon="recibo" onClick={()=>setRec({pago:p,alumno:a})}>Recibo</Accion>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {filtered.length===0 && <Card><Vacio icon="alumnos" titulo="Sin alumnos activos con ese filtro" texto="Prueba con otro nivel o borra la búsqueda."/></Card>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  REGISTRAR PAGO
// ══════════════════════════════════════════════════════════════
function RegistrarPago({als,pgs,cfg,ops,can,notify}) {
  const blank = () => ({alumnoId:"",concepto:"Mensualidad",mes:mesActual(),fecha:hoyLocal(),metodoPago:"Efectivo",notas:"",recargo:true,tarifa:null});
  const [form,   setForm]   = useState(blank);
  const [montoManual, setMM]= useState(null);   // null = usar el monto calculado
  const [q,      setQ]      = useState("");
  const [sOn,    setSOn]    = useState(false);
  const [saving, setSaving] = useState(false);
  const [recibo, setRecibo] = useState(null);
  const [modo,   setModo]   = useState("uno");   // uno | hermanos
  const [completa,setCompleta]=useState(false); // pago menor a lo que falta: abono (false) o dar por pagada (true)

  const activos = als.filter(a=>a.activo);
  const sugs    = q.length>0 ? activos.filter(a=>norm(a.nombre).includes(norm(q))||norm(a.matricula).includes(norm(q))||norm(a.tutor).includes(norm(q))).slice(0,8) : [];
  const al      = als.find(a=>a.id===form.alumnoId);
  const set     = (k,v) => setForm(f=>({...f,[k]:v}));
  const esMens  = form.concepto==="Mensualidad";

  const tardio      = esPagoTardio(form.mes, cfg);
  const conRecargo  = esMens && tardio && usaRecargo(cfg) && form.recargo;
  const autoTarifa  = tarifaDe(cfg, form.fecha, form.mes);
  const calc        = al && esMens ? calcPago(al, conRecargo, cfg, {fecha:form.fecha, mes:form.mes, tarifa:form.tarifa}) : {base:0,desc:0,rec:0,total:0};
  const est         = al && esMens ? estadoMensualidad(al, form.mes, pgs, cfg, form.fecha) : null;
  const restante    = est ? Math.max(0, Math.round((calc.total - est.abonado)*100)/100) : 0;
  const monto       = montoManual ?? (esMens && al ? restante : "");
  const mNum        = Math.round((+monto||0)*100)/100;
  const menor       = esMens && al && mNum>0 && mNum < restante;
  const adeudos     = al ? adeudosDe(al, pgs, cfg) : [];
  const yaPagado    = est?.completo ? est.pagos[est.pagos.length-1] : null;

  const pick    = a => { setQ(a.nombre); setForm(f=>({...f,alumnoId:a.id})); setMM(null); setSOn(false); setCompleta(false); };
  const limpiar = () => { setQ(""); set("alumnoId",""); setMM(null); setSOn(false); setCompleta(false); };
  const cambia  = (k,v) => { set(k,v); setMM(null); setCompleta(false); };

  const save = async () => {
    if (!form.alumnoId)            { notify("Selecciona un alumno de la lista","err"); return; }
    const m = Math.round((+monto||0)*100)/100;
    if (!(m>0))                    { notify("Ingresa un monto válido","err"); return; }
    if (!form.fecha)               { notify("Indica la fecha del pago","err"); return; }
    if (yaPagado)                  { notify(`${mesLabel(form.mes)} ya está pagada completa.`,"err"); return; }
    setSaving(true);
    const datos = esMens
      ? {alumnoId:form.alumnoId, concepto:"Mensualidad", mes:form.mes, monto:m, base:calc.base, descuento:calc.desc, recargo:calc.rec, esperado:calc.total, ...(menor&&completa?{completa:true}:{}), fecha:form.fecha, metodoPago:form.metodoPago, notas:form.notas.trim()}
      : {alumnoId:form.alumnoId, concepto:form.concepto, mes:mesDeFecha(form.fecha), monto:m, base:m, descuento:0, recargo:0, fecha:form.fecha, metodoPago:form.metodoPago, notas:form.notas.trim()};
    const nuevo = await ops.registrarPago(datos);
    setSaving(false);
    if (!nuevo) return;
    setRecibo({pago:nuevo,alumno:al});
    setForm(blank()); setMM(null); setQ(""); setCompleta(false);
  };

  if (!can("write")) return <Card><Vacio icon="candado" titulo="Sin permiso para registrar pagos" texto="Pide a Dirección que revise tu rol."/></Card>;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {recibo && <Recibo pago={recibo.pago} alumno={recibo.alumno} cfg={cfg} onClose={()=>setRecibo(null)}/>}
      <Titulo titulo="Registrar pago" sub={modo==="uno"?"Busca al alumno, revisa el desglose y genera el recibo.":"Cobra a varios hermanos de una sola vez y entrega un solo recibo."}/>

      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/60 rounded-2xl">
        {[["uno","usuario","Un alumno"],["hermanos","alumnos","Varios hermanos"]].map(([id,ic,l])=>(
          <button key={id} type="button" onClick={()=>setModo(id)} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${modo===id?"bg-white text-brand-800 shadow-sm":"text-slate-500 hover:text-slate-800"}`}><Icon n={ic} className="w-4 h-4"/>{l}</button>
        ))}
      </div>

      {modo==="hermanos" ? <CobroHermanos als={als} pgs={pgs} cfg={cfg} ops={ops} notify={notify}/> :
      <Card className="overflow-visible">
        {/* Paso 1: Alumno */}
        <div className="p-5 sm:p-6 border-b border-slate-100">
          <div className="flex items-center gap-2.5 mb-3"><span className="w-6 h-6 rounded-full bg-brand-800 text-white text-[11px] font-bold flex items-center justify-center">1</span><p className="text-sm font-bold text-slate-800">Alumno</p></div>
          <div className="relative">
            {!al && <>
              <Buscador value={q} onChange={e=>{setQ(e.target.value);set("alumnoId","");setMM(null);setSOn(true);}} onFocus={()=>setSOn(true)} onBlur={()=>setTimeout(()=>setSOn(false),150)} placeholder="Buscar por nombre, matrícula o tutor..."/>
              {sOn&&sugs.length>0&&(
                <div className="absolute z-20 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-flota overflow-hidden animate-aparece">
                  {sugs.map(a=>(
                    <button key={a.id} onMouseDown={()=>pick(a)} className="w-full text-left px-4 py-3 hover:bg-brand-50/60 flex items-center gap-3 border-b border-slate-100 last:border-0">
                      <Avatar nombre={a.nombre} nivel={a.nivel}/>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 truncate">{a.nombre}</p>
                        <div className="flex gap-1.5 mt-0.5 items-center"><Badge nivel={a.nivel}/><span className="text-xs text-slate-500">{a.grado}</span><span className="text-xs font-mono text-slate-500">{a.matricula}</span></div>
                      </div>
                      {!usaTarifa(cfg) && <p className="text-sm font-bold text-slate-700 font-mono">{fmt(a.mensualidad)}<span className="text-xs text-slate-500 font-medium">/mes</span></p>}
                    </button>
                  ))}
                </div>
              )}
              {sOn&&q.length>1&&sugs.length===0&&<p className="text-xs text-slate-500 mt-2">No se encontró ningún alumno activo con «{q}».</p>}
            </>}
          </div>
          {al && (
            <div className="bg-brand-50/60 ring-1 ring-inset ring-brand-100 rounded-2xl p-3.5 flex items-center gap-3 animate-aparece">
              <Avatar nombre={al.nombre} nivel={al.nivel} className="w-11 h-11 text-sm"/>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900 text-sm truncate">{al.nombre}</p>
                <p className="text-xs text-slate-500">{al.nivel} {al.grado} · <span className="font-mono">{al.matricula}</span>{al.beca?.porcentaje>0&&<span className="text-emerald-700 font-semibold"> · {al.beca.tipo} {al.beca.porcentaje}%</span>}</p>
              </div>
              <button onClick={limpiar} aria-label="Quitar alumno" className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-white"><Icon n="equis" className="w-4 h-4"/></button>
            </div>
          )}
          {al && adeudos.length>0 && (
            <div className="mt-3 bg-red-50 ring-1 ring-inset ring-red-100 rounded-2xl px-3.5 py-3">
              <p className="text-xs font-bold text-red-700 mb-2 flex items-center gap-1.5"><Icon n="alerta" className="w-3.5 h-3.5"/>Debe {adeudos.length} mensualidad{adeudos.length!==1?"es":""} · toca una para cobrarla</p>
              <div className="flex flex-wrap gap-1.5">{adeudos.map(m=><Chip key={m} active={esMens&&form.mes===m} onClick={()=>{cambia("concepto","Mensualidad");cambia("mes",m);}}>{mesCorto(m)}</Chip>)}</div>
            </div>
          )}
        </div>

        {/* Paso 2: Concepto */}
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex items-center gap-2.5"><span className="w-6 h-6 rounded-full bg-brand-800 text-white text-[11px] font-bold flex items-center justify-center">2</span><p className="text-sm font-bold text-slate-800">Concepto</p></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Lbl>Concepto *</Lbl><Sel value={form.concepto} onChange={e=>cambia("concepto",e.target.value)}>{CONCEPTOS.map(c=><option key={c}>{c}</option>)}</Sel></div>
            {esMens && <div><Lbl>Mes correspondiente *</Lbl><Sel value={form.mes} onChange={e=>cambia("mes",e.target.value)}>{MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</Sel></div>}
          </div>
          {esMens && yaPagado && <Aviso c="green" icon="check">{mesLabel(form.mes)} ya está pagada completa (último folio {yaPagado.folio}). Elige otro mes.</Aviso>}
          {esMens && <TarifaChips cfg={cfg} valor={form.tarifa} auto={autoTarifa} onChange={t=>cambia("tarifa",t)}/>}
          {esMens && tardio && usaRecargo(cfg) && (
            <label className="flex items-center gap-2.5 cursor-pointer bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5">
              <input type="checkbox" checked={form.recargo} onChange={e=>cambia("recargo",e.target.checked)} className="rounded accent-brand-700 w-4 h-4"/>
              <span className="text-xs font-semibold text-orange-800">Aplicar recargo por pago tardío ({cfg.porcentajeRecargo}%)</span>
            </label>
          )}
          {esMens && al && (
            <div className="bg-slate-50 rounded-2xl p-4 text-xs space-y-1.5 text-slate-500">
              <p className="font-bold text-slate-500 uppercase tracking-widest text-[10px] mb-2">Desglose del cobro</p>
              <Linea l={usaTarifa(cfg)?`Mensualidad (${calc.tarifa==="pronto"?"pronto pago":"precio normal"})`:"Mensualidad base"} v={fmt(calc.base)}/>
              {calc.desc>0&&<Linea className="text-emerald-600" l={`Descuento beca (${al.beca?.porcentaje}%)`} v={`−${fmt(calc.desc)}`}/>}
              {calc.rec>0 &&<Linea className="text-orange-600" l={`Recargo tardío (${cfg.porcentajeRecargo}%)`} v={`+${fmt(calc.rec)}`}/>}
              {est?.abonado>0 && <Linea className="text-amber-700 font-semibold" l={`Ya abonado (${est.pagos.length} pago${est.pagos.length!==1?"s":""})`} v={`−${fmt(est.abonado)}`}/>}
              <div className="flex justify-between items-baseline font-extrabold text-slate-900 pt-2 mt-1 border-t border-slate-200"><span className="text-sm">{est?.abonado>0?"Falta para completar":"Total a cobrar"}</span><span className="font-mono text-lg">{fmt(yaPagado?0:restante)}</span></div>
            </div>
          )}
        </div>

        {/* Paso 3: Pago */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5"><span className="w-6 h-6 rounded-full bg-brand-800 text-white text-[11px] font-bold flex items-center justify-center">3</span><p className="text-sm font-bold text-slate-800">Pago</p></div>
          <div>
            <Lbl>Monto *</Lbl>
            <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-lg font-bold">$</span><Inp type="number" inputMode="decimal" min="0" value={monto} onChange={e=>setMM(e.target.value)} placeholder="0" className="pl-9 py-3.5 font-mono text-xl font-bold"/></div>
            {esMens && al && mNum>restante && restante>0 && <p className="text-xs text-amber-700 mt-1.5 font-semibold">Es más de lo que falta ({fmt(restante)}); el excedente quedará como ajuste en el recibo. <button type="button" onClick={()=>setMM(null)} className="underline">Restaurar</button></p>}
          </div>
          {menor && !yaPagado && <TipoPago completa={completa} setCompleta={setCompleta} saldo={restante-mNum}/>}
          <div>
            <Lbl>Forma de pago</Lbl>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{METODOS.map(m=><Chip key={m} active={form.metodoPago===m} onClick={()=>set("metodoPago",m)} className="py-2.5 rounded-xl">{m}</Chip>)}</div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Lbl>Fecha</Lbl><Inp type="date" value={form.fecha} max={hoyLocal()} onChange={e=>cambia("fecha",e.target.value)}/></div>
            <div><Lbl>Notas (opcional)</Lbl><Inp value={form.notas} onChange={e=>set("notas",e.target.value)} placeholder="Ej. número de transferencia"/></div>
          </div>
          <Btn onClick={save} disabled={saving||!!yaPagado} className="w-full py-4 text-[15px] mt-2"><Icon n="check" className="w-5 h-5" sw={2.5}/>{saving?"Guardando...":menor&&!completa?`Registrar abono de ${fmt(mNum)} y generar recibo`:`Guardar pago${+monto>0?` de ${fmt(+monto)}`:""} y generar recibo`}</Btn>
        </div>
      </Card>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  COBRO PARA VARIOS HERMANOS
// ══════════════════════════════════════════════════════════════
const PasoN = ({n, t}) => <div className="flex items-center gap-2.5"><span className="w-6 h-6 rounded-full bg-brand-800 text-white text-[11px] font-bold flex items-center justify-center">{n}</span><p className="text-sm font-bold text-slate-800">{t}</p></div>;
const apellidos = n => norm(n).trim().split(/\s+/).slice(-2).join(" ");
function CobroHermanos({als,pgs,cfg,ops,notify}) {
  const [ids,    setIds]    = useState([]);
  const [q,      setQ]      = useState("");
  const [sOn,    setSOn]    = useState(false);
  const [concepto,setConcepto]=useState("Mensualidad");
  const [mes,    setMes]    = useState(mesActual());
  const [recargo,setRecargo]= useState(true);
  const [metodo, setMetodo] = useState("Efectivo");
  const [fecha,  setFecha]  = useState(hoyLocal());
  const [notas,  setNotas]  = useState("");
  const [montos, setMontos] = useState({});   // monto escrito a mano por alumno
  const [tarifa, setTarifa] = useState(null);
  const [saving, setSaving] = useState(false);
  const [recibo, setRecibo] = useState(null);

  const activos = als.filter(a=>a.activo);
  const sel     = ids.map(id=>als.find(a=>a.id===id)).filter(Boolean);
  const sugs    = q.length>0 ? activos.filter(a=>!ids.includes(a.id)&&(norm(a.nombre).includes(norm(q))||norm(a.matricula).includes(norm(q))||norm(a.tutor).includes(norm(q)))).slice(0,8) : [];
  // Posibles hermanos: mismo tutor o mismos apellidos que alguno de los elegidos
  const posibles = sel.length===0 ? [] : activos.filter(a=>!ids.includes(a.id) && sel.some(s=>(s.tutor&&norm(s.tutor)===norm(a.tutor)) || apellidos(s.nombre)===apellidos(a.nombre)));
  const esMens  = concepto==="Mensualidad";
  const tardio  = esPagoTardio(mes, cfg);
  const conRec  = esMens && tardio && usaRecargo(cfg) && recargo;
  const autoTarifa = tarifaDe(cfg, fecha, mes);

  const filas = sel.map(a=>{
    const calc   = esMens ? calcPago(a, conRec, cfg, {fecha, mes, tarifa}) : {base:0,desc:0,rec:0,total:0};
    const est    = esMens ? estadoMensualidad(a, mes, pgs, cfg, fecha) : null;
    const restante = est ? Math.max(0, Math.round((calc.total-est.abonado)*100)/100) : 0;
    const manual = montos[a.id];
    const monto  = manual ?? (esMens ? restante : "");
    const pagado = est?.completo ? est.pagos[est.pagos.length-1] : null;
    return {a, calc, monto, manual, pagado, est, restante};
  });
  const total   = filas.reduce((s,f)=>s+(Math.round((+f.monto||0)*100)/100),0);
  const hayPagado = filas.some(f=>f.pagado);

  const agregar = a => { setIds(l=>l.includes(a.id)?l:[...l,a.id]); setQ(""); setSOn(false); };
  const quitar  = id => { setIds(l=>l.filter(x=>x!==id)); setMontos(m=>{const c={...m}; delete c[id]; return c;}); };
  const cambia  = fn => v => { fn(v); setMontos({}); };

  const save = async () => {
    if (sel.length<2) { notify("Agrega al menos dos alumnos","err"); return; }
    if (!fecha) { notify("Indica la fecha del pago","err"); return; }
    if (hayPagado) { notify("Quita a los alumnos que ya tienen pagado ese mes","err"); return; }
    const lista = [];
    for (const f of filas) {
      const m = Math.round((+f.monto||0)*100)/100;
      if (!(m>0)) { notify(`Ingresa el monto de ${f.a.nombre}`,"err"); return; }
      lista.push(esMens
        ? {alumnoId:f.a.id, concepto:"Mensualidad", mes, monto:m, base:f.calc.base, descuento:f.calc.desc, recargo:f.calc.rec, esperado:f.calc.total, fecha, metodoPago:metodo, notas:notas.trim()}
        : {alumnoId:f.a.id, concepto, mes:mesDeFecha(fecha), monto:m, base:m, descuento:0, recargo:0, fecha, metodoPago:metodo, notas:notas.trim()});
    }
    setSaving(true);
    const nuevos = await ops.registrarPagos(lista);
    setSaving(false);
    if (!nuevos) return;
    setRecibo(nuevos);
    setIds([]); setMontos({}); setNotas(""); setQ("");
  };

  return (
    <>
      {recibo && <ReciboFamiliar pagos={recibo} als={als} cfg={cfg} onClose={()=>setRecibo(null)}/>}
      <Card className="overflow-visible">
        {/* Paso 1: hermanos */}
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-3">
          <PasoN n={1} t="Hermanos"/>
          <div className="relative">
            <Buscador value={q} onChange={e=>{setQ(e.target.value);setSOn(true);}} onFocus={()=>setSOn(true)} onBlur={()=>setTimeout(()=>setSOn(false),150)} placeholder="Busca y agrega a cada hermano..."/>
            {sOn&&sugs.length>0&&(
              <div className="absolute z-20 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-flota overflow-hidden animate-aparece">
                {sugs.map(a=>(
                  <button key={a.id} onMouseDown={()=>agregar(a)} className="w-full text-left px-4 py-3 hover:bg-brand-50/60 flex items-center gap-3 border-b border-slate-100 last:border-0">
                    <Avatar nombre={a.nombre} nivel={a.nivel}/>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 truncate">{a.nombre}</p>
                      <p className="text-xs text-slate-500">{a.nivel} {a.grado}{a.tutor?` · ${a.tutor}`:""}</p>
                    </div>
                    <Icon n="mas" className="w-4 h-4 text-brand-600"/>
                  </button>
                ))}
              </div>
            )}
          </div>
          {posibles.length>0 && (
            <div className="bg-oro-50 ring-1 ring-inset ring-oro-200 rounded-2xl px-3.5 py-3">
              <p className="text-xs font-bold text-oro-800 mb-2 flex items-center gap-1.5"><Icon n="estrella" className="w-3.5 h-3.5"/>¿Son hermanos? Mismo tutor o mismos apellidos</p>
              <div className="flex flex-wrap gap-1.5">{posibles.map(a=><Chip key={a.id} onClick={()=>agregar(a)}>+ {a.nombre}</Chip>)}</div>
            </div>
          )}
          {sel.length===0 && <p className="text-xs text-slate-500">Agrega a dos o más alumnos. Cada uno queda con su propio folio y al corriente, y se imprime un solo recibo para la familia.</p>}
        </div>

        {/* Paso 2: concepto */}
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <PasoN n={2} t="Concepto"/>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Lbl>Concepto (el mismo para todos)</Lbl><Sel value={concepto} onChange={e=>cambia(setConcepto)(e.target.value)}>{CONCEPTOS.map(c=><option key={c}>{c}</option>)}</Sel></div>
            {esMens && <div><Lbl>Mes correspondiente</Lbl><Sel value={mes} onChange={e=>cambia(setMes)(e.target.value)}>{MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</Sel></div>}
          </div>
          {esMens && tardio && usaRecargo(cfg) && (
            <label className="flex items-center gap-2.5 cursor-pointer bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2.5">
              <input type="checkbox" checked={recargo} onChange={e=>cambia(setRecargo)(e.target.checked)} className="rounded accent-brand-700 w-4 h-4"/>
              <span className="text-xs font-semibold text-orange-800">Aplicar recargo por pago tardío ({cfg.porcentajeRecargo}%) a todos</span>
            </label>
          )}
          {esMens && <TarifaChips cfg={cfg} valor={tarifa} auto={autoTarifa} onChange={cambia(setTarifa)}/>}
          {sel.length>0 && (
            <div className="rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
              {filas.map(f=>(
                <div key={f.a.id} className={`flex items-center gap-3 px-3.5 py-3 ${f.pagado?"bg-red-50/50":""}`}>
                  <Avatar nombre={f.a.nombre} nivel={f.a.nivel}/>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{f.a.nombre}</p>
                    {f.pagado
                      ? <p className="text-xs text-red-600 font-semibold">Ya tiene pagada {mesLabel(mes)} completa</p>
                      : f.est?.abonado>0 ? <p className="text-xs text-amber-700 font-semibold">Abonó {fmt(f.est.abonado)} · faltan {fmt(f.restante)}{Number(f.monto)>0&&Number(f.monto)<f.restante?" · este pago será abono":""}</p>
                      : <p className="text-xs text-slate-500">{f.a.nivel} {f.a.grado}{esMens?<> · <span className="font-mono">{fmt(f.calc.base)}{f.calc.desc>0?` − ${fmt(f.calc.desc)}`:""}{f.calc.rec>0?` + ${fmt(f.calc.rec)}`:""}</span></>:""}</p>}
                  </div>
                  <div className="relative w-28 flex-none">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-bold">$</span>
                    <Inp type="number" inputMode="decimal" min="0" value={f.monto} onChange={e=>setMontos(m=>({...m,[f.a.id]:e.target.value}))} placeholder="0" className="pl-7 py-2 font-mono font-bold text-right"/>
                  </div>
                  <button onClick={()=>quitar(f.a.id)} aria-label={`Quitar a ${f.a.nombre}`} className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 flex-none"><Icon n="equis" className="w-4 h-4"/></button>
                </div>
              ))}
              <div className="flex justify-between items-baseline px-4 py-3 bg-slate-50">
                <span className="text-sm font-bold text-slate-700">Total familiar · {sel.length} alumno{sel.length!==1?"s":""}</span>
                <span className="text-xl font-extrabold text-slate-900 font-mono">{fmt(total)}</span>
              </div>
            </div>
          )}
          {esMens && filas.some(f=>!f.pagado && Number(f.monto)>0 && Number(f.monto)<f.restante) && <p className="text-xs text-amber-700 font-semibold">Los montos menores a lo que falta se guardan como abono y la mensualidad queda pendiente de completar. <button type="button" onClick={()=>setMontos({})} className="underline">Restaurar montos</button></p>}
        </div>

        {/* Paso 3: pago */}
        <div className="p-5 sm:p-6 space-y-4">
          <PasoN n={3} t="Pago"/>
          <div>
            <Lbl>Forma de pago</Lbl>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{METODOS.map(m=><Chip key={m} active={metodo===m} onClick={()=>setMetodo(m)} className="py-2.5 rounded-xl">{m}</Chip>)}</div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Lbl>Fecha</Lbl><Inp type="date" value={fecha} max={hoyLocal()} onChange={e=>cambia(setFecha)(e.target.value)}/></div>
            <div><Lbl>Notas (opcional)</Lbl><Inp value={notas} onChange={e=>setNotas(e.target.value)} placeholder="Ej. número de transferencia"/></div>
          </div>
          <Btn onClick={save} disabled={saving||sel.length<2||hayPagado} className="w-full py-4 text-[15px] mt-2"><Icon n="check" className="w-5 h-5" sw={2.5}/>{saving?"Guardando...":sel.length<2?"Agrega al menos dos hermanos":`Cobrar ${fmt(total)} a ${sel.length} hermanos y generar recibo`}</Btn>
        </div>
      </Card>
    </>
  );
}

// ══════════════════════════════════════════════════════════════
//  ALUMNOS
// ══════════════════════════════════════════════════════════════
function Alumnos({als,pgs,cfg,ops,notify,can}) {
  const blank = {nombre:"",nivel:"Primaria",grado:"1°",tutor:"",tel:"",mensualidad:1500,beca:{tipo:"Sin beca",porcentaje:0},activo:true};
  const [q,    setQ]    = useState("");
  const [nvl,  setNvl]  = useState("Todos");
  const [grd,  setGrd]  = useState("Todos");
  const [verInac,setVI] = useState(false);
  const [form, setForm] = useState(blank);
  const [eid,  setEid]  = useState(null);
  const [open, setOpen] = useState(false);
  const [hist, setHist] = useState(null);
  const [conf, setConf] = useState(null);
  const [busy, setBusy] = useState(false);
  const [recibo,setRec] = useState(null);

  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const filtered = als
    .filter(a=>(verInac||a.activo)&&(nvl==="Todos"||a.nivel===nvl)&&(nvl==="Todos"||grd==="Todos"||a.grado===grd)&&(!q||norm(a.nombre).includes(norm(q))||norm(a.tutor).includes(norm(q))||norm(a.matricula).includes(norm(q))))
    .sort((a,b)=>(b.activo-a.activo)||ordenEscolar(a,b));
  const nInac = als.filter(a=>!a.activo).length;

  const openForm = (a=null) => { setForm(a?{...blank,...a,beca:{...blank.beca,...(a.beca||{})}}:blank); setEid(a?.id||null); setOpen(true); };
  const close    = () => { setOpen(false); setEid(null); setForm(blank); };

  const guardar = async () => {
    const nombre = form.nombre.trim().replace(/\s+/g," ");
    if (!nombre) { notify("Ingresa el nombre del alumno","err"); return; }
    if (!(Number(form.mensualidad)>0)) { notify("Ingresa la mensualidad","err"); return; }
    if (!eid && als.some(a=>norm(a.nombre)===norm(nombre)) && !window.confirm(`Ya existe un alumno llamado «${nombre}». ¿Agregarlo de todos modos?`)) return;
    const datos = {...form, nombre, tutor:(form.tutor||"").trim(), tel:(form.tel||"").trim(), mensualidad:Number(form.mensualidad), beca:{tipo:form.beca?.tipo||"Sin beca", porcentaje:form.beca?.tipo==="Sin beca"?0:Number(form.beca?.porcentaje)||0}};
    setBusy(true);
    const ok = await ops.guardarAlumno(datos, eid);
    setBusy(false);
    if (ok) close();
  };

  const toggle = async () => { await ops.toggleAlumno(conf.id); setConf(null); };

  return (
    <div className="space-y-4">
      {recibo && <Recibo pago={recibo.pago} alumno={recibo.alumno} cfg={cfg} onClose={()=>setRec(null)}/>}
      {conf && (
        <Modal title={conf.activo?"¿Dar de baja al alumno?":"¿Reactivar al alumno?"} icon="alumnos" onClose={()=>setConf(null)}>
          <p className="text-sm text-slate-500 mb-5">{conf.activo?`${conf.nombre} dejará de aparecer en cobros y pendientes. Su historial de pagos se conserva.`:`${conf.nombre} volverá a aparecer en cobros y pendientes.`}</p>
          <div className="flex gap-3"><Btn v="secondary" onClick={()=>setConf(null)} className="flex-1">Cancelar</Btn><Btn v={conf.activo?"danger":"primary"} onClick={toggle} className="flex-1">{conf.activo?"Dar de baja":"Reactivar"}</Btn></div>
        </Modal>
      )}
      {hist && (
        <Modal title="Historial del alumno" icon="recibo" onClose={()=>setHist(null)} size="max-w-lg">
          <div className="flex items-center gap-3 mb-4 bg-slate-50 rounded-2xl p-3.5">
            <Avatar nombre={hist.nombre} nivel={hist.nivel} className="w-11 h-11 text-sm"/>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-sm">{hist.nombre}</p>
              <p className="text-xs text-slate-500"><span className="font-mono">{hist.matricula}</span> · {hist.nivel} {hist.grado}{hist.tel?` · Tel. ${hist.tel}`:""}</p>
            </div>
          </div>
          {(() => {
            const ad = hist.activo ? adeudosDe(hist, pgs, cfg) : [];
            const pagosAl = pgs.filter(p=>p.alumnoId===hist.id).sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||""));
            const totalAl = vigentes(pagosAl).reduce((s,p)=>s+(p.monto||0),0);
            return (<>
              {ad.length>0 && <Aviso c="red" className="mb-3"><span className="font-bold">Debe: </span>{ad.map(mesLabel).join(", ")}</Aviso>}
              {pagosAl.length===0
                ? <Vacio icon="recibo" titulo="Sin pagos registrados"/>
                : (<>
                    <div className="flex justify-between items-center mb-3 px-1">
                      <span className="text-xs text-slate-500">{pagosAl.length} registros</span>
                      <span className="text-sm font-bold text-slate-900"><span className="font-mono">{fmt(totalAl)}</span> <span className="text-xs font-medium text-slate-500">pagado en total</span></span>
                    </div>
                    <div className="border border-slate-200/70 rounded-2xl overflow-hidden divide-y divide-slate-100">
                      {pagosAl.map(p=>(
                        <div key={p.id} className={`flex justify-between items-center gap-2 px-4 py-3 text-xs ${p.cancelado?"opacity-50":""}`}>
                          <div>
                            <p className="font-semibold text-slate-700">{p.concepto}{p.concepto==="Mensualidad"&&p.mes?` · ${mesLabel(p.mes)}`:""}{p.cancelado&&<span className="ml-1.5"><Etiqueta c="red">Cancelado</Etiqueta></span>}{p.abono&&!p.cancelado&&<span className="ml-1.5"><Etiqueta c="amber">Abono</Etiqueta></span>}</p>
                            <p className="text-slate-500 mt-0.5">{fmtD(p.fecha)} · {p.metodoPago} · <span className="font-mono">{p.folio}</span></p>
                          </div>
                          <div className="flex items-center gap-2">
                            <p className={`font-bold font-mono text-sm ${p.cancelado?"line-through text-slate-500":"text-slate-900"}`}>{fmt(p.monto)}</p>
                            <Accion icon="recibo" onClick={()=>setRec({pago:p,alumno:hist})}>Recibo</Accion>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>)}
            </>);
          })()}
        </Modal>
      )}

      <Titulo titulo="Alumnos" sub={`${als.filter(a=>a.activo).length} alumnos activos en ${NIVELES.length} niveles`}>
        {can("alumnos") && <Btn onClick={()=>openForm()}><Icon n="mas" className="w-4 h-4" sw={2.5}/>Agregar alumno</Btn>}
      </Titulo>
      <div className="flex gap-2 flex-wrap">
        <Buscador value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar por nombre, tutor o matrícula..." className="flex-1 min-w-[12rem]"/>
        <div className="flex gap-1.5 flex-wrap items-center">
          {["Todos",...NIVELES].map(n=><Chip key={n} active={nvl===n} onClick={()=>{setNvl(n);setGrd("Todos");}} className="py-2">{n}</Chip>)}
        </div>
        {nvl!=="Todos" && (
          <div className="w-full flex gap-1.5 flex-wrap items-center animate-aparece">
            <span className="text-xs font-semibold text-slate-500 mr-1">Grado:</span>
            {["Todos",...(GRADOS[nvl]||[])].map(g=><button key={g} type="button" onClick={()=>setGrd(g)} className={`text-xs font-semibold min-w-[2.5rem] px-2.5 py-1 rounded-lg border transition-all ${grd===g?"bg-neutral-900 border-neutral-900 text-white":"bg-white border-slate-200 text-slate-600 hover:border-slate-300"}`}>{g==="Todos"?"Todos":g} <span className={grd===g?"text-white/60":"text-slate-400"}>{als.filter(a=>a.activo&&a.nivel===nvl&&(g==="Todos"||a.grado===g)).length}</span></button>)}
          </div>
        )}
      </div>

      {open && (
        <Modal title={eid?"Editar alumno":"Nuevo alumno"} icon={eid?"lapiz":"mas"} onClose={close} size="max-w-md">
          <div className="space-y-3">
            <div><Lbl>Nombre completo *</Lbl><Inp value={form.nombre} onChange={e=>set("nombre",e.target.value)} placeholder="Nombre y apellidos"/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Nivel *</Lbl><Sel value={form.nivel} onChange={e=>setForm(f=>({...f,nivel:e.target.value,grado:GRADOS[e.target.value][0]}))}>{NIVELES.map(n=><option key={n}>{n}</option>)}</Sel></div>
              <div><Lbl>Grado *</Lbl><Sel value={form.grado} onChange={e=>set("grado",e.target.value)}>{(GRADOS[form.nivel]||[]).map(g=><option key={g}>{g}</option>)}</Sel></div>
            </div>
            {eid && <p className="text-[11px] text-slate-500">La matrícula ({als.find(a=>a.id===eid)?.matricula}) no cambia aunque cambies el nivel.</p>}
            <div><Lbl>Tutor / Padre de familia</Lbl><Inp value={form.tutor} onChange={e=>set("tutor",e.target.value)} placeholder="Nombre del responsable"/></div>
            <div><Lbl>Teléfono (10 dígitos, para WhatsApp)</Lbl><Inp type="tel" inputMode="tel" value={form.tel} onChange={e=>set("tel",e.target.value)} placeholder="Ej. 55 1234 5678"/></div>
            {usaTarifa(cfg) ? <Aviso c="slate" icon="calendario">La mensualidad sigue la tarifa general: {fmt(cfg.precioPronto)} del día 1 al {cfg.diaProntoPago} y {fmt(cfg.precioNormal)} después. La beca se descuenta de ese precio.</Aviso> :
            <div><Lbl>Mensualidad ($) *</Lbl><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">$</span><Inp type="number" inputMode="decimal" min="0" value={form.mensualidad} onChange={e=>set("mensualidad",e.target.value)} className="pl-7 font-mono"/></div></div>}
            <div>
              <Lbl>Beca / Descuento</Lbl>
              <div className="grid grid-cols-2 gap-2">
                <Sel value={form.beca?.tipo||"Sin beca"} onChange={e=>setForm(f=>({...f,beca:{...f.beca,tipo:e.target.value,porcentaje:e.target.value==="Sin beca"?0:f.beca?.porcentaje||0}}))}>{BECAS.map(b=><option key={b}>{b}</option>)}</Sel>
                <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs font-bold">%</span><Inp type="number" min="0" max="100" disabled={form.beca?.tipo==="Sin beca"} value={form.beca?.porcentaje||0} onChange={e=>setForm(f=>({...f,beca:{...f.beca,porcentaje:Math.min(100,Math.max(0,Number(e.target.value)))}}))} className="pl-7 font-mono"/></div>
              </div>
              {(form.beca?.porcentaje||0)>0&&!usaTarifa(cfg)&&<p className="text-xs text-emerald-600 mt-1 font-semibold">Descuento: {fmt(Math.round(form.mensualidad*(form.beca.porcentaje/100)))} por mensualidad · Paga {fmt(form.mensualidad-Math.round(form.mensualidad*(form.beca.porcentaje/100)))}</p>}
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <Btn v="secondary" onClick={close} className="flex-1">Cancelar</Btn>
            <Btn onClick={guardar} disabled={busy} className="flex-1">{busy?"Guardando...":eid?"Guardar cambios":"Agregar"}</Btn>
          </div>
        </Modal>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex justify-between items-center gap-2 bg-slate-50/50">
          <span className="text-xs font-semibold text-slate-500">{filtered.length} alumno{filtered.length!==1?"s":""}</span>
          {nInac>0 && <label className="text-xs text-slate-500 flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={verInac} onChange={e=>setVI(e.target.checked)} className="accent-brand-700"/> Mostrar {nInac} dado{nInac!==1?"s":""} de baja</label>}
        </div>
        {filtered.length===0
          ? <Vacio icon="alumnos" titulo="Sin resultados" texto={als.length?"Prueba con otra búsqueda o nivel.":"Agrega a tu primer alumno para comenzar."}/>
          : <div className="divide-y divide-slate-100">{filtered.map((a,i)=>{
              const grupo = g => g.activo ? `${g.nivel}|${g.grado}` : "baja";
              const nuevoGrupo = i===0 || grupo(filtered[i-1])!==grupo(a);
              const enGrupo = nuevoGrupo ? filtered.filter(x=>grupo(x)===grupo(a)).length : 0;
              const nPgs = vigentes(pgs).filter(p=>p.alumnoId===a.id).length;
              const nAd  = a.activo ? adeudosDe(a,pgs,cfg).length : 0;
              const eHoy = a.activo ? estadoMensualidad(a, mesActual(), pgs, cfg) : null;
              return (
                <Fragment key={a.id}>
                {nuevoGrupo && (
                  <div className={`flex items-center gap-2 px-4 sm:px-5 py-2 ${a.activo?"bg-slate-50/80":"bg-slate-100/70"}`}>
                    {a.activo ? <><Badge nivel={a.nivel}/><span className="text-xs font-bold text-slate-700">{a.grado} grado</span></> : <span className="text-xs font-bold text-slate-500">Dados de baja</span>}
                    <span className="text-[11px] font-semibold text-slate-400">· {enGrupo} alumno{enGrupo!==1?"s":""}</span>
                  </div>
                )}
                <div className={`flex flex-wrap sm:flex-nowrap items-center gap-x-3 sm:gap-x-4 gap-y-1 px-4 sm:px-5 py-3.5 hover:bg-slate-50/60 transition-colors ${!a.activo?"opacity-50":""}`}>
                  <Avatar nombre={a.nombre} nivel={a.nivel} className="w-10 h-10 text-xs"/>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900">{a.nombre}</p>
                      <span className="text-xs font-mono text-slate-500">{a.matricula}</span>
                      {!a.activo&&<Etiqueta>Baja</Etiqueta>}
                      {nAd>0&&<Etiqueta c="red">Debe {nAd} mes{nAd!==1?"es":""}</Etiqueta>}
                      {eHoy?.parcial&&<Etiqueta c="amber">Abonó {fmt(eHoy.abonado)} · faltan {fmt(eHoy.falta)}</Etiqueta>}
                      {a.beca?.porcentaje>0&&<Etiqueta c="green">Beca {a.beca.porcentaje}%</Etiqueta>}
                    </div>
                    <div className="flex gap-1.5 mt-1 flex-wrap items-center text-xs text-slate-500">
                      {!a.activo&&<><Badge nivel={a.nivel}/><span>{a.grado} ·</span></>}
                      <span className="text-slate-500 truncate">{a.tutor?<>Tutor: {a.tutor}</>:"Sin tutor registrado"}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{!usaTarifa(cfg)&&<><span className="font-mono font-semibold text-slate-600">{fmt(a.mensualidad)}</span>/mes · </>}{nPgs} pago{nPgs!==1?"s":""}</p>
                  </div>
                  <div className="w-full sm:w-auto flex flex-row items-center gap-0.5 flex-none pl-[44px] sm:pl-0 -ml-2 sm:ml-0">
                    <Accion icon="recibo" onClick={()=>setHist(a)}>Historial</Accion>
                    {can("alumnos")&&<>
                      <Accion icon="lapiz" c="slate" onClick={()=>openForm(a)}>Editar</Accion>
                      <Accion c={a.activo?"red":"green"} onClick={()=>setConf(a)}>{a.activo?"Dar de baja":"Reactivar"}</Accion>
                    </>}
                  </div>
                </div>
                </Fragment>
              );
            })}</div>
        }
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  HISTORIAL Y CORTE DE CAJA
// ══════════════════════════════════════════════════════════════
function Historial({als,pgs,cfg,ops,can}) {
  const [q,    setQ]    = useState("");
  const [desde,setDesde]= useState("");
  const [hasta,setHasta]= useState("");
  const [con,  setCon]  = useState("");
  const [nvl,  setNvl]  = useState("");
  const [met,  setMet]  = useState("");
  const [verCanc,setVC] = useState(false);
  const [limite,setLim] = useState(100);
  const [cancel,setCan] = useState(null);
  const [motivo,setMot] = useState("");
  const [borrar,setBor] = useState(null);
  const [recibo,setRec] = useState(null);
  const [fam,  setFam]  = useState(null);   // id del grupo para el recibo familiar

  const alMap = useMemo(()=>Object.fromEntries(als.map(a=>[a.id,a])),[als]);
  const hoy = hoyLocal();
  const sorted   = [...pgs].sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")||(b.folio||"").localeCompare(a.folio||""));
  const filtered = sorted.filter(p=>{
    const a=alMap[p.alumnoId];
    return (verCanc||!p.cancelado)
        && (!q||norm(a?.nombre).includes(norm(q))||norm(a?.matricula).includes(norm(q))||norm(p.folio).includes(norm(q)))
        && (!desde||(p.fecha||"")>=desde) && (!hasta||(p.fecha||"")<=hasta)
        && (!con||p.concepto===con) && (!met||p.metodoPago===met)
        && (!nvl||a?.nivel===nvl);
  });
  const vig      = vigentes(filtered);
  const total    = vig.reduce((s,p)=>s+(p.monto||0),0);
  const porMetodo= METODOS.map(m=>({m, t:vig.filter(p=>p.metodoPago===m).reduce((s,p)=>s+(p.monto||0),0), n:vig.filter(p=>p.metodoPago===m).length})).filter(x=>x.n>0);
  const nCanc    = pgs.filter(p=>p.cancelado).length;

  const rango = (d,h) => { setDesde(d); setHasta(h); setLim(100); };
  const ini = mesActual()+"-01";
  const esHoy = desde===hoy&&hasta===hoy;

  const confirmarCancel = async () => {
    if (!motivo.trim()) return;
    const ok = await ops.cancelarPago(cancel.id, motivo.trim());
    if (ok) { setCan(null); setMot(""); }
  };

  const exportar = () => descargarExcel([
    ["Pagos", filtered.map(p=>filaExcel(p, alMap[p.alumnoId]))],
    ["Totales por forma de pago", porMetodo.map(x=>({"Forma de pago":x.m, Cobros:x.n, Total:x.t})).concat([{"Forma de pago":"TOTAL", Cobros:vig.length, Total:total}])],
  ], `Historial_${desde||"inicio"}_a_${hasta||hoy}.xlsx`);

  return (
    <div className="space-y-5">
      {recibo&&<Recibo pago={recibo.pago} alumno={recibo.alumno} cfg={cfg} onClose={()=>setRec(null)}/>}
      {fam&&<ReciboFamiliar pagos={pgs.filter(x=>x.grupo===fam).sort((a,b)=>(a.folio||"").localeCompare(b.folio||""))} als={als} cfg={cfg} onClose={()=>setFam(null)}/>}
      {cancel&&(
        <Modal title="¿Cancelar este pago?" icon="alerta" onClose={()=>{setCan(null);setMot("");}}>
          <div className="bg-slate-50 rounded-xl px-3.5 py-2.5 mb-3 flex justify-between text-sm"><span className="text-slate-500">Folio <strong className="font-mono text-slate-800">{cancel.folio}</strong></span><strong className="font-mono">{fmt(cancel.monto)}</strong></div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">El pago se marcará como CANCELADO y dejará de contar en los totales. El folio no se vuelve a usar y queda registro de quién lo canceló.</p>
          <Lbl>Motivo *</Lbl>
          <Inp value={motivo} onChange={e=>setMot(e.target.value)} placeholder="Ej. se registró dos veces" autoFocus/>
          <div className="flex gap-3 mt-5"><Btn v="secondary" onClick={()=>{setCan(null);setMot("");}} className="flex-1">Volver</Btn><Btn v="danger" onClick={confirmarCancel} disabled={!motivo.trim()} className="flex-1">Cancelar pago</Btn></div>
        </Modal>
      )}
      {borrar&&(
        <Modal title="¿Eliminar definitivamente?" icon="basura" onClose={()=>setBor(null)}>
          <p className="text-sm text-slate-500 mb-5">El pago cancelado <strong className="font-mono">{borrar.folio}</strong> se borrará por completo. Úsalo sólo para limpiar pagos de prueba.</p>
          <div className="flex gap-3"><Btn v="secondary" onClick={()=>setBor(null)} className="flex-1">Volver</Btn><Btn v="danger" onClick={async()=>{await ops.eliminarPago(borrar.id);setBor(null);}} className="flex-1">Eliminar</Btn></div>
        </Modal>
      )}

      <Titulo titulo="Historial" sub="Todos los cobros, con filtros y corte de caja.">
        <Btn v="secondary" onClick={exportar}><Icon n="descargar" className="w-4 h-4"/>Descargar en Excel</Btn>
      </Titulo>

      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="p-4 sm:p-5 lg:col-span-2 space-y-3">
          <div className="flex gap-1.5 flex-wrap">
            <Chip active={esHoy} onClick={()=>rango(hoy,hoy)}>Hoy</Chip>
            <Chip active={desde===ini&&hasta===""} onClick={()=>rango(ini,"")}>Este mes</Chip>
            <Chip active={!desde&&!hasta} onClick={()=>rango("","")}>Todo</Chip>
          </div>
          <Buscador value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar alumno, matrícula o folio..."/>
          <div className="grid grid-cols-2 gap-2">
            <div><Lbl>Desde</Lbl><Inp type="date" value={desde} onChange={e=>setDesde(e.target.value)}/></div>
            <div><Lbl>Hasta</Lbl><Inp type="date" value={hasta} onChange={e=>setHasta(e.target.value)}/></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Sel value={con} onChange={e=>setCon(e.target.value)}><option value="">Todos los conceptos</option>{CONCEPTOS.map(c=><option key={c} value={c}>{c}</option>)}</Sel>
            <Sel value={met} onChange={e=>setMet(e.target.value)}><option value="">Todas las formas</option>{METODOS.map(m=><option key={m} value={m}>{m}</option>)}</Sel>
            <Sel value={nvl} onChange={e=>setNvl(e.target.value)}><option value="">Todos los niveles</option>{NIVELES.map(n=><option key={n} value={n}>{n}</option>)}</Sel>
          </div>
          {nCanc>0 && <label className="text-xs text-slate-500 flex items-center gap-1.5 cursor-pointer pt-1"><input type="checkbox" checked={verCanc} onChange={e=>setVC(e.target.checked)} className="accent-brand-700"/> Mostrar {nCanc} cancelado{nCanc!==1?"s":""}</label>}
        </Card>

        {/* Corte de caja */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-black via-neutral-950 to-neutral-900 text-white p-5 shadow-flota ring-1 ring-white/5">
          <div className="absolute -left-16 -bottom-20 w-56 h-56 rounded-full bg-brand-600/25 blur-3xl"/>
          <MarcaAgua className="absolute -right-6 -bottom-4 w-44 opacity-[.10]"/>
          <div className="relative">
            <p className="text-[10px] uppercase tracking-[.2em] text-oro-300 font-bold">{esHoy?"Corte de caja de hoy":"Total del periodo"}</p>
            <p className="text-3xl font-extrabold font-mono mt-2 tracking-tight">{fmt(total)}</p>
            <p className="text-xs text-neutral-400 mt-1">{vig.length} cobro{vig.length!==1?"s":""}</p>
            {porMetodo.length>0 && <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
              {porMetodo.map(x=>(
                <div key={x.m}>
                  <div className="flex justify-between text-xs"><span className="text-neutral-200">{x.m} <span className="text-neutral-500">({x.n})</span></span><strong className="font-mono">{fmt(x.t)}</strong></div>
                  <div className="h-1 bg-white/10 rounded-full mt-1 overflow-hidden"><div className="h-full bg-oro-400 rounded-full" style={{width:`${total?x.t/total*100:0}%`}}/></div>
                </div>
              ))}
            </div>}
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        {filtered.length===0
          ? <Vacio icon="recibo" titulo="Sin registros" texto="No hay cobros con esos filtros."/>
          : <div className="divide-y divide-slate-100">{filtered.slice(0,limite).map(p=>{
              const a=alMap[p.alumnoId];
              return (
                <div key={p.id} className={`flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 px-4 sm:px-5 py-3.5 hover:bg-slate-50/60 transition-colors ${p.cancelado?"bg-red-50/30":""}`}>
                  <div className={`w-10 h-10 rounded-xl items-center justify-center flex-none hidden sm:flex ${p.cancelado?"bg-red-50 text-red-400":"bg-emerald-50 text-emerald-600"}`}><Icon n={p.cancelado?"equis":"recibo"} className="w-[18px] h-[18px]"/></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className={`text-sm font-semibold ${p.cancelado?"text-slate-500":"text-slate-900"}`}>{a?.nombre||<em className="text-slate-500 not-italic text-xs">Alumno no encontrado</em>}</p>
                      {a&&<span className="text-xs font-mono text-slate-500">{a.matricula}</span>}
                      {p.cancelado&&<Etiqueta c="red">Cancelado</Etiqueta>}
                      {p.grupo&&<Etiqueta c="oro">Hermanos</Etiqueta>}
                      {p.abono&&!p.cancelado&&<Etiqueta c="amber">Abono · quedaban {fmt(p.saldo)}</Etiqueta>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5"><span className="font-mono font-semibold text-slate-600">{p.folio}</span> · {p.concepto}{p.concepto==="Mensualidad"&&p.mes?` · ${mesLabel(p.mes)}`:""} · {fmtD(p.fecha)} · {p.metodoPago}{p.cajero?` · ${p.cajero}`:""}</p>
                    {(p.descuento>0||p.recargo>0)&&<p className="text-xs text-slate-500">{p.descuento>0?`Desc: ${fmt(p.descuento)} `:""}{p.recargo>0?`Recargo: ${fmt(p.recargo)}`:""}</p>}
                    {p.cancelado&&<p className="text-xs text-red-500">Motivo: {p.motivoCancelacion} · {p.canceladoPor} · {fmtD(p.fechaCancelacion)}</p>}
                  </div>
                  <div className="w-full sm:w-auto flex flex-row-reverse sm:flex-row items-center justify-between gap-0.5 flex-none">
                    <p className={`text-sm font-bold font-mono sm:mr-1 ${p.cancelado?"text-slate-500 line-through":"text-slate-900"}`}>{fmt(p.monto)}</p>
                    <div className="flex items-center -ml-2 sm:ml-0">
                      <Accion icon="recibo" onClick={()=>setRec({pago:p,alumno:a})}>Recibo</Accion>
                      {p.grupo&&<Accion icon="alumnos" title="Recibo familiar de los hermanos" onClick={()=>setFam(p.grupo)}>Familiar</Accion>}
                      {!p.cancelado&&can("cancelar")&&<Accion c="red" onClick={()=>setCan(p)}>Cancelar</Accion>}
                      {p.cancelado&&can("config")&&<Accion c="slate" icon="basura" title="Eliminar definitivamente" onClick={()=>setBor(p)}/>}
                    </div>
                  </div>
                </div>
              );
            })}</div>
        }
        {filtered.length>limite && <button onClick={()=>setLim(l=>l+100)} className="w-full py-3.5 text-xs font-semibold text-brand-700 hover:bg-slate-50 border-t border-slate-100">Mostrar más ({filtered.length-limite} restantes)</button>}
      </Card>
      {!can("cancelar") && can("write") && <p className="text-xs text-slate-500 text-center">¿Un cobro quedó mal? Pide a Administración o Dirección que lo cancele.</p>}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  REPORTES
// ══════════════════════════════════════════════════════════════
function Reportes({als,pgs,cfg}) {
  const [mes, setMes] = useState(mesActual());
  const [nvlAd, setNA] = useState("Todos");

  const vig     = vigentes(pgs);
  const pMesF   = vig.filter(p=>mesDeFecha(p.fecha)===mes);     // dinero que entró ese mes
  const total   = pMesF.reduce((s,p)=>s+(p.monto||0),0);
  const activos = als.filter(a=>a.activo);
  const alMap   = Object.fromEntries(als.map(a=>[a.id,a]));
  const hoyR    = hoyLocal();
  const pagados = new Set(activos.filter(a=>estadoMensualidad(a, mes, pgs, cfg, hoyR).completo).map(a=>a.id));

  const porNivel = NIVELES.map(n=>({
    nivel:n,
    alumnos:activos.filter(a=>a.nivel===n).length,
    pagados:activos.filter(a=>a.nivel===n&&pagados.has(a.id)).length,
    cobrado:pMesF.filter(p=>alMap[p.alumnoId]?.nivel===n).reduce((s,p)=>s+(p.monto||0),0),
  }));

  const porConcepto = CONCEPTOS.map(c=>({
    concepto:c,
    count:pMesF.filter(p=>p.concepto===c).length,
    total:pMesF.filter(p=>p.concepto===c).reduce((s,p)=>s+(p.monto||0),0),
  })).filter(c=>c.count>0);

  const adeudos = activos
    .filter(a=>nvlAd==="Todos"||a.nivel===nvlAd)
    .map(a=>{ const meses=adeudosDe(a,pgs,cfg); const det=meses.map(m=>({m, ...estadoMensualidad(a,m,pgs,cfg,hoyR)})); return {a, meses, det, monto:montoAdeudo(a,pgs,cfg)}; })
    .filter(x=>x.meses.length>0)
    .sort((x,y)=>y.meses.length-x.meses.length||x.a.nombre.localeCompare(y.a.nombre,"es"));
  const totalAdeudo = adeudos.reduce((s,x)=>s+x.monto,0);

  const msgWA = x => `Buen día${x.a.tutor?`, ${x.a.tutor}`:""}. Le saludamos de ${cfg.nombreEscuela}. Le recordamos que ${x.a.nombre} tiene pendiente${x.meses.length>1?"s":""} la${x.meses.length>1?"s":""} mensualidad${x.meses.length>1?"es":""} de ${x.det.map(d=>d.parcial?`${mesLabel(d.m)} (resta ${fmt(d.falta)})`:mesLabel(d.m)).join(", ")}, por un total de ${fmt(x.monto)}. Si ya realizó el pago, por favor ignore este mensaje. ¡Gracias!`;

  const exportExcel = () => descargarExcel([
    ["Pagos", [...pgs].sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")).map(p=>filaExcel(p, alMap[p.alumnoId]))],
    ["Resumen por Nivel", NIVELES.map(n=>({
      Nivel:n, "Alumnos activos":activos.filter(a=>a.nivel===n).length,
      "Total cobrado (histórico)":vig.filter(p=>alMap[p.alumnoId]?.nivel===n).reduce((s,p)=>s+(p.monto||0),0),
    }))],
    ["Adeudos", adeudos.map(x=>({Matrícula:x.a.matricula, Alumno:x.a.nombre, Nivel:x.a.nivel, Grado:x.a.grado, Tutor:x.a.tutor||"", Teléfono:x.a.tel||"", "Meses que debe":x.meses.map(mesLabel).join(", "), "Núm. meses":x.meses.length, "Ya abonado":x.det.reduce((s,d)=>s+d.abonado,0), "Saldo pendiente":x.monto}))],
    ["Alumnos", [...als].sort((a,b)=>(b.activo-a.activo)||ordenEscolar(a,b)).map(a=>({Matrícula:a.matricula, Nombre:a.nombre, Nivel:a.nivel, Grado:a.grado, Tutor:a.tutor||"", Teléfono:a.tel||"", Mensualidad:Number(a.mensualidad)||0, Beca:a.beca?.tipo||"Sin beca", "% Beca":a.beca?.porcentaje||0, Estado:a.activo?"Activo":"Baja"}))],
  ], `Pagos_${(cfg.ciclo||"").replace(/[\\/]/g,"-")}_${hoyLocal()}.xlsx`);

  const conBeca = activos.filter(a=>(a.beca?.porcentaje||0)>0);
  const pctMes  = activos.length ? Math.round(pagados.size/activos.length*100) : 0;
  const maxConc = Math.max(1, ...porConcepto.map(c=>c.total));

  return (
    <div className="space-y-5 sm:space-y-6">
      <Titulo titulo="Reportes" sub="Resumen del mes, adeudos y becas.">
        <Sel value={mes} onChange={e=>setMes(e.target.value)} className="w-auto flex-none font-semibold">{MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</Sel>
        <Btn onClick={exportExcel} v="secondary"><Icon n="descargar" className="w-4 h-4"/>Exportar todo a Excel</Btn>
      </Titulo>

      <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
        <Cifra label="Dinero cobrado en el mes" valor={fmt(total)} nota="Todos los conceptos, por fecha de pago" icon="dinero" tono="green"/>
        <Cifra label="Mensualidades pagadas" valor={<>{pagados.size}<span className="text-slate-400 text-xl"> / {activos.length}</span></>} nota={`${pctMes}% de los alumnos activos`} icon="calendario" tono="brand"/>
        <Cifra label="Adeudo acumulado del ciclo" valor={fmt(totalAdeudo)} nota={`${adeudos.length} alumno${adeudos.length!==1?"s":""} con meses vencidos`} icon="alerta" tono="red"/>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 sm:gap-6">
        <Card className="overflow-hidden">
          <CabTarjeta titulo="Por nivel" sub={mesLabel(mes)} icon="grafica"/>
          <div className="p-5 space-y-4">
            {porNivel.map(({nivel,alumnos,pagados:pg,cobrado})=>(
              <div key={nivel}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge nivel={nivel}/>
                  <span className="text-sm font-bold text-slate-900 font-mono">{fmt(cobrado)}</span>
                </div>
                <Barra pct={alumnos?pg/alumnos*100:0} className="h-2" color={`bg-gradient-to-r ${NVL[nivel].bar}`}/>
                <p className="text-xs text-slate-500 mt-1.5">{pg} de {alumnos} mensualidades pagadas{total>0?` · ${Math.round(cobrado/total*100)}% del dinero del mes`:""}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CabTarjeta titulo="Por concepto" sub={mesLabel(mes)} icon="recibo"/>
          {porConcepto.length===0 ? <Vacio icon="recibo" titulo="Sin pagos en este mes"/>
            : <div className="p-5 space-y-3.5">{porConcepto.map(({concepto,count,total:t})=>(
                <div key={concepto}>
                  <div className="flex justify-between items-baseline gap-2">
                    <p className="text-sm font-semibold text-slate-800">{concepto} <span className="text-xs font-medium text-slate-500">· {count} pago{count!==1?"s":""}</span></p>
                    <p className="text-sm font-bold text-slate-900 font-mono">{fmt(t)}</p>
                  </div>
                  <Barra pct={t/maxConc*100} className="h-1.5 mt-1.5" color="bg-gradient-to-r from-brand-600 to-oro-400"/>
                </div>
              ))}</div>
          }
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CabTarjeta titulo={`Adeudos del ciclo ${cfg.ciclo}`} sub={`Mensualidades vencidas sin completar, descontando abonos (de ${MESES[(cfg.mesInicioCiclo||9)-1].toLowerCase()} a ${MESES[(cfg.mesFinCiclo||6)-1].toLowerCase()})`} icon="alerta">
          <Sel value={nvlAd} onChange={e=>setNA(e.target.value)} className="w-auto flex-none text-xs py-1.5"><option>Todos</option>{NIVELES.map(n=><option key={n}>{n}</option>)}</Sel>
        </CabTarjeta>
        {adeudos.length>0 && <div className="px-5 py-2.5 bg-red-50/60 border-b border-red-100 text-xs text-red-700 font-semibold">{adeudos.length} alumno{adeudos.length!==1?"s":""} · {fmt(totalAdeudo)} por cobrar (en amarillo, meses con abono)</div>}
        {adeudos.length===0 ? <Vacio icon="check" titulo="Nadie tiene mensualidades vencidas" texto="¡Excelente! Todos los alumnos están al corriente."/>
          : <div className="divide-y divide-slate-100">{adeudos.map(x=>{
            const wa = linkWhatsApp(x.a.tel, msgWA(x));
            return (
              <div key={x.a.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
                <Avatar nombre={x.a.nombre} nivel={x.a.nivel} className="w-10 h-10 text-xs hidden sm:flex"/>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{x.a.nombre} <span className="text-xs font-medium text-slate-500">{x.a.nivel} {x.a.grado}</span></p>
                  <div className="flex flex-wrap gap-1 mt-1">{x.det.map(d=><span key={d.m} title={d.parcial?`Abonó ${fmt(d.abonado)}, faltan ${fmt(d.falta)}`:""} className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ring-1 ring-inset ${d.parcial?"bg-amber-50 text-amber-700 ring-amber-200":"bg-red-50 text-red-600 ring-red-100"}`}>{mesCorto(d.m)}{d.parcial?` · faltan ${fmt(d.falta)}`:""}</span>)}</div>
                </div>
                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-3 flex-none">
                  <p className="text-sm font-bold text-red-600 font-mono">{fmt(x.monto)}</p>
                  {wa ? <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 rounded-lg shadow-sm"><Icon n="mensaje" className="w-3.5 h-3.5"/>WhatsApp</a> : <span className="text-[10px] text-slate-500" title="Agrega un teléfono de 10 dígitos al alumno">sin teléfono</span>}
                </div>
              </div>
            );
          })}</div>
        }
      </Card>

      <Card className="overflow-hidden">
        <CabTarjeta titulo="Alumnos con beca activa" sub={conBeca.length?`${conBeca.length} alumno${conBeca.length!==1?"s":""}`:undefined} icon="estrella"/>
        {conBeca.length===0
          ? <Vacio icon="estrella" titulo="Sin becas registradas"/>
          : <div className="divide-y divide-slate-100">{conBeca.map(a=>(
            <div key={a.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
              <Avatar nombre={a.nombre} nivel={a.nivel} className="w-10 h-10 text-xs hidden sm:flex"/>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{a.nombre}</p>
                <p className="text-xs text-slate-500">{a.beca.tipo} · {a.nivel} {a.grado}</p>
              </div>
              <div className="text-right">
                <Etiqueta c="green">{a.beca.porcentaje}% descuento</Etiqueta>
                <p className="text-xs text-slate-500 mt-1">Ahorra <span className="font-mono">{fmt(calcPago(a,false,cfg,{tarifa:"normal"}).desc)}</span> al mes</p>
              </div>
            </div>
          ))}</div>
        }
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  MAESTROS: sueldos y ganancia (solo Director)
//  Los datos viven en escuela/mts = {data:{maestros:[], pagos:[]}};
//  las reglas de seguridad sólo permiten leerlo y escribirlo al Director.
// ══════════════════════════════════════════════════════════════
const normMts = v => ({maestros:Array.isArray(v?.maestros)?v.maestros:[], pagos:Array.isArray(v?.pagos)?v.pagos:[]});

function Maestros({pgs,cfg,can,notify,ops,reintento}) {
  const [mts,   setMts]   = useState(null);     // null = cargando
  const [err,   setErr]   = useState(null);
  const [mes,   setMes]   = useState(mesActual());
  const [formM, setFormM] = useState(null);     // maestro en edición (o nuevo)
  const [formP, setFormP] = useState(null);     // pago de sueldo nuevo
  const [borrar,setBorrar]= useState(null);
  const [verInac,setVI]   = useState(false);
  const [busy,  setBusy]  = useState(false);

  useEffect(() => escuchar("mts", v => { setErr(null); setMts(normMts(v)); }, e => setErr(e)), [reintento]);

  if (!can("config")) return <Card><Vacio icon="candado" titulo="Solo el Director puede ver este apartado"/></Card>;

  const guardar = (fn, ok) => ops.intentar(() => modificar("mts", actual => ({data: fn(normMts(actual))})), ok);

  if (err) return (
    <div className="space-y-5">
      <Titulo titulo="Maestros" sub="Sueldos del personal docente y ganancia de la escuela."/>
      <Card className="p-6">
        <Aviso c="amber" icon="candado"><strong>Falta un paso para usar este apartado.</strong> Por seguridad, los sueldos sólo los puede ver el Director, y eso necesita las reglas nuevas en Firebase. Copia las reglas, abre <a className="underline font-semibold" href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Firebase → Firestore → Reglas</a>, borra todo, pega y pulsa «Publicar». Luego recarga esta página.</Aviso>
        <div className="flex gap-2 mt-4">
          <Btn v="secondary" onClick={async()=>{ try { await navigator.clipboard.writeText(REGLAS_DEFINITIVAS); notify("Reglas copiadas ✓ Ahora pégalas en Firebase"); } catch { notify("No se pudo copiar. Ve a Configuración → Seguridad.","err"); } }}><Icon n="copiar" className="w-4 h-4"/>Copiar reglas</Btn>
          <Btn onClick={()=>location.reload()}><Icon n="refrescar" className="w-4 h-4"/>Recargar</Btn>
        </div>
        <p className="text-[11px] text-slate-500 mt-3 break-words">Detalle: {mensajeError(err)}</p>
      </Card>
    </div>
  );
  if (!mts) return <Card><Vacio icon="reloj" titulo="Cargando maestros..."/></Card>;

  const activos   = mts.maestros.filter(m=>m.activo!==false);
  const lista     = mts.maestros.filter(m=>verInac||m.activo!==false).sort((a,b)=>(b.activo!==false)-(a.activo!==false)||a.nombre.localeCompare(b.nombre,"es"));
  const mMap      = Object.fromEntries(mts.maestros.map(m=>[m.id,m]));
  const pagosMes  = mts.pagos.filter(p=>p.mes===mes);
  const pagadoA   = id => pagosMes.filter(p=>p.maestroId===id).reduce((s,p)=>s+(Number(p.monto)||0),0);
  const nomina    = activos.reduce((s,m)=>s+(Number(m.sueldo)||0),0);
  const pagadoMes = pagosMes.reduce((s,p)=>s+(Number(p.monto)||0),0);
  const vig       = vigentes(pgs);
  const ingresoDe = m => vig.filter(p=>mesDeFecha(p.fecha)===m).reduce((s,p)=>s+(Number(p.monto)||0),0);
  const sueldosDe = m => mts.pagos.filter(p=>mesDeFecha(p.fecha)===m).reduce((s,p)=>s+(Number(p.monto)||0),0);
  const ingMes    = ingresoDe(mes), sueMes = sueldosDe(mes), ganMes = ingMes - sueMes;

  // Meses del ciclo (y el actual, si quedara fuera) para la tabla de ganancia
  const meses = [...new Set([...mesesDelCiclo(cfg), mesActual()])].sort().filter(m=>m<=mesActual());
  const filas = meses.map(m=>{ const i=ingresoDe(m), s=sueldosDe(m); return {m, i, s, g:i-s}; });
  const tot   = filas.reduce((a,f)=>({i:a.i+f.i, s:a.s+f.s, g:a.g+f.g}),{i:0,s:0,g:0});
  const maxBar= Math.max(1, ...filas.map(f=>Math.max(f.i,f.s)));
  const pct   = (g,i) => i>0 ? Math.round(g/i*100) : null;

  const guardarMaestro = async () => {
    const nombre = (formM.nombre||"").trim().replace(/\s+/g," ");
    if (!nombre) { notify("Escribe el nombre del maestro","err"); return; }
    if (!(Number(formM.sueldo)>0)) { notify("Escribe el sueldo mensual","err"); return; }
    const datos = {nombre, materia:(formM.materia||"").trim(), nivel:formM.nivel||"", tel:(formM.tel||"").trim(), sueldo:Number(formM.sueldo), activo:formM.activo!==false};
    setBusy(true);
    const ok = await guardar(d => formM.id
      ? {...d, maestros:d.maestros.map(m=>m.id===formM.id?{...m,...datos}:m)}
      : {...d, maestros:[...d.maestros, {...datos, id:uid(), alta:hoyLocal()}]}, formM.id?"Maestro actualizado ✓":"Maestro agregado ✓");
    setBusy(false);
    if (ok) setFormM(null);
  };

  const guardarPago = async () => {
    const m = Math.round((+formP.monto||0)*100)/100;
    if (!formP.maestroId) { notify("Elige al maestro","err"); return; }
    if (!(m>0)) { notify("Escribe el monto pagado","err"); return; }
    if (!formP.fecha) { notify("Indica la fecha del pago","err"); return; }
    setBusy(true);
    const ok = await guardar(d => ({...d, pagos:[{id:uid(), maestroId:formP.maestroId, mes:formP.mes, monto:m, fecha:formP.fecha, metodo:formP.metodo, notas:(formP.notas||"").trim(), registrado:new Date().toISOString()}, ...d.pagos]}), "Pago de sueldo registrado ✓");
    setBusy(false);
    if (ok) setFormP(null);
  };

  const nuevoPago = (mt) => setFormP({maestroId:mt?.id||"", mes, monto:mt? Math.max(0,(Number(mt.sueldo)||0)-pagadoA(mt.id)) || mt.sueldo : "", fecha:hoyLocal(), metodo:"Transferencia", notas:""});

  const exportar = () => descargarExcel([
    ["Ganancia por mes", filas.map(f=>({Mes:mesLabel(f.m), "Cobrado a alumnos":f.i, "Sueldos pagados":f.s, Ganancia:f.g, "Margen %":pct(f.g,f.i)??""})).concat([{Mes:"TOTAL", "Cobrado a alumnos":tot.i, "Sueldos pagados":tot.s, Ganancia:tot.g, "Margen %":pct(tot.g,tot.i)??""}])],
    ["Pagos de sueldo", [...mts.pagos].sort((a,b)=>(a.fecha||"").localeCompare(b.fecha||"")).map(p=>({Fecha:fmtD(p.fecha), Maestro:mMap[p.maestroId]?.nombre||"(eliminado)", "Mes de sueldo":mesLabel(p.mes), Monto:p.monto, "Forma de pago":p.metodo, Notas:p.notas||""}))],
    ["Maestros", mts.maestros.map(m=>({Nombre:m.nombre, Materia:m.materia||"", Nivel:m.nivel||"", Teléfono:m.tel||"", "Sueldo mensual":m.sueldo, Estado:m.activo!==false?"Activo":"Baja"}))],
  ], `Maestros_y_ganancia_${hoyLocal()}.xlsx`);

  return (
    <div className="space-y-5 sm:space-y-6">
      {formM && (
        <Modal title={formM.id?"Editar maestro":"Nuevo maestro"} icon={formM.id?"lapiz":"birrete"} onClose={()=>setFormM(null)} size="max-w-md">
          <div className="space-y-3">
            <div><Lbl>Nombre completo *</Lbl><Inp value={formM.nombre||""} onChange={e=>setFormM(f=>({...f,nombre:e.target.value}))} placeholder="Nombre y apellidos"/></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Materia o grupo</Lbl><Inp value={formM.materia||""} onChange={e=>setFormM(f=>({...f,materia:e.target.value}))} placeholder="Ej. Inglés, 3° A"/></div>
              <div><Lbl>Nivel</Lbl><Sel value={formM.nivel||""} onChange={e=>setFormM(f=>({...f,nivel:e.target.value}))}><option value="">Varios / General</option>{NIVELES.map(n=><option key={n}>{n}</option>)}</Sel></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Sueldo mensual ($) *</Lbl><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-bold">$</span><Inp type="number" inputMode="decimal" min="0" value={formM.sueldo??""} onChange={e=>setFormM(f=>({...f,sueldo:e.target.value}))} className="pl-7 font-mono"/></div></div>
              <div><Lbl>Teléfono</Lbl><Inp type="tel" inputMode="tel" value={formM.tel||""} onChange={e=>setFormM(f=>({...f,tel:e.target.value}))} placeholder="10 dígitos"/></div>
            </div>
            {formM.id && <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"><input type="checkbox" checked={formM.activo!==false} onChange={e=>setFormM(f=>({...f,activo:e.target.checked}))} className="accent-brand-700 w-4 h-4"/>Maestro activo (si se desmarca, deja de contar en la nómina; su historial se conserva)</label>}
          </div>
          <div className="flex gap-3 mt-5"><Btn v="secondary" onClick={()=>setFormM(null)} className="flex-1">Cancelar</Btn><Btn onClick={guardarMaestro} disabled={busy} className="flex-1">{busy?"Guardando...":formM.id?"Guardar cambios":"Agregar"}</Btn></div>
        </Modal>
      )}
      {formP && (
        <Modal title="Registrar pago de sueldo" icon="dinero" onClose={()=>setFormP(null)} size="max-w-md">
          <div className="space-y-3">
            <div><Lbl>Maestro *</Lbl><Sel value={formP.maestroId} onChange={e=>{ const mt=mMap[e.target.value]; setFormP(f=>({...f,maestroId:e.target.value, monto:mt?(Math.max(0,(Number(mt.sueldo)||0)-pagadoA(mt.id))||mt.sueldo):f.monto})); }}><option value="">Elige al maestro...</option>{activos.map(m=><option key={m.id} value={m.id}>{m.nombre}</option>)}</Sel></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Sueldo del mes</Lbl><Sel value={formP.mes} onChange={e=>setFormP(f=>({...f,mes:e.target.value}))}>{MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</Sel></div>
              <div><Lbl>Fecha de pago</Lbl><Inp type="date" value={formP.fecha} max={hoyLocal()} onChange={e=>setFormP(f=>({...f,fecha:e.target.value}))}/></div>
            </div>
            <div><Lbl>Monto pagado *</Lbl><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">$</span><Inp type="number" inputMode="decimal" min="0" value={formP.monto} onChange={e=>setFormP(f=>({...f,monto:e.target.value}))} className="pl-8 font-mono font-bold text-lg"/></div>
              {formP.maestroId && <p className="text-[11px] text-slate-500 mt-1">Sueldo mensual: {fmt(mMap[formP.maestroId]?.sueldo)}. Puedes registrar pagos parciales (quincenas, adelantos).</p>}
            </div>
            <div><Lbl>Forma de pago</Lbl><div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{METODOS.map(m=><Chip key={m} active={formP.metodo===m} onClick={()=>setFormP(f=>({...f,metodo:m}))} className="py-2 rounded-xl">{m}</Chip>)}</div></div>
            <div><Lbl>Notas (opcional)</Lbl><Inp value={formP.notas} onChange={e=>setFormP(f=>({...f,notas:e.target.value}))} placeholder="Ej. primera quincena"/></div>
          </div>
          <div className="flex gap-3 mt-5"><Btn v="secondary" onClick={()=>setFormP(null)} className="flex-1">Cancelar</Btn><Btn onClick={guardarPago} disabled={busy} className="flex-1"><Icon n="check" className="w-4 h-4" sw={2.5}/>{busy?"Guardando...":"Registrar pago"}</Btn></div>
        </Modal>
      )}
      {borrar && (
        <Modal title="¿Eliminar este pago de sueldo?" icon="basura" onClose={()=>setBorrar(null)}>
          <p className="text-sm text-slate-600 mb-5">{mMap[borrar.maestroId]?.nombre||"Maestro"} · {fmt(borrar.monto)} · {fmtD(borrar.fecha)}. Se quitará del registro y de la tabla de ganancia.</p>
          <div className="flex gap-3"><Btn v="secondary" onClick={()=>setBorrar(null)} className="flex-1">Volver</Btn><Btn v="danger" onClick={async()=>{ const ok=await guardar(d=>({...d,pagos:d.pagos.filter(p=>p.id!==borrar.id)}),"Pago eliminado"); if(ok) setBorrar(null); }} className="flex-1">Eliminar</Btn></div>
        </Modal>
      )}

      <Titulo titulo="Maestros" sub="Sueldos del personal docente y ganancia de la escuela. Sólo lo ve Dirección.">
        <Sel value={mes} onChange={e=>setMes(e.target.value)} className="w-auto flex-none font-semibold">{MONTH_OPTS.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}</Sel>
        <Btn v="secondary" onClick={exportar}><Icon n="descargar" className="w-4 h-4"/>Excel</Btn>
      </Titulo>

      {/* Resumen del mes */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-black via-neutral-950 to-neutral-900 text-white p-5 sm:p-7 shadow-flota ring-1 ring-white/5">
        <div className="absolute inset-0 patron opacity-50"/>
        <div className="absolute -left-24 -bottom-32 w-80 h-80 rounded-full bg-brand-600/25 blur-3xl"/>
        <div className="relative">
          <p className="text-[10px] uppercase tracking-[.2em] text-oro-300 font-bold">Ganancia de {mesLabel(mes)}</p>
          <p className={`text-4xl sm:text-5xl font-extrabold font-mono mt-2 tracking-tight ${ganMes<0?"text-red-400":"text-white"}`}>{ganMes<0?"−":""}{fmt(Math.abs(ganMes))}</p>
          <p className="text-xs text-neutral-400 mt-1">Cobrado a alumnos menos sueldos pagados en el mes (por fecha de pago){pct(ganMes,ingMes)!=null?` · margen ${pct(ganMes,ingMes)}%`:""}</p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 mt-5">
            <div className="rounded-2xl bg-white/[.07] ring-1 ring-inset ring-white/10 p-3 sm:p-4"><p className="text-[11px] text-neutral-400 font-semibold">Cobrado</p><p className="text-base sm:text-2xl font-extrabold font-mono mt-1 text-emerald-300">{fmt(ingMes)}</p></div>
            <div className="rounded-2xl bg-white/[.07] ring-1 ring-inset ring-white/10 p-3 sm:p-4"><p className="text-[11px] text-neutral-400 font-semibold">Sueldos pagados</p><p className="text-base sm:text-2xl font-extrabold font-mono mt-1 text-red-300">{fmt(sueMes)}</p></div>
            <div className="rounded-2xl bg-white/[.07] ring-1 ring-inset ring-white/10 p-3 sm:p-4"><p className="text-[11px] text-neutral-400 font-semibold">Nómina mensual</p><p className="text-base sm:text-2xl font-extrabold font-mono mt-1 text-oro-300">{fmt(nomina)}</p></div>
          </div>
        </div>
      </div>

      {/* Maestros y su estado del mes */}
      <Card className="overflow-hidden">
        <CabTarjeta titulo={`Sueldos de ${mesLabel(mes)}`} sub={activos.length?`${fmt(pagadoMes)} pagados de ${fmt(nomina)} · ${activos.filter(m=>pagadoA(m.id)<(Number(m.sueldo)||0)).length} por pagar`:"Agrega a tus maestros para llevar sus sueldos"} icon="birrete">
          <div className="flex gap-2">
            {activos.length>0 && <Btn onClick={()=>nuevoPago()} className="text-xs py-2"><Icon n="dinero" className="w-3.5 h-3.5"/>Registrar pago</Btn>}
            <Btn v="secondary" onClick={()=>setFormM({sueldo:"",activo:true})} className="text-xs py-2"><Icon n="mas" className="w-3.5 h-3.5" sw={2.5}/>Maestro</Btn>
          </div>
        </CabTarjeta>
        {mts.maestros.length===0
          ? <Vacio icon="birrete" titulo="Todavía no hay maestros" texto="Agrega a cada maestro con su sueldo mensual. Después registra cada pago y aquí verás quién falta y cuánto le queda a la escuela.">
              <Btn onClick={()=>setFormM({sueldo:"",activo:true})} className="mt-4"><Icon n="mas" className="w-4 h-4" sw={2.5}/>Agregar maestro</Btn>
            </Vacio>
          : <>
              <div className="divide-y divide-slate-100">
                {lista.map(m=>{
                  const pag = pagadoA(m.id), sueldo = Number(m.sueldo)||0, falta = Math.max(0, sueldo-pag);
                  const estado = m.activo===false ? "baja" : pag>=sueldo ? "pagado" : pag>0 ? "parcial" : "pendiente";
                  return (
                    <div key={m.id} className={`flex flex-wrap sm:flex-nowrap items-center gap-x-3 sm:gap-x-4 gap-y-1 px-4 sm:px-5 py-3.5 ${m.activo===false?"opacity-50":""}`}>
                      <div className="w-10 h-10 rounded-full bg-neutral-900 text-oro-300 flex items-center justify-center text-xs font-bold flex-none">{iniciales(m.nombre)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-slate-900">{m.nombre}</p>
                          {estado==="pagado"&&<Etiqueta c="green">Pagado</Etiqueta>}
                          {estado==="parcial"&&<Etiqueta c="amber">Parcial · faltan {fmt(falta)}</Etiqueta>}
                          {estado==="pendiente"&&<Etiqueta c="red">Pendiente</Etiqueta>}
                          {estado==="baja"&&<Etiqueta>Baja</Etiqueta>}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">{[m.materia, m.nivel].filter(Boolean).join(" · ")||"Sin materia asignada"} · Sueldo <span className="font-mono font-semibold text-slate-600">{fmt(sueldo)}</span></p>
                        {m.activo!==false && <Barra pct={sueldo?pag/sueldo*100:0} className="h-1.5 mt-2 max-w-xs" color={pag>=sueldo?"bg-emerald-500":"bg-gradient-to-r from-oro-400 to-oro-500"}/>}
                      </div>
                      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1 pl-[52px] sm:pl-0">
                        <p className="text-sm font-bold font-mono text-slate-900 sm:mr-2">{fmt(pag)}</p>
                        <div className="flex items-center">
                          {m.activo!==false && falta>0 && <Accion icon="dinero" onClick={()=>nuevoPago(m)}>Pagar</Accion>}
                          <Accion icon="lapiz" c="slate" onClick={()=>setFormM({...m})}>Editar</Accion>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {mts.maestros.some(m=>m.activo===false) && <label className="flex items-center gap-1.5 text-xs text-slate-500 px-5 py-3 border-t border-slate-100 cursor-pointer"><input type="checkbox" checked={verInac} onChange={e=>setVI(e.target.checked)} className="accent-brand-700"/>Mostrar maestros dados de baja</label>}
            </>}
      </Card>

      {/* Tabla de ganancia */}
      <Card className="overflow-hidden">
        <CabTarjeta titulo={`Ganancia del ciclo ${cfg.ciclo}`} sub="Cobrado a alumnos − sueldos pagados, según la fecha de cada pago" icon="grafica"/>
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm whitespace-nowrap">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="text-left font-semibold pl-4 sm:pl-5 pr-2 py-3">Mes</th>
                <th className="text-right font-semibold px-2 sm:px-3 py-3">Cobrado</th>
                <th className="text-right font-semibold px-2 sm:px-3 py-3">Sueldos</th>
                <th className="text-right font-semibold pl-2 pr-4 sm:px-3 py-3">Ganancia</th>
                <th className="hidden md:table-cell text-left font-semibold px-5 py-3 w-[30%]">Comparación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filas.map(f=>(
                <tr key={f.m} className={f.m===mes?"bg-brand-50/40":""}>
                  <td className="pl-4 sm:pl-5 pr-2 py-3 font-semibold text-slate-800"><span className="sm:hidden">{mesCorto(f.m)}</span><span className="hidden sm:inline">{mesLabel(f.m)}</span></td>
                  <td className="px-2 sm:px-3 py-3 text-right font-mono text-emerald-700">{fmt(f.i)}</td>
                  <td className={`px-2 sm:px-3 py-3 text-right font-mono ${f.s?"text-red-600":"text-slate-400"}`}>{f.s?`−${fmt(f.s)}`:fmt(0)}</td>
                  <td className={`pl-2 pr-4 sm:px-3 py-3 text-right font-mono font-bold ${f.g<0?"text-red-600":"text-slate-900"}`}>{f.g<0?"−":""}{fmt(Math.abs(f.g))}{pct(f.g,f.i)!=null&&<span className="block text-[10px] font-semibold text-slate-500">{pct(f.g,f.i)}%</span>}</td>
                  <td className="hidden md:table-cell px-5 py-3">
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-emerald-500/80" style={{width:`${f.i/maxBar*100}%`}}/>
                      <div className="h-1.5 rounded-full bg-red-500/70" style={{width:`${f.s/maxBar*100}%`}}/>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-neutral-950 text-white">
                <td className="pl-4 sm:pl-5 pr-2 py-3.5 font-bold">Total</td>
                <td className="px-2 sm:px-3 py-3.5 text-right font-mono text-emerald-300">{fmt(tot.i)}</td>
                <td className="px-2 sm:px-3 py-3.5 text-right font-mono text-red-300">{tot.s?`−${fmt(tot.s)}`:fmt(0)}</td>
                <td className={`pl-2 pr-4 sm:px-3 py-3.5 text-right font-mono font-extrabold ${tot.g<0?"text-red-300":"text-oro-300"}`}>{tot.g<0?"−":""}{fmt(Math.abs(tot.g))}</td>
                <td className="hidden md:table-cell px-5 py-3.5 text-xs text-neutral-400">{pct(tot.g,tot.i)!=null?`Margen ${pct(tot.g,tot.i)}%`:""}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 px-5 py-3 border-t border-slate-100">No incluye otros gastos (renta, luz, material). «Cobrado» suma todos los conceptos vigentes; los pagos cancelados no cuentan.</p>
      </Card>

      {/* Pagos de sueldo del mes */}
      <Card className="overflow-hidden">
        <CabTarjeta titulo={`Pagos de sueldo registrados · ${mesLabel(mes)}`} sub={pagosMes.length?`${pagosMes.length} pago${pagosMes.length!==1?"s":""}`:undefined} icon="recibo"/>
        {pagosMes.length===0
          ? <Vacio icon="recibo" titulo="Sin pagos de sueldo en este mes"/>
          : <div className="divide-y divide-slate-100">{[...pagosMes].sort((a,b)=>(b.fecha||"").localeCompare(a.fecha||"")).map(p=>(
              <div key={p.id} className="flex items-center gap-3 px-4 sm:px-5 py-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-500 flex items-center justify-center flex-none"><Icon n="dinero" className="w-4 h-4"/></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{mMap[p.maestroId]?.nombre||"Maestro eliminado"}</p>
                  <p className="text-xs text-slate-500">{fmtD(p.fecha)} · {p.metodo}{mesDeFecha(p.fecha)!==p.mes?` · pagado en ${mesLabel(mesDeFecha(p.fecha))}`:""}{p.notas?` · ${p.notas}`:""}</p>
                </div>
                <p className="text-sm font-bold font-mono text-slate-900">{fmt(p.monto)}</p>
                <Accion c="slate" icon="basura" title="Eliminar pago" onClick={()=>setBorrar(p)}/>
              </div>
            ))}</div>}
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  CONFIGURACIÓN (solo Director)
// ══════════════════════════════════════════════════════════════
// El texto sale del archivo firestore.rules (una sola fuente).
const REGLAS_DEFINITIVAS = reglasFirestore;

const Paso = ({ok, n, children}) => <li className="flex gap-3 text-sm"><span className={`flex-none w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${ok?"bg-emerald-500 text-white":"bg-slate-100 text-slate-500 ring-1 ring-inset ring-slate-200"}`}>{ok?<Icon n="check" className="w-3.5 h-3.5" sw={3}/>:n}</span><span className={`pt-0.5 ${ok?"text-slate-500":"text-slate-700"}`}>{children}</span></li>;

function Configuracion({cfg,users,als,pgs,ops,notify,can,user,sesion}) {
  const [editCfg,setEditCfg] = useState({...cfg});
  const [savingCfg,setSavingCfg] = useState(false);
  const [nuevoUser,setNU] = useState({nombre:"",usuario:"",password:"",rol:"caja"});
  const [addingU,setAddingU] = useState(false);
  const [busyU,setBusyU] = useState(false);
  const [abiertas,setAbiertas] = useState(null);   // null = sin revisar
  const [revisando,setRev] = useState(false);

  if (!can("config")) return <Card><Vacio icon="candado" titulo="Solo el Director puede acceder a esta sección"/></Card>;

  const segura = sesion.estado==="segura";
  const activos = users.filter(u=>u.activo);
  const pendientes = activos.filter(u=>!u.uid);
  const conPassword = users.filter(u=>u.password);
  const pareceDemo = activos.filter(u=>DEMO_USUARIOS.includes(u.usuario) && ["Director General","Administración","Caja","Solo Consulta"].includes(u.nombre));
  const directoresSeguros = activos.filter(u=>u.rol==="director"&&u.uid).length;
  const pesoPgs = new Blob([JSON.stringify(pgs)]).size;
  const pctPeso = Math.round(pesoPgs/1048576*100);

  const guardarCfg = async () => {
    if (!editCfg.nombreEscuela.trim()) { notify("Ingresa el nombre de la escuela","err"); return; }
    if (!/^\d{4}-\d{4}$/.test((editCfg.ciclo||"").trim())) { notify("El ciclo debe escribirse así: 2025-2026","err"); return; }
    const d = Number(editCfg.diaLimite), r = Number(editCfg.porcentajeRecargo);
    if (!(d>=1&&d<=28)) { notify("El día límite debe estar entre 1 y 28","err"); return; }
    if (!(r>=0&&r<=100)) { notify("El recargo debe estar entre 0 y 100%","err"); return; }
    const pp = Number(editCfg.precioPronto), pn = Number(editCfg.precioNormal), dp = Number(editCfg.diaProntoPago);
    if (editCfg.tarifaPorFecha && !(pp>0 && pn>0)) { notify("Escribe los dos precios de la mensualidad","err"); return; }
    if (editCfg.tarifaPorFecha && !(dp>=1&&dp<=28)) { notify("El día de pronto pago debe estar entre 1 y 28","err"); return; }
    setSavingCfg(true);
    await ops.guardarCfg({...editCfg, nombreEscuela:editCfg.nombreEscuela.trim(), ciclo:editCfg.ciclo.trim(), diaLimite:d, porcentajeRecargo:r, tarifaPorFecha:!!editCfg.tarifaPorFecha, precioPronto:pp||0, precioNormal:pn||0, diaProntoPago:dp||5});
    setSavingCfg(false);
  };

  const toggleUser = async u => {
    if (u.id===user.id && u.activo) { notify("No puedes desactivar tu propia cuenta","err"); return; }
    if (u.activo && u.rol==="director" && activos.filter(x=>x.rol==="director").length<=1) { notify("Debe quedar al menos un Director activo","err"); return; }
    await ops.intentar(() => modificarUsuarios(l => ({data:l.map(x=>x.id===u.id?{...x,activo:!x.activo}:x)})), u.activo?"Usuario desactivado":"Usuario activado");
  };

  const borrarUser = async u => {
    if (!window.confirm(`¿Eliminar la cuenta «${u.usuario}»? Ya no podrá entrar al sistema.`)) return;
    await ops.intentar(() => modificarUsuarios(l => ({data:l.filter(x=>x.id!==u.id)})), "Usuario eliminado");
  };

  const addUser = async () => {
    const usuario = limpiarUsuario(nuevoUser.usuario);
    if (!nuevoUser.nombre.trim()||!usuario||!nuevoUser.password) { notify("Completa todos los campos","err"); return; }
    if (!usuarioValido(usuario)) { notify("El usuario debe tener de 3 a 30 letras o números, sin espacios ni acentos","err"); return; }
    if (nuevoUser.password.length<6) { notify("La contraseña debe tener al menos 6 caracteres","err"); return; }
    if (users.find(u=>limpiarUsuario(u.usuario)===usuario)) { notify("Ese usuario ya existe","err"); return; }
    setBusyU(true);
    const base = {id:uid(), nombre:nuevoUser.nombre.trim(), usuario, rol:nuevoUser.rol, activo:true};
    let ok;
    if (segura) {
      ok = await ops.intentar(async () => {
        const nuevoUid = await crearCuentaDeOtro(usuario, nuevoUser.password);
        await modificarUsuarios(l => ({data:[...l, {...base, uid:nuevoUid}]}));
      }, "Usuario creado ✓");
    } else {
      ok = await ops.intentar(() => modificarUsuarios(l => ({data:[...l, {...base, password:nuevoUser.password}]})), "Usuario creado ✓ (se volverá seguro en su primer inicio de sesión)");
    }
    setBusyU(false);
    if (ok) { setNU({nombre:"",usuario:"",password:"",rol:"caja"}); setAddingU(false); }
  };

  const revisarReglas = async () => {
    setRev(true);
    try { setAbiertas(await reglasAbiertas()); } catch (e) { notify(mensajeError(e),"err"); }
    setRev(false);
  };

  const copiarReglas = async () => {
    try { await navigator.clipboard.writeText(REGLAS_DEFINITIVAS); notify("Reglas copiadas ✓ Ahora pégalas en Firebase"); }
    catch { notify("No se pudo copiar. Selecciona el texto y cópialo a mano.","err"); }
  };

  const respaldo = async () => {
    let mts = null; try { mts = await leer("mts"); } catch { /* sin reglas nuevas todavía */ }
    const contenido = {fecha:new Date().toISOString(), escuela:cfg.nombreEscuela, cfg, als, pgs, mts, users:users.map(u=>{const c={...u}; delete c.password; return c;})};
    const blob = new Blob([JSON.stringify(contenido,null,2)], {type:"application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `respaldo_pagos_${hoyLocal()}.json`; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
  };

  const listoParaReglas = segura && directoresSeguros>0 && pendientes.length===0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <Titulo titulo="Configuración" sub="Seguridad, datos de la escuela, usuarios y respaldos."/>
      <Card className="overflow-hidden">
        <CabTarjeta titulo="Seguridad" sub="Sigue estos pasos en orden. Cuando todos estén en verde, el sistema estará protegido." icon="escudo"/>
        <div className="p-5">
        <ol className="space-y-4">
          <Paso n={1} ok={segura}>
            Activar el inicio de sesión seguro en Firebase.
            {!segura && <span className="block text-xs text-slate-500 mt-1">Abre <a className="text-brand-600 underline" href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Firebase → Authentication</a>, pulsa «Comenzar», elige «Correo electrónico/contraseña», actívalo y guarda. Luego sal del sistema y vuelve a entrar.</span>}
          </Paso>
          <Paso n={2} ok={segura && pendientes.length===0}>
            Que cada cuenta activa entre una vez al sistema (así se vuelve segura).
            {pendientes.length>0 && <span className="block text-xs text-amber-600 mt-1">Faltan: {pendientes.map(u=>u.usuario).join(", ")}. Si alguna no se usa, desactívala abajo.</span>}
          </Paso>
          <Paso n={3} ok={pareceDemo.length===0}>
            Crear cuentas con los nombres reales del personal y desactivar las de demostración.
            {pareceDemo.length>0 && <span className="block text-xs text-amber-600 mt-1">Parecen de demostración: {pareceDemo.map(u=>u.usuario).join(", ")}. Crea primero tu propia cuenta de Director antes de desactivar «director».</span>}
          </Paso>
          <Paso n={4} ok={abiertas===false}>
            Poner las reglas de seguridad definitivas en Firebase.
            <span className="block text-xs text-slate-500 mt-1">
              {abiertas===true && <strong className="text-red-500">Ahora mismo cualquier persona con el enlace podría ver y borrar los datos. </strong>}
              {listoParaReglas
                ? <>Copia las reglas, abre <a className="text-brand-600 underline" href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Firebase → Firestore → Reglas</a>, borra todo lo que haya, pega y pulsa «Publicar».</>
                : <>Primero completa los pasos anteriores; si pones las reglas antes, las cuentas que falten no podrán entrar.</>}
            </span>
            <span className="flex gap-2 mt-2 flex-wrap">
              <Btn v="secondary" onClick={copiarReglas} disabled={!listoParaReglas} className="text-xs py-1.5"><Icon n="copiar" className="w-3.5 h-3.5"/>Copiar reglas</Btn>
              <Btn v="secondary" onClick={revisarReglas} disabled={revisando} className="text-xs py-1.5">{revisando?"Revisando...":"Comprobar"}</Btn>
            </span>
          </Paso>
        </ol>
        {conPassword.length>0 && segura && pendientes.length===0 && <p className="text-xs text-amber-600 mt-3">Hay {conPassword.length} cuenta(s) inactiva(s) con contraseña guardada a la vista. Elimínalas abajo si ya no se usan.</p>}
        {listoParaReglas && <details className="mt-3"><summary className="text-xs text-slate-500 cursor-pointer font-semibold">Ver el texto de las reglas</summary><pre className="text-[10px] bg-slate-900 text-slate-100 p-3 rounded-xl mt-2 overflow-x-auto select-all">{REGLAS_DEFINITIVAS}</pre></details>}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CabTarjeta titulo="Datos de la escuela" sub="Nombre, ciclo escolar y precio de la mensualidad" icon="ajustes"/>
        <div className="p-5">
        <div className="space-y-4">
          <div><Lbl>Nombre de la institución</Lbl><Inp value={editCfg.nombreEscuela} onChange={e=>setEditCfg(f=>({...f,nombreEscuela:e.target.value}))}/></div>
          <div className="grid grid-cols-3 gap-3">
            <div><Lbl>Ciclo escolar</Lbl><Inp value={editCfg.ciclo} onChange={e=>setEditCfg(f=>({...f,ciclo:e.target.value}))} placeholder="2025-2026"/></div>
            <div><Lbl>Primer mes</Lbl><Sel value={editCfg.mesInicioCiclo||9} onChange={e=>setEditCfg(f=>({...f,mesInicioCiclo:+e.target.value}))}>{MESES.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</Sel></div>
            <div><Lbl>Último mes</Lbl><Sel value={editCfg.mesFinCiclo||6} onChange={e=>setEditCfg(f=>({...f,mesFinCiclo:+e.target.value}))}>{MESES.map((m,i)=><option key={m} value={i+1}>{m}</option>)}</Sel></div>
          </div>
          <p className="text-[11px] text-slate-500 -mt-2">Los meses del ciclo se usan para calcular los adeudos.</p>
          <div className="border-t border-slate-100 pt-4">
            <Lbl>Precio de la mensualidad</Lbl>
            <label className="flex items-center gap-2 mb-3 cursor-pointer">
              <input type="checkbox" checked={!!editCfg.tarifaPorFecha} onChange={e=>setEditCfg(f=>({...f,tarifaPorFecha:e.target.checked}))} className="rounded accent-brand-700 w-4 h-4"/>
              <span className="text-sm text-slate-700 font-medium">Usar tarifa por fecha (pronto pago y precio normal)</span>
            </label>
            {editCfg.tarifaPorFecha ? (
              <div className="grid grid-cols-3 gap-3">
                <div><Lbl>Pronto pago ($)</Lbl><Inp type="number" min="0" inputMode="decimal" value={editCfg.precioPronto} onChange={e=>setEditCfg(f=>({...f,precioPronto:e.target.value}))} className="font-mono"/></div>
                <div><Lbl>Hasta el día</Lbl><Inp type="number" min="1" max="28" value={editCfg.diaProntoPago} onChange={e=>setEditCfg(f=>({...f,diaProntoPago:e.target.value}))}/></div>
                <div><Lbl>Después ($)</Lbl><Inp type="number" min="0" inputMode="decimal" value={editCfg.precioNormal} onChange={e=>setEditCfg(f=>({...f,precioNormal:e.target.value}))} className="font-mono"/></div>
                <p className="col-span-3 text-[11px] text-slate-500 -mt-1">Es igual para todos los alumnos; la beca se descuenta de este precio. Al cobrar siempre se puede elegir el otro precio o escribir un monto libre. Mientras esté activa, no se usa el recargo de abajo.</p>
              </div>
            ) : <p className="text-[11px] text-slate-500">Desactivada: se cobra la mensualidad registrada en cada alumno.</p>}
          </div>
          <div className={`border-t border-slate-100 pt-4 ${editCfg.tarifaPorFecha?"opacity-50":""}`}>
            <Lbl>Recargo por pago tardío</Lbl>
            <label className="flex items-center gap-2 mb-3 cursor-pointer">
              <input type="checkbox" checked={editCfg.cobrarRecargo} onChange={e=>setEditCfg(f=>({...f,cobrarRecargo:e.target.checked}))} className="rounded accent-brand-700 w-4 h-4"/>
              <span className="text-sm text-slate-700 font-medium">Habilitar recargo por pago tardío</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Día límite de pago (del mes)</Lbl><Inp type="number" min="1" max="28" value={editCfg.diaLimite} onChange={e=>setEditCfg(f=>({...f,diaLimite:e.target.value}))}/></div>
              {editCfg.cobrarRecargo&&<div><Lbl>Porcentaje de recargo (%)</Lbl><div className="relative"><Inp type="number" min="0" max="100" value={editCfg.porcentajeRecargo} onChange={e=>setEditCfg(f=>({...f,porcentajeRecargo:e.target.value}))} className="pr-8"/><span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">%</span></div></div>}
            </div>
          </div>
        </div>
        <Btn onClick={guardarCfg} disabled={savingCfg} className="mt-5"><Icon n="check" className="w-4 h-4" sw={2.5}/>{savingCfg?"Guardando...":"Guardar configuración"}</Btn>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CabTarjeta titulo="Usuarios del sistema" sub={`${activos.length} cuenta${activos.length!==1?"s":""} activa${activos.length!==1?"s":""}`} icon="alumnos">
          <Btn v="secondary" onClick={()=>setAddingU(!addingU)} className="text-xs py-2"><Icon n="mas" className="w-3.5 h-3.5" sw={2.5}/>Nuevo usuario</Btn>
        </CabTarjeta>
        <div className="p-5">
        {addingU&&(
          <div className="bg-slate-50 rounded-2xl p-4 mb-4 space-y-3">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Crear nuevo usuario</p>
            <div className="grid grid-cols-2 gap-3">
              <div><Lbl>Nombre</Lbl><Inp value={nuevoUser.nombre} onChange={e=>setNU(f=>({...f,nombre:e.target.value}))} placeholder="Nombre completo"/></div>
              <div><Lbl>Usuario</Lbl><Inp value={nuevoUser.usuario} onChange={e=>setNU(f=>({...f,usuario:e.target.value}))} placeholder="ej. maria.caja" autoCapitalize="none"/></div>
              <div><Lbl>Contraseña (mín. 6)</Lbl><Inp value={nuevoUser.password} onChange={e=>setNU(f=>({...f,password:e.target.value}))} placeholder="Contraseña" autoComplete="new-password"/></div>
              <div><Lbl>Rol</Lbl><Sel value={nuevoUser.rol} onChange={e=>setNU(f=>({...f,rol:e.target.value}))}>{Object.entries(ROL_NAMES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</Sel></div>
            </div>
            <p className="text-[11px] text-slate-500">Anota la contraseña y entrégala a la persona. Después podrá cambiarla con el botón «Contraseña» (ícono de llave). El sistema no guarda contraseñas a la vista.</p>
            <div className="flex gap-2"><Btn v="secondary" onClick={()=>setAddingU(false)} className="flex-1">Cancelar</Btn><Btn onClick={addUser} disabled={busyU} className="flex-1">{busyU?"Creando...":"Crear usuario"}</Btn></div>
          </div>
        )}
        <div className="space-y-2">
          {[...users].sort((a,b)=>(b.activo-a.activo)).map(u=>(
            <div key={u.id} className={`flex items-center justify-between gap-3 border border-slate-200/70 rounded-2xl px-4 py-3 ${!u.activo?"opacity-50 bg-slate-50":""}`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center text-xs font-bold flex-none">{iniciales(u.nombre)}</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{u.nombre}{u.id===user.id&&<span className="text-xs font-medium text-slate-500"> (tú)</span>}</p>
                  <p className="text-xs text-slate-500 font-mono">{u.usuario}</p>
                  <p className={`text-[11px] font-semibold flex items-center gap-1 mt-0.5 ${u.uid?"text-emerald-600":"text-amber-600"}`}><Icon n={u.uid?"candado":"alerta"} className="w-3 h-3"/>{u.uid?"Cuenta segura":"Pendiente: debe iniciar sesión una vez"}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 flex-none">
                <RolBadge rol={u.rol}/>
                <div className="flex items-center">
                  {u.id!==user.id && <Accion c={u.activo?"red":"green"} onClick={()=>toggleUser(u)}>{u.activo?"Desactivar":"Activar"}</Accion>}
                  {!u.activo && <Accion c="slate" icon="basura" title="Eliminar" onClick={()=>borrarUser(u)}/>}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3">Si alguien olvida su contraseña: desactiva su cuenta y créale una nueva con otro nombre de usuario.</p>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CabTarjeta titulo="Respaldo" sub="Copia completa de alumnos, pagos y configuración" icon="disco"/>
        <div className="p-5">
        <p className="text-xs text-slate-500 mb-3">Incluye también los maestros y sus sueldos. Recomendado una vez por semana; guárdala en una USB o en Drive.</p>
        <Btn v="secondary" onClick={respaldo}><Icon n="descargar" className="w-4 h-4"/>Descargar respaldo</Btn>
        <div className="mt-4">
          <div className="flex justify-between text-[11px] text-slate-500 mb-1"><span>Espacio usado por el registro de pagos</span><span>{pctPeso}%</span></div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${pctPeso>70?"bg-red-400":pctPeso>40?"bg-amber-400":"bg-emerald-400"}`} style={{width:`${Math.max(1,pctPeso)}%`}}/></div>
          {pctPeso>60 && <p className="text-xs text-red-500 mt-1 font-semibold">El registro de pagos se está llenando. Pide ayuda para archivar los ciclos anteriores.</p>}
        </div>
        </div>
      </Card>
    </div>
  );
}
