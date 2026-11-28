const express = require('express');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// GET /api/cart
router.get('/', authenticateToken, (req, res) => {
  const items = db.prepare(`
    SELECT c.id, c.quantity, p.id as product_id, p.name, p.price, p.original_price,
           p.image_url, p.stock, p.badge
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC
  `).all(req.user.id);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  res.json({ items, total: parseFloat(total.toFixed(2)), itemCount });
});

// POST /api/cart - add item
router.post('/', authenticateToken, (req, res) => {
  const { product_id, quantity = 1 } = req.body;

  if (!product_id) return res.status(400).json({ error: 'Product ID required' });

  const product = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const existing = db.prepare('SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?').get(req.user.id, product_id);

  if (existing) {
    const newQty = existing.quantity + parseInt(quantity);
    if (newQty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} items in stock` });
    }
    db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(newQty, existing.id);
  } else {
    if (parseInt(quantity) > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} items in stock` });
    }
    db.prepare('INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, product_id, parseInt(quantity));
  }

  res.json({ message: 'Item added to cart' });
});

// PUT /api/cart/:id - update quantity
router.put('/:id', authenticateToken, (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) return res.status(400).json({ error: 'Invalid quantity' });

  const item = db.prepare('SELECT c.id, p.stock FROM cart c JOIN products p ON c.product_id = p.id WHERE c.id = ? AND c.user_id = ?').get(req.params.id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Cart item not found' });

  if (parseInt(quantity) > item.stock) {
    return res.status(400).json({ error: `Only ${item.stock} items in stock` });
  }

  db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(parseInt(quantity), req.params.id);
  res.json({ message: 'Cart updated' });
});

// DELETE /api/cart/:id - remove item
router.delete('/:id', authenticateToken, (req, res) => {
  const item = db.prepare('SELECT id FROM cart WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!item) return res.status(404).json({ error: 'Cart item not found' });

  db.prepare('DELETE FROM cart WHERE id = ?').run(req.params.id);
  res.json({ message: 'Item removed from cart' });
});

// DELETE /api/cart - clear cart
router.delete('/', authenticateToken, (req, res) => {
  db.prepare('DELETE FROM cart WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Cart cleared' });
});

module.exports = router;
