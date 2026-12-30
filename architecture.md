# Architecture & Design — Cassowary Agencia Digital

## Product architecture
Aplicación web Vite + React + TypeScript servida por Express en el puerto 3000 (`dist/` en producción, middleware Vite en desarrollo). Mantiene `/api/health` y añade `/api/contact` en modo seguro para recibir solicitudes del modal de proyecto sin exponer datos.

Las ilustraciones de los 4 capítulos (12 capas: `z-scene` opaco + `z-mid` y `z-near` con transparencia alfa nativa) se generan con Nano Banana 3 (`16:9` 2K), se limpian en sus dimensiones nativas 2K (eliminación de motas alfa y bleed RGB de bordes), se codifican en WebP y se alojan en `/manus-storage/public/`.

## Design direction
- **Design Movement:** Diorama tropical en gouache y papel recortado traducido a cine web interactivo 2.5D/3D.
- **Core Principles:** (1) profundidad constante en 3 planos con dolly-zoom y parallax de puntero; (2) aves tropicales vivas con movimiento sutil y fluido; (3) estética selvática ininterrumpida de principio a fin; (4) texto mínimo y de alto contraste sobre bolsillos de sombra natural.
- **Color Philosophy:** Esmeralda nocturno (`#081816`) y azul selva profundo (`#0c2120`) como base; azul cobalto casuario (`#1d63dc`), coral guacamayo (`#f05a42`) y oro sol (`#f2b949`) como acentos vibrantes; crema cálido (`#fbf3e4`) para tipografía legible.
- **Layout Paradigm:** Escenario fijo `position: fixed; inset: 0` con contenedor `16:9` overscan sobre un rail de scroll de `400svh`, sin secciones externas ni tarjetas genéricas.
- **Signature Elements:** Cresta de casuario geométrica en la marca, aves tropicales SVG animadas en vuelo entre capas y línea de progreso selvática.
- **Interaction Philosophy:** El scroll impulsa el viaje por la selva; el puntero separa los planos en estéreo; las aves animadas aportan vida continua.
- **Animation:** Dolly-zoom por capítulo (`far: 1.06→1.14`, `mid: 1.0→1.24`, `near: 1.0→1.50`), parallax opuesto al puntero, vuelo suave de aves en SVG/CSS, y respeto estricto a `prefers-reduced-motion` y `?screenshot=1`.
- **Typography System:** `Cormorant Garamond` para titulares expresivos y `DM Sans` para microcopy e interfaz.
- **Brand Essence:** Agencia digital que transforma negocios con webs 3D, automatización e IA desde una estética tropical inolvidable.
- **Brand Voice:** Directa, evocadora y concisa. Ejemplos: "Profundidad que cautiva." "Inteligencia que responde."
- **Wordmark & Logo:** Logotipo tipográfico `CASSOWARY` acompañado de un emblema SVG minimalista de cresta de casuario en cobalto y oro.
- **Signature Brand Color:** Azul Casuario (`#1d63dc`) y Coral Trópico (`#f05a42`).

## Scroll Scenes & Files
- `src/App.tsx`: Escenario parallax de 4 capítulos (`cassowary-hero`, `webs-3d`, `automatizacion`, `agentes-ia`), capa de aves tropicales animadas (`TropicalBirdsOverlay`), cabecera transparente y `<dialog>` de contacto.
- `src/styles.css`: Sistema tipográfico, tokens tropicales, animaciones de aves y follaje, responsive móvil y `prefers-reduced-motion`.
- `server/index.mjs`: Servidor Express con `/api/health` y `/api/contact`.
