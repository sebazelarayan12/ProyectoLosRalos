# Legajos Digitales Frontend — AI Agent Ruleset

Ver spec en `docs/specs/2026-06-28-legajos-digitales-design.md` Sec. 10 para stack y convenciones frontend.

## Type-check — `npx tsc -b`

Verificar tipos con `npx tsc -b` antes de dar un cambio por terminado. `npx tsc --noEmit` no sirve
aca: el `tsconfig.json` de la raiz solo tiene `references`, asi que no compila nada y siempre sale
limpio aunque haya errores. `npm run build` usa `tsc -b && vite build`.

## Estructura — screaming architecture

Carpetas top-level dentro de `src/` scream por dominio/feature, no por capa tecnica:

```
features/<nombre>/
  components/   <- componentes propios de la feature (+ __tests__ al lado)
  context/       <- contexto de React si la feature lo necesita
  pages/         <- componentes montados directamente por una ruta
```

`lib/` es infraestructura transversal sin logica de negocio (cliente axios, utils de shadcn).
`components/ui/` es el kit shadcn generado (ruta fija por `components.json` — no reorganizar).
`routes/AppRouter.tsx` es composicion de la app (conecta features entre si), no logica de dominio.
`hooks/` (top-level) es exclusivamente para hooks genericos reutilizables entre features (ej.
`useDebounce`) — alias ya reservado por `components.json` para hooks propios de shadcn. Un hook
atado a una sola feature (ej. `useProfesionales`) va dentro de `features/<nombre>/hooks/`, nunca
en el `hooks/` top-level.

Al agregar una feature nueva (busqueda, perfil, documentos, usuarios): crear `features/<nombre>/`
con el mismo patron (`api/`, `components/`, `hooks/`, `pages/` segun necesite). No crear otras
carpetas tecnicas top-level (`contexts/`, `pages/` sueltas en `src/`) — eso vuelve a layered
architecture.

## Reutilizacion de componentes — obligatorio

**Regla irrompible: nunca duplicar codigo.** Antes de escribir un componente, hook o helper nuevo,
buscar si ya existe algo reutilizable (`src/components/`, `src/hooks/`, `lib/`). Si dos o mas
lugares necesitan la misma logica/markup, extraerla — no copiar y pegar con variaciones.

Arbol de decision — donde va un componente nuevo:

```
Se usa en una sola feature?
  -> features/<nombre>/components/

Se usa en 2+ features o pantallas, y es generico (compuesto con components/ui/)?
  -> src/components/ (ej: SelectField.tsx)

Es un primitivo shadcn sin logica propia?
  -> components/ui/ (via `npx shadcn add`, nunca a mano)
```

Arbol de decision — donde va un hook nuevo:

```
Logica de fetching/estado atada a una sola feature?
  -> features/<nombre>/hooks/

Utilidad generica reutilizable entre features (ej: useDebounce)?
  -> src/hooks/
```

Antes de dar un paso por completado, revisar si quedo JSX o logica casi identica repetida en 2+
archivos (mismo Field+Select, mismo bloque de validacion, mismas keys de localStorage) y extraerla
en ese momento — no dejarlo para "despues". Ejemplos ya resueltos en este proyecto:
- `SelectField` y `CampoTexto` (`src/components/`) — label + control + error. `CampoTexto` recibe `register`. `CampoPassword` suma el
  boton para ver la clave. `ConfirmarAccionDialog` con `peligrosa` para lo que no se puede deshacer.
- `ListadoPaginado` + `useCursorPagination` — cargando, error con reintento, vacio y paginacion de un listado.
- `ConfirmarAccionDialog` — confirmacion que queda abierta si la accion falla y se bloquea mientras corre.
- `EncabezadoTabla`, `EstadoVacio`, `EstadoBadge`, `FondoPunteado` — piezas visuales comunes.
- `lib/fechas.ts`, `lib/archivos.ts`, `lib/apiTypes.ts` — formato de fechas y tamanios, `PaginatedResponse`.
- `AUTH_TOKEN_KEY` / `AUTH_USUARIO_KEY` (`src/lib/authStorage.ts`) — unica fuente de verdad para
  las claves de `localStorage` de sesion, usada por `AuthContext` y `lib/api/index.ts`.

## Auth

- Claves de `localStorage` centralizadas en `lib/authStorage.ts` (`AUTH_TOKEN_KEY`,
  `AUTH_USUARIO_KEY`) — usadas por `features/auth/context/AuthContext.tsx` y `lib/api/index.ts`.
  Nunca declarar estas claves como string literal en otro lado.
- `lib/api/client.ts` expone `createApiClient({ getToken, onUnauthorized })` — interceptor de request
  agrega `Authorization: Bearer`, interceptor de response dispara `onUnauthorized` en 401.
- `onUnauthorized` (en `lib/api/index.ts`) limpia localStorage y fuerza `window.location.href = '/login'`
  (hard navigation, no usa React Router) — asi el estado de `AuthContext` se re-lee desde localStorage
  al recargar, sin necesidad de sincronizar contexto manualmente.

- `logout()` avisa a la API y vacia la cache de TanStack Query (`onSesionCerrada`, conectado en `App.tsx`).
- Password temporal: `PrivateRoute` lleva a `/cambiar-password`. Los requisitos estan en `requisitosPassword.ts` y tienen
  que coincidir con `CambiarPasswordRequest` de la API.
- Roles y permisos en `features/auth/lib/roles.ts` (`ROLES`, `puedeEscribir`): no comparar roles a mano para saber si se
  puede editar.
- Las rutas restringidas por rol van dentro de `RutaPorRol` en `AppRouter`. La autorizacion real es de la API.

## Queries que dejan auditoria

`GET /profesionales/{id}` y `GET /documentos/{id}/file` registran un acceso en la auditoria. Sus hooks no
vuelven a pedir los datos al recuperar el foco: cada refetch seria un acceso que nadie hizo.

## Carga diferida

Las paginas se importan con `lazy` en `AppRouter`. pdfjs (`lib/pdfMiniaturas`) se importa con `import()` recien
al elegir un PDF: no importarlo de forma estatica desde ningun componente.

## Windows 7 — Chrome 109

Hay PCs del hospital con Windows 7, donde Chrome y Edge quedaron en la version 109. La app tiene que andar ahi:
- Importar pdfjs desde `pdfjs-dist/legacy/build/`: la version comun usa `Iterator` y otras APIs que no existen, y
  si entra al bundle inicial la pantalla queda en blanco antes de que React (y el `ErrorBoundary`) arranque.
- `cssMinify: 'lightningcss'` y `build-plugins/coloresDeRespaldo.ts` agregan los colores que entiende ese
  navegador (`oklch()` y `color-mix()` son posteriores). No sacarlos de `vite.config.ts`.

## Instalacion en el celular

`lib/instalacionApp.ts` se importa en `main.tsx` porque `beforeinstallprompt` llega antes que las paginas diferidas.
No hay service worker a proposito: guardaria datos personales en el dispositivo.

## Modo oscuro

`public/tema.js` aplica el tema en el head para evitar el destello blanco (la CSP no permite scripts en linea);
`lib/tema.ts` lo alterna, con un circulo que se expande (View Transitions; en Chrome 109 cambia sin efecto). Usar siempre las variables de `index.css`, nunca un color fijo: se ve mal en uno de los dos.

## Headers de nginx

Viven en `nginx-security-headers.conf`. Todo `location` que use `add_header` tiene que incluirlo, porque
nginx no los hereda. Cloudflare Pages (produccion) no usa este archivo.

## DialogFooter con DialogContent p-0 — cancelar los margenes negativos

`DialogFooter` (`components/ui/dialog.tsx`) trae `-mx-4 -mb-4` para compensar el `p-4` por defecto de
`DialogContent`. Si el `DialogContent` padre usa `p-0`, pasar `mx-0 mb-0` en el className del
`DialogFooter`; si no, el footer queda corrido 1rem afuera del dialog. Ejemplo: `VisorDocumentoModal.tsx`.

## Button usa forwardRef a mano (React 18)

`components/ui/button.tsx` envuelve `Button` en `React.forwardRef` a mano: shadcn lo genera para
React 19 y este proyecto usa React 18.3.1, donde un componente funcion sin `forwardRef` descarta el
`ref`. Si se regenera con `npx shadcn add button`, volver a envolverlo. Sin el ref, los overlays
flotantes con `Button asChild` como trigger (`Popover`, `HoverCard`, `Tooltip`, `DropdownMenu`) quedan
fuera de pantalla, y los tests con jsdom no lo detectan porque no verifican posicionamiento.

## Radix + jsdom — polyfills obligatorios (Paso 6)

`src/test/setup.ts` polyfillea `hasPointerCapture`, `setPointerCapture`, `releasePointerCapture` y
`scrollIntoView` en `Element.prototype`. Sin esto, cualquier test que interactue con `Select` (y
probablemente `Combobox`, `DropdownMenu`, etc. de Radix) falla en jsdom con errores de puntero. Ya
esta resuelto a nivel global — no hay que repetirlo por test.

## Iframe de PDF — sin atributo sandbox

No agregar `sandbox` al iframe de `VisorDocumentoModal.tsx`, aunque react-doctor lo marque: el visor
PDF nativo de Chromium (PDFium) no carga dentro de un iframe sandboxeado, con ningun flag, y Chrome y
Brave muestran "(blocked:other)". El contenido es un blob generado por nosotros desde un archivo ya
validado en backend (MIME + magic bytes), no HTML de terceros.

## React doctor — 100/100 en el escaneo completo

Mantenerlo en 100 (`npx -y react-doctor@latest . --verbose`). Hay una sola excepcion, suprimida en la linea:
`iframe-missing-sandbox` en `VisorDocumentoModal.tsx`, por lo explicado arriba. No desactivar reglas globalmente.
Las variantes de shadcn van en su propio archivo (`button-variants.ts`, `badge-variants.ts`).

## Paginacion cursor-based en UI (Paso 6)

`PaginationPrevious`/`PaginationNext` de shadcn son para links reales (`<a href>`) navegables por
URL. Nuestra paginacion es cursor-based con estado en memoria (sin URL por pagina), asi que
`PaginacionResultados` usa `Button` simple con `disabled` dentro del wrapper `Pagination` (mantiene
el rol de accesibilidad `nav`) en lugar de `PaginationLink`. La pila de
cursores vive en `useCursorPagination`; llamar a `reiniciar()` en los handlers que cambian filtros, no en un
`useEffect`.

## Invalidar tambien el listado cuando una mutacion cambia campos filtrados por el backend (Paso 12)

Si un endpoint de busqueda filtra por un campo (ej: `ProfesionalRepository.SearchAsync` hace
`Where(p => p.Activo)`), cualquier mutacion que cambie ese campo (desactivar/reactivar/eliminar)
tiene que invalidar tambien el query key del listado (`['profesionales']`), no solo el del detalle
(`['profesional', id]`). Los hooks de listado (`useProfesionales`, etc.) usan `staleTime` de 2
minutos — sin invalidar el listado, un registro recien desactivado/eliminado queda "fantasma" en la
busqueda hasta que el cache expire solo. `react-doctor` (`query-mutation-missing-invalidation`) lo
detecta — no asumir falso positivo sin verificar si el campo mutado se usa como filtro en el
listado.
