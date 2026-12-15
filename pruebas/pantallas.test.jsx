// @vitest-environment jsdom
// Pruebas de las pantallas con la demo: se hace clic como lo haría una persona.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

beforeAll(() => {
  window.scrollTo = () => {};
  window.matchMedia = window.matchMedia || (() => ({ matches:false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} }));
  window.HTMLElement.prototype.scrollIntoView = () => {};
  globalThis.ResizeObserver = globalThis.ResizeObserver || class { observe(){} unobserve(){} disconnect(){} };
});

const errores = [];
const origErr = console.error;
console.error = (...a) => { errores.push(a.map(String).join(" ")); origErr(...a); };

const { default: App } = await import("../src/App.jsx");
const u = userEvent.setup();
const T = { timeout: 4000 };
const clicPrimero = async (nombre) => u.click(screen.getAllByRole("button", { name: nombre })[0]);

async function entrarComo(rolBoton) {
  await screen.findByText(/Modo demo · elige un rol/, {}, T);
  await clicPrimero(new RegExp("^" + rolBoton));
  await u.click(screen.getByRole("button", { name: /^Entrar/ }));
  await screen.findAllByText(/Este es el resumen de cobros/, {}, T);
}
async function salir() {
  await clicPrimero(/^Salir$/);
  await screen.findByText(/Modo demo · elige un rol/, {}, T);
}

describe("Pantallas de la demo", () => {
  it("muestra la pantalla de entrada con los 4 roles", async () => {
    render(<App />);
    await screen.findByText(/Modo demo · elige un rol/, {}, T);
    for (const r of ["Director","Administración","Caja","Consulta"]) expect(screen.getAllByRole("button",{name:new RegExp("^"+r)}).length).toBeGreaterThan(0);
    expect(document.body.textContent).toMatch(/Colegio Los Álamos/);
  });

  it("contraseña incorrecta muestra un error claro", async () => {
    await u.type(screen.getByPlaceholderText("Nombre de usuario"), "demo.caja");
    await u.type(screen.getByPlaceholderText("Contraseña"), "mala123");
    await u.click(screen.getByRole("button", { name: /^Entrar/ }));
    await screen.findByText(/Usuario o contraseña incorrectos/, {}, T);
  });

  it("Director entra, ve el panel y el aviso de modo demo", async () => {
    await entrarComo("Director");
    expect(screen.getByText(/Modo demo: escuela, alumnos y pagos ficticios/)).toBeTruthy();
    expect(screen.getAllByText(/Laura Méndez/).length).toBeGreaterThan(0);
    expect(screen.getByText(/alumnos con mensualidades vencidas/)).toBeTruthy();
    for (const t of ["Mensualidades","Cobrar","Alumnos","Historial","Reportes","Maestros","Configuración"]) expect(screen.getAllByRole("button",{name:new RegExp(t)}).length).toBeGreaterThan(0);
  });

  it("registra un cobro y genera el recibo con folio", async () => {
    await clicPrimero(/^Cobrar$/);
    await screen.findByText("Registrar pago", {}, T);
    await u.type(screen.getByPlaceholderText(/Buscar por nombre, matrícula o tutor/), "Santiago");
    const opcion = await screen.findByText("Santiago Flores Peña", {}, T);
    await u.pointer({ keys: "[MouseLeft>]", target: opcion.closest("button") });
    await u.pointer({ keys: "[/MouseLeft]", target: opcion.closest("button") });
    await screen.findByText(/Debe \d+ mensualidad/, {}, T);
    const guardar = screen.getByRole("button", { name: /Guardar pago|Registrar abono/ });
    await u.click(guardar);
    await screen.findByText("Recibo de pago", { selector: "p" }, T);
    expect(document.body.textContent).toMatch(/FOL-\d{4}-\d{5}/);
    expect(document.body.textContent).toMatch(/Santiago Flores Peña/);
    window.__folio = document.body.textContent.match(/FOL-\d{4}-\d{5}/)[0];
    await clicPrimero(/^Cerrar$/);
  });

  it("el cobro aparece en el Historial", async () => {
    await clicPrimero(/^Historial$/);
    await waitFor(() => expect(document.body.textContent).toContain(window.__folio), T);
  });

  it("Reportes muestra adeudos", async () => {
    await clicPrimero(/^Reportes$/);
    await screen.findByText(/Adeudos del ciclo/, {}, T);
    expect(document.body.textContent).toMatch(/\d+ alumnos? · \$[\d,]+ por cobrar/);
  });

  it("Mensualidades, Alumnos, Maestros y Configuración se abren sin fallar", async () => {
    for (const t of [/^Mensualidades$/, /^Alumnos$/, /^Maestros$/, /^Configuración$/]) {
      await clicPrimero(t);
      await new Promise(r => setTimeout(r, 400));
      expect(document.body.textContent).not.toMatch(/Algo salió mal/);
    }
    expect(document.body.textContent).toMatch(/Colegio Los Álamos/);
  });

  it("Caja solo ve sus secciones", async () => {
    await salir();
    await entrarComo("Caja");
    expect(screen.queryAllByRole("button",{name:/^Reportes$/}).length).toBe(0);
    expect(screen.queryAllByRole("button",{name:/^Configuración$/}).length).toBe(0);
    expect(screen.getAllByRole("button",{name:/^Cobrar$/}).length).toBeGreaterThan(0);
  });

  it("Consulta no puede cobrar", async () => {
    await salir();
    await entrarComo("Consulta");
    expect(screen.queryAllByRole("button",{name:/^Cobrar$/}).length).toBe(0);
    expect(screen.getAllByRole("button",{name:/^Historial$/}).length).toBeGreaterThan(0);
  });

  it("Administración ve reportes pero no configuración", async () => {
    await salir();
    await entrarComo("Administración");
    expect(screen.getAllByRole("button",{name:/^Reportes$/}).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button",{name:/^Configuración$/}).length).toBe(0);
  });

  it("Reiniciar datos pide confirmación y borra la demo", async () => {
    const reload = vi.fn();
    Object.defineProperty(window, "location", { value: { ...window.location, reload }, writable: true });
    window.confirm = vi.fn(() => true);
    await u.click(screen.getByRole("button", { name: "Reiniciar datos" }));
    expect(window.confirm).toHaveBeenCalled();
    expect(localStorage.getItem("pagos-demo:v1")).toBeNull();
    expect(reload).toHaveBeenCalled();
  });

  it("no hubo errores de React en la consola", () => {
    const graves = errores.filter(e => !/not wrapped in act|scrollTo|Not implemented/.test(e));
    expect(graves).toEqual([]);
  });
});
