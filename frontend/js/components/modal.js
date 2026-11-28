class Modal {
  constructor() {
    this.overlay = document.getElementById('modal-overlay');
    this.modal = document.getElementById('modal');
    this.content = document.getElementById('modal-content');
    this.closeBtn = document.getElementById('modal-close');

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.hide());
    }

    if (this.overlay) {
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) this.hide();
      });
    }

    // Handle Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.overlay.classList.contains('active')) {
        this.hide();
      }
    });
  }

  show(htmlContent) {
    this.content.innerHTML = htmlContent;
    this.overlay.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  }

  hide() {
    this.overlay.classList.remove('active');
    document.body.style.overflow = '';
    // Optional: clear content after animation
    setTimeout(() => {
      if (!this.overlay.classList.contains('active')) {
        this.content.innerHTML = '';
      }
    }, 300);
  }
}

window.modal = new Modal();
