window.pages.product = async (id) => {
  let product = null;
  let related = [];
  let reviews = [];

  try {
    const res = await window.api.get(`/products/${id}`);
    product = res.product || res;
    
    // Fetch reviews
    try {
      const revRes = await window.api.get(`/products/${id}/reviews`);
      reviews = revRes.reviews || [];
    } catch(e) { reviews = []; }

    // Fetch related
    if (product.category_id) {
      const relatedRes = await window.api.get(`/products?category=${product.category_slug}&limit=4`);
      related = relatedRes.products.filter(p => p.id != id).slice(0, 4);
    }
  } catch (err) {
    console.error('Failed to fetch product', err);
    return `
      <div class="page-container glass-card empty-state">
        <div class="empty-state-icon">😕</div>
        <h2>Product Not Found</h2>
        <p>The product you're looking for doesn't exist or has been removed.</p>
        <a href="#/products" class="btn btn-primary" style="margin-top: 1.5rem">Back to Shop</a>
      </div>
    `;
  }

  // Handle images parsing
  let images = [];
  try {
    images = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
  } catch(e) { images = []; }
  if (!images || images.length === 0) images = [product.image_url];

  const stockStatus = product.stock > 10 ? 'in' : (product.stock > 0 ? 'low' : 'out');
  const stockText = product.stock > 10 ? 'In Stock' : (product.stock > 0 ? `Only ${product.stock} left!` : 'Out of Stock');

  const renderStars = (rating, size = '1rem') => {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return `<span style="font-size:${size};color:var(--warning)">${'★'.repeat(full)}${half ? '⯨' : ''}${'<span style="opacity:0.3">☆</span>'.repeat(empty)}</span>`;
  };

  const renderReview = (r) => `
    <div class="review-item">
      <div class="review-header">
        <div style="display:flex;align-items:center;gap:0.75rem">
          <div style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--secondary));display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.875rem;color:white;flex-shrink:0">
            ${r.user_name ? r.user_name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <div class="reviewer-name">${r.user_name || 'Customer'}</div>
            <div style="display:flex;align-items:center;gap:0.5rem;margin-top:0.15rem">
              ${renderStars(r.rating, '0.875rem')}
              <span style="font-size:0.75rem;color:var(--text-muted)">${new Date(r.created_at).toLocaleDateString('en-US', {year:'numeric',month:'short',day:'numeric'})}</span>
            </div>
          </div>
        </div>
        <div class="review-date" style="font-size:0.75rem"></div>
      </div>
      ${r.comment ? `<p style="color:var(--text-muted);margin-top:0.75rem;line-height:1.7">${r.comment}</p>` : ''}
    </div>
  `;

  // Script to handle interactions
  setTimeout(() => {
    const mainImg = document.getElementById('main-product-img');
    const thumbnails = document.querySelectorAll('.thumbnail');
    
    thumbnails.forEach(thumb => {
      thumb.addEventListener('click', function() {
        mainImg.src = this.querySelector('img').src;
        thumbnails.forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        // Zoom effect
        mainImg.style.transform = 'scale(1.05)';
        setTimeout(() => { mainImg.style.transform = 'scale(1)'; }, 300);
      });
    });

    // Handle add to cart form inside the page
    const form = document.getElementById('product-add-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const qty = parseInt(document.getElementById('product-qty').value);
        if (qty > 0 && qty <= product.stock) {
          window.addToCart(product.id, qty);
        } else {
          window.toast.warning('Invalid quantity');
        }
      });
    }

    // Qty buttons
    const qtyInput = document.getElementById('product-qty');
    const btnMinus = document.getElementById('qty-minus');
    const btnPlus = document.getElementById('qty-plus');
    if (qtyInput && btnMinus && btnPlus) {
      btnMinus.onclick = () => {
        const v = parseInt(qtyInput.value);
        if (v > 1) qtyInput.value = v - 1;
      };
      btnPlus.onclick = () => {
        const v = parseInt(qtyInput.value);
        if (v < product.stock) qtyInput.value = v + 1;
      };
    }

    // Review form
    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = reviewForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Submitting...';
        try {
          const rating = parseInt(reviewForm.querySelector('input[name="rating"]:checked')?.value || 5);
          const comment = reviewForm.querySelector('textarea[name="comment"]').value;
          await window.api.post(`/products/${id}/reviews`, { rating, comment });
          window.toast.success('Review submitted! Thank you.');
          window.location.hash = `#/product/${id}`;
        } catch (err) {
          window.toast.error(err.message || 'Failed to submit review');
          btn.disabled = false;
          btn.innerHTML = 'Submit Review';
        }
      });
    }
  }, 100);

  const discountPct = product.original_price
    ? Math.round((1 - product.price / product.original_price) * 100)
    : 0;

  return `
    <div class="page-container">
      <!-- Breadcrumb -->
      <div class="breadcrumb" style="margin-bottom:1.5rem">
        <a href="#/" class="breadcrumb-link">Home</a>
        <span class="breadcrumb-sep">›</span>
        <a href="#/products" class="breadcrumb-link">Shop</a>
        ${product.category_name ? `<span class="breadcrumb-sep">›</span><a href="#/products?category=${product.category_slug}" class="breadcrumb-link">${product.category_name}</a>` : ''}
        <span class="breadcrumb-sep">›</span>
        <span style="color:var(--text-main)">${product.name}</span>
      </div>

      <div class="product-detail-layout">
        <!-- Image Gallery -->
        <div class="product-gallery">
          <div class="main-image-wrap">
            <img src="${images[0]}" alt="${product.name}" class="main-image" id="main-product-img" style="transition: transform 0.3s ease">
            ${discountPct > 0 ? `<div class="gallery-discount-badge">-${discountPct}%</div>` : ''}
          </div>
          ${images.length > 1 ? `
            <div class="thumbnail-list">
              ${images.map((img, idx) => `
                <div class="thumbnail ${idx === 0 ? 'active' : ''}">
                  <img src="${img}" alt="View ${idx + 1}">
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Product Info -->
        <div class="product-info-detail">
          <div class="product-meta">
            <a href="#/products?category=${product.category_slug}" class="hero-tag" style="background:rgba(138,43,226,0.15);color:var(--primary);display:inline-block">${product.category_name}</a>
            ${product.badge ? `<span class="product-badge" style="position:static;margin-left:0.5rem">${product.badge}</span>` : ''}
          </div>
          
          <h1 class="product-detail-title">${product.name}</h1>
          
          <div class="product-rating" style="font-size:1.125rem;margin-bottom:1.5rem">
            ${renderStars(product.rating, '1.25rem')}
            <span style="font-size:1rem;font-weight:700;color:var(--warning);margin-left:0.25rem">${(product.rating || 0).toFixed(1)}</span>
            <span class="rating-count" style="margin-left:0.5rem">(${product.review_count || 0} reviews)</span>
          </div>
          
          <div class="product-detail-price">
            ${window.utils.formatCurrency(product.price)}
            ${product.original_price ? `
              <span class="product-detail-original">${window.utils.formatCurrency(product.original_price)}</span>
              <span class="product-badge" style="position:static;font-size:0.875rem">Save ${discountPct}%</span>
            ` : ''}
          </div>

          <div class="product-stock" style="margin-bottom:1.5rem">
            <div class="stock-indicator stock-${stockStatus}"></div>
            <span style="font-weight:600;color:${stockStatus === 'in' ? 'var(--success)' : stockStatus === 'low' ? 'var(--warning)' : 'var(--danger)'}">${stockText}</span>
          </div>
          
          <p class="product-description">${product.description}</p>

          ${product.stock > 0 ? `
            <form id="product-add-form" class="add-to-cart-form">
              <div class="qty-control" style="background:rgba(0,0,0,0.3);border:1px solid var(--border)">
                <button type="button" id="qty-minus" class="qty-btn">−</button>
                <input type="number" id="product-qty" class="qty-input" value="1" min="1" max="${product.stock}" readonly>
                <button type="button" id="qty-plus" class="qty-btn">+</button>
              </div>
              <button type="submit" class="btn btn-primary btn-add-cart">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
                Add to Cart
              </button>
            </form>
          ` : `
            <button class="btn btn-outline btn-full" disabled style="margin-bottom:2rem;opacity:0.5">Out of Stock</button>
          `}

          <!-- Trust Badges -->
          <div class="glass-card trust-badges" style="padding:1.5rem;margin-top:1.5rem">
            <div class="trust-badge-item">
              <span class="trust-icon">🚚</span>
              <div>
                <div style="font-weight:600;font-size:0.875rem">Free Shipping</div>
                <div style="color:var(--text-muted);font-size:0.75rem">On orders over $100</div>
              </div>
            </div>
            <div class="trust-badge-item">
              <span class="trust-icon">🛡️</span>
              <div>
                <div style="font-weight:600;font-size:0.875rem">30-Day Returns</div>
                <div style="color:var(--text-muted);font-size:0.75rem">Money-back guarantee</div>
              </div>
            </div>
            <div class="trust-badge-item">
              <span class="trust-icon">🔒</span>
              <div>
                <div style="font-weight:600;font-size:0.875rem">Secure Checkout</div>
                <div style="color:var(--text-muted);font-size:0.75rem">256-bit SSL encryption</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Reviews Section -->
      <div class="reviews-section">
        <div class="section-header" style="margin-bottom:2rem">
          <div>
            <div class="section-tag">Feedback</div>
            <h2 class="section-title" style="font-size:1.75rem">Customer Reviews</h2>
          </div>
          ${reviews.length > 0 ? `
            <div class="reviews-summary">
              <div class="reviews-avg">${(product.rating || 0).toFixed(1)}</div>
              <div>
                ${renderStars(product.rating, '1.25rem')}
                <div style="color:var(--text-muted);font-size:0.875rem;margin-top:0.25rem">${product.review_count || 0} total reviews</div>
              </div>
            </div>
          ` : ''}
        </div>

        ${reviews.length > 0 ? `
          <div class="review-list">
            ${reviews.slice(0, 6).map(renderReview).join('')}
          </div>
        ` : `
          <div class="glass-card" style="padding:2.5rem;text-align:center;margin-bottom:2rem">
            <div style="font-size:3rem;margin-bottom:1rem;opacity:0.5">💬</div>
            <h3 style="margin-bottom:0.5rem">No reviews yet</h3>
            <p style="color:var(--text-muted)">Be the first to review this product!</p>
          </div>
        `}

        <!-- Write a Review (if logged in) -->
        ${window.state?.user ? `
          <div class="glass-card" style="padding:2rem;margin-top:2rem" id="write-review-section">
            <h3 style="margin-bottom:1.5rem;font-size:1.25rem">Write a Review</h3>
            <form id="review-form">
              <div class="form-group">
                <label class="form-label">Your Rating</label>
                <div class="star-rating-input">
                  ${[5,4,3,2,1].map(n => `
                    <label class="star-label" title="${n} star${n>1?'s':''}">
                      <input type="radio" name="rating" value="${n}" ${n===5?'checked':''} style="display:none">
                      <span class="star-btn">★</span>
                    </label>
                  `).join('')}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Your Review</label>
                <textarea name="comment" class="form-control" rows="4" placeholder="Share your experience with this product..."></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Submit Review</button>
            </form>
          </div>
        ` : `
          <div class="glass-card" style="padding:1.5rem;text-align:center;margin-top:2rem">
            <p style="color:var(--text-muted)">
              <a href="#/login" class="auth-link">Sign in</a> to write a review.
            </p>
          </div>
        `}
      </div>

      <!-- Related Products -->
      ${related.length > 0 ? `
        <div style="margin-top:4rem">
          <div class="section-header" style="margin-bottom:2rem">
            <h2 class="section-title" style="font-size:1.75rem">You Might Also Like</h2>
            <a href="#/products?category=${product.category_slug}" class="btn btn-outline">See All →</a>
          </div>
          <div class="products-grid">
            ${related.map(p => `
              <div class="product-card glass-card">
                ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
                <a href="#/product/${p.id}" class="product-image-wrap">
                  <img src="${p.image_url}" alt="${p.name}" class="product-image" loading="lazy">
                </a>
                <div class="product-info">
                  <div class="product-category">${p.category_name || ''}</div>
                  <a href="#/product/${p.id}"><h3 class="product-title">${p.name}</h3></a>
                  <div class="product-rating">
                    <div class="stars-wrap"><span style="color:var(--warning)">${'★'.repeat(Math.round(p.rating || 0))}</span></div>
                    <span class="rating-count">(${p.review_count || 0})</span>
                  </div>
                  <div class="product-price-row">
                    <div class="product-price">${window.utils.formatCurrency(p.price)}</div>
                    ${p.original_price ? `<div class="product-original-price">${window.utils.formatCurrency(p.original_price)}</div>` : ''}
                  </div>
                  <button class="btn btn-primary btn-add-to-cart" onclick="window.addToCart(${p.id})">Add to Cart</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
};
