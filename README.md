# CheckMate Arena

CheckMate Arena is a React/Vite chess client with an Express, MongoDB, and Socket.IO backend.

## Requirements

- Node.js 22.12 or newer
- A MongoDB database

## Local development

1. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI` and a private, random `JWT_SECRET`.
2. Copy `frontend/.env.example` to `frontend/.env`.
3. Install and start the backend:

   ```sh
   cd backend
   npm ci
   npm start
   ```

4. In another terminal, install and start the frontend:

   ```sh
   cd frontend
   npm ci
   npm run dev
   ```

The frontend runs on `http://localhost:5173` and the API/socket server defaults to `http://localhost:5000`. During local development, Vite proxies `/api` requests to the backend, so the browser does not need to make cross-origin API requests.

## Production deployment

Deploy the backend as a long-running Node.js service that supports WebSocket/Socket.IO connections. Set these server-side environment variables in the hosting dashboard:

- `PORT`: supplied by the host, if required
- `MONGO_URI`: production MongoDB connection string; allow the backend host in the database network rules
- `JWT_SECRET`: a private random secret of at least 32 characters
- `JWT_EXPIRES_IN`: optional token lifetime (defaults to `7d`)
- `CLIENT_URL`: the exact HTTPS frontend origin; multiple origins may be comma-separated

Deploy `frontend` as a static Vite site. Set `VITE_API_URL` to the backend origin and, when the Socket.IO server uses a different origin, set `VITE_SOCKET_URL` as well. These `VITE_` variables are embedded at build time, so configure them before building:

```sh
cd frontend
npm ci
npm run lint
npm run build
```

Publish the contents of `frontend/dist`. The backend exposes `/` as a health endpoint. Configure the frontend host to serve `index.html` for client-side routes, and ensure the backend host permits WebSocket upgrades and the configured frontend origin.

## Checks

Run `npm run lint` and `npm run build` in `frontend`. The backend currently has no automated test script; `node --check` can validate its JavaScript syntax.
