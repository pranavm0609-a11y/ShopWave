window.pages.admin = async () => {
  if (!state.user || state.user.role !== 'admin') {
    window.location.hash = '#/';
    window.toast.error('Unauthorized access');
    return '';
  }

  // Parse view from hash, default to dashboard
  const hash = window.location.hash;
  const viewMatch = hash.match(/view=([^&]*)/);
  const currentView = viewMatch ? viewMatch[1] : 'dashboard';

  let contentHtml = '';

  try {
    if (currentView === 'dashboard') {
      const statsRes = await window.api.get('/orders/admin/stats');
      const stats = statsRes;
      
      contentHtml = `
        <h2 style="margin-bottom: 2rem">Dashboard Overview</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin-bottom: 3rem">
          <div class="glass-card" style="padding: 1.5rem; display: flex; align-items: center; gap: 1rem">
            <div style="font-size: 2.5rem; color: var(--secondary)">👥</div>
            <div>
              <div style="font-size: 0.875rem; color: var(--text-muted)">Total Users</div>
              <div style="font-size: 1.5rem; font-weight: 700">${stats.totalUsers}</div>
            </div>
          </div>
          <div class="glass-card" style="padding: 1.5rem; display: flex; align-items: center; gap: 1rem">
            <div style="font-size: 2.5rem; color: var(--primary)">📦</div>
            <div>
              <div style="font-size: 0.875rem; color: var(--text-muted)">Total Products</div>
              <div style="font-size: 1.5rem; font-weight: 700">${stats.totalProducts}</div>
            </div>
          </div>
          <div class="glass-card" style="padding: 1.5rem; display: flex; align-items: center; gap: 1rem">
            <div style="font-size: 2.5rem; color: var(--success)">🛍️</div>
            <div>
              <div style="font-size: 0.875rem; color: var(--text-muted)">Total Orders</div>
              <div style="font-size: 1.5rem; font-weight: 700">${stats.totalOrders}</div>
            </div>
          </div>
          <div class="glass-card" style="padding: 1.5rem; display: flex; align-items: center; gap: 1rem">
            <div style="font-size: 2.5rem; color: var(--warning)">💰</div>
            <div>
              <div style="font-size: 0.875rem; color: var(--text-muted)">Total Revenue</div>
              <div style="font-size: 1.5rem; font-weight: 700">${window.utils.formatCurrency(stats.totalRevenue)}</div>
            </div>
          </div>
        </div>
      `;
    } else if (currentView === 'products') {
      const res = await window.api.get('/products');
      
      contentHtml = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
          <h2>Manage Products</h2>
          <button class="btn btn-primary" onclick="window.toast.info('Feature coming soon')">Add Product</button>
        </div>
        
        <div class="glass-card table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Image</th>
                <th>Name</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.products.map(p => `
                <tr>
                  <td>#${p.id}</td>
                  <td><img src="${p.image_url}" style="width: 40px; height: 40px; border-radius: 4px; object-fit: cover"></td>
                  <td style="font-weight: 600">${p.name}</td>
                  <td>${window.utils.formatCurrency(p.price)}</td>
                  <td>
                    <span class="status-badge ${p.stock > 10 ? 'status-completed' : (p.stock > 0 ? 'status-pending' : 'status-cancelled')}">
                      ${p.stock} in stock
                    </span>
                  </td>
                  <td>
                    <button class="btn btn-outline" style="padding: 0.25rem 0.75rem; font-size: 0.75rem" onclick="window.toast.info('Feature coming soon')">Edit</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (currentView === 'orders') {
      const res = await window.api.get('/orders/admin/all');
      
      contentHtml = `
        <h2 style="margin-bottom: 2rem">Manage Orders</h2>
        
        <div class="glass-card table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${res.orders.map(o => `
                <tr>
                  <td>#${o.id}</td>
                  <td>${o.user_name}<br><small style="color:var(--text-muted)">${o.user_email}</small></td>
                  <td>${new Date(o.created_at).toLocaleDateString()}</td>
                  <td style="font-weight: 600">${window.utils.formatCurrency(o.total)}</td>
                  <td>
                    <select class="form-control" style="width: auto; padding: 0.25rem; font-size: 0.875rem; background: var(--bg-dark)" onchange="updateOrderStatus(${o.id}, this.value)">
                      <option value="pending" ${o.status === 'pending' ? 'selected' : ''}>Pending</option>
                      <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Completed</option>
                      <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <button class="btn btn-outline" style="padding: 0.25rem 0.75rem; font-size: 0.75rem" onclick="window.toast.info('View details coming soon')">View</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      
      // Add global function to handle status update
      window.updateOrderStatus = async (orderId, status) => {
        try {
          await window.api.put(`/orders/${orderId}/status`, { status });
          window.toast.success(`Order #${orderId} marked as ${status}`);
        } catch(err) {
          window.toast.error('Failed to update status');
        }
      };
    } else if (currentView === 'users') {
      const res = await window.api.get('/auth/admin/users');
      
      contentHtml = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem">
          <h2>Manage Users</h2>
        </div>
        
        <div class="glass-card table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              ${res.users.map(u => `
                <tr>
                  <td>#${u.id}</td>
                  <td style="font-weight: 600">${u.name}</td>
                  <td>${u.email}</td>
                  <td>
                    <span class="status-badge ${u.role === 'admin' ? 'status-completed' : 'status-pending'}">
                      ${u.role.toUpperCase()}
                    </span>
                  </td>
                  <td>${new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  } catch (err) {
    contentHtml = `<div class="empty-state glass-card"><p class="text-danger">${err.message}</p></div>`;
  }

  return `
    <div class="page-container" style="max-width: 1400px">
      <h1 class="section-title">Admin Dashboard</h1>
      
      <div class="admin-layout">
        <aside class="admin-sidebar glass-card" style="padding: 1rem; align-self: start">
          <nav class="admin-nav">
            <a href="#/admin?view=dashboard" class="admin-nav-item ${currentView === 'dashboard' ? 'active' : ''}">📊 Overview</a>
            <a href="#/admin?view=products" class="admin-nav-item ${currentView === 'products' ? 'active' : ''}">📦 Products</a>
            <a href="#/admin?view=orders" class="admin-nav-item ${currentView === 'orders' ? 'active' : ''}">🛍️ Orders</a>
            <a href="#/admin?view=users" class="admin-nav-item ${currentView === 'users' ? 'active' : ''}">👥 Users</a>
          </nav>
        </aside>
        
        <main class="admin-content">
          ${contentHtml}
        </main>
      </div>
    </div>
  `;
};
