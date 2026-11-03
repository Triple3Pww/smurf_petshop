/**
 * SMURF Pet Shop — Front-end Static Server
 *
 * Serves the contents of public/ (HTML, CSS, JS, images). This is a SEPARATE
 * Node process from the back-end web-service server (main.js), satisfying the
 * project requirement that front-end and back-end run on different web servers.
 *
 * Ports are read from .env (FE_PORT, API_PORT, API_HOST). The /config.js endpoint
 * injects window.API_BASE_URL into every page, so HTML/JS never hard-codes a port.
 *
 * Run:  npm run start:frontend
 */
const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.FE_PORT || 3000;
const API_PORT = process.env.API_PORT || process.env.PORT || 5001;
const API_HOST = process.env.API_HOST || 'localhost';
const API_BASE_URL = `http://${API_HOST}:${API_PORT}/api`;

// Serve a tiny config script so the browser learns the API base URL at runtime.
// Loaded by every HTML page BEFORE main.js / admin.js.
app.get('/config.js', (req, res) => {
  res.type('application/javascript');
  res.send(`window.API_BASE_URL = ${JSON.stringify(API_BASE_URL)};`);
});

app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Front-end server listening on http://localhost:${PORT}`);
  console.log(`(Back-end API expected at ${API_BASE_URL})`);
});
