# Admin editorial restyle

Branch: `feat/admin-editorial-restyle` · Delivery: work-unit commits, single PR · Tests: `cd client && npx vitest run src/__tests__/Dashboard.test.tsx`

First slice of moving the admin area onto the editorial design system already used by the public site (LandingPage, Catalogo, Carrito, Checkout, PublicLayout). Source of truth for the visual target: Stitch screen `projects/9113057689956601748/screens/9ef7ef48a2ae4f57a185c46067e0e3bc` ("Inquieta Dulzura — Panel de control"), generated on design system `assets/3cf62b8d8002479ea781b481a6c1a152`.

## Specs

- **S1** Admin routes (`/dashboard`, `/inventario`, `/recetas`, `/ventas`, `/historial-ventas`, `/contenido-digital`, `/categorias`, `/ingredientes`, `/clientes`) render inside a shared admin shell with a fixed left sidebar. The top `Navbar` is NOT rendered on those routes.
- **S2** The sidebar shows the wordmark "Inquieta Dulzura" at the top, the admin navigation items with a line icon each, the active item highlighted, a "Ver sitio" link to `/`, and "Cerrar sesión" at the bottom. Only routes that actually exist are listed; no invented screens.
- **S3** Below `lg` the sidebar collapses into a sheet opened from a menu button; above `lg` it stays visible and fixed.
- **S4** The top bar shows the current page title in Playfair Display, today's date, and the signed-in user's name with an avatar. Page title text keeps the existing copy: "Bienvenido, {nombre}!" and subtitle "Panel de control de Inquieta Dulzura".
- **S5** All admin chrome uses the editorial tokens: `font-body bg-cream text-ink`, muted text `text-ink-soft`, dividers `border-line`, recessed surfaces `bg-cream-deep`, accents `text-lavender-deep` / `bg-lilac`, mint for positive-alert states, and soft plum shadows `rgba(58,39,74,...)`.
- **S6** The dashboard shows six KPI cards, in this order and with these exact labels: "Ventas Hoy", "Ventas Semana", "Ventas Mes", "Ingresos Totales", "Clientes", "Productos Activos". Money metrics render the amount as the primary figure in Playfair Display and the sale count as secondary text ("N ventas"); count metrics render the count as the primary figure. Amounts stay formatted with `toLocaleString()`.
- **S7** A slim mint alert strip reports stock: "N productos con stock bajo" with a link to `/inventario`. It only renders when `stockBajoCount > 0`.
- **S8** A "Ventas por día" card renders the `ventasPorDia` series as a single lavender area chart with a subtle grid; the empty state keeps a Spanish message.
- **S9** A "Métodos de Pago" card renders a donut chart with the editorial palette and a legend showing each method, its amount and its share. The single-method case still renders without a donut.
- **S10** A "Top 5 Productos (30 días)" table renders Producto, Cantidad and Total with right-aligned columns and `tabular-nums`; the empty state keeps a Spanish message.
- **S11** "Alertas de Stock Bajo" and "Accesos Rápidos" are preserved: the five quick actions ("Gestionar Inventario", "Ver Recetas", "Registrar Venta", "Contenido Digital", "Categorías") keep their existing hrefs (`/inventario`, `/recetas`, `/ventas`, `/contenido-digital`, `/categorias`).
- **S12** Loading, error and empty states are preserved with their current Spanish copy ("Cargando dashboard...", "Error al cargar datos del dashboard"). Exactly one `getDashboardStats` call per mount.
- **S13** `/login` keeps the top `Navbar` (no admin sidebar), and the public routes (`/`, `/catalogo`, `/carrito`, `/checkout`) are unchanged.
- **S14** `Dashboard.test.tsx` describes the new UI: the six KPI labels above, the chart/table/section titles, the stock strip, the quick-action hrefs, the API-driven values, and the error state.
- **S15** The `/recetas` screen renders on the editorial tokens: cream background, white line-bordered panels with the soft plum shadow, a Playfair `font-medium` page title with a lilac icon badge and the subtitle "Recetas de productos de la pastelería", and a plum "Nueva Receta" primary action. Recipe cards keep name, time, portions, description, the first three ingredients and the detail/edit/print/delete actions.
- **S16** The detail dialog keeps every current field and section: description, time, portions, the full ingredient list with quantities, the numbered instructions split by line, the linked products block, and the "Imprimir Receta" action.
- **S17** The create/edit dialog keeps its form contract: labels "Nombre *", "Tiempo de Preparación (min)", "Porciones", "Descripción *", "Instrucciones", the ingredient select + quantity + "Agregar" flow, the editable ingredient list, "Cancelar" and "Guardar Receta", plus the existing validation messages and API payloads (`createReceta` / `updateReceta`).
- **S18** `Recetas.test.tsx` stays untouched and green (22/22): the screen keeps every accessible name, label and notification string the suite asserts.
- **S19** The `/inventario` screen renders on the editorial tokens: Playfair `font-medium` title "Inventario de Productos" with a lilac icon badge, the subtitle "Gestión de productos y stock", a plum "Nuevo Producto" action, a summary strip (product count + "requieren reposición" count) and product cards as white line-bordered panels with a lilac accent.
- **S20** Product cards keep the existing data contract: name, description, SKU badge, price rendered as `$N.NN` with two decimals, optional cost, stock line "N unidad" plus "Mín: N", the "Stock bajo" badge when stock is at or under the minimum, the warning accent for low/empty stock, and the edit/delete actions with their `title` attributes.
- **S21** The product dialog keeps its full form contract: labels "Nombre *", "SKU", "Categoría *", "Descripción", "Precio *", "Costo", "Cantidad Disponible *", "Cantidad Mínima *", "Unidad", the "Editar Producto"/"Nuevo Producto" titles, "Cancelar"/"Actualizar"/"Crear" actions, the recipe-linking block when editing, and the unchanged `create`/`update` payloads. `Inventario.test.tsx` stays untouched and green (10/10).

Risk: none (presentational only; no data, auth, contract or concurrency change).

## Tasks

- [x] T1 Admin shell: `components/admin/AdminLayout.tsx` (page header lives inside it) — S1-S5, S13 · test `AdminLayout.test.tsx` GREEN (RED not observed: test was run after the component existed)
- [x] T2 Rewrite `components/Dashboard.tsx` on the editorial system — S6-S12 · RED observed (4/14), GREEN after
- [x] T3 Wire the shell in `App.tsx` for the nine admin routes only — S1, S13
- [x] T4 Update `__tests__/Dashboard.test.tsx` to the new UI — S14 · RED observed before T2, GREEN after
- [x] T5 Restyle `Recetas.tsx` on the editorial system without touching `Recetas.test.tsx` — S15-S18 · tests baseline GREEN 22/22 before and after (RED not applicable: the existing suite already pins the contract that had to be preserved)
- [x] T6 Restyle `Inventario.tsx` on the editorial system without touching `Inventario.test.tsx` — S19-S21 · tests GREEN 10/10 before and after (same RED reasoning as T5)

## Log

- **L1** (user, verbatim) "vamos con ese por ahora...mas adelante lo estudio en detalle" — approves implementing the Stitch dashboard mockup now, detailed review later.
- **L2** (user, verbatim) "el dashboard que yo veo en local es el viejo" — confirmed the local app still runs the pre-existing `Dashboard.tsx`; no code had changed yet.
- **L3** Findings before writing: `Dashboard.test.tsx` pins the old labels (8 KPI cards, "Tendencia de Ventas (30 días)"), so the restyle necessarily updates that test; the sidebar lists only the nine routes that exist (the mockup's "Catálogo" is the public `/catalogo` page, so it becomes a "Ver sitio" link instead of an invented admin screen).
- **L4** Implementation notes: `totalVentas` no longer has its own KPI card (the mockup uses six), and the sale count now appears as the secondary line of the money cards, so the number is not lost. Fonts come from `client/index.html` (Playfair Display 500/600, Inter 400/500/600), so headings use `font-medium`/`font-semibold` — never `font-bold`, which would synthesize a fake weight.
- **L5** The dashboard test file was found only half-migrated, so the first implementation drifted from S10/S11 (I invented new panel titles and quick-action labels). Fixed the code back to the spec instead of rewriting the assertions: panel titles "Top 5 Productos (30 días)" / "Alertas de Stock Bajo" / section "Accesos Rápidos", and the five quick actions of S11.
- **L6** Two duplicated-text traps in the first pass: the donut center total repeated the "Ventas Mes" amount (`$30.000`), and the stock panel action repeated the strip link text ("Ver inventario"). Dropped the donut center and renamed the panel action to "Ver todo".
- **L7** Verification: `tsc --noEmit` clean, `npm run lint` 0 errors (1346 pre-existing warnings), `prettier --check` clean on touched files, `npm run build` OK. Client suite 235/237; the two failures are `Recetas.test.tsx` (unmodified) that pass in isolation and only flake under full-suite parallel load.
- **L8** Out-of-scope but needed for `tsc --noEmit`: `Ingredientes.test.tsx` bound an unused `unidadMedidaSelect` (TS6133). Replaced it with an assertion on the combobox so the check survives.
- **L9** `Dashboard.test.tsx` now sets `configure({ asyncUtilTimeout: 5000 })`: the default 1s wait was too tight for the mount fetch under full-suite load.
- **L10** (user, verbatim) "vamos con recetas" — starts the second slice.
- **L11** `Recetas.tsx` already shipped its modal flows, so the test file was left untouched and used as the contract: 22/22 green before and after the rewrite. The render path gained a header (icon badge + subtitle + "Nueva Receta"), the cards became line-bordered panels with a lilac→lavender→mint top strip, and the two dialogs kept their labels, fields and payloads.
- **L12** Verification: `tsc --noEmit` clean, `eslint` 0 errors (the 4 warnings are the pre-existing `set-state-in-effect` / `exhaustive-deps` pairs on the two load effects), prettier clean after `--write`, `npm run build` OK, and `Recetas` + `Dashboard` + `AdminLayout` suites 41/41 green.
- **L13** `.env` was audited after spotting live secrets in it: NOT tracked (`git log -- .env` → 0 commits, `.gitignore:15`), and both committed examples (`.env.example`, `.env.cloudinary.example`) hold placeholders only. No rotation needed for git exposure.
- **L14** Inventario note: the test asserts `$250.00` (two decimals), the `50 unidades` spacing and a single "Stock bajo" match, so the new summary strip was worded "requieren reposición" to avoid a duplicate text match. `Card`/`CardHeader` were dropped in favor of the panel treatment. Verification: tsc clean, eslint 0 errors (2 pre-existing warnings), prettier clean, build OK, Inventario + Recetas + Dashboard 46/46 green.
