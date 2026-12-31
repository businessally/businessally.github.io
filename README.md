# Cassowary — Estudio digital

Experiencia web de selva tropical para Cassowary, estudio de soluciones digitales. El sitio recorre cuatro escenas con parallax por capas, ilustración tropical, aves animadas y navegación adaptable; presenta webs 3D, automatización, tiendas online y agentes de IA.

## Desarrollo y comprobaciones

Requisitos locales: Node.js 24 y pnpm 11.25.0 (versión fijada en `package.json`). Desde la raíz del repositorio:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
```

`pnpm build` ejecuta TypeScript y genera la versión estática en `dist/`. `pnpm preview` permite revisar ese build localmente. En local, Vite usa la raíz `/`; el workflow de Actions toma el nombre del repositorio y configura el prefijo de GitHub Pages (`/web/` para este repositorio).

## Recursos incluidos

Las ocho imágenes WebP de las cuatro escenas están versionadas en `public/assets/scenes/`. Las fuentes Cormorant Garamond y DM Sans se sirven desde el proyecto (archivos WOFF2 bajo `src/assets/fonts/`, con sus licencias OFL en `public/assets/fonts/`). Los iconos SVG/PNG están en `public/`. El cliente no depende de rutas de Manus Storage ni de Google Fonts para mostrar su experiencia.

## GitHub Pages

El repositorio contiene `.github/workflows/deploy-pages.yml`. El workflow solo se inicia manualmente (`workflow_dispatch`): subir commits a `main` no publica el sitio ni inicia un despliegue. **No se ha ejecutado este workflow ni se ha habilitado Pages como parte de esta preparación.**

Cuando se decida publicar:

1. En GitHub, abrir **Settings → Pages** y seleccionar **GitHub Actions** como fuente de build/deployment.
2. Abrir **Actions → Deploy to GitHub Pages → Run workflow**, elegir `main` y confirmar la ejecución.
3. El workflow instala pnpm, construye `dist/`, sube ese artefacto y lo despliega con las acciones oficiales de Pages. La URL de Pages aparecerá en el resultado de GitHub.

El build está preparado para una URL de proyecto `https://<owner>.github.io/<repo>/`; no requiere dominio personalizado. La salida publicada es solamente el cliente estático. GitHub Pages no ejecuta `server/`, Express, MySQL ni `/api/health`. El formulario de contacto sí funciona en modo estático: construye un `mailto:` dirigido a `contact@cassowary.pro` para que el visitante lo envíe desde su propia aplicación de correo.

**Visibilidad:** no se ha cambiado la privacidad del repositorio. En GitHub Free, Pages requiere un repositorio público; los planes que admiten Pages para repositorios privados pueden publicar un sitio accesible públicamente. Confirmar el plan y la visibilidad antes de ejecutar el workflow.
