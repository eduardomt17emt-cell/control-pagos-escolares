// ══════════════════════════════════════════════════════════════
//  DATOS DE DEMOSTRACIÓN
//  Todo es ficticio: escuela, alumnos, tutores, maestros y teléfonos.
//  Las fechas se calculan a partir de hoy, así la demo siempre se ve al día.
// ══════════════════════════════════════════════════════════════
import { DEF_CFG, METODOS, calcPago, hoyLocal, mesActual, uid, pad } from "../logica.js";

export const PASSWORD_DEMO = "demo1234";
export const CUENTAS_DEMO = [
  { usuario: "demo.director", nombre: "Laura Méndez",  rol: "director",       password: PASSWORD_DEMO },
  { usuario: "demo.admin",    nombre: "Jorge Salas",   rol: "administracion", password: PASSWORD_DEMO },
  { usuario: "demo.caja",     nombre: "Ana Ruiz",      rol: "caja",           password: PASSWORD_DEMO },
  { usuario: "demo.consulta", nombre: "Pedro Lara",    rol: "consulta",       password: PASSWORD_DEMO },
];

// [nombre, nivel, grado, tutor, beca %, perfil]
// perfil: p = puntual, n = paga después del día 5, a = debe meses, b = dejó un abono
const ALUMNOS = [
  ["Sofía Ramírez López",      "Preescolar", "1°", "María López Díaz",        0, "p"],
  ["Mateo Hernández Cruz",     "Preescolar", "2°", "Carlos Hernández Vega",   0, "n"],
  ["Valentina Torres Ruiz",    "Preescolar", "3°", "Lucía Ruiz Morales",     10, "p"],
  ["Santiago Flores Peña",     "Preescolar", "3°", "Roberto Flores Silva",    0, "a"],
  ["Regina Castillo Mora",     "Primaria",   "1°", "Patricia Mora Reyes",     0, "p"],
  ["Diego Ramírez López",      "Primaria",   "2°", "María López Díaz",       15, "p"],
  ["Camila Ortega Ríos",       "Primaria",   "2°", "Fernando Ortega Gil",     0, "n"],
  ["Emiliano Vargas Soto",     "Primaria",   "3°", "Adriana Soto Luna",       0, "b"],
  ["Ximena Navarro Paz",       "Primaria",   "3°", "Héctor Navarro Ibarra",  25, "p"],
  ["Leonardo Medina Cano",     "Primaria",   "4°", "Gabriela Cano Ávila",     0, "a"],
  ["Renata Aguilar Fuentes",   "Primaria",   "4°", "Miguel Aguilar Rosas",    0, "p"],
  ["Sebastián Rojas León",     "Primaria",   "5°", "Teresa León Campos",     10, "n"],
  ["Isabella Guerrero Vela",   "Primaria",   "5°", "Arturo Guerrero Sáenz",   0, "p"],
  ["Nicolás Herrera Duarte",   "Primaria",   "6°", "Claudia Duarte Pineda",   0, "p"],
  ["Mariana Herrera Duarte",   "Primaria",   "4°", "Claudia Duarte Pineda",  15, "p"],
  ["Andrés Domínguez Lara",    "Primaria",   "6°", "Raúl Domínguez Ochoa",    0, "b"],
  ["Paula Sánchez Beltrán",    "Secundaria", "1°", "Mónica Beltrán Rivas",    0, "p"],
  ["Daniel Morales Quiroz",    "Secundaria", "1°", "Javier Morales Tapia",   50, "p"],
  ["Fernanda Ríos Calderón",   "Secundaria", "2°", "Silvia Calderón Ponce",   0, "n"],
  ["Alejandro Peña Montes",    "Secundaria", "2°", "Eduardo Peña Arias",      0, "a"],
  ["Ana Paula Cruz Solís",     "Secundaria", "3°", "Verónica Solís Mejía",   10, "p"],
  ["Tomás Ibarra Zamora",      "Secundaria", "3°", "Ricardo Ibarra Nieto",    0, "n"],
];

const MAESTROS = [
  ["Elena Gutiérrez Paredes", "Educadora",            "Preescolar", 9800],
  ["Rosa María Lugo Ortiz",   "Educadora",            "Preescolar", 9800],
  ["Alberto Campos Rivera",   "Titular 1° a 3°",      "Primaria",   11500],
  ["Diana Montoya Serrano",   "Titular 4° a 6°",      "Primaria",   11500],
  ["Óscar Bravo Linares",     "Inglés",               "Primaria",   8200],
  ["Karla Esquivel Trejo",    "Matemáticas",          "Secundaria", 12800],
  ["Manuel Ponce Delgado",    "Ciencias",             "Secundaria", 12800],
  ["Irene Valdez Carrillo",   "Educación física",     "Secundaria", 7600],
];

// Números al azar que siempre dan el mismo resultado (la demo no cambia en cada visita).
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dos = n => String(n).padStart(2, "0");
const sumarMes = (mes, n) => { const [y, m] = mes.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}`; };

export function crearDatosDemo() {
  const r = azar(2026);
  const entre = (a, b) => a + Math.floor(r() * (b - a + 1));
  const elige = lista => lista[Math.floor(r() * lista.length)];

  const ahora = new Date();
  const hoy = hoyLocal(ahora);
  const mesHoy = mesActual(ahora);
  const inicio = ahora.getMonth() + 1 >= 8 ? ahora.getFullYear() : ahora.getFullYear() - 1;

  const cfg = {
    ...DEF_CFG,
    nombreEscuela: "Colegio Los Álamos",
    ciclo: `${inicio}-${inicio + 1}`,
    tarifaPorFecha: true,
    precioPronto: 1800,
    precioNormal: 2000,
    diaProntoPago: 5,
    diaLimite: 10,
  };

  // Usuarios y cuentas
  const users = [], cuentas = {};
  for (const c of CUENTAS_DEMO) {
    const id = "demo-" + c.usuario.replace(".", "-");
    users.push({ id: uid(), uid: id, nombre: c.nombre, usuario: c.usuario, rol: c.rol, activo: true });
    cuentas[c.usuario] = { uid: id, password: c.password };
  }
  const cajeros = CUENTAS_DEMO.filter(c => c.rol !== "consulta").map(c => c.nombre);

  // Alumnos
  const prefijo = { Preescolar: "PRE", Primaria: "PRI", Secundaria: "SEC" };
  const contador = {};
  const als = ALUMNOS.map(([nombre, nivel, grado, tutor, beca, perfil], i) => {
    contador[nivel] = (contador[nivel] || 0) + 1;
    return {
      id: uid() + i,
      matricula: `${prefijo[nivel]}-${inicio}-${pad(contador[nivel], 3)}`,
      nombre, nivel, grado, tutor,
      tel: `000000${pad(100 + i, 4)}`,              // teléfono ficticio
      mensualidad: 1800,
      beca: beca ? { tipo: beca >= 50 ? "Beca académica" : beca === 15 ? "Beca hermanos" : "Beca económica", porcentaje: beca } : { tipo: "Sin beca", porcentaje: 0 },
      activo: true,
      alta: `${inicio}-08-${dos(entre(10, 28))}`,
      perfil,
    };
  });

  // Meses del ciclo que ya empezaron (septiembre a junio)
  const meses = [];
  for (let m = `${inicio}-09`; m <= mesHoy && m <= `${inicio + 1}-06`; m = sumarMes(m, 1)) meses.push(m);

  const pagos = [];
  const agrega = (al, datos) => {
    if (datos.fecha > hoy) return;
    pagos.push({ id: uid(), alumnoId: al.id, metodoPago: elige(METODOS.slice(0, 3)), notas: "", cajero: elige(cajeros), ...datos });
  };

  for (const al of als) {
    // Inscripción y uniforme
    agrega(al, { concepto: "Inscripción", mes: `${inicio}-08`, fecha: `${inicio}-08-${dos(entre(15, 29))}`, monto: 2500, base: 2500, descuento: 0, recargo: 0 });
    if (r() < 0.4) agrega(al, { concepto: "Uniforme", mes: `${inicio}-09`, fecha: `${inicio}-09-${dos(entre(2, 20))}`, monto: 850, base: 850, descuento: 0, recargo: 0 });

    meses.forEach((mes, i) => {
      const atras = meses.length - 1 - i;            // 0 = mes actual
      if (al.perfil === "a" && atras <= 2) return;                 // debe los últimos meses
      if (al.perfil === "n" && atras === 0 && r() < 0.7) return;     // todavía no paga el mes actual
      const dia = al.perfil === "p" ? entre(1, 5) : al.perfil === "n" ? entre(6, 15) : entre(1, 12);
      const fecha = `${mes}-${dos(dia)}`;
      const calc = calcPago(al, false, cfg, { fecha, mes });
      const base = { concepto: "Mensualidad", mes, base: calc.base, descuento: calc.desc, recargo: 0, esperado: calc.total, tarifa: calc.tarifa };
      if (al.perfil === "b" && atras === 1) {
        agrega(al, { ...base, fecha, monto: Math.round(calc.total / 2), notas: "Abono, completa la próxima semana" });
        return;
      }
      agrega(al, { ...base, fecha, monto: calc.total });
    });
  }

  // Folios en orden de fecha, como si se hubieran cobrado uno por uno
  pagos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const consecutivos = {};
  for (const p of pagos) {
    const y = +p.fecha.slice(0, 4);
    consecutivos[y] = (consecutivos[y] || 0) + 1;
    p.folio = `FOL-${y}-${pad(consecutivos[y])}`;
    p.registrado = new Date(`${p.fecha}T${dos(entre(8, 14))}:${dos(entre(0, 59))}:00`).toISOString();
  }

  // Un pago cancelado, para mostrar que se cancela con motivo en lugar de borrarse
  const cancelable = pagos.find(p => p.concepto === "Uniforme");
  if (cancelable) Object.assign(cancelable, { cancelado: true, motivoCancelacion: "Se registró dos veces", canceladoPor: "Jorge Salas", fechaCancelacion: cancelable.fecha });

  const pgs = pagos.reverse();
  als.forEach(a => delete a.perfil);

  // Maestros y sueldos
  const maestros = MAESTROS.map(([nombre, materia, nivel, sueldo], i) => ({ id: uid() + "m" + i, nombre, materia, nivel, tel: `000000${pad(500 + i, 4)}`, sueldo, activo: true }));
  const pagosMts = [];
  for (const mes of meses) {
    for (const m of maestros) {
      const fecha = `${mes}-${dos(28)}`;
      if (fecha > hoy) continue;
      pagosMts.push({ id: uid(), maestroId: m.id, mes, monto: m.sueldo, fecha, metodo: "Transferencia", notas: "", registrado: new Date(`${fecha}T12:00:00`).toISOString() });
    }
  }

  return {
    docs: {
      cfg:   { data: cfg },
      als:   { data: als },
      pgs:   { data: pgs, consecutivos },
      users: { data: users },
      mts:   { data: { maestros, pagos: pagosMts.reverse() } },
    },
    cuentas,
  };
}
