# Revision integral del proyecto

Objetivo: revisar backend, frontend e infraestructura e implementar las mejoras de correccion, seguridad y rendimiento.
Rama: `dev`, un commit por tarea, sin push. Entrega: una sola rama (`exception-ok`, el usuario pidio no ser consultado).
Tests: `dotnet test LosRalos.sln` (requiere Docker), `npm test`, `npx tsc -b`, `npm run lint`, `npm run build`, react-doctor completo.

## Specs

- S1. "quiero que hagas una revision de todo el proyecto, mejores todo lo que se pueda, manteniendo las buenas practicas y eficiencia, tambien el rendimiento".
- S2. "tambien haz que react doctor este al 100/100". Se mide con el escaneo completo.
- S3. "docker abierto, correlo": la suite completa corre con los tests de integracion incluidos.
- S4. (derivada de S1) Editar un profesional y vaciar un campo opcional lo borra; un campo ausente en el PATCH no cambia.
- S5. (derivada de S1) `porPagina` fuera de rango no produce 500 ni vuelca la tabla.
- S6. (derivada de S1) Eliminar definitivamente un profesional cuyos documentos ya fueron eliminados funciona, y un fallo no deja un registro falso de auditoria.
- S7. (derivada de S1) Una subida fallida no deja archivos huerfanos ni lotes a medias.
- S8. (derivada de S1) Cerrar sesion queda auditado y no deja datos personales en la cache del navegador.
- S9. (derivada de S1) El codigo de paginas no visitadas y pdfjs no entran en la carga inicial.

## Tasks

- [ ] T1. Backend: correccion de datos (S4, S5, S6). Inline.
- [ ] T2. Backend: archivos y lote (S7). Inline.
- [ ] T3. Backend: autenticacion, rate limit y cabeceras (S1). Inline.
- [ ] T4. Frontend: errores, sesion y cache (S1, S8). Inline.
- [ ] T5. Frontend: carga inicial y recursos (S9). Inline.
- [ ] T6. Frontend: react-doctor (S2). Inline.
- [ ] T7. Duplicacion, configuracion y documentacion (S1). Inline.
- [ ] T8. Verificacion independiente y cierre (S1, S2, S3).

## Log

- L1. 2026-12-29, pedido original: "utilizando skills de todos los lenguajes usados quiero que hagas una revision de todo el proyecto, mejores todo lo que se pueda, manteniendo las buenas practicas y eficiencia, tambien el rendimiento. No me preguntes si quiero hacerlo, hazlo"
- L2. 2026-12-29, agregado: "tambien haz que react doctor este al 100/100"
- L3. 2026-12-29, agregado: "docker abierto, correlo"
- L4. Linea base: backend 78 unitarios verdes; frontend 187 tests verdes, 4 advertencias de lint, JS inicial 1130.18 kB (344.46 kB gzip); react-doctor 49/100.
