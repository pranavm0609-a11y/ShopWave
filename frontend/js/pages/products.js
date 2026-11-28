window.pages.products = async () => {
  // Parse query params
  const hash = window.location.hash;
  const queryString = hash.includes('?') ? hash.split('?')[1] : '';
  const urlParams = new URLSearchParams(queryString);
  
  const category = urlParams.get('category') || '';
  const q = urlParams.get('q') || '';
  const sort = urlParams.get('sort') || 'newest';

  let products = [];
  try {
    let endpoint = `/products?sort=${sort}`;
    if (category) endpoint += `&category=${category}`;
    if (q) endpoint += `&q=${encodeURIComponent(q)}`;

    const res = await window.api.get(endpoint);
    products = res.products;
  } catch (err) {
    console.error('Failed to fetch products', err);
    window.toast.error('Failed to load products');
  }

  const renderStars = (rating) => {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);
    return `${'<span class="star star-full">★</span>'.repeat(full)}${half ? '<span class="star star-half">⯨</span>' : ''}${'<span class="star star-empty">☆</span>'.repeat(empty)}`;
  };

  const renderProductCard = (p) => `
    <div class="product-card glass-card" id="product-${p.id}">
      ${p.badge ? `<div class="product-badge">${p.badge}</div>` : ''}
      <a href="#/product/${p.id}" class="product-image-wrap">
        <img src="${p.image_url}" alt="${p.name}" class="product-image" loading="lazy">
        <div class="product-actions-overlay">
          <button class="btn-icon" onclick="event.preventDefault(); window.addToCart(${p.id})" title="Add to Cart">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          </button>
          <button class="btn-icon" onclick="event.preventDefault(); window.location.hash='#/product/${p.id}'" title="View Details">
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
          <span class="rating-count">(${p.review_count || 0})</span>
        </div>
        <div class="product-price-row">
          <div class="product-price">${window.utils.formatCurrency(p.price)}</div>
          ${p.original_price ? `
            <div class="product-original-price">${window.utils.formatCurrency(p.original_price)}</div>
            <div class="product-discount">-${Math.round((1 - p.price / p.original_price) * 100)}%</div>
          ` : ''}
        </div>
        <button class="btn btn-primary btn-add-to-cart" onclick="window.addToCart(${p.id})">
          <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          Add to Cart
        </button>
      </div>
    </div>
  `;

  // Build category tabs
  const categories = [
    { slug: '', label: 'All Products', icon: '🛍️' },
    { slug: 'electronics', label: 'Electronics', icon: '⚡' },
    { slug: 'fashion', label: 'Fashion', icon: '👗' },
    { slug: 'home-living', label: 'Home & Living', icon: '🏠' },
    { slug: 'sports', label: 'Sports', icon: '🏋️' },
    { slug: 'beauty', label: 'Beauty', icon: '✨' },
  ];

  // Determine Title
  let pageTitle = 'All Products';
  if (category) {
    const found = categories.find(c => c.slug === category);
    pageTitle = found ? found.label : category.charAt(0).toUpperCase() + category.slice(1).replace('-', ' ');
  }
  if (q) pageTitle = `Search: "${q}"`;

  const buildHashUrl = (newCategory, newSort) => {
    let h = '#/products';
    const params = [];
    if (newCategory) params.push(`category=${newCategory}`);
    if (q && !newCategory) params.push(`q=${encodeURIComponent(q)}`);
    if (newSort && newSort !== 'newest') params.push(`sort=${newSort}`);
    if (params.length) h += '?' + params.join('&');
    return h;
  };

  return `
    <div class="page-container">
      <!-- Page Header -->
      <div class="products-header">
        <div>
          <h1 class="section-title" id="products-page-title">${pageTitle}</h1>
          <p style="color: var(--text-muted); margin-top: 0.25rem">${products.length} product${products.length !== 1 ? 's' : ''} found</p>
        </div>
        <div class="products-sort">
          <label style="color: var(--text-muted); font-size: 0.875rem">Sort by:</label>
          <select id="sort-select" class="form-control sort-select" onchange="window.location.hash = '${buildHashUrl(category, '')}' + (this.value !== 'newest' ? (window.location.hash.includes('?') ? '&' : '?') + 'sort=' + this.value : '')">
            <option value="newest" ${sort === 'newest' ? 'selected' : ''}>Newest First</option>
            <option value="price_asc" ${sort === 'price_asc' ? 'selected' : ''}>Price: Low to High</option>
            <option value="price_desc" ${sort === 'price_desc' ? 'selected' : ''}>Price: High to Low</option>
            <option value="rating" ${sort === 'rating' ? 'selected' : ''}>Highest Rated</option>
          </select>
        </div>
      </div>

      <!-- Category Tabs -->
      <div class="category-tabs" id="category-tabs">
        ${categories.map(cat => `
          <a href="${buildHashUrl(cat.slug, sort)}" 
             class="category-tab ${category === cat.slug ? 'active' : ''}"
             id="tab-${cat.slug || 'all'}">
            <span>${cat.icon}</span>
            <span>${cat.label}</span>
          </a>
        `).join('')}
      </div>

      ${products.length > 0 ? `
        <div class="products-grid" id="products-main-grid">
          ${products.map(renderProductCard).join('')}
        </div>
      ` : `
        <div class="empty-state glass-card" id="products-empty">
          <div class="empty-state-icon">🔍</div>
          <h2>No products found</h2>
          <p class="text-muted" style="margin-bottom: 1.5rem; color: var(--text-muted)">
            ${q ? `No results for "${q}". Try a different keyword.` : 'No products in this category yet.'}
          </p>
          <a href="#/products" class="btn btn-primary">Browse All Products</a>
        </div>
      `}
    </div>
  `;
};
