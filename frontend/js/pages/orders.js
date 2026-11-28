window.pages.orders = async () => {
  if (!state.user) {
    window.location.hash = '#/login';
    return '';
  }

  let orders = [];
  try {
    const res = await window.api.get('/orders');
    orders = res.orders;
  } catch (err) {
    window.toast.error('Failed to load orders');
  }

  const renderOrderStatus = (status) => {
    let className = 'status-pending';
    if (status === 'completed') className = 'status-completed';
    if (status === 'cancelled') className = 'status-cancelled';
    
    return `<span class="status-badge ${className}">${status.toUpperCase()}</span>`;
  };

  return `
    <div class="page-container">
      <h1 class="section-title" style="margin-bottom: 2rem">My Orders</h1>
      
      ${orders.length === 0 ? `
        <div class="glass-card empty-state">
          <div class="empty-state-icon">📦</div>
          <h2>No orders yet</h2>
          <p style="color: var(--text-muted); margin-bottom: 1.5rem">You haven't placed any orders.</p>
          <a href="#/products" class="btn btn-primary">Start Shopping</a>
        </div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: 1.5rem">
          ${orders.map(order => `
            <div class="glass-card" style="padding: 2rem">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border); flex-wrap: wrap; gap: 1rem">
                <div>
                  <div style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.25rem">Order #${order.id}</div>
                  <div style="color: var(--text-muted); font-size: 0.875rem">Placed on ${new Date(order.created_at).toLocaleDateString()}</div>
                </div>
                <div style="text-align: right">
                  <div style="margin-bottom: 0.5rem">${renderOrderStatus(order.status)}</div>
                  <div style="font-size: 1.25rem; font-weight: 700; color: var(--secondary)">${window.utils.formatCurrency(order.total)}</div>
                  ${order.status === 'pending' ? `
                    <button class="btn btn-outline" style="margin-top: 0.5rem; padding: 0.25rem 0.75rem; font-size: 0.75rem; border-color: var(--danger); color: var(--danger)" onclick="window.cancelOrder(${order.id})">Cancel Order</button>
                  ` : ''}
                </div>
              </div>
              
              <div style="display: flex; flex-direction: column; gap: 1rem">
                ${order.items.map(item => `
                  <div style="display: flex; gap: 1rem; align-items: center">
                    <img src="${item.image_url}" style="width: 60px; height: 60px; object-fit: cover; border-radius: var(--radius-sm)">
                    <div style="flex: 1">
                      <a href="#/product/${item.product_id}" style="font-weight: 600; display: block; margin-bottom: 0.25rem">${item.name}</a>
                      <div style="color: var(--text-muted); font-size: 0.875rem">Qty: ${item.quantity} × ${window.utils.formatCurrency(item.price)}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
};

window.cancelOrder = async (orderId) => {
  if (!confirm('Are you sure you want to cancel this order?')) return;
  
  try {
    await window.api.put(`/orders/${orderId}/cancel`);
    window.toast.success('Order cancelled successfully');
    
    // Refresh page to show updated status
    window.location.reload();
  } catch(err) {
    window.toast.error(err.message || 'Failed to cancel order');
  }
};
