// ══════════════════════════════════════════════════════════════
//  BACKEND DE DEMOSTRACIÓN
//  Misma interfaz que backend/firebase.js, pero los datos viven en el
//  navegador (localStorage) y se llenan con información ficticia.
//  Sirve para probar el sistema completo sin crear un proyecto de Firebase.
// ══════════════════════════════════════════════════════════════
import { uid } from "../logica.js";
import { crearDatosDemo, CUENTAS_DEMO } from "./datosDemo.js";

export const esDemo = true;
export { CUENTAS_DEMO };

const CLAVE_DATOS  = "pagos-demo:v1";
const CLAVE_SESION = "pagos-demo:sesion";
const ESPERA_MS    = 150;   // pequeña espera para que se sienta como una base de datos en la nube

const conCodigo = (code, mensaje) => Object.assign(new Error(mensaje || code), { code });
const esperar   = (ms = ESPERA_MS) => new Promise(r => setTimeout(r, ms));
const copia     = v => (v == null ? v : JSON.parse(JSON.stringify(v)));

// ── Almacenamiento ───────────────────────────────────────────
function cargar() {
  try {
    const guardado = localStorage.getItem(CLAVE_DATOS);
    if (guardado) return JSON.parse(guardado);
  } catch { /* datos dañados: se vuelven a crear */ }
  const nuevos = crearDatosDemo();
  localStorage.setItem(CLAVE_DATOS, JSON.stringify(nuevos));
  return nuevos;
}
let db = cargar();
const guardar = () => localStorage.setItem(CLAVE_DATOS, JSON.stringify(db));

// ── Escuchas en "tiempo real" ────────────────────────────────
const escuchas = new Map();          // clave -> Set de funciones
const avisar = clave => (escuchas.get(clave) || new Set()).forEach(f => f(copia(db.docs[clave]?.data ?? null)));

// Si el sistema está abierto en dos pestañas, los cambios de una aparecen en la otra.
if (typeof window !== "undefined") {
  window.addEventListener("storage", e => {
    if (e.key === CLAVE_DATOS && e.newValue) {
      db = JSON.parse(e.newValue);
      escuchas.forEach((_, clave) => avisar(clave));
    }
    if (e.key === CLAVE_SESION) avisarSesion();
  });
}

export async function leer(clave) {
  await esperar(60);
  return copia(db.docs[clave]?.data ?? null);
}

export function escuchar(clave, alCambiar) {
  if (!escuchas.has(clave)) escuchas.set(clave, new Set());
  escuchas.get(clave).add(alCambiar);
  const id = setTimeout(() => alCambiar(copia(db.docs[clave]?.data ?? null)), 80);
  return () => { clearTimeout(id); escuchas.get(clave)?.delete(alCambiar); };
}

// Igual que la transacción de Firestore: lee lo más reciente, aplica el cambio y guarda.
export async function modificar(clave, fn) {
  await esperar();
  const completo = copia(db.docs[clave] || {});
  const res = fn(completo.data ?? null, completo);
  db.docs[clave] = { ...completo, ...(res.extra || {}), data: res.data };
  guardar();
  avisar(clave);
  return res.result;
}

export async function modificarUsuarios(fn) {
  await esperar();
  const res = fn(copia(db.docs.users?.data || []));
  db.docs.users = { data: res.data.map(u => { const l = { ...u }; if (l.uid) delete l.password; return l; }) };
  guardar();
  avisar("users");
  return res.result;
}

// ── Cuentas ──────────────────────────────────────────────────
export const limpiarUsuario = u => (u || "").trim().toLowerCase();
export const usuarioValido  = u => /^[a-z0-9._-]{3,30}$/.test(limpiarUsuario(u));

const sesionActual = () => localStorage.getItem(CLAVE_SESION);
const avisosSesion = new Set();
function avisarSesion() {
  const id = sesionActual();
  avisosSesion.forEach(cb => cb(id ? { uid: id } : null));
}

export function alCambiarSesion(cb) {
  avisosSesion.add(cb);
  setTimeout(() => { const id = sesionActual(); cb(id ? { uid: id } : null); }, 50);
  return () => avisosSesion.delete(cb);
}

export async function entrar(usuario, password) {
  await esperar();
  const c = db.cuentas[limpiarUsuario(usuario)];
  if (!c || c.password !== password) throw conCodigo("auth/invalid-credential");
  localStorage.setItem(CLAVE_SESION, c.uid);
  avisarSesion();
  return { user: { uid: c.uid } };
}

export async function salir() {
  localStorage.removeItem(CLAVE_SESION);
  avisarSesion();
}

function nuevaCuenta(usuario, password) {
  const u = limpiarUsuario(usuario);
  if (!usuarioValido(u)) throw conCodigo("auth/invalid-email", "Usuario no válido.");
  if (db.cuentas[u]) throw conCodigo("auth/email-already-in-use");
  if ((password || "").length < 6) throw conCodigo("auth/weak-password");
  const id = "demo-" + uid();
  db.cuentas[u] = { uid: id, password };
  guardar();
  return id;
}

export async function crearMiCuenta(usuario, password) {
  await esperar();
  const id = nuevaCuenta(usuario, password);
  localStorage.setItem(CLAVE_SESION, id);
  avisarSesion();
  return { user: { uid: id } };
}

export async function crearCuentaDeOtro(usuario, password) {
  await esperar();
  return nuevaCuenta(usuario, password);
}

export async function cambiarMiPassword(actual, nueva) {
  await esperar();
  const id = sesionActual();
  const entrada = Object.entries(db.cuentas).find(([, c]) => c.uid === id);
  if (!entrada) throw new Error("No hay sesión activa.");
  if (entrada[1].password !== actual) throw conCodigo("auth/invalid-credential");
  if ((nueva || "").length < 6) throw conCodigo("auth/weak-password");
  entrada[1].password = nueva;
  guardar();
}

// Mismos mensajes que el backend real.
export function mensajeError(e) {
  const c = e?.code || "";
  if (c.includes("invalid-credential")) return "Usuario o contraseña incorrectos.";
  if (c.includes("email-already-in-use")) return "Ese nombre de usuario ya se usó antes. Elige otro.";
  if (c.includes("weak-password")) return "La contraseña debe tener al menos 6 caracteres.";
  return e?.message || "Ocurrió un error inesperado.";
}
export const authNoActivado = () => false;

// En la demo no hay reglas de Firestore que revisar.
export const reglasAbiertas = async () => false;

// Borra todo lo que se hizo en la demo y vuelve a los datos de ejemplo.
export function reiniciarDemo() {
  localStorage.removeItem(CLAVE_DATOS);
  localStorage.removeItem(CLAVE_SESION);
  location.reload();
}
