const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/products - list with filters
router.get('/', (req, res) => {
  const { category, search, q, sort, minPrice, maxPrice, featured, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const searchTerm = q || search; // accept both 'q' and 'search'

  let query = `
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    query += ' AND c.slug = ?';
    params.push(category);
  }

  if (searchTerm) {
    query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    params.push(`%${searchTerm}%`, `%${searchTerm}%`);
  }

  if (minPrice) {
    query += ' AND p.price >= ?';
    params.push(parseFloat(minPrice));
  }

  if (maxPrice) {
    query += ' AND p.price <= ?';
    params.push(parseFloat(maxPrice));
  }

  if (featured === 'true') {
    query += ' AND p.featured = 1';
  }

  // Count total
  const countQuery = query.replace('SELECT p.*, c.name as category_name, c.slug as category_slug', 'SELECT COUNT(*) as total');
  const total = db.prepare(countQuery).get(...params)?.total || 0;

  // Sort - accept frontend format (price_asc, price_desc) and old format (price-asc, price-desc)
  const sortMap = {
    'price_asc': 'p.price ASC',
    'price-asc': 'p.price ASC',
    'price_desc': 'p.price DESC',
    'price-desc': 'p.price DESC',
    'rating': 'p.rating DESC',
    'newest': 'p.created_at DESC',
    'popular': 'p.review_count DESC',
  };
  query += ` ORDER BY ${sortMap[sort] || 'p.featured DESC, p.rating DESC'}`;
  query += ' LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const products = db.prepare(query).all(...params);

  res.json({
    products,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit)),
    }
  });
});

// GET /api/products/categories
router.get('/categories', (req, res) => {
  const categories = db.prepare(`
    SELECT c.*, COUNT(p.id) as product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id
  `).all();
  res.json(categories);
});

// GET /api/products/:id
router.get('/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!product) return res.status(404).json({ error: 'Product not found' });

  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC
    LIMIT 10
  `).all(req.params.id);

  res.json({ ...product, reviews });
});

// POST /api/products - admin only
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  const { name, description, price, original_price, category_id, image_url, stock, badge, featured } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price are required' });
  }

  const result = db.prepare(`
    INSERT INTO products (name, description, price, original_price, category_id, image_url, stock, badge, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, description, price, original_price || null, category_id || null, image_url || null, stock || 0, badge || null, featured ? 1 : 0);

  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(product);
});

// PUT /api/products/:id - admin only
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  const { name, description, price, original_price, category_id, image_url, stock, badge, featured } = req.body;
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  db.prepare(`
    UPDATE products SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      price = COALESCE(?, price),
      original_price = ?,
      category_id = COALESCE(?, category_id),
      image_url = COALESCE(?, image_url),
      stock = COALESCE(?, stock),
      badge = ?,
      featured = COALESCE(?, featured)
    WHERE id = ?
  `).run(name, description, price, original_price !== undefined ? original_price : null, category_id, image_url, stock, badge !== undefined ? badge : null, featured !== undefined ? (featured ? 1 : 0) : null, req.params.id);

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// DELETE /api/products/:id - admin only
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
  res.json({ message: 'Product deleted successfully' });
});

// GET /api/products/:id/reviews
router.get('/:id/reviews', (req, res) => {
  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const reviews = db.prepare(`
    SELECT r.*, u.name as user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    WHERE r.product_id = ?
    ORDER BY r.created_at DESC
  `).all(req.params.id);

  res.json({ reviews });
});

// POST /api/products/:id/reviews
router.post('/:id/reviews', authenticateToken, (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const existing = db.prepare('SELECT id FROM reviews WHERE user_id = ? AND product_id = ?').get(req.user.id, req.params.id);
  if (existing) {
    db.prepare('UPDATE reviews SET rating = ?, comment = ? WHERE id = ?').run(rating, comment, existing.id);
  } else {
    db.prepare('INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)').run(req.user.id, req.params.id, rating, comment);
  }

  // Update product rating
  const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE product_id = ?').get(req.params.id);
  db.prepare('UPDATE products SET rating = ?, review_count = ? WHERE id = ?').run(parseFloat(stats.avg.toFixed(1)), stats.count, req.params.id);

  res.json({ message: 'Review submitted successfully' });
});

module.exports = router;
