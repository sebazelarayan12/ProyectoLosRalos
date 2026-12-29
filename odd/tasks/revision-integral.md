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

- [x] T1. Backend: correccion de datos (S4, S5, S6). Inline. Commit: db63137.
- [x] T2. Backend: archivos y lote (S7). Inline. Commit: 5b1df67.
- [x] T3. Backend: autenticacion, rate limit y cabeceras (S1). Inline. Commit: 5b1df67.
- [x] T4. Frontend: errores, sesion y cache (S1, S8). Inline. Commit: 25d1a3e.
- [x] T5. Frontend: carga inicial y recursos (S9). Inline. Commit: 25d1a3e.
- [x] T6. Frontend: react-doctor (S2). Inline. Commit: 4a6422a, 25d1a3e.
- [x] T7. Duplicacion, configuracion y documentacion (S1). Inline. Commit: 6035079, 080cf72.
- [x] T8. Verificacion independiente y cierre (S1, S2, S3). Commit: 7735204.

## Log

- L1. 2026-12-29, pedido original: "utilizando skills de todos los lenguajes usados quiero que hagas una revision de todo el proyecto, mejores todo lo que se pueda, manteniendo las buenas practicas y eficiencia, tambien el rendimiento. No me preguntes si quiero hacerlo, hazlo"
- L2. 2026-12-29, agregado: "tambien haz que react doctor este al 100/100"
- L3. 2026-12-29, agregado: "docker abierto, correlo"
- L4. Linea base: backend 78 unitarios verdes; frontend 187 tests verdes, 4 advertencias de lint, JS inicial 1130.18 kB (344.46 kB gzip); react-doctor 49/100.
- L5. 2026-12-29, backend: 197/197 verdes con integracion (antes 158/158).
- L6. 2026-12-29, frontend: 212/212 verdes; JS inicial 362 kB (118 kB gzip); react-doctor 100/100 con una supresion en linea (sandbox del iframe de PDF, que rompe el visor).
- L7. 2026-12-29, prueba en navegador contra API, Postgres y nginx reales con datos inventados: login, crear, subir, combinado, visor PDF, eliminar, editar, desactivar, logout auditado y mobile. Encontro y corrigio una CSP que bloqueaba los estilos de los toasts.
- L8. 2026-12-29, verificador independiente: 7 de 7 pruebas nuevas de API verdes (PATCH, borrado definitivo, lote invalido, cambio de rol, paginado con claves repetidas, catalogo concurrente, limites de solicitudes). Leyo solo una parte del frontend.
- L9. 2026-12-29, `estaCompleta` contaba dos veces una pagina repetida. No era alcanzable desde la pantalla, que oculta los controles de las paginas asignadas; se corrigio con tests. Frontend 215/215, react-doctor 100/100.
- L10. 2026-12-29, revision nativa: riesgo alto, corresponde revision; no se inicio porque requiere consentimiento del usuario.
- L11. 2026-12-29, el usuario aprobo la revision nativa: "si, revisa este cambio". No entraba en una sola pasada; se reviso en 6 partes (db63137, 5b1df67, 4a6422a y 25d1a3e dividido en tres). Las 6 aprobadas, sin hallazgos bloqueantes.
- L12. 2026-12-29, de las advertencias se corrigieron: aviso ante corte de conexion al subir el combinado, mensaje cuando no se descarga el lector de PDF, guion en expediente vacio y test de rollback. Backend 198/198, frontend 217/217, react-doctor 100/100.
