window.pages.cart = async () => {
  if (!state.user) {
    return `
      <div class="page-container glass-card empty-state" style="margin-top: 2rem">
        <div class="empty-state-icon">🔒</div>
        <h2>Sign In Required</h2>
        <p style="margin-bottom: 2rem; color: var(--text-muted)">Please sign in to view and manage your shopping cart.</p>
        <a href="#/login" class="btn btn-primary">Sign In</a>
      </div>
    `;
  }

  // Ensure cart is loaded
  await loadCart();

  if (state.cart.length === 0) {
    return `
      <div class="page-container glass-card empty-state" style="margin-top: 2rem">
        <div class="empty-state-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <p style="margin-bottom: 2rem; color: var(--text-muted)">Looks like you haven't added anything to your cart yet.</p>
        <a href="#/products" class="btn btn-primary">Start Shopping</a>
      </div>
    `;
  }

  // Render Cart Page
  return `
    <div class="page-container">
      <h1 class="section-title" style="margin-bottom: 2rem">Shopping Cart</h1>
      
      <div class="checkout-layout">
        <!-- Cart Items -->
        <div>
          <div class="glass-card" style="padding: 1.5rem">
            ${state.cart.map(item => `
              <div class="cart-item" style="padding-bottom: 1.5rem; margin-bottom: 1.5rem; gap: 1.5rem">
                <img src="${item.image_url}" alt="${item.name}" class="cart-item-img" style="width: 100px; height: 100px">
                <div class="cart-item-info">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start">
                    <a href="#/product/${item.product_id}"><h3 style="font-size: 1.125rem">${item.name}</h3></a>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--secondary)">
                      ${window.utils.formatCurrency(item.price * item.quantity)}
                    </div>
                  </div>
                  <div style="color: var(--text-muted); margin-bottom: 1rem">${window.utils.formatCurrency(item.price)} each</div>
                  
                  <div class="cart-item-controls">
                    <div class="qty-control" style="background: rgba(0,0,0,0.3); border: 1px solid var(--border)">
                      <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.quantity - 1})">-</button>
                      <input type="number" class="qty-input" value="${item.quantity}" readonly>
                      <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.quantity + 1})">+</button>
                    </div>
                    <button class="btn btn-danger" style="padding: 0.5rem 1rem" onclick="removeCartItem(${item.id})">Remove</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Order Summary -->
        <div>
          <div class="glass-card order-summary" style="padding: 2rem">
            <h3 style="margin-bottom: 1.5rem; font-size: 1.25rem">Order Summary</h3>
            
            <div class="summary-item">
              <span>Subtotal (${state.cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
              <span>${window.utils.formatCurrency(state.cartTotal)}</span>
            </div>
            <div class="summary-item">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>
            <div class="summary-item">
              <span>Tax</span>
              <span>Calculated at checkout</span>
            </div>
            
            <div class="summary-total">
              <span>Estimated Total</span>
              <span style="color: var(--secondary)">${window.utils.formatCurrency(state.cartTotal)}</span>
            </div>
            
            <a href="#/checkout" class="btn btn-primary btn-full" style="margin-top: 2rem">Proceed to Checkout</a>
            
            <div style="margin-top: 1.5rem; display: flex; gap: 0.5rem; justify-content: center; opacity: 0.7">
              <span title="Visa">💳</span>
              <span title="Mastercard">💳</span>
              <span title="PayPal">🅿️</span>
              <span title="Apple Pay">🍎</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
};
