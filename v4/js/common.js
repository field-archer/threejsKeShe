/**
 * "窑变·数化" v4 — 共享脚本
 * 自定义光标 · 釉色页面过渡 · 导航单页切换
 */

// ==================== 自定义光标 ====================
class CustomCursor {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'custom-cursor';
    document.body.appendChild(this.el);
    document.body.classList.add('cursor-active');
    this.pos = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this._bind();
    this._loop();
  }
  _bind() {
    document.addEventListener('mousemove', e => {
      this.target.x = e.clientX;
      this.target.y = e.clientY;
    });
    document.addEventListener('mousedown', () => {
      this.el.classList.add('hover-drag');
      // 点击脉冲
      this.el.style.transform = 'translate(-50%,-50%) rotate(45deg) scale(1.8)';
      this.el.style.borderColor = '#fff';
      this.el.style.background = 'rgba(255,255,255,0.25)';
      setTimeout(() => {
        this.el.style.transform = 'translate(-50%,-50%) rotate(45deg) scale(1)';
        this.el.style.borderColor = '';
        this.el.style.background = '';
      }, 150);
    });
    document.addEventListener('mouseup', () => this.el.classList.remove('hover-drag'));
    document.addEventListener('mouseover', e => {
      if (e.target.closest('a, button, .btn, .exhibit-card, .porcelain-card, .timeline-card, .filter-tag, .gallery-item')) {
        this.el.classList.add('hover-link');
      }
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest('a, button, .btn, .exhibit-card, .porcelain-card, .timeline-card, .filter-tag, .gallery-item')) {
        this.el.classList.remove('hover-link');
      }
    });
  }
  _loop() {
    this.pos.x += (this.target.x - this.pos.x) * 0.12;
    this.pos.y += (this.target.y - this.pos.y) * 0.12;
    this.el.style.left = this.pos.x + 'px';
    this.el.style.top = this.pos.y + 'px';
    requestAnimationFrame(() => this._loop());
  }
}

// ==================== 釉色页面过渡 ====================
class PageTransition {
  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'page-transition';
    document.body.appendChild(this.el);
  }
  /** 入场：釉色渐显→渐隐 */
  enter(dur = 800) {
    return new Promise(resolve => {
      this.el.classList.add('active');
      setTimeout(() => {
        this.el.classList.remove('active');
        setTimeout(resolve, 400);
      }, dur);
    });
  }
  /** 离场：釉色渐显→跳转 */
  navigate(url) {
    this.el.classList.add('active');
    setTimeout(() => { window.location.href = url; }, 550);
  }
}

// ==================== 初始化 ====================
window.g_cursor = new CustomCursor();
window.g_transition = new PageTransition();

document.addEventListener('DOMContentLoaded', () => {
  // 入场过渡
  window.g_transition.enter(700);

  // 导航链接拦截（釉色过渡）
  document.querySelectorAll('.nav-list a:not(.nav-btn-3d)').forEach(a => {
    a.addEventListener('click', e => {
      const href = a.getAttribute('href');
      if (href && !href.startsWith('#') && !href.startsWith('javascript') && !href.includes('void')) {
        e.preventDefault();
        window.g_transition.navigate(href);
      }
    });
  });

  // 当前页高亮
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-list a').forEach(a => {
    if (a.getAttribute('href') === page) a.classList.add('active');
  });

  // 滚动显影动画
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.porcelain-card, .timeline-card, .exhibit-card, .jdz-section').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
  });

  // ============ 背景音乐 ============
  initMusic();
});

// ==================== 背景音乐系统 ====================
function initMusic() {
  const audio = new Audio('../music/music.mp3');
  audio.loop = true;
  audio.volume = 0.35;
  audio.preload = 'auto';
  let started = false;

  // 恢复上次播放位置
  const savedTime = sessionStorage.getItem('musicTime');
  if (savedTime) {
    audio.currentTime = parseFloat(savedTime);
  }

  const btn = document.createElement('button');
  btn.className = 'music-toggle';
  btn.title = '背景音乐';
  btn.textContent = '♪';
  document.body.appendChild(btn);

  audio.addEventListener('error', () => {
    btn.textContent = '⚠';
    btn.title = '音频加载失败';
    btn.classList.add('muted');
  });

  function play() {
    audio.play().then(() => {
      started = true;
      btn.classList.remove('muted');
    }).catch(() => {});
  }

  // 页面卸载前保存播放位置
  window.addEventListener('beforeunload', () => {
    if (started && !audio.paused) {
      sessionStorage.setItem('musicTime', audio.currentTime);
    }
  });

  // 定期保存（每2秒），防止意外关闭丢失进度
  setInterval(() => {
    if (started && !audio.paused) {
      sessionStorage.setItem('musicTime', audio.currentTime);
    }
  }, 2000);

  // 尝试自动播放
  play();

  // 浏览器阻止自动播放时，首次交互后播放
  document.addEventListener('click', () => { if (!started) play(); }, { once: true });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (audio.paused) { play(); }
    else { audio.pause(); btn.classList.add('muted'); }
  });
}
