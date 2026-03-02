# OpenClaw Office - Production Deployment Guide

## Overview
This application consists of two parts:
- **Backend**: Node.js WebSocket server (deployed to Render)
- **Frontend**: Next.js static export (deployed to Vercel)

## Prerequisites
- Render account (https://render.com)
- Vercel account (https://vercel.com)
- Git repository with your code

## Step 1: Deploy Backend to Render

### Option A: Using render.yaml (Blueprint)
1. Push your code to GitHub/GitLab
2. In Render Dashboard, click "New +" → "Blueprint"
3. Connect your repository
4. Render will automatically detect `render.yaml` and configure the service
5. The service will be deployed at `https://openclaw-office-server.onrender.com`

### Option B: Manual Setup
1. In Render Dashboard, click "New +" → "Web Service"
2. Connect your repository
3. Configure:
   - **Name**: `openclaw-office-server`
   - **Runtime**: Node
   - **Build Command**: `cd server && npm install`
   - **Start Command**: `cd server && npm start`
   - **Plan**: Free
4. Add Environment Variables:
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `CORS_ORIGIN`: `https://your-vercel-domain.vercel.app`
5. Click "Create Web Service"

## Step 2: Deploy Frontend to Vercel

1. Push your code to GitHub/GitLab
2. In Vercel Dashboard, click "Add New..." → "Project"
3. Import your repository
4. Configure:
   - **Framework Preset**: Next.js
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Add Environment Variable:
   - `NEXT_PUBLIC_WS_URL`: `wss://openclaw-office-server.onrender.com`
6. Click "Deploy"

## Step 3: Update CORS (After First Deploy)

After getting your Vercel domain:
1. Go to Render Dashboard → Your Service → Environment
2. Update `CORS_ORIGIN` to match your Vercel domain (e.g., `https://openclaw-office.vercel.app`)
3. The service will auto-redeploy

## Environment Variables Reference

### Backend (Render)
| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Server port | `10000` |
| `CORS_ORIGIN` | Allowed frontend origin | `https://openclaw-office.vercel.app` |
| `JWT_SECRET` | Secret for auth (auto-generated) | - |

### Frontend (Vercel)
| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_WS_URL` | WebSocket server URL | `wss://openclaw-office-server.onrender.com` |

## Testing the Deployment

1. Visit your Vercel frontend URL
2. Check browser console for WebSocket connection status
3. The header should show "Connected" in green
4. Try hiring an agent to test full functionality

## Troubleshooting

### WebSocket Connection Fails
- Check that `NEXT_PUBLIC_WS_URL` uses `wss://` (secure WebSocket)
- Verify `CORS_ORIGIN` matches your Vercel domain exactly
- Check Render logs for connection errors

### Build Failures
- Ensure all dependencies are in package.json
- Check that Node.js version is compatible (18+ recommended)

### CORS Errors
- Verify the `CORS_ORIGIN` environment variable is set correctly
- Allow a few minutes for changes to propagate after updating env vars
