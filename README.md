# cloudflare-subtools

A minimal Cloudflare Workers project for small utility endpoints.

## Scripts

- `npm run dev` starts the local Worker.
- `npm run check` runs TypeScript checks.
- `npm run typegen` generates Wrangler environment types.
- `npm run deploy` deploys the Worker.

## Endpoints

- `GET /` returns project metadata.
- `GET /health` returns a health check response.
