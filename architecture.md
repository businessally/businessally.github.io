# Arquitectura y dirección de diseño — Cassowary

## Arquitectura del producto

El proyecto mantiene su aplicación Vite + React + TypeScript servida en Manus por Express (`server/`, puerto 3000; middleware Vite en desarrollo). El sitio de GitHub Pages se construye en `dist/` y sirve exclusivamente el cliente estático: Pages no ejecuta Express, MySQL ni `/api/health`. El formulario no requiere API; genera un borrador `mailto:` para `contact@cassowary.pro` que envía el visitante desde su propia app de correo.

Las cuatro escenas usan ocho planos de imagen (uno de fondo y uno medio por escena) en `public/assets/scenes/`; el plano cercano se dibuja con SVG/CSS en `src/App.tsx`. Las fuentes Cormorant Garamond y DM Sans están empaquetadas como WOFF2 locales en `src/assets/fonts/`, y sus licencias SIL OFL 1.1 se conservan en `public/assets/fonts/`. Iconos SVG/PNG y el manifiesto de rutas están en `public/`. El navegador no necesita Manus Storage ni una petición a Google Fonts para cargar el sitio.

Vite usa `base: '/'` en desarrollo. En GitHub Actions, `vite.config.ts` deriva la base de `GITHUB_REPOSITORY` (por ejemplo, `/web/`) para que JavaScript, CSS, favicon y planos funcionen bajo la ruta de proyecto. El workflow `.github/workflows/deploy-pages.yml` construye `dist/` y lo publica únicamente bajo `workflow_dispatch`; no se ha habilitado Pages ni se ha ejecutado el workflow.

## Diseño

- **Design Movement:** diorama tropical en gouache y papel recortado, traducido a cine web interactivo 2.5D/3D.
- **Principios:** profundidad constante en tres planos; aves tropicales vivas con movimiento sutil; estética selvática ininterrumpida; texto mínimo y de alto contraste sobre sombras naturales.
- **Color:** esmeralda nocturno (`#081816`) y azul selva profundo como base; azul casuario (`#1d63dc`), coral guacamayo (`#f05a42`) y oro sol (`#f2b949`) como acentos; crema cálido (`#fbf3e4`) para legibilidad.
- **Composición:** escenario fijo que cubre el viewport y un rail de scroll de `400svh`, seguido de un footer selvático integrado.
- **Motivos:** cresta geométrica de casuario en la marca, aves tropicales animadas en SVG/CSS y línea selvática de progreso.
- **Interacción y animación:** el scroll impulsa el recorrido; el puntero separa planos en pantallas con puntero fino; el vuelo de las aves aporta movimiento continuo. Respetar `prefers-reduced-motion` y `?screenshot=1`.
- **Tipografía:** Cormorant Garamond para titulares y DM Sans para interfaz y microcopy, ambas servidas localmente.
- **Esencia y voz:** agencia digital que transforma negocios con webs 3D, automatización e IA desde una estética tropical memorable; directa, evocadora y concisa. Ejemplos: «Profundidad que cautiva» e «Inteligencia que responde».
- **Marca:** wordmark `CASSOWARY` acompañado de una cresta SVG minimalista en cobalto y oro; azul Casuario (`#1d63dc`) como color propio.

## Componentes principales

- `src/App.tsx`: cuatro capítulos, navegación, capas far/mid y selector de recursos con `import.meta.env.BASE_URL`, overlay de aves, footer y diálogo de contacto.
- `src/contact-mailto.ts`: asunto y cuerpo del borrador de correo.
- `src/styles.css`: estilos, fuentes locales, animaciones, paleta y comportamiento responsive.
- `public/assets/scenes/`: ocho imágenes WebP versionadas.
- `src/assets/fonts/`: WOFF2 locales; `public/assets/fonts/`: licencias de las familias tipográficas.
- `vite.config.ts` e `index.html`: base de Vite y favicon compatibles con raíz local y prefijo GitHub Pages.
- `.github/workflows/deploy-pages.yml`: build y despliegue manual del artefacto `dist/`; requiere seleccionar **GitHub Actions** como fuente en Settings → Pages antes de ejecutar.
