# Carrito + Checkout público

Branch: refactor/remove-user-registration-server (nombre heredado; renombrar antes de publicar)
Delivery: single-pr (local commits only; push/PR is a user decision)
Test runner: root `npx vitest` for server tests; `cd client && node ..\node_modules\vitest\vitest.mjs run` for client tests

## Specs

- S1 — Ruta `/carrito`: lista los ítems del `CartContext` (imagen o placeholder, nombre, precio unitario, subtotal por línea), permite cambiar cantidad con tope `stock_disponible` y quitar ítems. Muestra resumen (subtotal, envío "a coordinar", total) y CTA "Continuar con el pedido" hacia `/checkout`. Estado vacío con CTA a `/catalogo`.
- S2 — Ruta `/checkout`: formulario con nombre, teléfono, email (opcional), tipo de entrega `retiro | domicilio` (+ dirección obligatoria si es domicilio), notas y método de pago `efectivo | transferencia`. Valida en el cliente y muestra errores inline. Al confirmar: `POST /api/ventas/publica`, limpia el carrito y muestra pantalla de éxito con número de pedido y total.
- S3 — Endpoint público `POST /api/ventas/publica` (sin auth): valida stock y precios en el servidor (nunca confía en precios del cliente), crea la venta en estado `pendiente`, reserva stock, registra pago `pendiente` y reutiliza/crea el cliente por teléfono o email. Rate limited por IP. Errores: 400 pedido inválido, 409 stock insuficiente, 429 demasiados intentos.
- S4 — El badge del carrito en `PublicLayout` navega a `/carrito`; `/carrito` y `/checkout` usan el chrome público (sin Navbar admin, sin padding de admin).
- S5 — Suites verde: tests de servidor del endpoint/servicio y tests de cliente de carrito/checkout; build de cliente sin errores nuevos.

## Tasks

- T1 (S3) — Backend: schema zod, error `PedidoInvalidoError`, rate limit middleware, `PedidoPublicoService`, controller y ruta. Route: inline. ✅ done.
- T2 (S3) — Tests de servidor: schema + servicio (mock de pool) + mapeo de errores. Route: inline. ✅ 13/13 pass.
- T3 (S1) — `client/src/Carrito.tsx`. Route: inline. ✅ done.
- T4 (S2) — `client/src/Checkout.tsx` + tipos + `apiService.crearPedidoPublico`. Route: inline. ✅ done.
- T5 (S4) — `PublicLayout` badge + rutas en `App.tsx`. Route: inline. ✅ done.
- T6 (S5) — Tests de cliente, build, lint. Route: inline. ✅ Cliente 230/230 (con `--maxWorkers=4`; con paralelismo total Dashboard/Recetas flakean por timeout de carga, pasan aislados). Server 570/570. `vite build` OK. `tsc --noEmit` limpio salvo error preexistente de `Ingredientes.test.tsx`. ESLint 0 errores (warnings de mocks consistentes con tests existentes).

Commits (work units): `98ddd86` landing + catálogo editorial y `PublicLayout`; `67b7b01` endpoint público `POST /api/ventas/publica`; `73840c8` carrito + checkout + este documento; `076c347` refresh del skill registry.

## Log

- L1: "me gusto la landing + catalogo...continua con carrito y checkout"
- L2: Decisión del usuario: "¿Cómo querés que llegue el pedido?" → "Pedido real en el sistema". Se implementa endpoint público con venta `pendiente`.
- L3: `POST /api/ventas` existente exige auth (`authenticateToken`), por eso se agrega `/publica` con validación server-side de precios/stock.
- L4: Limitación conocida documentada: cancelar una venta no devuelve el stock reservado (comportamiento preexistente del sistema); el admin ajusta stock desde Inventario. No se modifica `updateVentaStatus` para no afectar ventas MP pendientes.
- L5: Fix del test de entrega sin dirección: el helper `buildValidInput` parseaba con zod (fallaba antes de llegar al servicio); ahora construye el input inválido directamente. 13/13 server tests pass.
- L6: Cliente: `Carrito.tsx`, `Checkout.tsx`, `types/PedidoPublico.ts`, `apiService.crearPedidoPublico`, badge a `/carrito`, rutas públicas `/carrito` y `/checkout`. Tests nuevos 13/13 pass. `tsc --noEmit` solo muestra el error preexistente de `Ingredientes.test.tsx`. Se mockeó `window.scrollTo` en `setup.ts` (jsdom no lo implementa).
- L7: Cierre de la entrega: el árbol tenía sin commitear también el rediseño editorial de landing/catálogo y las correcciones de navegación (Contacto → footer, Conócenos con `scroll-mt`). Se dividió en 4 commits por work unit, separando `App.tsx` entre el commit de páginas públicas (`AppShell`) y el de carrito/checkout (rutas). Verificación antes de commitear: server `pedido-publico.test.ts` 13/13; cliente Carrito/Checkout/LandingPage/Catalogo 34/34; `tsc --noEmit` solo el error preexistente de `Ingredientes.test.tsx`. Sin push ni PR (decisión del usuario).
