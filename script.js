function useReducedMotion(onChange) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const notify = () => onChange(media.matches);
  notify();
  if (typeof media.addEventListener === 'function') {
    media.addEventListener('change', notify);
  } else if (typeof media.addListener === 'function') {
    media.addListener(notify);
  }
  return () => media.matches;
}

function usePageVisibility(onChange) {
  const sync = () => {
    const hidden = Boolean(document.hidden);
    document.documentElement.classList.toggle('is-tab-hidden', hidden);
    onChange(hidden);
  };
  sync();
  document.addEventListener('visibilitychange', sync);
  return () => Boolean(document.hidden);
}

function useViewportPresence(selectors) {
  const targets = Array.from(document.querySelectorAll(selectors));
  if (!targets.length || typeof IntersectionObserver === 'undefined') return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.dataset.inview = entry.isIntersecting ? 'true' : 'false';
    });
  }, { threshold: 0 });
  targets.forEach((el) => {
    el.dataset.inview = 'true';
    observer.observe(el);
  });
}

function useStaggerGroups() {
  document.querySelectorAll('[data-stagger-group]').forEach((group) => {
    const step = Number(group.dataset.staggerStep || 70);
    const maxDelay = Number(group.dataset.staggerMax || 240);
    Array.from(group.children).forEach((child, index) => {
      const delay = Math.min(index * step, maxDelay);
      child.style.setProperty('--reveal-delay', `${delay}ms`);
    });
  });

  document.querySelectorAll('.project-tags').forEach((tagList) => {
    Array.from(tagList.children).forEach((tag, index) => {
      const delay = Math.min(90 + index * 35, 240);
      tag.style.setProperty('--reveal-delay', `${delay}ms`);
    });
  });
}

function useRevealObserver(getReducedMotion) {
  const targets = Array.from(document.querySelectorAll('.reveal, .hero-title, .contact-link'));

  const markVisible = (element) => {
    element.classList.add('is-visible');
    element.querySelectorAll('.reveal-text').forEach((text, index) => {
      const delay = getReducedMotion() ? 0 : Math.min(index * 95, 220);
      text.style.setProperty('--reveal-delay', `${delay}ms`);
      text.classList.add('is-visible');
    });
  };

  const revealAll = () => {
    document.documentElement.classList.add('hero-entered');
    targets.forEach(markVisible);
  };

  if (typeof IntersectionObserver === 'undefined') {
    revealAll();
    return { revealAll };
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      markVisible(entry.target);
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.04, rootMargin: '0px 0px -3% 0px' });

  requestAnimationFrame(() => {
    document.documentElement.classList.add('hero-entered');
  });

  if (getReducedMotion()) {
    revealAll();
  } else {
    targets.forEach((element) => revealObserver.observe(element));
  }

  return { revealAll };
}

function useMobileMenu() {
  const siteHeader = document.querySelector('.site-header');
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.menu');
  const setMenuOpen = (open) => {
    if (!menu || !menuButton) return;
    menu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    const label = menuButton.querySelector('span');
    if (label) label.textContent = open ? 'Close' : 'Index';
  };

  menuButton?.addEventListener('click', () => {
    const open = !menu?.classList.contains('is-open');
    setMenuOpen(open);
  });
  menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu?.classList.contains('is-open')) {
      setMenuOpen(false);
      menuButton?.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (menu?.classList.contains('is-open') && siteHeader && !siteHeader.contains(event.target)) {
      setMenuOpen(false);
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 767 && menu?.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  });
}

function useFinePointerInteractions(getReducedMotion, getPageHidden) {
  if (!window.matchMedia('(pointer:fine)').matches) return { syncState: () => {} };

  const cursor = document.querySelector('.cursor');
  const cursorLabel = cursor?.querySelector('span');
  const magnetics = Array.from(document.querySelectorAll('.magnetic'));
  let cursorX = -100;
  let cursorY = -100;
  let targetX = -100;
  let targetY = -100;
  let rafId = 0;

  const stopCursor = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const renderCursor = () => {
    rafId = 0;
    if (!cursor || getReducedMotion() || getPageHidden()) return;
    const dx = targetX - cursorX;
    const dy = targetY - cursorY;
    cursorX += dx * 0.16;
    cursorY += dy * 0.16;
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    if (Math.abs(dx) > 0.08 || Math.abs(dy) > 0.08) {
      rafId = requestAnimationFrame(renderCursor);
    }
  };

  window.addEventListener('mousemove', (event) => {
    if (getReducedMotion()) return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (cursorX < -50 && cursorY < -50) {
      cursorX = targetX;
      cursorY = targetY;
    }
    document.body.classList.add('has-cursor');
    if (!rafId && !getPageHidden()) {
      rafId = requestAnimationFrame(renderCursor);
    }
  }, { passive: true });

  document.querySelectorAll('.js-project').forEach((project) => {
    project.addEventListener('mouseenter', () => {
      if (cursorLabel && !getReducedMotion()) cursorLabel.textContent = project.dataset.label || '';
    });
    project.addEventListener('mouseleave', () => {
      if (cursorLabel) cursorLabel.textContent = '';
    });
  });

  magnetics.forEach((element) => {
    element.addEventListener('mousemove', (event) => {
      if (getReducedMotion()) return;
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (event.clientY - rect.top - rect.height / 2) / rect.height;
      element.style.transform = `translate(${x * 9}px, ${y * 9}px)`;
    });
    element.addEventListener('mouseleave', () => {
      element.style.transform = '';
    });
  });

  const syncState = () => {
    if (getReducedMotion() || getPageHidden()) {
      stopCursor();
      if (getReducedMotion()) {
        document.body.classList.remove('has-cursor');
        if (cursorLabel) cursorLabel.textContent = '';
        magnetics.forEach((el) => { el.style.transform = ''; });
      }
    }
  };

  return { syncState };
}

function usePointerSurface(getReducedMotion) {
  if (!window.matchMedia('(pointer:fine)').matches) return;
  const surfaces = document.querySelectorAll('[data-pointer-surface]');
  surfaces.forEach((surface) => {
    let pendingCard = null;
    let pendingX = 50;
    let pendingY = 50;
    let frameId = 0;

    const flush = () => {
      frameId = 0;
      if (!pendingCard || getReducedMotion()) return;
      pendingCard.style.setProperty('--mx', `${pendingX.toFixed(1)}%`);
      pendingCard.style.setProperty('--my', `${pendingY.toFixed(1)}%`);
    };

    surface.addEventListener('pointermove', (event) => {
      if (getReducedMotion() || event.pointerType !== 'mouse') return;
      const card = event.target.closest('.practice-card, .practice-streak');
      if (!card) return;
      const targetBox = card.querySelector('.practice-card__image') || card;
      const rect = targetBox.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pendingCard = card;
      pendingX = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      pendingY = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
      if (!frameId) frameId = requestAnimationFrame(flush);
    }, { passive: true });

    surface.addEventListener('pointerleave', () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
      pendingCard = null;
    });
  });
}

function useExperienceLedger(getReducedMotion) {
  const seam = document.querySelector('[data-exp-seam]');
  const rows = Array.from(document.querySelectorAll('[data-exp-row]'));
  if (!seam || rows.length === 0) return;

  let pointerHovering = false;

  const setActiveRow = (index) => {
    const active = String(index);
    seam.dataset.active = active;
    rows.forEach((row) => {
      row.classList.toggle('is-active', row.dataset.expRow === active);
    });
  };

  rows.forEach((row) => {
    row.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      pointerHovering = true;
      setActiveRow(row.dataset.expRow);
    });
    row.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      pointerHovering = false;
    });
    row.addEventListener('click', () => {
      setActiveRow(row.dataset.expRow);
    });
  });

  if (!getReducedMotion() && typeof IntersectionObserver !== 'undefined') {
    const focusObserver = new IntersectionObserver((entries) => {
      if (pointerHovering || getReducedMotion()) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveRow(entry.target.dataset.expRow);
      });
    }, { rootMargin: '-25% 0px -25% 0px', threshold: 0 });

    rows.forEach((row) => focusObserver.observe(row));
  }
}

function useExperienceWebGL(getReducedMotion, getPageHidden) {
  const experienceCanvas = document.querySelector('[data-experience-webgl]');
  if (!experienceCanvas) return { syncState: () => {} };

  const gl = experienceCanvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) {
    experienceCanvas.classList.add('is-fallback');
    return { syncState: () => {} };
  }

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };

  const vertex = compile(gl.VERTEX_SHADER, `
    attribute vec2 a_position;
    attribute float a_size;
    attribute float a_alpha;
    uniform float u_time;
    varying float v_alpha;
    void main() {
      float drift = sin(u_time * 0.0002 + a_position.y * 4.0) * 0.018;
      gl_Position = vec4(a_position + vec2(drift, cos(u_time * 0.00016 + a_position.x * 3.0) * 0.012), 0.0, 1.0);
      gl_PointSize = a_size;
      v_alpha = a_alpha;
    }
  `);

  const fragment = compile(gl.FRAGMENT_SHADER, `
    precision mediump float;
    varying float v_alpha;
    void main() {
      float edge = distance(gl_PointCoord, vec2(0.5));
      gl_FragColor = vec4(0.831, 1.0, 0.306, smoothstep(0.5, 0.08, edge) * v_alpha);
    }
  `);

  const program = vertex && fragment ? gl.createProgram() : null;
  if (!program) {
    experienceCanvas.classList.add('is-fallback');
    return { syncState: () => {} };
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    experienceCanvas.classList.add('is-fallback');
    return { syncState: () => {} };
  }

  const count = 72;
  const positions = new Float32Array(count * 2);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    const angle = index * 2.39996;
    const radius = 0.25 + (index % 9) * 0.06;
    positions[index * 2] = Math.cos(angle) * radius * 1.6;
    positions[index * 2 + 1] = Math.sin(angle) * radius;
    sizes[index] = 2 + (index % 3) * 1.2;
    alphas[index] = 0.16 + (index % 4) * 0.04;
  }

  const attribute = (name, data, size) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  };

  gl.useProgram(program);
  attribute('a_position', positions, 2);
  attribute('a_size', sizes, 1);
  attribute('a_alpha', alphas, 1);

  const timeLocation = gl.getUniformLocation(program, 'u_time');
  let resizeQueued = true;
  let isCanvasVisible = true;
  let rafId = 0;

  const resize = () => {
    const bounds = experienceCanvas.parentElement.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    experienceCanvas.width = Math.max(1, Math.floor(bounds.width * ratio));
    experienceCanvas.height = Math.max(1, Math.floor(bounds.height * ratio));
    gl.viewport(0, 0, experienceCanvas.width, experienceCanvas.height);
    resizeQueued = false;
  };

  const draw = (time) => {
    rafId = 0;
    if (resizeQueued) resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(timeLocation, time);
    gl.drawArrays(gl.POINTS, 0, count);
    if (!getReducedMotion() && !getPageHidden() && isCanvasVisible) {
      rafId = requestAnimationFrame(draw);
    }
  };

  const syncState = () => {
    if (!getReducedMotion() && !getPageHidden() && isCanvasVisible) {
      if (!rafId) {
        resizeQueued = true;
        rafId = requestAnimationFrame(draw);
      }
    } else if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      if (getReducedMotion()) draw(0);
    }
  };

  const visibilityObserver = new IntersectionObserver((entries) => {
    isCanvasVisible = entries.some((entry) => entry.isIntersecting);
    syncState();
  }, { threshold: 0 });
  visibilityObserver.observe(experienceCanvas.parentElement);

  window.addEventListener('resize', () => { resizeQueued = true; });
  window.addEventListener('orientationchange', () => { resizeQueued = true; });
  resize();
  draw(0);

  return { syncState };
}

let isReducedMotion = false;
let isPageHidden = false;
let revealHook = null;
let pointerHook = null;
let webglHook = null;

const getReducedMotion = () => isReducedMotion;
const getPageHidden = () => isPageHidden;

useStaggerGroups();
useViewportPresence('.ticker, .experience');
useMobileMenu();

isReducedMotion = useReducedMotion((reduced) => {
  isReducedMotion = reduced;
  if (reduced && revealHook) revealHook.revealAll();
  if (pointerHook) pointerHook.syncState();
  if (webglHook) webglHook.syncState();
})();

isPageHidden = usePageVisibility((hidden) => {
  isPageHidden = hidden;
  if (pointerHook) pointerHook.syncState();
  if (webglHook) webglHook.syncState();
})();

revealHook = useRevealObserver(getReducedMotion);
pointerHook = useFinePointerInteractions(getReducedMotion, getPageHidden);
usePointerSurface(getReducedMotion);
useExperienceLedger(getReducedMotion);
webglHook = useExperienceWebGL(getReducedMotion, getPageHidden);

const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
