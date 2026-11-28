window.pages.login = () => {
  if (state.user) {
    window.location.hash = '#/';
    return '';
  }

  setTimeout(() => {
    const form = document.getElementById('login-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Signing In...';

        try {
          const res = await window.api.post('/auth/login', {
            email: form.email.value,
            password: form.password.value
          });

          window.api.setToken(res.token);
          state.user = res.user;
          updateAuthUI();
          await loadCart();
          
          window.toast.success(`Welcome back, ${res.user.name}!`);
          window.location.hash = '#/';
        } catch (err) {
          window.toast.error(err.message || 'Login failed');
          btn.disabled = false;
          btn.innerHTML = 'Sign In';
        }
      });
    }
  }, 100);

  return `
    <div class="page-container">
      <div class="auth-container glass-card" style="padding: 3rem">
        <div class="auth-header">
          <div class="loader-logo" style="margin-bottom: 1rem; animation: none">⚡</div>
          <h1 class="auth-title">Welcome Back</h1>
          <p class="auth-subtitle">Sign in to your account to continue</p>
        </div>
        
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" name="email" class="form-control" required placeholder="name@example.com">
          </div>
          
          <div class="form-group">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem">
              <label class="form-label" style="margin-bottom: 0">Password</label>
              <a href="#" class="auth-link" style="font-size: 0.875rem">Forgot password?</a>
            </div>
            <input type="password" name="password" class="form-control" required placeholder="••••••••">
          </div>
          
          <button type="submit" class="btn btn-primary btn-full" style="margin-top: 1rem; font-size: 1.125rem">Sign In</button>
        </form>
        
        <div class="auth-footer">
          Don't have an account? <a href="#/register" class="auth-link">Sign up</a>
        </div>

      </div>
    </div>
  `;
};

window.pages.register = () => {
  if (state.user) {
    window.location.hash = '#/';
    return '';
  }

  setTimeout(() => {
    const form = document.getElementById('register-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (form.password.value !== form.confirmPassword.value) {
          return window.toast.error('Passwords do not match');
        }

        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.innerHTML = '<div class="spinner"></div> Creating Account...';

        try {
          const res = await window.api.post('/auth/register', {
            name: form.name.value,
            email: form.email.value,
            password: form.password.value
          });

          window.api.setToken(res.token);
          state.user = res.user;
          updateAuthUI();
          
          window.toast.success('Account created successfully!');
          window.location.hash = '#/';
        } catch (err) {
          window.toast.error(err.message || 'Registration failed');
          btn.disabled = false;
          btn.innerHTML = 'Create Account';
        }
      });
    }
  }, 100);

  return `
    <div class="page-container">
      <div class="auth-container glass-card" style="padding: 3rem">
        <div class="auth-header">
          <h1 class="auth-title">Create Account</h1>
          <p class="auth-subtitle">Join us and start shopping premium products</p>
        </div>
        
        <form id="register-form">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" name="name" class="form-control" required placeholder="John Doe">
          </div>

          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" name="email" class="form-control" required placeholder="name@example.com">
          </div>
          
          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" name="password" class="form-control" required placeholder="••••••••" minlength="6">
          </div>

          <div class="form-group">
            <label class="form-label">Confirm Password</label>
            <input type="password" name="confirmPassword" class="form-control" required placeholder="••••••••" minlength="6">
          </div>
          
          <button type="submit" class="btn btn-primary btn-full" style="margin-top: 1rem; font-size: 1.125rem">Create Account</button>
        </form>
        
        <div class="auth-footer">
          Already have an account? <a href="#/login" class="auth-link">Sign in</a>
        </div>
      </div>
    </div>
  `;
};
