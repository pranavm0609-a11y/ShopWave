const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders - place order
router.post('/', authenticateToken, (req, res) => {
  const { shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country, payment_method } = req.body;

  if (!shipping_name || !shipping_address || !shipping_city || !shipping_zip || !shipping_country) {
    return res.status(400).json({ error: 'All shipping fields are required' });
  }

  // Get cart items
  const cartItems = db.prepare(`
    SELECT c.quantity, p.id as product_id, p.price, p.stock, p.name
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `).all(req.user.id);

  if (cartItems.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  // Validate stock
  for (const item of cartItems) {
    if (item.quantity > item.stock) {
      return res.status(400).json({ error: `Insufficient stock for ${item.name}` });
    }
  }

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Create order in transaction
  const createOrder = db.transaction(() => {
    const orderResult = db.prepare(`
      INSERT INTO orders (user_id, total, shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(req.user.id, parseFloat(total.toFixed(2)), shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country, payment_method || 'card');

    const orderId = orderResult.lastInsertRowid;

    for (const item of cartItems) {
      db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)').run(orderId, item.product_id, item.quantity, item.price);
      db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product_id);
    }

    db.prepare('DELETE FROM cart WHERE user_id = ?').run(req.user.id);

    return orderId;
  });

  const orderId = createOrder();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

  res.status(201).json({ message: 'Order placed successfully', order });
});

// GET /api/orders - user's orders
router.get('/', authenticateToken, (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, COUNT(oi.id) as item_count
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `).all(req.user.id);

  const getItems = db.prepare(`
    SELECT oi.*, p.name, p.image_url
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `);

  for (let order of orders) {
    order.items = getItems.all(order.id);
  }

  res.json({ orders });
});

// GET /api/orders/:id
router.get('/:id', authenticateToken, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const items = db.prepare(`
    SELECT oi.*, p.name, p.image_url
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
  `).all(req.params.id);

  res.json({ ...order, items });
});

// PUT /api/orders/:id/cancel - customer cancels their own order
router.put('/:id/cancel', authenticateToken, (req, res) => {
  const order = db.prepare('SELECT id, status FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  
  if (order.status !== 'pending') {
    return res.status(400).json({ error: 'Only pending orders can be cancelled' });
  }

  // Restore stock
  const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(order.id);
  for (const item of items) {
    db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
  }

  db.prepare("UPDATE orders SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(order.id);
  res.json({ message: 'Order cancelled successfully' });
});

// GET /api/orders/admin/all - admin: all orders
router.get('/admin/all', authenticateToken, requireAdmin, (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let query = `
    SELECT o.*, u.name as user_name, u.email as user_email, COUNT(oi.id) as item_count
    FROM orders o
    JOIN users u ON o.user_id = u.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE 1=1
  `;
  const params = [];

  if (status) {
    query += ' AND o.status = ?';
    params.push(status);
  }

  query += ' GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), offset);

  const orders = db.prepare(query).all(...params);
  const total = db.prepare('SELECT COUNT(*) as count FROM orders' + (status ? ' WHERE status = ?' : '')).get(...(status ? [status] : []));

  res.json({ orders, total: total.count });
});

// PUT /api/orders/:id/status - admin: update status
router.put('/:id/status', authenticateToken, requireAdmin, (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  db.prepare('UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, req.params.id);
  res.json({ message: 'Order status updated' });
});

// GET /api/orders/admin/stats
router.get('/admin/stats', authenticateToken, requireAdmin, (req, res) => {
  const totalRevenue = db.prepare("SELECT SUM(total) as rev FROM orders WHERE status != 'cancelled'").get();
  const totalOrders = db.prepare('SELECT COUNT(*) as count FROM orders').get();
  const pendingOrders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE status = 'pending'").get();
  const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'customer'").get();
  const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();
  const recentOrders = db.prepare(`
    SELECT o.id, o.total, o.status, o.created_at, u.name as user_name
    FROM orders o JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();
  const topProducts = db.prepare(`
    SELECT p.name, p.image_url, SUM(oi.quantity) as sold, SUM(oi.quantity * oi.price) as revenue
    FROM order_items oi JOIN products p ON oi.product_id = p.id
    GROUP BY oi.product_id ORDER BY sold DESC LIMIT 5
  `).all();

  res.json({
    totalRevenue: totalRevenue.rev || 0,
    totalOrders: totalOrders.count,
    pendingOrders: pendingOrders.count,
    totalUsers: totalUsers.count,
    totalProducts: totalProducts.count,
    recentOrders,
    topProducts,
  });
});

module.exports = router;
