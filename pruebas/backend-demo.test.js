// @vitest-environment jsdom
// Pruebas del backend de demostración (misma interfaz que el de Firebase).
import { describe, it, expect, vi } from "vitest";
import * as B from "../src/backend/demo.js";
import { siguienteFolio, uid, mesActual, hoyLocal, adeudosDe } from "../src/logica.js";

describe("Backend de demostración", () => {
  it("cada cuenta demo entra con su rol", async () => {
    const users = await B.leer("users");
    for (const c of B.CUENTAS_DEMO) {
      const r = await B.entrar(c.usuario, c.password);
      const u = users.find(x => x.uid === r.user.uid);
      expect(u?.rol).toBe(c.rol);
      expect(u?.activo).toBe(true);
    }
  });

  it("rechaza una contraseña incorrecta con un mensaje claro", async () => {
    await expect(B.entrar("demo.caja", "mala")).rejects.toMatchObject({ code: "auth/invalid-credential" });
    expect(B.mensajeError({ code: "auth/invalid-credential" })).toBe("Usuario o contraseña incorrectos.");
  });

  it("registra un pago con folio único y avisa en tiempo real", async () => {
    const cfg = await B.leer("cfg");
    const al = (await B.leer("als")).find(a => a.activo);
    const antes = (await B.leer("pgs")).length;
    const visto = vi.fn();
    const quitar = B.escuchar("pgs", visto);
    await B.modificar("pgs", (lista, completo) => {
      const { folio, numero, anio } = siguienteFolio(lista, completo.consecutivos);
      const p = { id: uid(), folio, alumnoId: al.id, concepto: "Mensualidad", mes: mesActual(), monto: cfg.precioNormal, fecha: hoyLocal(), metodoPago: "Efectivo" };
      return { data: [p, ...lista], extra: { consecutivos: { ...(completo.consecutivos || {}), [anio]: numero } }, result: p };
    });
    const despues = await B.leer("pgs");
    expect(despues.length).toBe(antes + 1);
    expect(new Set(despues.map(p => p.folio)).size).toBe(despues.length);
    await vi.waitFor(() => expect(visto).toHaveBeenCalledWith(expect.arrayContaining([expect.objectContaining({ alumnoId: al.id })])));
    quitar();
  });

  it("los datos de ejemplo traen alumnos con adeudos", async () => {
    const [cfg, als, pgs] = await Promise.all([B.leer("cfg"), B.leer("als"), B.leer("pgs")]);
    expect(als.filter(a => a.activo && adeudosDe(a, pgs, cfg).length > 0).length).toBeGreaterThan(0);
  });

  it("valida usuarios nuevos y cambios de contraseña", async () => {
    await B.crearCuentaDeOtro("nuevo.cajero", "secreto1");
    await expect(B.crearCuentaDeOtro("nuevo.cajero", "secreto1")).rejects.toMatchObject({ code: "auth/email-already-in-use" });
    await B.entrar("demo.admin", "demo1234");
    await expect(B.cambiarMiPassword("demo1234", "123")).rejects.toMatchObject({ code: "auth/weak-password" });
    await B.cambiarMiPassword("demo1234", "nueva123");
    await B.salir();
    await expect(B.entrar("demo.admin", "nueva123")).resolves.toBeTruthy();
  });
});
