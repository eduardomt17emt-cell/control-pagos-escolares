# 💳 Sistema de pagos escolares

Aplicación web para que una escuela privada (preescolar, primaria y secundaria) registre colegiaturas, emita recibos y sepa en todo momento quién está al corriente y quién debe. La desarrollé para una escuela real, donde hoy la usa el personal de caja y dirección; esta versión pública funciona con **datos de demostración**.

**Demo:** [sistema-pagos-escolares-demo.vercel.app](https://sistema-pagos-escolares-demo.vercel.app) · Entra con cualquier rol desde la pantalla de inicio (contraseña `demo1234`). Los datos son ficticios y se guardan solo en tu navegador.

![Panel principal](docs/capturas/dashboard.png)

## El problema

La escuela llevaba los cobros en hojas de cálculo. Era fácil repetir folios, perder un cobro cuando dos personas trabajaban al mismo tiempo y no saber qué familias tenían meses pendientes. El sistema resuelve eso con una sola fuente de datos en la nube, permisos por puesto y reportes al instante.

## Funciones principales

- **Cobro de colegiaturas** con becas, recargo por pago tardío o tarifa por fecha, y cobro de varios hermanos en un solo recibo familiar.
- **Recibos imprimibles** con folio único, importe con letra y espacio para firma y sello.
- **Estado mensual** de cada alumno y lista de **adeudos**, con recordatorio al tutor por WhatsApp.
- **Corte de caja del día** por forma de pago y exportación a Excel.
- **Cancelación de pagos con motivo** y registro de quién la hizo, en lugar de borrar.
- **Panel de inicio** con lo cobrado en el mes, porcentaje de alumnos al corriente y gráfica de los últimos 6 meses.
- Aviso sin conexión, aviso de versión nueva y pantalla de recuperación si algo falla.

## Roles

| Rol | Qué puede hacer |
|---|---|
| Dirección | Todo: configuración, usuarios, maestros y eliminar registros |
| Administración | Cobrar, dar de alta alumnos, cancelar pagos y ver reportes |
| Caja | Cobrar y consultar el historial |
| Consulta | Solo ver el panel, el estado mensual y el historial |

Los permisos no solo se ocultan en la interfaz: también los aplican las **reglas de seguridad de Firestore** (`firestore.rules`), así que nadie puede saltárselos desde el navegador.

## Decisiones técnicas

- **Sin cobros perdidos:** cada cobro se guarda con una transacción de Firestore sobre la versión más reciente de los datos, así que dos cajas pueden cobrar al mismo tiempo sin borrarse entre sí.
- **Folios que nunca se repiten**, aunque se cancele un pago o se cobre desde dos equipos.
- **Tiempo real:** los cambios hechos en otra computadora aparecen al instante (`onSnapshot`).
- **Fechas en hora local:** corregí un error por el que los pagos hechos después de las 6 p. m. quedaban con la fecha del día siguiente (UTC).
- **Recibos que no cambian:** al reimprimir un recibo se muestra exactamente lo que se cobró, aunque la beca del alumno haya cambiado después.
- **Lógica separada de la interfaz:** los cálculos de pagos, adeudos, folios e importe con letra viven en `src/logica.js` como funciones puras.

## Tecnologías

React 19 · Vite · Tailwind CSS · Firebase Authentication · Cloud Firestore · SheetJS (exportar a Excel) · Vitest + Testing Library · Vercel

## Capturas

| Panel | Cobro | Recibo |
|---|---|---|
| ![Panel](docs/capturas/dashboard.png) | ![Cobro](docs/capturas/cobro.png) | ![Recibo](docs/capturas/recibo.png) |

| Adeudos | En celular |
|---|---|
| ![Adeudos](docs/capturas/adeudos.png) | ![Vista en celular](docs/capturas/movil.png) |

## Cómo correrlo

Necesitas Node.js 20 o más reciente.

```bash
git clone https://github.com/eduardomt17emt-cell/control-pagos-escolares.git
cd control-pagos-escolares
npm install
npm run dev
```

Abre `http://localhost:5173`. Sin configurar nada, el sistema arranca en **modo demo**: una escuela ficticia con alumnos, pagos y maestros de ejemplo guardados en `localStorage`. El botón «Reiniciar datos» de la barra superior regresa todo al inicio.

### Pruebas

```bash
npm test
```

Corre 18 pruebas automáticas con Vitest y Testing Library: entrada con cada rol, cobro con recibo y folio, historial, reportes de adeudos, exportación a Excel, permisos por rol y el botón de reiniciar la demo.

### Con tu propio Firebase

1. Crea un proyecto en Firebase y activa **Authentication → Correo electrónico/contraseña** y **Cloud Firestore**.
2. Copia `.env.example` como `.env.local` y llena los datos de tu proyecto.
3. Publica las reglas de `firestore.rules` en Firestore.
4. Corre `npm run dev`. La primera vez el sistema te pide crear la cuenta del Director.

## Estructura

```
src/
  App.jsx               pantallas y navegación
  logica.js             cálculos de pagos, adeudos, folios e importe con letra
  backend/
    firebase.js         Firebase Auth + Firestore, guardado con transacciones
    demo.js             misma interfaz, con datos en el navegador
    datosDemo.js        escuela, alumnos y pagos ficticios
firestore.rules         permisos por rol en la base de datos
pruebas/                pruebas de pantallas y del backend demo
vite.config.js          elige el backend según VITE_BACKEND
```

Las pantallas no saben qué backend usan: importan de `@backend`, y Vite decide cuál cargar. Así la misma interfaz funciona con Firebase real o con la demo.

## Qué sigue

- Dividir las pantallas en componentes por carpeta.
- Más pruebas unitarias de `logica.js` (tarifas, recargos, importe con letra).
- Mejoras de accesibilidad en formularios.

## Autor

**Eduardo Martínez Trujillo** · Estudiante de Ingeniería en Sistemas Computacionales · [GitHub](https://github.com/eduardomt17emt-cell) · [LinkedIn]

---

## English version

A web app for a private K-9 school to record tuition payments, issue receipts and track which families are up to date. I built it for a real school, where office staff use it every day; this public version runs on **demo data**.

**Live demo:** [sistema-pagos-escolares-demo.vercel.app](https://sistema-pagos-escolares-demo.vercel.app) · Pick any role on the login screen (password `demo1234`). All data is fictional and stays in your browser.

**Highlights**

- Tuition with scholarships, late fees, and one family receipt for siblings.
- Printable receipts with unique folio numbers and the amount written in words.
- Monthly status and overdue list, with WhatsApp reminders to parents.
- Daily cash report and Excel export.
- Four roles (Director, Admin, Cashier, Read-only) enforced both in the UI and in Firestore security rules.
- Firestore transactions so two cashiers can charge at the same time without losing data, plus real-time sync.

**Stack:** React 19, Vite, Tailwind CSS, Firebase Auth, Cloud Firestore, SheetJS, Vitest + Testing Library, Vercel.

**Run locally:** `npm install`, then `npm run dev`. It starts in demo mode with no setup; to use your own Firebase project, copy `.env.example` to `.env.local`. Run `npm test` for 18 automated tests (login per role, payment with receipt, history, overdue report, Excel export, role permissions).
