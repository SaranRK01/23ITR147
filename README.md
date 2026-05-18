# Campus Notification Platform — Stage 1 (Demo)


Run the demo server locally:

1. Create a `package.json` (if you don't have one):

```bash
npm init -y
```

2. Install dependencies:

```bash
npm install express ws
```

3. Start the server:

```bash
npm start
```

Server will run on port 3000 by default. Endpoints are mounted under `/evaluation-service`.

WebSocket endpoint: ws://localhost:3000/evaluation-service/ws

Authentication (demo): POST `/evaluation-service/auth/login` with `{ "email": "user@example.com" }` — the returned `token` should be used as the Bearer token for protected endpoints.
