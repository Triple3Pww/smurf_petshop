# SMURF Pet Shop — Back-end / Web Services (sec2_gr9_ws_src)

Express + MySQL JSON API for the SMURF Pet Shop project. Default port: **5001**
(macOS uses port 5000 for AirPlay Receiver, so we default to 5001 — change
`API_PORT` in `.env` if you prefer a different one).

## Run

```bash
npm install
cp .env.example .env       # then edit DB_PASSWORD (and API_PORT if needed)
mysql -u root -p < db/schema.sql      # one-time DB setup (run in cmd in from project root folder)
npm start                  # http://localhost:5001
```

Run the front-end (`sec2_gr9_fe_src/`) in a second terminal on port 3000.
Both `.env` files share the same `API_PORT` value so the front-end knows
where to reach this server.

## Endpoints

All endpoints are documented in `main.js` with comment blocks containing **≥2 Postman test cases**.

| Method | URL | Purpose |
|---|---|---|
| GET    | `/api/categories` | List categories |
| GET    | `/api/products` | Search / filter (criteria: search, pet_type, category, category_id, brand, weight, min_price, max_price, sort, limit) 
| GET    | `/api/products/:id` | Product detail + images |
| POST   | `/api/signup` | Customer sign-up |
| POST   | `/api/user/login` | Customer login |
| POST   | `/api/login` | Admin login (writes to `login_logs`) |
| POST   | `/api/admin/products` | Insert product |
| PUT    | `/api/admin/products/:id` | Update product |
| DELETE | `/api/admin/products/:id` | Delete product |

## Default credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin` |
| Customer | `user1` | `pass123` |
