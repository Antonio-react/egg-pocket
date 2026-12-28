# EggPocket

Juego de mascota virtual para móvil (PWA). React + TypeScript + Tailwind + Vite.

- Diseño: `docs/diseno/`
- Reglas del proyecto: `AGENTS.md`
- Mapa del código: `PROJECT_STRUCTURE.md`

## CI y despliegue

- **CI (GitHub Actions):** el workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en `pull_request` hacia `main` y en `push` a `main`. Valida formato (`npm run format:check`), lint (`npm run lint`), comprobación de tipos (`npm run typecheck`), build de producción (`npm run build`) y pantallas en iPhone y Android (`npm run test:e2e`), cancelando ejecuciones anteriores en PRs cuando llegan nuevos commits.
- **Despliegue automático (Cloudflare Workers):** el repositorio está conectado directamente mediante Workers Builds usando `wrangler.jsonc` (sirviendo `./dist` con fallback SPA):
  - Cada cambio en `main` se despliega automáticamente a producción.
  - Cada pull request genera automáticamente una URL de previsualización (_preview URL_).

## Créditos y fuentes

- **Mapa lunar:** dibujo de la luna adaptado del mapa de la cara visible de la Luna de la **NASA** (_Lunar Reconnaissance Orbiter / NASA Scientific Visualization Studio_).
