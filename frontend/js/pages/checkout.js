window.pages.checkout = async () => {
  if (!state.user) {
    window.location.hash = '#/login';
    return '';
  }

  await loadCart();

  if (state.cart.length === 0) {
    window.location.hash = '#/cart';
    return '';
  }

  const subtotal = state.cartTotal;
  const shipping = subtotal > 100 ? 0 : 15;
  const tax = subtotal * 0.08; // 8% tax
  const total = subtotal + shipping + tax;

  setTimeout(() => {
    const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');
    const cardInputs = document.getElementById('card-inputs');
    const paypalInputs = document.getElementById('paypal-inputs');
    const cardFields = cardInputs ? cardInputs.querySelectorAll('input') : [];
    const paypalFields = paypalInputs ? paypalInputs.querySelectorAll('input') : [];

    if (paymentRadios.length) {
      paymentRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          // Update border color on labels for visual feedback
          document.querySelectorAll('input[name="paymentMethod"]').forEach(r => {
            r.closest('.glass-card').style.borderColor = r.checked ? 'var(--primary)' : 'transparent';
          });

          if (e.target.value === 'paypal') {
            if (cardInputs) cardInputs.style.display = 'none';
            if (paypalInputs) paypalInputs.style.display = 'block';
            cardFields.forEach(f => f.removeAttribute('required'));
            paypalFields.forEach(f => f.setAttribute('required', 'true'));
          } else {
            if (cardInputs) cardInputs.style.display = 'block';
            if (paypalInputs) paypalInputs.style.display = 'none';
            cardFields.forEach(f => f.setAttribute('required', 'true'));
            paypalFields.forEach(f => f.removeAttribute('required'));
          }
        });
      });
    }

    const form = document.getElementById('checkout-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Processing...';

        const formData = new FormData(form);
        const orderData = {
          items: state.cart.map(i => ({ product_id: i.product_id, quantity: i.quantity, price: i.price })),
          shipping_name: formData.get('fullName'),
          shipping_address: formData.get('address'),
          shipping_city: formData.get('city'),
          shipping_zip: formData.get('zip'),
          shipping_country: formData.get('country'),
          payment_method: document.querySelector('input[name="paymentMethod"]:checked').value
        };

        try {
          await window.api.post('/orders', orderData);
          
          // Clear cart
          state.cart = [];
          updateCartUI();

          window.toast.success('Order placed successfully!');
          window.location.hash = '#/orders';
        } catch (err) {
          window.toast.error(err.message || 'Failed to place order');
          btn.disabled = false;
          btn.innerHTML = 'Place Order';
        }
      });
    }
  }, 100);

  return `
    <div class="page-container">
      <h1 class="section-title" style="margin-bottom: 2rem">Checkout</h1>
      
      <form id="checkout-form" class="checkout-layout">
        <div>
          <!-- Shipping Info -->
          <div class="glass-card checkout-section" style="padding: 2rem">
            <h2 class="checkout-section-title">Shipping Information</h2>
            
            <div class="form-group">
              <label class="form-label">Full Name</label>
              <input type="text" name="fullName" class="form-control" value="${state.user.name}" required>
            </div>
            
            <div class="form-group">
              <label class="form-label">Address</label>
              <input type="text" name="address" class="form-control" placeholder="123 Main St, Apt 4B" required>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">City</label>
                <input type="text" name="city" class="form-control" required>
              </div>
              <div class="form-group">
                <label class="form-label">ZIP Code</label>
                <input type="text" name="zip" class="form-control" required>
              </div>
            </div>
            
            <div class="form-group">
              <label class="form-label">Country</label>
              <select name="country" class="form-control" style="background: var(--bg-dark)" required>
                <option value="US">United States</option>
                <option value="CA">Canada</option>
                <option value="UK">United Kingdom</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </div>

          <!-- Payment Method -->
          <div class="glass-card checkout-section" style="padding: 2rem">
            <h2 class="checkout-section-title">Payment Method</h2>
            
            <div style="display: flex; flex-direction: column; gap: 1rem">
              <label class="glass-card" style="padding: 1rem; display: flex; align-items: center; gap: 1rem; cursor: pointer; border-color: var(--primary)">
                <input type="radio" name="paymentMethod" value="card" checked>
                <div>
                  <div style="font-weight: 600">Credit / Debit Card</div>
                  <div style="font-size: 0.875rem; color: var(--text-muted)">Secure encrypted payment</div>
                </div>
              </label>
              
              <label class="glass-card" style="padding: 1rem; display: flex; align-items: center; gap: 1rem; cursor: pointer">
                <input type="radio" name="paymentMethod" value="paypal">
                <div>
                  <div style="font-weight: 600">PayPal</div>
                  <div style="font-size: 0.875rem; color: var(--text-muted)">Redirects to PayPal</div>
                </div>
              </label>
            </div>
            
            <!-- Dummy Card Inputs -->
            <div id="card-inputs" style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border)">
              <div class="form-group">
                <label class="form-label">Card Number</label>
                <input type="text" class="form-control" placeholder="0000 0000 0000 0000" pattern="\\d*" maxlength="16" required>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Expiry (MM/YY)</label>
                  <input type="text" class="form-control" placeholder="MM/YY" required>
                </div>
                <div class="form-group">
                  <label class="form-label">CVC</label>
                  <input type="text" class="form-control" placeholder="123" maxlength="4" required>
                </div>
              </div>
            </div>
            
            <!-- PayPal Inputs -->
            <div id="paypal-inputs" style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border); display: none;">
              <div class="form-group">
                <label class="form-label">PayPal Email Address</label>
                <input type="email" name="paypalEmail" class="form-control" placeholder="your.email@example.com">
                <div style="font-size: 0.875rem; color: var(--text-muted); margin-top: 0.5rem">We will send a payment request to this email address to process your order securely via PayPal.</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Order Summary Sidebar -->
        <div>
          <div class="glass-card order-summary" style="padding: 2rem">
            <h3 style="margin-bottom: 1.5rem; font-size: 1.25rem">In Your Cart</h3>
            
            <div style="margin-bottom: 1.5rem; max-height: 300px; overflow-y: auto; padding-right: 0.5rem">
              ${state.cart.map(item => `
                <div style="display: flex; gap: 1rem; margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid rgba(255,255,255,0.05)">
                  <img src="${item.image_url}" style="width: 60px; height: 60px; border-radius: var(--radius-sm); object-fit: cover">
                  <div style="flex: 1">
                    <div style="font-size: 0.875rem; font-weight: 600">${item.name}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted)">Qty: ${item.quantity}</div>
                    <div style="font-weight: 600; color: var(--secondary)">${window.utils.formatCurrency(item.price * item.quantity)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
            
            <div class="summary-item">
              <span>Subtotal</span>
              <span>${window.utils.formatCurrency(subtotal)}</span>
            </div>
            <div class="summary-item">
              <span>Shipping</span>
              <span>${shipping === 0 ? '<span style="color:var(--success)">Free</span>' : window.utils.formatCurrency(shipping)}</span>
            </div>
            <div class="summary-item">
              <span>Tax (8%)</span>
              <span>${window.utils.formatCurrency(tax)}</span>
            </div>
            
            <div class="summary-total">
              <span>Total</span>
              <span style="color: var(--secondary); font-size: 1.5rem">${window.utils.formatCurrency(total)}</span>
            </div>
            
            <button type="submit" class="btn btn-primary btn-full" style="margin-top: 2rem; font-size: 1.125rem">Place Order</button>
          </div>
        </div>
      </form>
    </div>
  `;
};
