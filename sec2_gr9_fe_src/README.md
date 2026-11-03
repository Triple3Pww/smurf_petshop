# SMURF Pet Shop — Front-end (sec2_gr9_fe_src)

Static front-end for the SMURF Pet Shop project. Runs as its own Node process on **port 3000**
(default) and consumes the back-end web services from `sec2_gr9_ws_src/`.

## Run

```bash
cp .env.example .env   # edit if you want different ports
npm install
npm start              # http://localhost:3000
```

Make sure the **back-end** (`sec2_gr9_ws_src/`) is also running.

## Configuration — one `.env`, no hard-coded ports

All ports live in `.env` (see `.env.example`):

```
FE_PORT=3000        # front-end static server
API_HOST=localhost  # where the browser reaches the API
API_PORT=5001       # back-end API port (5000 is taken by AirPlay on macOS)
```

The front-end server exposes `/config.js`, which sets `window.API_BASE_URL`
in the browser based on `API_HOST` + `API_PORT`. Every HTML page loads
`<script src="config.js"></script>` before `main.js`, so the JS picks up the
URL automatically — change the port in `.env` and the whole stack follows.

## Pages

| File | Description |
|---|---|
| `public/index.html`            | Home (Featured Products fetched live) |
| `public/login.html`            | Login (Customer / Admin) |
| `public/signup.html`           | Customer Sign Up |
| `public/search.html`           | Search + filter (≥3 criteria) |
| `public/product.html`          | Product detail |
| `public/admin-dashboard.html`  | Product Management (admin CRUD) |
| `public/about.html`            | About + Team + Open-Meteo + Google Maps |
