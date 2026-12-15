// ══════════════════════════════════════════════════════════════
//  BACKEND REAL (Firebase): conexión, inicio de sesión y guardado seguro
// ══════════════════════════════════════════════════════════════
import { initializeApp, getApps } from "firebase/app";
import { initializeFirestore, getFirestore, doc, getDoc, onSnapshot, runTransaction, connectFirestoreEmulator } from "firebase/firestore";
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut,
  onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  inMemoryPersistence, setPersistence, connectAuthEmulator,
} from "firebase/auth";

// Los datos del proyecto de Firebase se leen de variables de entorno (archivo .env.local).
// No son secretos: la protección real la dan las reglas de seguridad de Firestore.
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// Este backend es el real; el de demostración está en demo.js.
export const esDemo = false;
export const CUENTAS_DEMO = [];
export const reiniciarDemo = () => {};

const app = initializeApp(firebaseConfig);
// experimentalAutoDetectLongPolling: si la red o el navegador (p. ej. Safari en iPhone)
// bloquea la conexión continua, Firebase cambia solo a otro método y los cambios
// siguen llegando al instante.
export const firestore = initializeFirestore(app, { ignoreUndefinedProperties: true, experimentalAutoDetectLongPolling: true });
export const auth = getAuth(app);

// Sólo para pruebas en la computadora (npm run dev con VITE_EMULADOR=1).
// En la versión publicada esto no se usa.
const EMULADOR = import.meta.env.VITE_EMULADOR === "1";
const conectados = new WeakSet();
function usarEmulador(a, fs) {
  if (!EMULADOR) return;
  // Se usa el mismo equipo que sirve la página (así también funciona desde un celular en la misma red).
  const host = (typeof location!=="undefined" && location.hostname) || "127.0.0.1";
  if (a && !conectados.has(a)) { connectAuthEmulator(a, `http://${host}:9099`, { disableWarnings: true }); conectados.add(a); }
  if (fs && !conectados.has(fs)) { connectFirestoreEmulator(fs, host, 8080); conectados.add(fs); }
}
usarEmulador(auth, firestore);

// Los datos viven en la colección "escuela", en los documentos
// als (alumnos), pgs (pagos), users (usuarios), cfg (configuración)
// y roles (permisos que leen las reglas de seguridad).
const ref = clave => doc(firestore, "escuela", clave);

// Lee un documento una vez. Lanza error si no se pudo leer
// (así nunca confundimos "sin internet" con "no hay datos").
export async function leer(clave) {
  const snap = await getDoc(ref(clave));
  return snap.exists() ? (snap.data().data ?? null) : null;
}

// Escucha un documento en tiempo real: cualquier cambio hecho en otro
// equipo aparece aquí al instante.
export function escuchar(clave, alCambiar, alFallar) {
  return onSnapshot(ref(clave),
    snap => alCambiar(snap.exists() ? (snap.data().data ?? null) : null),
    err  => alFallar?.(err));
}

// Modifica un documento leyendo SIEMPRE la versión más reciente de la nube
// (transacción). Si dos personas guardan al mismo tiempo, Firebase repite
// la operación y no se pierde ningún pago.
//   fn(datosActuales, documentoCompleto) => { data, extra?, result? }
export async function modificar(clave, fn) {
  const r = ref(clave);
  return runTransaction(firestore, async tx => {
    const snap = await tx.get(r);
    const completo = snap.exists() ? snap.data() : {};
    const res = fn(completo.data ?? null, completo);
    tx.set(r, { ...completo, ...(res.extra||{}), data: res.data });
    return res.result;
  });
}

// Usuarios: guarda la lista y, en la misma operación, el mapa de roles
// que usan las reglas de seguridad. Nunca guarda contraseñas de cuentas seguras.
export async function modificarUsuarios(fn) {
  return runTransaction(firestore, async tx => {
    const snap = await tx.get(ref("users"));
    const completo = snap.exists() ? snap.data() : {};
    const res = fn(completo.data || []);
    const lista = res.data.map(u => {
      if (!u.uid) return u;
      const limpio = { ...u };
      delete limpio.password;
      return limpio;
    });
    const r = {};
    lista.forEach(u => { if (u.uid && u.activo) r[u.uid] = u.rol; });
    tx.set(ref("users"), { ...completo, data: lista });
    tx.set(ref("roles"), { r });
    return res.result;
  });
}

// ── Cuentas ──────────────────────────────────────────────────
// Firebase pide un correo; lo formamos con el nombre de usuario.
// Nadie recibe correos en esta dirección: sólo sirve de identificador.
const DOMINIO = firebaseConfig.authDomain;
export const limpiarUsuario = u => (u||"").trim().toLowerCase();
export const correoDe = usuario => `${limpiarUsuario(usuario)}@${DOMINIO}`;
export const usuarioValido = u => /^[a-z0-9._-]{3,30}$/.test(limpiarUsuario(u));

export const entrar = (usuario, password) => signInWithEmailAndPassword(auth, correoDe(usuario), password);
export const salir  = () => signOut(auth);
export const alCambiarSesion = cb => onAuthStateChanged(auth, cb);
export const crearMiCuenta = (usuario, password) => createUserWithEmailAndPassword(auth, correoDe(usuario), password);

// Crea la cuenta de OTRA persona sin cerrar la sesión del Director
// (usa una segunda conexión que se cierra al terminar).
export async function crearCuentaDeOtro(usuario, password) {
  const sec = getApps().find(a => a.name === "altas") || initializeApp(firebaseConfig, "altas");
  const secAuth = getAuth(sec);
  usarEmulador(secAuth);
  await setPersistence(secAuth, inMemoryPersistence);
  const cred = await createUserWithEmailAndPassword(secAuth, correoDe(usuario), password);
  await signOut(secAuth);
  return cred.user.uid;
}

export async function cambiarMiPassword(actual, nueva) {
  const u = auth.currentUser;
  if (!u) throw new Error("No hay sesión segura activa.");
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, actual));
  await updatePassword(u, nueva);
}

// Traduce los errores de Firebase a mensajes entendibles.
export function mensajeError(e) {
  const c = e?.code || "";
  if (c.includes("permission-denied")) return "Sin permiso en la base de datos. Revisa las reglas de seguridad de Firebase (Configuración → Seguridad).";
  if (c.includes("unavailable") || c.includes("network-request-failed") || c.includes("deadline-exceeded")) return "Sin conexión a internet. No se guardó nada; intenta de nuevo.";
  if (c.includes("too-many-requests")) return "Demasiados intentos. Espera unos minutos e intenta de nuevo.";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-login-credentials")) return "Usuario o contraseña incorrectos.";
  if (c.includes("email-already-in-use")) return "Ese nombre de usuario ya se usó antes. Elige otro.";
  if (c.includes("weak-password")) return "La contraseña debe tener al menos 6 caracteres.";
  if (c.includes("operation-not-allowed") || c.includes("configuration-not-found")) return "El inicio de sesión seguro no está activado en Firebase todavía.";
  return e?.message || "Ocurrió un error inesperado.";
}
export const authNoActivado = e => /operation-not-allowed|configuration-not-found|admin-restricted-operation/.test(e?.code||"");

// Comprueba si alguien SIN iniciar sesión puede leer los datos
// (eso significa que las reglas de seguridad siguen abiertas).
export async function reglasAbiertas() {
  const sec = getApps().find(a => a.name === "prueba") || initializeApp(firebaseConfig, "prueba");
  try {
    const fs = getFirestore(sec);
    usarEmulador(null, fs);
    await getDoc(doc(fs, "escuela", "users"));
    return true;
  } catch (e) {
    if ((e?.code||"").includes("permission-denied")) return false;
    throw e;
  }
}
