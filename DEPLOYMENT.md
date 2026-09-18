# Coolify Deployment Guide

This Next.js static site is ready for Coolify deployment.

## Option 1: Docker Compose (Recommended)

Coolify will detect and use `docker-compose.yml` automatically.

```bash
# Build and run locally to test
docker compose up --build -d

# View logs
docker compose logs -f portfolio

# Stop
docker compose down
```

The container exposes port 80. In Coolify, map it to your preferred port/domain.

## Option 2: Custom Dockerfile

If not using compose, Coolify can build directly from the Dockerfile:

- Build command: `docker build -t portfolio .`
- Run command: `docker run -p 80:80 portfolio`

## Option 3: Static Files Only

Since this is a static export (`output: "export"`), you can also:

1. Run `npm run build` locally or in CI
2. Upload the `out/` directory contents to Coolify's static file hosting
3. No container required

## Environment Variables

None required for basic deployment. Add via Coolify's environment settings if needed.

## Health Check

The nginx container serves the site immediately. Verify with:

```bash
curl -f http://localhost:80 || exit 1
```

## Rollback

Coolify maintains previous releases. To roll back:
1. Go to the app's Releases page in Coolify dashboard
2. Click "Restore" on the desired previous release
