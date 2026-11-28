// Page namespace
window.pages = window.pages || {};

// App state - exposed globally so pages can access user/cart state
const state = window.state = {
  user: null,
  cart: [],
  cartTotal: 0
};

// Router setup
const routes = {
  '/': () => window.pages.home(),
  '/products': () => window.pages.products(),
  '/product/:id': (id) => window.pages.product(id),
  '/cart': () => window.pages.cart(),
  '/checkout': () => window.pages.checkout(),
  '/login': () => window.pages.login(),
  '/register': () => window.pages.register(),
  '/orders': () => window.pages.orders(),
  '/admin': () => window.pages.admin(),
};


// Router logic
async function router() {
  const hash = window.location.hash.slice(1) || '/';
  // Separate the path from query string
  const [path, queryString] = hash.split('?');
  const appContent = document.getElementById('app-content');

  // Scroll to top on route change
  window.scrollTo({ top: 0, behavior: 'smooth' });
  
  window.utils.showLoader();

  try {
    // Check if path matches pattern /product/:id
    const productMatch = path.match(/^\/product\/(\d+)$/);
    if (productMatch) {
      appContent.innerHTML = await routes['/product/:id'](productMatch[1]);
    } else if (routes[path]) {
      appContent.innerHTML = await routes[path]();
    } else {
      appContent.innerHTML = `
        <div class="page-container glass-card empty-state">
          <h2>404 - Page Not Found</h2>
          <p>The page you are looking for does not exist.</p>
          <a href="#/" class="btn btn-primary" style="margin-top: 1rem">Go Home</a>
        </div>
      `;
    }
  } catch (error) {
    console.error('Routing error:', error);
    appContent.innerHTML = `
      <div class="page-container glass-card empty-state">
        <h2>Something went wrong</h2>
        <p>${error.message}</p>
      </div>
    `;
  }

  window.utils.hideLoader();
}

// Utils
window.utils = {
  formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  },

  showLoader() {
    const loader = document.getElementById('page-loader');
    if (loader) loader.classList.remove('hidden');
  },

  hideLoader() {
    const loader = document.getElementById('page-loader');
    if (loader) loader.classList.add('hidden');
  },

  generateStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return `
      ${'★'.repeat(fullStars)}
      ${hasHalfStar ? '⯪' : ''}
      ${'☆'.repeat(emptyStars)}
    `;
  }
};

// UI Initialization
async function initApp() {
  // Check auth
  try {
    const token = window.api.getToken();
    if (token) {
      const data = await window.api.get('/auth/me');
      state.user = data.user;
    }
  } catch (err) {
    console.error('Auth check failed:', err);
    window.api.setToken(null);
  }

  updateAuthUI();
  await loadCart();

  // Setup Event Listeners
  setupNavigation();
  setupCartSidebar();
  
  // Initial route
  window.addEventListener('hashchange', router);
  router();
  
  // Wait a bit before hiding loader initially just for effect
  setTimeout(() => window.utils.hideLoader(), 500);
}

function updateAuthUI() {
  const userDiv = document.getElementById('nav-user');
  const userMenuDiv = document.getElementById('nav-user-menu');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const adminLink = document.getElementById('admin-link');
  const userInitial = document.getElementById('user-initial');
  const userNameNav = document.getElementById('user-name-nav');

  if (state.user) {
    userDiv.style.display = 'none';
    userMenuDiv.style.display = 'block';
    userInitial.textContent = state.user.name.charAt(0).toUpperCase();
    userNameNav.textContent = state.user.name.split(' ')[0];
    
    if (state.user.role === 'admin') {
      adminLink.style.display = 'flex';
    } else {
      adminLink.style.display = 'none';
    }
  } else {
    userDiv.style.display = 'flex';
    userMenuDiv.style.display = 'none';
  }

  // Bind logout
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      window.api.setToken(null);
      state.user = null;
      state.cart = [];
      updateAuthUI();
      updateCartUI();
      window.toast.success('Logged out successfully');
      window.location.hash = '#/';
    };
  }
}

async function loadCart() {
  if (!state.user) {
    // If not logged in, we could use localStorage for cart, but for simplicity let's keep it empty
    state.cart = [];
    updateCartUI();
    return;
  }

  try {
    const cartData = await window.api.get('/cart');
    state.cart = cartData.items || [];
    updateCartUI();
  } catch (err) {
    console.error('Failed to load cart', err);
  }
}

function updateCartUI() {
  const badge = document.getElementById('cart-badge');
  const list = document.getElementById('cart-items-list');
  const emptyState = document.getElementById('cart-empty-state');
  const footer = document.getElementById('cart-footer');
  const sidebarTotal = document.getElementById('cart-sidebar-total');

  const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  state.cartTotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  if (badge) {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'flex' : 'none';
  }

  if (list && emptyState && footer) {
    if (state.cart.length === 0) {
      list.innerHTML = '';
      emptyState.style.display = 'flex';
      footer.style.display = 'none';
    } else {
      emptyState.style.display = 'none';
      footer.style.display = 'block';
      
      list.innerHTML = state.cart.map(item => `
        <div class="cart-item">
          <img src="${item.image_url}" alt="${item.name}" class="cart-item-img">
          <div class="cart-item-info">
            <h4 class="cart-item-title">${item.name}</h4>
            <div class="cart-item-price">${window.utils.formatCurrency(item.price)}</div>
            <div class="cart-item-controls">
              <div class="qty-control">
                <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.quantity - 1})">-</button>
                <input type="number" class="qty-input" value="${item.quantity}" readonly>
                <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.quantity + 1})">+</button>
              </div>
              <button class="remove-item-btn" onclick="removeCartItem(${item.id})">Remove</button>
            </div>
          </div>
        </div>
      `).join('');
    }
  }

  if (sidebarTotal) {
    sidebarTotal.textContent = window.utils.formatCurrency(state.cartTotal);
  }
}

// Global Cart Actions
window.addToCart = async (productId, quantity = 1) => {
  if (!state.user) {
    window.toast.warning('Please login to add items to cart');
    window.location.hash = '#/login';
    return;
  }

  try {
    await window.api.post('/cart', { product_id: productId, quantity });
    await loadCart();
    window.toast.success('Added to cart');
    document.getElementById('cart-overlay').classList.add('active');
    document.getElementById('cart-sidebar').classList.add('active');
  } catch (err) {
    window.toast.error(err.message || 'Failed to add to cart');
  }
};

window.updateCartItem = async (cartItemId, quantity) => {
  if (quantity < 1) {
    return window.removeCartItem(cartItemId);
  }
  
  try {
    await window.api.put(`/cart/${cartItemId}`, { quantity });
    await loadCart();
  } catch (err) {
    window.toast.error('Failed to update quantity');
  }
};

window.removeCartItem = async (cartItemId) => {
  try {
    await window.api.delete(`/cart/${cartItemId}`);
    await loadCart();
  } catch (err) {
    window.toast.error('Failed to remove item');
  }
};

function setupNavigation() {
  const searchForm = document.getElementById('search-form');
  if (searchForm) {
    searchForm.onsubmit = (e) => {
      e.preventDefault();
      const q = document.getElementById('search-input').value.trim();
      if (q) window.location.hash = `#/products?q=${encodeURIComponent(q)}`;
    };
  }

  const mobileSearchForm = document.getElementById('mobile-search-form');
  if (mobileSearchForm) {
    mobileSearchForm.onsubmit = (e) => {
      e.preventDefault();
      const q = document.getElementById('mobile-search-input').value.trim();
      if (q) window.location.hash = `#/products?q=${encodeURIComponent(q)}`;
    };
  }

  const loginBtn = document.getElementById('nav-login-btn');
  if (loginBtn) loginBtn.onclick = () => window.location.hash = '#/login';
}

function setupCartSidebar() {
  const cartLink = document.getElementById('nav-cart-link');
  const overlay = document.getElementById('cart-overlay');
  const sidebar = document.getElementById('cart-sidebar');
  const closeBtn = document.getElementById('close-cart-btn');

  const openCart = (e) => {
    if (e) e.preventDefault();
    overlay.classList.add('active');
    sidebar.classList.add('active');
  };

  const closeCart = () => {
    overlay.classList.remove('active');
    sidebar.classList.remove('active');
  };

  if (cartLink) cartLink.addEventListener('click', openCart);
  if (overlay) overlay.addEventListener('click', closeCart);
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
