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
- `SelectField` (`src/components/SelectField.tsx`) — Field + Select + opciones, usado por
  `FiltrosProfesionales` (Tipo y Planta). Reusar aca antes de escribir otro Select con label.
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

## React doctor — advertencias aceptadas (Paso 5)

- `src/components/ui/field.tsx` (useMemo antes de early return) y `src/components/ui/button.tsx`
  (export de `buttonVariants` junto al componente) son boilerplate generado por `shadcn init` —
  patron estandar de shadcn, no se tocan a mano salvo que un cambio real lo requiera.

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

## React doctor — advertencias aceptadas (Paso 8)

- `VisorDocumentoModal.tsx` — "Mutation without cache invalidation" en `eliminarMutation`: falso
  positivo. La invalidacion de `['profesional', id]` se delega al caller via el callback
  `onEliminado` (el modal no conoce esa query key, es responsabilidad de `PerfilProfesionalPage`).
- `VisorDocumentoModal.tsx` — "State synced to a prop inside an effect" en el `useEffect` que arma
  el blob URL: falso positivo. No es un ajuste de estado derivado de un prop — `URL.createObjectURL`
  crea un recurso del browser que exige `revokeObjectURL` en el cleanup al cambiar `blob`. Es el caso
  de "Synchronizing with an Effect" documentado por React, no el anti-patron de "adjusting state".
- `VisorDocumentoModal.tsx` — "iframe missing sandbox attribute": falso positivo, ver seccion
  "Iframe de PDF — sin atributo sandbox" arriba. Sandbox rompe el render nativo de PDF en
  Chromium. No agregar sandbox de vuelta aunque react-doctor lo siga marcando.

## React doctor — advertencias aceptadas (Paso 10)

- `SubirDocumentoDropzone.tsx` — "Mutation without cache invalidation" en la mutacion de subida:
  falso positivo, mismo patron que `VisorDocumentoModal` — la invalidacion de `['profesional', id]`
  se delega al caller via el callback `onSubido` (el dropzone no conoce esa query key).
- `ResetPasswordDialog.tsx` — "Mutation without cache invalidation": falso positivo. Resetear la
  password no cambia ningun campo visible en la lista de usuarios (`nombre`/`email`/`rol`/`activo`),
  no hay cache desactualizada que invalidar.
- `SubirDocumentoDropzone.tsx` — "Role used instead of HTML tag" en el `div role="button"` de la
  zona drag&drop: falso positivo. Es un dropzone real (necesita `onDragOver`/`onDrop`, que un
  `<button>` nativo no soporta bien) con soporte de teclado agregado a mano (`tabIndex`,
  `onKeyDown` para Enter/Space) — no un boton disfrazado.

## Paginacion cursor-based en UI (Paso 6)

`PaginationPrevious`/`PaginationNext` de shadcn son para links reales (`<a href>`) navegables por
URL. Nuestra paginacion es cursor-based con estado en memoria (sin URL por pagina), asi que
`PaginacionResultados` usa `Button` simple con `disabled` dentro del wrapper `Pagination` (mantiene
el rol de accesibilidad `nav`) en lugar de `PaginationLink`. El historial de cursores para "Anterior"
se maneja con una pila en el estado del componente (`historial: (string | undefined)[]`), reseteada
en los handlers de cambio de apellido/filtros (no en `useEffect` — sigue el patron
`rerender-move-effect-to-event` de vercel-react-best-practices).

## React doctor — advertencias aceptadas (Paso 11 — subida legajo combinado)

- `SubirLegajoCombinadoModal.tsx` — "Many related useState calls": react-doctor sugiere usar
  `useReducer` para consolidar los 6 useState relacionados (archivo, totalPaginas, miniaturas,
  seleccionadas, descartadas, segmentos). La sugerencia es valida desde el punto de vista de
  mantenibilidad (el estado se reseteaba junto en resetear()), pero la implementacion actual es
  clara y funcional. Convertir a useReducer seria un refactoring no trivial con riesgo de
  introducir bugs. Dejar como esta por ahora; es candidato para refactoring futuro si el
  componente crece en complejidad.

## Invalidar tambien el listado cuando una mutacion cambia campos filtrados por el backend (Paso 12)

Si un endpoint de busqueda filtra por un campo (ej: `ProfesionalRepository.SearchAsync` hace
`Where(p => p.Activo)`), cualquier mutacion que cambie ese campo (desactivar/reactivar/eliminar)
tiene que invalidar tambien el query key del listado (`['profesionales']`), no solo el del detalle
(`['profesional', id]`). Los hooks de listado (`useProfesionales`, etc.) usan `staleTime` de 2
minutos — sin invalidar el listado, un registro recien desactivado/eliminado queda "fantasma" en la
busqueda hasta que el cache expire solo. `react-doctor` (`query-mutation-missing-invalidation`) lo
detecta — no asumir falso positivo sin verificar si el campo mutado se usa como filtro en el
listado.
