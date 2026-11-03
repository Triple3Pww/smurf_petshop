/**
 * SMURF Pet Shop — Backend Web Service Server
 *
 * - Hosts the JSON API at /api/*
 * - Connects to MySQL via mysql2/promise
 * - Runs on its OWN port (default 5001) — the front-end is served by a SEPARATE
 *   Node process (see frontend-server.js). CORS is enabled so the browser
 *   running on the front-end origin can call this API cross-origin.
 *
 * Port is read from .env (API_PORT). Mac note: port 5000 is used by AirPlay
 * Receiver, so the default is 5001.
 *
 * Run:  npm run start:backend
 */
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.API_PORT || process.env.PORT || 5001;

// MySQL connection pool — credentials come from .env
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Middleware: allow cross-origin requests from the front-end server, parse JSON bodies
app.use(cors());
app.use(express.json());

// -- API Routes --

// Get all categories
app.get('/api/categories', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/*
 * TEST CASE 1: Get All Products (No criteria)
 *   Method: GET, URL: /api/products
 *   Expected: 200 OK, JSON array of all products.
 * TEST CASE 2: Get Products by Category
 *   Method: GET, URL: /api/products?category=Dry%20Food
 *   Expected: 200 OK, JSON array of only Dry Food products.
 */
// Get all products with filters
app.get('/api/products', async (req, res) => {
  try {
    const { category, category_id, brand, pet_type, search, sort, weight, min_price, max_price, limit } = req.query;

    let query = `
      SELECT
        p.*,
        ANY_VALUE(pi.image_url) as image_url,
        ANY_VALUE(c.name) as category_name,
        ANY_VALUE(c.pet_type) as pet_type
      FROM products p
      LEFT JOIN product_images pi ON p.product_id = pi.product_id AND pi.is_main = 1
      JOIN categories c ON p.category_id = c.category_id
      WHERE 1=1
    `;

    const params = [];

    if (category) {
      query += ` AND c.name = ?`;
      params.push(category);
    }
    if (category_id) {
      query += ` AND p.category_id = ?`;
      params.push(category_id);
    }
    if (brand) {
      query += ` AND p.brand = ?`;
      params.push(brand);
    }
    if (pet_type) {
      query += ` AND c.pet_type = ?`;
      params.push(pet_type);
    }
    if (search) {
      query += ` AND (p.name LIKE ? OR p.brand LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    if (weight) {
      query += ` AND TRIM(p.weight) = TRIM(?)`;
      params.push(weight);
    }
    if (min_price !== undefined && min_price !== '') {
      query += ` AND p.price >= ?`;
      params.push(min_price);
    }
    if (max_price !== undefined && max_price !== '') {
      query += ` AND p.price <= ?`;
      params.push(max_price);
    }

    query += ` GROUP BY p.product_id`;

    if (sort === 'price_asc') query += ` ORDER BY p.price ASC`;
    else if (sort === 'price_desc') query += ` ORDER BY p.price DESC`;
    else if (sort === 'rating') query += ` ORDER BY p.rating DESC`;

    const limitNum = parseInt(limit, 10);
    if (Number.isInteger(limitNum) && limitNum > 0) {
      query += ` LIMIT ${limitNum}`;
    }

    const [rows] = await pool.query(query, params);
    
    // Mock review_count for the specified products
    const reviewCounts = {
      1: 128, 2: 542, 3: 89, 4: 210, 5: 42, 6: 1024, 7: 315, 8: 882
    };

    const enhancedRows = rows.map(row => ({
      ...row,
      review_count: reviewCounts[row.product_id] || Math.floor(Math.random() * 100) + 10
    }));

    res.setHeader('X-API-Version', '2.0-stock-fix');
    res.json(enhancedRows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/*
 * TEST CASE 1: Get Valid Product Details
 *   Method: GET, URL: /api/products/1
 *   Expected: 200 OK, JSON object of product ID 1 with images array.
 * TEST CASE 2: Get Invalid Product
 *   Method: GET, URL: /api/products/9999
 *   Expected: 404 Not Found, { "message": "Product not found" }
 */
// Get single product details
app.get('/api/products/:id', async (req, res) => {
  try {
    const productId = req.params.id;
    
    // Product info
    const [product] = await pool.query(`
      SELECT p.*, c.name as category_name, c.pet_type
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      WHERE p.product_id = ?
    `, [productId]);

    if (product.length === 0) return res.status(404).json({ message: 'Product not found' });

    // Variants logic removed
    
    // Images
    const [images] = await pool.query('SELECT * FROM product_images WHERE product_id = ?', [productId]);

    // Mock review_count
    const reviewCounts = {
      1: 128, 2: 542, 3: 89, 4: 210, 5: 42, 6: 1024, 7: 315, 8: 882
    };

    res.json({
      ...product[0],
      review_count: reviewCounts[productId] || 10,
      images
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/*
 * TEST CASE 1: Successful Customer Signup
 *   Method: POST, URL: /api/signup
 *   Body: { "username": "newuser1", "email": "newuser1@test.com", "password": "pass123" }
 *   Expected: 200 OK, { "success": true, "user": { "id": 11, "username": "newuser1", ... } }
 * TEST CASE 2: Duplicate Username/Email
 *   Method: POST, URL: /api/signup
 *   Body: { "username": "user1", "email": "user1@test.com", "password": "pass123" }
 *   Expected: 400 Bad Request, { "success": false, "message": "Username or Email already exists" }
 */
// User Signup
app.post('/api/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Check if user already exists
    const [existing] = await pool.query('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existing.length > 0) {
      return res.status(400).json({ success: false, message: 'Username or Email already exists' });
    }

    const [result] = await pool.query(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, password]
    );

    res.json({ success: true, user: { id: result.insertId, username, email } });
  } catch (err) {
    if (err.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ success: false, message: 'Database error: users table not found. Please contact admin to run schema.sql' });
    }
    res.status(500).json({ error: err.message });
  }
});

/*
 * TEST CASE 1: Successful User Login
 *   Method: POST, URL: /api/user/login, Body: { "username": "user1", "password": "pass123" }
 *   Expected: 200 OK, { "success": true, "user": {...} }
 * TEST CASE 2: Failed User Login
 *   Method: POST, URL: /api/user/login, Body: { "username": "user1", "password": "wrongpassword" }
 *   Expected: 401 Unauthorized, { "success": false, "message": "Invalid username or password" }
 */
// User Login
app.post('/api/user/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Check if user exists
    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
    
    if (rows.length > 0) {
      res.json({ success: true, user: { id: rows[0].user_id, username: rows[0].username, email: rows[0].email } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid username or password' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/*
 * TEST CASE 1: Successful Admin Login (Logs to DB)
 *   Method: POST, URL: /api/login, Body: { "username": "admin", "password": "admin" }
 *   Expected: 200 OK, { "success": true, "user": {...} }
 * TEST CASE 2: Failed Admin Login
 *   Method: POST, URL: /api/login, Body: { "username": "admin", "password": "wrong" }
 *   Expected: 401 Unauthorized, { "success": false, "message": "Invalid credentials" }
 */
// Admin Login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM admins WHERE username = ? AND password = ?', [username, password]);
    
    if (rows.length > 0) {
      // Log the login
      await pool.query('INSERT INTO login_logs (admin_id) VALUES (?)', [rows[0].admin_id]);
      res.json({ success: true, user: { id: rows[0].admin_id, username: rows[0].username } });
    } else {
      res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CRUD for Admin
/*
 * TEST CASE 1: Successfully Create Product
 *   Method: POST, URL: /api/admin/products
 *   Body: { "name": "Test Prod", "category_id": 1, "brand": "Brand", "price": 100 }
 *   Expected: 200 OK, { "success": true, "productId": 11 }
 * TEST CASE 2: Create Product Missing Required Fields
 *   Method: POST, URL: /api/admin/products, Body: { "price": 100 }
 *   Expected: 500 Internal Server Error (Due to DB constraint on name)
 * TEST CASE 3: Successfully Update Product
 *   Method: PUT, URL: /api/admin/products/1
 *   Body: { "name": "Updated Prod", "price": 150 }
 *   Expected: 200 OK, { "success": true, "message": "Product updated successfully" }
 * TEST CASE 4: Successfully Delete Product
 *   Method: DELETE, URL: /api/admin/products/1
 *   Expected: 200 OK, { "success": true, "message": "Product deleted successfully" }
 */
app.post('/api/admin/products', async (req, res) => {
  try {
    const { name, description, category_id, brand, weight, price, stock, image_url } = req.body;
    
    // Insert Product
    const [prodResult] = await pool.query(
      'INSERT INTO products (name, description, category_id, brand, rating, weight, price, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, description, category_id, brand, 5.0, weight || '', price || 0, stock || 0]
    );
    const productId = prodResult.insertId;

    // Insert Image
    await pool.query(
      'INSERT INTO product_images (product_id, image_url, is_main) VALUES (?, ?, ?)',
      [productId, image_url, true]
    );

    res.json({ success: true, productId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/products/:id', async (req, res) => {
  try {
    const productId = req.params.id;
    const { name, description, category_id, brand, weight, price, stock, image_url } = req.body;
    
    // Update Product
    await pool.query(
      'UPDATE products SET name=?, description=?, category_id=?, brand=?, weight=?, price=?, stock=? WHERE product_id=?',
      [name, description, category_id, brand, weight || '', price || 0, stock || 0, productId]
    );

    // Replace Images
    await pool.query('DELETE FROM product_images WHERE product_id=?', [productId]);

    await pool.query(
      'INSERT INTO product_images (product_id, image_url, is_main) VALUES (?, ?, ?)',
      [productId, image_url, true]
    );

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/products/:id', async (req, res) => {
  try {
    const productId = req.params.id;
    await pool.query('DELETE FROM products WHERE product_id = ?', [productId]);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Test database connection at startup
pool.getConnection()
  .then(connection => {
    console.log('✅ [Database] Connected successfully to MySQL');
    connection.release();
  })
  .catch(err => {
    console.error('❌ [Database] Connection failed!');
    console.error('--- Error Details ---');
    console.error(`Message: ${err.message}`);
    console.error(`Error Code: ${err.code}`);
    console.error(`Fatal: ${err.fatal}`);
    console.error('----------------------');
    console.log('💡 Tip: Make sure your MySQL service is running and the credentials in .env are correct.');
  });

// Debugging unhandled promise rejections (often causes exit code 1)
process.on('unhandledRejection', (reason, promise) => {
  console.error('🔥 CRITICAL: Unhandled Rejection at:', promise, 'reason:', reason);
});

// Server starts
app.listen(PORT, () => {
  console.log(`🚀 SMURF Pet Shop Server is running on http://localhost:${PORT}`);
});