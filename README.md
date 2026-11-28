# Nivia

Aplicación web minimalista de finanzas personales construida con React, Vite, TypeScript y Tailwind CSS.

## Funcionalidades principales

- **Inicio**: balance consolidado mensual, ingresos, gastos, balance neto, resumen de cuentas con cálculo dinámico (`saldo inicial + ingresos + transferencias entrantes - gastos - transferencias salientes`), buscador y filtros por cuenta, categoría y tipo de movimiento.
- **Presupuestos**: definición y edición de topes mensuales por categoría de gasto con barras de progreso y alertas al 80 % y 100 %.
- **Reportes**: análisis interactivo por rangos de fecha (`Este mes`, `Últimos 7 días`, `Últimos 30 días`, `Este año` y rango personalizado), gráfico de dona por categorías, evolución mensual de 6 meses (ingresos vs. gastos) y exportación CSV compatible con Excel.
- **Préstamos**: gestión de préstamos recibidos y otorgados con abonos parciales/totales, vinculación opcional a movimientos de cuenta y seguimiento de saldos pendientes.
- **Ajustes**: gestión de cuentas y categorías personalizadas, moneda principal, modo claro/oscuro/sistema, respaldo y restauración en JSON y recordatorios locales en el navegador.

## Desarrollo local

```bash
npm install
npm run dev
```

El servidor de desarrollo escucha en `http://0.0.0.0:3000`.

## Scripts disponibles

- `npm run dev` — inicia Vite en el puerto `3000`.
- `npm run build` — ejecuta verificación TypeScript (`tsc -b`) y empaquetado de producción (`vite build`).
- `npm run lint` — analiza el código con ESLint.
- `npm run preview` — previsualiza el build de producción en el puerto `3000`.

## Persistencia y sincronización

- **Firebase Cloud Firestore + Google Auth**: al iniciar sesión con Google, tus cuentas, categorías, movimientos, presupuestos, préstamos, abonos y preferencias se almacenan y sincronizan en tiempo real en Firestore (`/users/{uid}/...`) con reglas de seguridad estrictas por usuario (`firestore.rules`).
- **Modo local y respaldos**: también puedes usar la app en modo local (`localStorage`) y exportar o restaurar copias completas en JSON o CSV en cualquier momento.
