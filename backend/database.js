const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'ecommerce.db'));

// Enable WAL mode for better performance
db.exec('PRAGMA journal_mode = WAL');

// Polyfill transaction method for compatibility with better-sqlite3
db.transaction = function (fn) {
  return function (...args) {
    db.exec('BEGIN TRANSACTION');
    try {
      const result = fn(...args);
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
};

function initializeDatabase() {
  // Users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'customer',
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Categories table
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      icon TEXT,
      description TEXT
    )
  `);

  // Products table
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      original_price REAL,
      category_id INTEGER,
      image_url TEXT,
      images TEXT DEFAULT '[]',
      stock INTEGER DEFAULT 0,
      rating REAL DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      featured INTEGER DEFAULT 0,
      badge TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  // Cart table
  db.exec(`
    CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      UNIQUE(user_id, product_id)
    )
  `);

  // Orders table
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      shipping_name TEXT,
      shipping_address TEXT,
      shipping_city TEXT,
      shipping_zip TEXT,
      shipping_country TEXT,
      payment_method TEXT DEFAULT 'card',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  // Order items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  // Reviews table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  // Seed data
  seedData();
}

function seedData() {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count > 0) return;

  console.log('Seeding database...');

  // Optional local demo accounts. Never ship default credentials.
  const insertUser = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)');
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    insertUser.run(
      process.env.ADMIN_NAME || 'ShopWave Admin',
      process.env.ADMIN_EMAIL,
      bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12),
      'admin'
    );
  }
  if (process.env.DEMO_CUSTOMER_EMAIL && process.env.DEMO_CUSTOMER_PASSWORD) {
    insertUser.run(
      process.env.DEMO_CUSTOMER_NAME || 'Demo Customer',
      process.env.DEMO_CUSTOMER_EMAIL,
      bcrypt.hashSync(process.env.DEMO_CUSTOMER_PASSWORD, 12),
      'customer'
    );
  }

  // Insert categories
  const categories = [
    { name: 'Electronics', slug: 'electronics', icon: '⚡', description: 'Latest gadgets and electronics' },
    { name: 'Fashion', slug: 'fashion', icon: '👗', description: 'Trending clothing and accessories' },
    { name: 'Home & Living', slug: 'home-living', icon: '🏠', description: 'Beautiful home decor and furniture' },
    { name: 'Sports', slug: 'sports', icon: '🏋️', description: 'Sports equipment and activewear' },
    { name: 'Beauty', slug: 'beauty', icon: '✨', description: 'Skincare and beauty products' },
  ];

  const insertCategory = db.prepare('INSERT INTO categories (name, slug, icon, description) VALUES (?, ?, ?, ?)');
  for (const cat of categories) {
    insertCategory.run(cat.name, cat.slug, cat.icon, cat.description);
  }

  // Get category IDs
  const getCatId = (slug) => db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)?.id;

  // Insert products
  const products = [
    // Electronics
    {
      name: 'ProMax Wireless Earbuds',
      description: 'Premium noise-cancelling wireless earbuds with 30-hour battery life, touch controls, and crystal-clear audio quality. Perfect for music lovers and professionals.',
      price: 129.99, original_price: 199.99, category_id: getCatId('electronics'),
      image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800','https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=800']),
      stock: 50, rating: 4.8, review_count: 234, featured: 1, badge: 'Best Seller'
    },
    {
      name: 'UltraSlim Laptop Pro',
      description: 'Powerful 15.6" laptop with Intel Core i7, 16GB RAM, 512GB SSD, and stunning 4K display. Ideal for creative professionals and power users.',
      price: 1299.99, original_price: 1599.99, category_id: getCatId('electronics'),
      image_url: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800','https://images.unsplash.com/photo-1484788984921-03950022c9ef?w=800']),
      stock: 20, rating: 4.9, review_count: 156, featured: 1, badge: 'New'
    },
    {
      name: 'Smart Watch Series X',
      description: 'Advanced smartwatch with health monitoring, GPS tracking, waterproof design, and 7-day battery. Your complete fitness and productivity companion.',
      price: 299.99, original_price: 399.99, category_id: getCatId('electronics'),
      image_url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800']),
      stock: 35, rating: 4.7, review_count: 189, featured: 1, badge: 'Hot'
    },
    {
      name: '4K Action Camera',
      description: 'Capture your adventures in stunning 4K at 60fps. Waterproof, wide-angle lens, image stabilization, and 3-hour battery included.',
      price: 249.99, original_price: 349.99, category_id: getCatId('electronics'),
      image_url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800']),
      stock: 25, rating: 4.6, review_count: 98, featured: 0, badge: null
    },
    {
      name: 'Mechanical Gaming Keyboard',
      description: 'RGB backlit mechanical keyboard with Cherry MX switches, anti-ghosting, and customizable macros. Built for competitive gaming.',
      price: 89.99, original_price: 129.99, category_id: getCatId('electronics'),
      image_url: 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=800']),
      stock: 40, rating: 4.5, review_count: 312, featured: 0, badge: 'Sale'
    },

    // Fashion
    {
      name: 'Premium Leather Jacket',
      description: 'Hand-crafted genuine leather jacket with sleek modern design. Features multiple pockets, quilted lining, and durable YKK zippers. A timeless wardrobe staple.',
      price: 249.99, original_price: 399.99, category_id: getCatId('fashion'),
      image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800']),
      stock: 15, rating: 4.8, review_count: 67, featured: 1, badge: 'Premium'
    },
    {
      name: 'Minimalist Sneakers',
      description: 'Ultra-lightweight sneakers with memory foam insoles and breathable mesh upper. Available in 8 colors. Perfect for everyday wear.',
      price: 79.99, original_price: 119.99, category_id: getCatId('fashion'),
      image_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800','https://images.unsplash.com/photo-1584735175315-9d5df23860e6?w=800']),
      stock: 60, rating: 4.6, review_count: 445, featured: 1, badge: 'Trending'
    },
    {
      name: 'Designer Sunglasses',
      description: 'UV400 polarized lenses in a modern acetate frame. Lightweight, scratch-resistant, and comes with a premium case.',
      price: 149.99, original_price: 249.99, category_id: getCatId('fashion'),
      image_url: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800']),
      stock: 30, rating: 4.4, review_count: 123, featured: 0, badge: null
    },
    {
      name: 'Luxury Watch',
      description: 'Swiss-movement timepiece with sapphire crystal glass, stainless steel case, and genuine leather strap. Water-resistant to 100m.',
      price: 599.99, original_price: 899.99, category_id: getCatId('fashion'),
      image_url: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=800']),
      stock: 10, rating: 4.9, review_count: 45, featured: 0, badge: 'Luxury'
    },

    // Home & Living
    {
      name: 'Smart LED Desk Lamp',
      description: 'Adjustable color temperature and brightness, USB-C charging port, touch controls, and memory function. Perfect for home office or study.',
      price: 59.99, original_price: 89.99, category_id: getCatId('home-living'),
      image_url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800']),
      stock: 45, rating: 4.7, review_count: 278, featured: 1, badge: 'Best Seller'
    },
    {
      name: 'Scented Candle Set',
      description: 'Set of 6 premium soy wax candles in calming scents: lavender, vanilla, sandalwood, ocean breeze, eucalyptus, and rose. 40-hour burn time each.',
      price: 44.99, original_price: 69.99, category_id: getCatId('home-living'),
      image_url: '/uploads/candle.png',
      images: JSON.stringify(['/uploads/candle.png']),
      stock: 80, rating: 4.8, review_count: 389, featured: 0, badge: 'Sale'
    },
    {
      name: 'Minimalist Wall Clock',
      description: 'Silent quartz movement wall clock with a clean Scandinavian design. 12-inch diameter, available in walnut, white, and black.',
      price: 34.99, original_price: 49.99, category_id: getCatId('home-living'),
      image_url: 'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?w=800']),
      stock: 55, rating: 4.5, review_count: 156, featured: 0, badge: null
    },
    {
      name: 'Bamboo Cutting Board Set',
      description: 'Set of 3 organic bamboo cutting boards in different sizes. Antimicrobial, eco-friendly, with juice grooves and non-slip feet.',
      price: 39.99, original_price: 59.99, category_id: getCatId('home-living'),
      image_url: 'https://images.unsplash.com/photo-1526040652367-ac003a0475fe?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1526040652367-ac003a0475fe?w=800']),
      stock: 70, rating: 4.6, review_count: 203, featured: 0, badge: null
    },

    // Sports
    {
      name: 'Premium Yoga Mat',
      description: 'Extra-thick 6mm eco-friendly TPE yoga mat with alignment lines, non-slip texture, and carrying strap. Perfect for yoga, pilates, and stretching.',
      price: 69.99, original_price: 99.99, category_id: getCatId('sports'),
      image_url: 'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=800']),
      stock: 40, rating: 4.7, review_count: 512, featured: 1, badge: 'Best Seller'
    },
    {
      name: 'Adjustable Dumbbells',
      description: 'Space-saving adjustable dumbbells from 5 to 52.5 lbs each. Replace 15 sets of weights with one compact pair. Quick-change weight selector.',
      price: 349.99, original_price: 499.99, category_id: getCatId('sports'),
      image_url: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800']),
      stock: 15, rating: 4.9, review_count: 87, featured: 1, badge: 'Hot'
    },
    {
      name: 'Running Shoes Pro',
      description: 'High-performance running shoes with carbon fiber plate, responsive foam midsole, and breathable upper. Engineered for speed and endurance.',
      price: 159.99, original_price: 219.99, category_id: getCatId('sports'),
      image_url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800']),
      stock: 30, rating: 4.8, review_count: 234, featured: 0, badge: null
    },

    // Beauty
    {
      name: 'Vitamin C Serum',
      description: '20% vitamin C + E + ferulic acid serum for brightening, anti-aging, and even skin tone. Dermatologist tested, fragrance-free, for all skin types.',
      price: 49.99, original_price: 79.99, category_id: getCatId('beauty'),
      image_url: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=800']),
      stock: 100, rating: 4.8, review_count: 678, featured: 1, badge: 'Best Seller'
    },
    {
      name: 'Hydrating Face Cream',
      description: 'Rich, non-greasy moisturizer with hyaluronic acid, ceramides, and niacinamide. Provides 72-hour hydration. Suitable for sensitive skin.',
      price: 39.99, original_price: 59.99, category_id: getCatId('beauty'),
      image_url: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=800']),
      stock: 85, rating: 4.7, review_count: 423, featured: 0, badge: 'Sale'
    },
    {
      name: 'Rose Gold Makeup Brush Set',
      description: '15-piece professional makeup brush set with synthetic bristles, rose gold ferrules, and a luxury storage case. Cruelty-free.',
      price: 34.99, original_price: 54.99, category_id: getCatId('beauty'),
      image_url: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=500',
      images: JSON.stringify(['https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800']),
      stock: 60, rating: 4.6, review_count: 287, featured: 0, badge: null
    },
    {
      name: 'Perfume Collection',
      description: 'Exclusive set of 5 mini perfumes (15ml each) in captivating scents: Midnight Rose, Ocean Mist, Vanilla Dream, Citrus Bloom, and Oud Wood.',
      price: 89.99, original_price: 139.99, category_id: getCatId('beauty'),
      image_url: '/uploads/perfume.png',
      images: JSON.stringify(['/uploads/perfume.png']),
      stock: 45, rating: 4.9, review_count: 134, featured: 1, badge: 'New'
    },
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (name, description, price, original_price, category_id, image_url, images, stock, rating, review_count, featured, badge)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const p of products) {
    insertProduct.run(p.name, p.description, p.price, p.original_price, p.category_id, p.image_url, p.images, p.stock, p.rating, p.review_count, p.featured, p.badge);
  }

  // Seed sample reviews only when an optional demo customer was configured.
  const demoCustomer = process.env.DEMO_CUSTOMER_EMAIL
    ? db.prepare('SELECT id FROM users WHERE email = ?').get(process.env.DEMO_CUSTOMER_EMAIL)
    : null;
  if (demoCustomer) {
    const insertReview = db.prepare('INSERT INTO reviews (user_id, product_id, rating, comment) VALUES (?, ?, ?, ?)');
    const sampleReviews = [
      [demoCustomer.id, 1, 5, 'Amazing earbuds! The noise cancellation is incredible and battery life is exactly as advertised.'],
      [demoCustomer.id, 2, 5, 'Best laptop I\'ve ever owned. Super fast, beautiful display, and the build quality is exceptional.'],
      [demoCustomer.id, 3, 4, 'Great watch, lots of features. The health tracking is very accurate. Highly recommend!'],
      [demoCustomer.id, 7, 5, 'So comfortable! Wore these all day without any discomfort. Great quality for the price.'],
      [demoCustomer.id, 14, 5, 'Perfect yoga mat. Non-slip even when sweating, and the thickness is just right.'],
      [demoCustomer.id, 17, 5, 'Best vitamin C serum I\'ve tried. My skin looks so much brighter after just 2 weeks!'],
    ];
    for (const review of sampleReviews) insertReview.run(...review);
  }

  console.log('Database seeded successfully!');
}

initializeDatabase();

module.exports = db;
