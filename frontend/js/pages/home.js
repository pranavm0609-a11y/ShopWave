window.pages.home = async () => {
  let products = [];
  try {
    const res = await window.api.get('/products?featured=true');
    products = res.products;
  } catch (err) {
    console.error('Failed to fetch featured products', err);
  }

  const renderStars = (rating) => {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return `${'<span class="star star-full">★</span>'.repeat(full)}${half ? '<span class="star star-half">⯨</span>' : ''}${'<span class="star star-empty">☆</span>'.repeat(empty)}`;
  };

  const renderProductCard = (p) => `
    <div class="product-card glass-card" id="product-card-${p.id}">
      ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
      <a href="#/product/${p.id}" class="product-image-wrap">
        <img src="${p.image_url}" alt="${p.name}" class="product-image" loading="lazy">
        <div class="product-actions-overlay">
          <button class="btn-icon" onclick="event.preventDefault(); window.addToCart(${p.id})" title="Add to Cart" aria-label="Add to cart">
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M16 10a4 4 0 01-8 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          </button>
          <button class="btn-icon" onclick="event.preventDefault(); window.location.hash='#/product/${p.id}'" title="Quick View" aria-label="Quick view">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
        </div>
      </a>
      <div class="product-info">
        <div class="product-category">${p.category_name || 'Category'}</div>
        <a href="#/product/${p.id}"><h3 class="product-title">${p.name}</h3></a>
        <div class="product-rating">
          <div class="stars-wrap">${renderStars(p.rating || 0)}</div>
          <span class="rating-value">${(p.rating || 0).toFixed(1)}</span>
          <span class="rating-count">(${p.review_count || 0} reviews)</span>
        </div>
        <div class="product-price-row">
          <div class="product-price">${window.utils.formatCurrency(p.price)}</div>
          ${p.original_price ? `
            <div class="product-original-price">${window.utils.formatCurrency(p.original_price)}</div>
            <div class="product-discount">-${Math.round((1 - p.price / p.original_price) * 100)}%</div>
          ` : ''}
        </div>
        <button class="btn btn-primary btn-add-to-cart" onclick="window.addToCart(${p.id})">
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          Add to Cart
        </button>
      </div>
    </div>
  `;

  return `
    <div class="page-container">

      <!-- Hero Banner -->
      <section class="hero" id="hero-section">
        <div class="hero-bg"></div>
        <div class="hero-content">
          <div class="hero-tag">✨ New Collection 2026</div>
          <h1>Discover Premium<br>Tech &amp; Lifestyle</h1>
          <p>Experience the perfect blend of cutting-edge technology and sophisticated design. Curated products for modern life.</p>
          <div class="hero-actions">
            <a href="#/products" class="btn btn-primary" id="hero-shop-btn">
              <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
              Shop Now
            </a>
            <a href="#/products?category=electronics" class="btn btn-outline" id="hero-tech-btn">Tech Accessories →</a>
          </div>
        </div>
        <div class="hero-float-badges">
          <div class="hero-float-badge float-1">🔥 Hot Deals</div>
          <div class="hero-float-badge float-2">⭐ Top Rated</div>
          <div class="hero-float-badge float-3">🚚 Free Shipping</div>
        </div>
      </section>

      <!-- Stats Bar -->
      <section class="stats-bar glass-card" id="stats-section">
        <div class="stat-item">
          <div class="stat-number">10K+</div>
          <div class="stat-label">Happy Customers</div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <div class="stat-number">500+</div>
          <div class="stat-label">Premium Products</div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <div class="stat-number">4.9★</div>
          <div class="stat-label">Average Rating</div>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <div class="stat-number">50+</div>
          <div class="stat-label">Countries Served</div>
        </div>
      </section>

      <!-- Categories -->
      <section id="categories-section">
        <div class="section-header">
          <div>
            <div class="section-tag">Browse</div>
            <h2 class="section-title">Shop by Category</h2>
          </div>
          <a href="#/products" class="btn btn-outline">View All →</a>
        </div>
        <div class="categories-grid">
          <a href="#/products?category=electronics" class="category-card glass-card" id="cat-electronics">
            <div class="category-icon">⚡</div>
            <h3>Electronics</h3>
            <p class="category-desc">Gadgets &amp; Tech</p>
          </a>
          <a href="#/products?category=fashion" class="category-card glass-card" id="cat-fashion">
            <div class="category-icon">👗</div>
            <h3>Fashion</h3>
            <p class="category-desc">Style &amp; Apparel</p>
          </a>
          <a href="#/products?category=home-living" class="category-card glass-card" id="cat-home">
            <div class="category-icon">🏠</div>
            <h3>Home &amp; Living</h3>
            <p class="category-desc">Décor &amp; Comfort</p>
          </a>
          <a href="#/products?category=sports" class="category-card glass-card" id="cat-sports">
            <div class="category-icon">🏋️</div>
            <h3>Sports</h3>
            <p class="category-desc">Fitness &amp; Active</p>
          </a>
          <a href="#/products?category=beauty" class="category-card glass-card" id="cat-beauty">
            <div class="category-icon">✨</div>
            <h3>Beauty</h3>
            <p class="category-desc">Skincare &amp; More</p>
          </a>
        </div>
      </section>

      <!-- Featured Products -->
      <section id="featured-section">
        <div class="section-header">
          <div>
            <div class="section-tag">Handpicked</div>
            <h2 class="section-title">Featured Products</h2>
          </div>
          <a href="#/products" class="btn btn-outline">View All →</a>
        </div>
        <div class="products-grid" id="featured-products-grid">
          ${products.length > 0 
            ? products.map(renderProductCard).join('') 
            : `<div class="empty-state glass-card" style="grid-column: 1/-1">
                <div class="empty-state-icon">📦</div>
                <h3>No featured products available</h3>
                <p style="color: var(--text-muted)">Check back soon for our curated picks.</p>
               </div>`}
        </div>
      </section>

      <!-- Features / Why Us -->
      <section class="features-section" id="features-section">
        <div class="section-header" style="margin-bottom: 2.5rem">
          <div>
            <div class="section-tag">Why ShopWave</div>
            <h2 class="section-title">The ShopWave Difference</h2>
          </div>
        </div>
        <div class="features-grid">
          <div class="feature-card glass-card" id="feat-shipping">
            <div class="feature-icon">🚚</div>
            <h3>Free Worldwide Shipping</h3>
            <p>Enjoy complimentary shipping on all orders over $100. Fast delivery to 50+ countries worldwide.</p>
          </div>
          <div class="feature-card glass-card" id="feat-returns">
            <div class="feature-icon">🔄</div>
            <h3>30-Day Easy Returns</h3>
            <p>Not satisfied? Return any item within 30 days for a full refund — no questions asked.</p>
          </div>
          <div class="feature-card glass-card" id="feat-secure">
            <div class="feature-icon">🔒</div>
            <h3>Secure Payments</h3>
            <p>Your data is protected with 256-bit SSL encryption. We support all major credit cards and PayPal.</p>
          </div>
          <div class="feature-card glass-card" id="feat-support">
            <div class="feature-icon">💬</div>
            <h3>24/7 Customer Support</h3>
            <p>Our dedicated team is always ready to help you with any questions or concerns, any time of day.</p>
          </div>
        </div>
      </section>

      <!-- Newsletter -->
      <section class="newsletter-section glass-card" id="newsletter-section">
        <div class="newsletter-content">
          <div class="newsletter-icon">📬</div>
          <h2>Stay in the Loop</h2>
          <p>Subscribe for exclusive deals, early access to new arrivals, and members-only discounts.</p>
          <form class="newsletter-form" id="newsletter-form" onsubmit="event.preventDefault(); window.toast && window.toast.success('Thanks for subscribing! 🎉');">
            <input type="email" placeholder="Enter your email address" class="newsletter-input" required aria-label="Email for newsletter">
            <button type="submit" class="btn btn-primary">Subscribe</button>
          </form>
          <p class="newsletter-note">No spam. Unsubscribe anytime. We respect your privacy.</p>
        </div>
      </section>

    </div>
  `;
};
