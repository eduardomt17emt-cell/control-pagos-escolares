// @vitest-environment jsdom
// Prueba la exportación a Excel con la librería de SheetJS 0.20.3.
// El archivo no se descarga: se captura el libro, se convierte a .xlsx y se vuelve a leer.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const capturados = [];
vi.mock("xlsx", async (original) => {
  const real = await original();
  return { ...real, writeFile: (wb, nombre) => capturados.push({ wb, nombre }) };
});

beforeAll(() => {
  window.scrollTo = () => {};
  window.matchMedia = window.matchMedia || (() => ({ matches:false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} }));
  window.HTMLElement.prototype.scrollIntoView = () => {};
  globalThis.ResizeObserver = globalThis.ResizeObserver || class { observe(){} unobserve(){} disconnect(){} };
});

const { default: App } = await import("../src/App.jsx");
const XLSX = await vi.importActual("xlsx");
const u = userEvent.setup();
const T = { timeout: 4000 };

describe("Exportación a Excel", () => {
  it("Reportes genera un archivo .xlsx válido con 4 hojas y los pagos de la demo", async () => {
    expect(XLSX.version).toBe("0.20.3");
    render(<App />);
    await screen.findByText(/Modo demo · elige un rol/, {}, T);
    await u.click(screen.getAllByRole("button", { name: /^Director/ })[0]);
    await u.click(screen.getByRole("button", { name: /^Entrar/ }));
    await screen.findAllByText(/Este es el resumen de cobros/, {}, T);
    await u.click(screen.getAllByRole("button", { name: /^Reportes$/ })[0]);
    await u.click(await screen.findByRole("button", { name: /Exportar todo a Excel/ }, T));
    await waitFor(() => expect(capturados.length).toBe(1), T);

    const { wb, nombre } = capturados[0];
    expect(nombre).toMatch(/^Pagos_.*\.xlsx$/);
    // Se escribe a bytes de .xlsx y se vuelve a abrir, como lo haría Excel.
    const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" });
    const leido = XLSX.read(bytes, { type: "array" });
    expect(leido.SheetNames).toEqual(["Pagos", "Resumen por Nivel", "Adeudos", "Alumnos"]);
    const pagos = XLSX.utils.sheet_to_json(leido.Sheets["Pagos"]);
    expect(pagos.length).toBeGreaterThan(0);
    expect(pagos[0].Folio).toMatch(/^FOL-\d{4}-\d{5}$/);
    const alumnos = XLSX.utils.sheet_to_json(leido.Sheets["Alumnos"]);
    expect(alumnos.length).toBe(22);
  });
});
