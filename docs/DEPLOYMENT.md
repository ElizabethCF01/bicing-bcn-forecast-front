# Deployment Guide

This guide covers deploying the Bicing Barcelona application to various platforms.

---

## Table of Contents

- [Vercel (Recommended)](#vercel-recommended)
- [Docker](#docker)
- [Traditional Server](#traditional-server)
- [Environment Variables](#environment-variables)
- [Python Forecast API](#python-forecast-api)
- [Performance Optimization](#performance-optimization)
- [Monitoring](#monitoring)

---

## Vercel (Recommended)

Vercel is the easiest way to deploy Next.js applications.

### Prerequisites

- GitHub account
- Vercel account (free tier available)
- Repository pushed to GitHub

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

### Step 2: Deploy to Vercel

#### Option A: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel

# Deploy to production
vercel --prod
```

#### Option B: Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Click "Import Project"
3. Select your GitHub repository
4. Configure settings (Vercel auto-detects Next.js)
5. Click "Deploy"

### Step 3: Configure Environment Variables

In Vercel dashboard:

1. Go to Project Settings → Environment Variables
2. Add:
   ```
   FORECAST_API_URL=<your-forecast-api-url>
   ```

### Step 4: Deploy Forecast API

Your Python forecast API must be publicly accessible. Options:

1. **Railway**: `railway.app`
2. **Render**: `render.com`
3. **Fly.io**: `fly.io`
4. **AWS Lambda**: With API Gateway
5. **Google Cloud Run**: Serverless containers

### Automatic Deployments

Vercel automatically deploys:
- **Production**: Pushes to `main` branch
- **Preview**: Pull requests and other branches

---

## Docker

Deploy using Docker containers.

### Create Dockerfile

```dockerfile
# Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### Create docker-compose.yml

```yaml
version: '3.8'

services:
  web:
    build: .
    ports:
      - "3000:3000"
    environment:
      - FORECAST_API_URL=http://forecast-api:8000
    depends_on:
      - forecast-api

  forecast-api:
    build: ./forecast-api
    ports:
      - "8000:8000"
    environment:
      - MODEL_PATH=/app/models
    volumes:
      - ./models:/app/models
```

### Build and Run

```bash
# Build
docker-compose build

# Run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### Update next.config.js

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
};

module.exports = nextConfig;
```

---

## Traditional Server

Deploy to a VPS or dedicated server.

### Prerequisites

- Node.js 18+ installed
- PM2 or systemd for process management
- Nginx for reverse proxy

### Step 1: Install Dependencies

```bash
# Clone repository
git clone <your-repo-url>
cd bicing-barcelona

# Install dependencies
npm ci

# Build
npm run build
```

### Step 2: Use PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start application
pm2 start npm --name "bicing-barcelona" -- start

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup
```

### Step 3: Configure Nginx

```nginx
# /etc/nginx/sites-available/bicing-barcelona
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/bicing-barcelona /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### Step 4: SSL with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## Environment Variables

### Required Variables

```env
# Forecast API URL
FORECAST_API_URL=http://localhost:8000
```

### Optional Variables

```env
# Analytics
NEXT_PUBLIC_VERCEL_ANALYTICS=true

# Node environment
NODE_ENV=production

# Custom port (default: 3000)
PORT=3000
```

### Setting Environment Variables

#### Development (.env.local)
```bash
echo "FORECAST_API_URL=http://localhost:8000" > .env.local
```

#### Production (Vercel)
Set via Vercel Dashboard or CLI:
```bash
vercel env add FORECAST_API_URL production
```

#### Production (Docker)
In docker-compose.yml or .env file:
```yaml
environment:
  - FORECAST_API_URL=http://forecast-api:8000
```

#### Production (PM2)
Create ecosystem.config.js:
```javascript
module.exports = {
  apps: [{
    name: 'bicing-barcelona',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      FORECAST_API_URL: 'http://localhost:8000'
    }
  }]
};
```

---

## Python Forecast API

### Deployment Options

#### Option 1: Railway

1. Create `railway.toml`:
```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "uvicorn main:app --host 0.0.0.0 --port $PORT"
```

2. Deploy:
```bash
railway login
railway init
railway up
```

#### Option 2: Render

1. Create `render.yaml`:
```yaml
services:
  - type: web
    name: forecast-api
    env: python
    buildCommand: "pip install -r requirements.txt"
    startCommand: "uvicorn main:app --host 0.0.0.0 --port $PORT"
```

2. Connect repository in Render dashboard

#### Option 3: Docker

```dockerfile
# forecast-api/Dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### CORS Configuration

Ensure your Python API allows requests from your frontend domain:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://your-domain.com",
        "https://your-app.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## Performance Optimization

### Build Optimization

```javascript
// next.config.js
const nextConfig = {
  // Enable output file tracing
  output: 'standalone',

  // Optimize images
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  // Compress output
  compress: true,

  // Production source maps
  productionBrowserSourceMaps: false,
};
```

### Caching Strategy

```typescript
// app/api/stations/route.ts
return NextResponse.json(data, {
  headers: {
    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
  },
});
```

### CDN Configuration

Use Vercel's edge network or configure CloudFlare:

1. Point DNS to CloudFlare
2. Enable caching rules
3. Enable auto-minification
4. Enable Brotli compression

---

## Monitoring

### Vercel Analytics

Enable in project settings or add to layout:

```tsx
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### Error Tracking

#### Sentry

```bash
npm install @sentry/nextjs
```

```javascript
// sentry.client.config.js
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1.0,
});
```

### Performance Monitoring

Use Vercel Speed Insights:

```tsx
import { SpeedInsights } from '@vercel/speed-insights/next';

<SpeedInsights />
```

---

## Health Checks

### Next.js Health Check

Create `/app/api/health/route.ts`:

```typescript
import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
}
```

### Python API Health Check

```python
@app.get("/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}
```

---

## Rollback Strategy

### Vercel

Instant rollback to previous deployment:

```bash
vercel rollback
```

Or via dashboard: Deployments → Click deployment → Promote to Production

### Docker

Keep previous images:

```bash
docker tag bicing-barcelona:latest bicing-barcelona:backup
docker-compose up -d

# Rollback
docker-compose down
docker tag bicing-barcelona:backup bicing-barcelona:latest
docker-compose up -d
```

---

## Troubleshooting

### Build Failures

Check logs:
```bash
# Vercel
vercel logs

# Docker
docker-compose logs web

# PM2
pm2 logs bicing-barcelona
```

### Out of Memory

Increase Node.js memory:
```json
// package.json
{
  "scripts": {
    "build": "NODE_OPTIONS='--max-old-space-size=4096' next build"
  }
}
```

### Slow API Responses

1. Enable caching
2. Use CDN for static assets
3. Optimize database queries (if applicable)
4. Scale forecast API horizontally

---

## Security Checklist

- [ ] HTTPS enabled
- [ ] Environment variables secured
- [ ] CORS configured properly
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Dependencies updated
- [ ] Secrets not committed to Git
- [ ] API authentication (if needed)

---

## Post-Deployment

1. Test all features in production
2. Monitor error rates
3. Check performance metrics
4. Set up uptime monitoring
5. Configure alerts
6. Document deployment process
7. Create backup strategy

---

## Support

For deployment issues:
- Check Vercel docs: https://vercel.com/docs
- Check Next.js docs: https://nextjs.org/docs
- Open GitHub issue
