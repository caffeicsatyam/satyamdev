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
      const delay = Math.min(45 + index * 25, 160);
      tag.style.setProperty('--reveal-delay', `${delay}ms`);
    });
  });
}

function useRevealObserver(getReducedMotion) {
  const targets = Array.from(document.querySelectorAll('.reveal, .hero-title, .contact-link'));

  const markVisible = (element) => {
    element.classList.add('is-visible');
    element.querySelectorAll('.reveal-text').forEach((text, index) => {
      const delay = getReducedMotion() ? 0 : Math.min(index * 65, 150);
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
  }, { threshold: 0.02, rootMargin: '0px 0px 12% 0px' });

  if (getReducedMotion()) {
    revealAll();
  } else {
    requestAnimationFrame(() => {
      document.documentElement.classList.add('hero-entered');
    });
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

function useAboutMotionGraphics(getReducedMotion, getPageHidden) {
  const section = document.querySelector('#about');
  const canvas = document.querySelector('[data-about-canvas]');
  if (!section || !canvas) return { syncState: () => {} };

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    canvas.classList.add('is-fallback');
    return { syncState: () => {} };
  }

  const diagram = section.querySelector('[data-about-diagram]');
  const copyEl = section.querySelector('.about-copy');
  const portraitEl = section.querySelector('.portrait-panel');
  const contextTokens = Array.from(section.querySelectorAll('[data-context-node]'));
  const anchorEls = Array.from(section.querySelectorAll('[data-about-anchor]'));
  const finePointer = window.matchMedia('(pointer:fine)').matches;

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    grid: [],
    copyBox: null,
    portraitBox: null,
    focusX: 0,
    focusY: 0,
    targetX: 0,
    targetY: 0,
    pointerActive: false,
    anchorActive: false,
    focusMode: 'default',
    influence: 0,
    scrollPhase: 0,
    isVisible: false,
    rafId: 0,
    resizeQueued: true,
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (start, end, amt) => start + (end - start) * amt;

  const boxSafety = (x, y, box, padX, padY, minWeight) => {
    if (!box) return 1;
    const cx = clamp(x, box.left, box.right);
    const cy = clamp(y, box.top, box.bottom);
    const dx = Math.abs(x - cx);
    const dy = Math.abs(y - cy);
    if (dx === 0 && dy === 0) return minWeight;
    const norm = Math.hypot(dx / padX, dy / padY);
    const t = clamp(norm, 0, 1);
    return lerp(minWeight, 1, t * t * (3 - 2 * t));
  };

  const computeSafety = (x, y) => {
    const copyWeight = boxSafety(x, y, state.copyBox, 56, 44, 0.24);
    const portraitWeight = boxSafety(x, y, state.portraitBox, 38, 38, 0.14);
    const edgeX = clamp(Math.min(x, state.width - x) / 36, 0.25, 1);
    const edgeY = clamp(Math.min(y, state.height - y) / 36, 0.25, 1);
    return Math.min(copyWeight, portraitWeight) * Math.min(edgeX, edgeY);
  };

  const buildGrid = () => {
    const { width, height } = state;
    if (!width || !height) return;
    const step = width < 640 ? 64 : 74;
    const cols = Math.max(5, Math.floor(width / step));
    const rows = Math.max(4, Math.floor(height / step));
    const offsetX = (width - (cols - 1) * step) * 0.5;
    const offsetY = (height - (rows - 1) * step) * 0.5;
    const points = [];

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = offsetX + c * step;
        const y = offsetY + r * step;
        points.push({
          x,
          y,
          nx: x / width,
          ny: y / height,
          col: c,
          row: r,
          safety: computeSafety(x, y),
          isCross: (c + r) % 4 === 0,
        });
      }
    }
    state.grid = points;
  };

  const measure = () => {
    const sectionRect = section.getBoundingClientRect();
    const width = Math.max(1, Math.round(sectionRect.width));
    const height = Math.max(1, Math.round(sectionRect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    state.width = width;
    state.height = height;
    state.dpr = dpr;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));

    if (copyEl) {
      const r = copyEl.getBoundingClientRect();
      state.copyBox = {
        left: r.left - sectionRect.left,
        top: r.top - sectionRect.top,
        right: r.right - sectionRect.left,
        bottom: r.bottom - sectionRect.top,
      };
    } else {
      state.copyBox = null;
    }

    if (portraitEl) {
      const r = portraitEl.getBoundingClientRect();
      state.portraitBox = {
        left: r.left - sectionRect.left,
        top: r.top - sectionRect.top,
        right: r.right - sectionRect.left,
        bottom: r.bottom - sectionRect.top,
      };
    } else {
      state.portraitBox = null;
    }

    if (!state.pointerActive && !state.anchorActive) {
      state.targetX = width * 0.14;
      state.targetY = height * 0.48;
      if (state.focusX === 0 && state.focusY === 0) {
        state.focusX = state.targetX;
        state.focusY = state.targetY;
      }
    }

    buildGrid();
    state.resizeQueued = false;
  };

  const syncScrollPhase = () => {
    if (!state.isVisible) return;
    const rect = section.getBoundingClientRect();
    const viewport = window.innerHeight || 900;
    const progress = clamp((viewport - rect.top) / (viewport + rect.height), 0, 1);
    state.scrollPhase = progress * Math.PI * 1.1;
  };

  const setFocusNode = (nodeName, el) => {
    state.focusMode = nodeName || 'default';
    if (diagram) {
      if (nodeName && nodeName !== 'default') {
        diagram.dataset.focusNode = nodeName;
      } else {
        delete diagram.dataset.focusNode;
      }
    }
    if (el) {
      const sRect = section.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      state.targetX = eRect.left - sRect.left + eRect.width * 0.5;
      state.targetY = eRect.top - sRect.top + eRect.height * 0.5;
      state.anchorActive = true;
    } else {
      state.anchorActive = false;
    }
  };

  const drawStream = (t, config) => {
    const { width, height } = state;
    const steps = 46;
    const pts = new Array(steps + 1);
    const radius = Math.min(width, height) * 0.36;

    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const baseX = lerp(-0.04 * width, 1.04 * width, u);
      const waveA = Math.sin(u * config.freqA + t * config.speed + config.phase + state.scrollPhase * 0.5) * config.ampA * height;
      const waveB = Math.cos(u * config.freqB - t * config.speed * 0.72 + config.phase * 1.4) * config.ampB * height;
      let px = baseX;
      let py = config.yBase * height + (u - 0.5) * config.tilt * height + waveA + waveB;

      const dx = state.focusX - px;
      const dy = state.focusY - py;
      const dist = Math.hypot(dx, dy);
      if (dist < radius && dist > 1) {
        const pull = (1 - dist / radius) * config.pull * (0.35 + state.influence * 0.65);
        px += dx * pull * 0.28;
        py += dy * pull;
      }

      pts[i] = { x: px, y: py, u, safety: computeSafety(px, py) };
    }

    ctx.lineWidth = config.lineWidth;
    for (let i = 0; i < steps; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const segSafety = Math.min(a.safety, b.safety);
      const isFocused = state.focusMode === config.mode;
      const alpha = config.baseAlpha * (0.4 + segSafety * 0.85) * (isFocused ? 1.45 : 1);

      ctx.strokeStyle = `rgba(${config.rgb}, ${clamp(alpha, 0.02, 0.68).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    const packetCount = config.packets;
    for (let p = 0; p < packetCount; p += 1) {
      const head = ((t * config.packetSpeed + p / packetCount + config.phase * 0.13) % 1 + 1) % 1;
      const exactIdx = head * steps;
      const idx = Math.min(steps - 1, Math.floor(exactIdx));
      const frac = exactIdx - idx;
      const pA = pts[idx];
      const pB = pts[idx + 1];
      const px = lerp(pA.x, pB.x, frac);
      const py = lerp(pA.y, pB.y, frac);
      const packetAlpha = clamp((0.28 + Math.min(pA.safety, pB.safety) * 0.65) * (state.focusMode === config.mode ? 1.25 : 1), 0.12, 0.92);

      const tailStart = Math.max(0, idx - 4);
      ctx.lineWidth = config.lineWidth + 0.45;
      ctx.strokeStyle = `rgba(${config.rgb}, ${(packetAlpha * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pts[tailStart].x, pts[tailStart].y);
      for (let k = tailStart + 1; k <= idx; k += 1) {
        ctx.lineTo(pts[k].x, pts[k].y);
      }
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = `rgba(${config.rgb}, ${packetAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, config.mode === 'interaction' ? 2.4 : 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const draw = (timestamp) => {
    state.rafId = 0;
    if (state.resizeQueued) measure();

    const reduced = getReducedMotion();
    const t = reduced ? 0 : timestamp * 0.001;
    const { width, height, dpr, grid } = state;
    if (!width || !height) return;

    if (!state.pointerActive && !state.anchorActive) {
      const idleX = width * (0.14 + Math.sin(t * 0.34) * 0.045);
      const idleY = height * (0.48 + Math.cos(t * 0.27) * 0.11);
      state.targetX = idleX;
      state.targetY = idleY;
    }

    const followRate = reduced ? 1 : 0.075;
    state.focusX = lerp(state.focusX, state.targetX, followRate);
    state.focusY = lerp(state.focusY, state.targetY, followRate);
    const targetInfluence = (state.pointerActive || state.anchorActive) ? 1 : 0.32;
    state.influence = lerp(state.influence, targetInfluence, followRate);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const radius = Math.min(width, height) * 0.42;
    const nearest = [];

    for (let i = 0; i < grid.length; i += 1) {
      const pt = grid[i];
      const fieldAngle =
        Math.sin(pt.nx * 3.1 + t * 0.48 + state.scrollPhase * 0.4) *
        Math.cos(pt.ny * 2.7 - t * 0.38) *
        Math.PI * 0.92;

      const dx = state.focusX - pt.x;
      const dy = state.focusY - pt.y;
      const dist = Math.hypot(dx, dy);
      const prox = dist < radius ? Math.pow(1 - dist / radius, 1.55) * state.influence : 0;
      const pointerAngle = Math.atan2(dy, dx);

      let delta = pointerAngle - fieldAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const angle = fieldAngle + delta * prox * 0.78;

      if (pt.isCross) {
        const crossAlpha = clamp(0.055 * pt.safety + prox * 0.14, 0.02, 0.28);
        ctx.strokeStyle = `rgba(242, 240, 233, ${crossAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pt.x - 3.5, pt.y);
        ctx.lineTo(pt.x + 3.5, pt.y);
        ctx.moveTo(pt.x, pt.y - 3.5);
        ctx.lineTo(pt.x, pt.y + 3.5);
        ctx.stroke();
      }

      const len = 5.5 + prox * 6.5;
      const cx = Math.cos(angle) * len * 0.5;
      const sy = Math.sin(angle) * len * 0.5;
      const baseAlpha = (0.1 + prox * 0.42) * (0.45 + pt.safety * 0.75);

      if (prox > 0.24) {
        ctx.strokeStyle = `rgba(212, 255, 78, ${clamp(baseAlpha, 0.05, 0.62).toFixed(3)})`;
      } else {
        ctx.strokeStyle = `rgba(242, 240, 233, ${clamp(baseAlpha * 0.68, 0.03, 0.26).toFixed(3)})`;
      }
      ctx.lineWidth = prox > 0.38 ? 1.25 : 1;
      ctx.beginPath();
      ctx.moveTo(pt.x - cx, pt.y - sy);
      ctx.lineTo(pt.x + cx, pt.y + sy);
      ctx.stroke();

      if (dist < 185 && state.influence > 0.28 && nearest.length < 6) {
        nearest.push({ x: pt.x, y: pt.y, dist, safety: pt.safety });
      }
    }

    if (nearest.length > 0 && state.influence > 0.28) {
      ctx.lineWidth = 1;
      for (let i = 0; i < nearest.length; i += 1) {
        const node = nearest[i];
        const linkAlpha = clamp((1 - node.dist / 185) * 0.26 * state.influence * (0.4 + node.safety * 0.6), 0.02, 0.34);
        ctx.strokeStyle = state.focusMode === 'internet'
          ? `rgba(252, 91, 48, ${linkAlpha.toFixed(3)})`
          : `rgba(212, 255, 78, ${linkAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(state.focusX, state.focusY);
        ctx.lineTo(node.x, node.y);
        ctx.stroke();
      }

      const ringColor = state.focusMode === 'internet'
        ? '252, 91, 48'
        : state.focusMode === 'data'
          ? '242, 240, 233'
          : '212, 255, 78';
      const ringAlpha = clamp(0.24 * state.influence, 0.05, 0.38);
      ctx.strokeStyle = `rgba(${ringColor}, ${ringAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(state.focusX, state.focusY, 18 + Math.sin(t * 1.4) * 2.5, t * 0.6, t * 0.6 + Math.PI * 1.35);
      ctx.stroke();
    }

    drawStream(t, {
      mode: 'data',
      rgb: '242, 240, 233',
      yBase: 0.24,
      tilt: 0.14,
      ampA: 0.055,
      ampB: 0.028,
      freqA: 5.2,
      freqB: 8.6,
      speed: 0.34,
      phase: 0.4,
      pull: 0.14,
      lineWidth: 1,
      baseAlpha: 0.16,
      packets: 2,
      packetSpeed: 0.068,
    });

    drawStream(t, {
      mode: 'interaction',
      rgb: '212, 255, 78',
      yBase: 0.52,
      tilt: -0.18,
      ampA: 0.068,
      ampB: 0.032,
      freqA: 4.4,
      freqB: 7.5,
      speed: 0.42,
      phase: 1.9,
      pull: 0.26,
      lineWidth: 1.15,
      baseAlpha: 0.24,
      packets: 3,
      packetSpeed: 0.088,
    });

    drawStream(t, {
      mode: 'internet',
      rgb: '252, 91, 48',
      yBase: 0.78,
      tilt: -0.08,
      ampA: 0.048,
      ampB: 0.026,
      freqA: 6.1,
      freqB: 9.2,
      speed: 0.38,
      phase: 3.3,
      pull: 0.18,
      lineWidth: 1,
      baseAlpha: 0.2,
      packets: 2,
      packetSpeed: 0.075,
    });

    if (!reduced && !getPageHidden() && state.isVisible) {
      state.rafId = requestAnimationFrame(draw);
    }
  };

  const syncState = () => {
    if (!getReducedMotion() && !getPageHidden() && state.isVisible) {
      if (!state.rafId) {
        state.resizeQueued = true;
        state.rafId = requestAnimationFrame(draw);
      }
    } else if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
      if (getReducedMotion()) draw(0);
    } else if (getReducedMotion()) {
      draw(0);
    }
  };

  if (finePointer) {
    section.addEventListener('pointermove', (event) => {
      if (getReducedMotion() || event.pointerType !== 'mouse') return;
      const rect = section.getBoundingClientRect();
      state.targetX = event.clientX - rect.left;
      state.targetY = event.clientY - rect.top;
      state.pointerActive = true;
    }, { passive: true });

    section.addEventListener('pointerleave', () => {
      state.pointerActive = false;
      if (!state.anchorActive) setFocusNode('default', null);
    });

    contextTokens.forEach((token) => {
      token.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        setFocusNode(token.dataset.contextNode, token);
      });
      token.addEventListener('pointerleave', () => setFocusNode('default', null));
    });

    anchorEls.forEach((anchor) => {
      anchor.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        setFocusNode(anchor.dataset.aboutAnchor, anchor);
      });
      anchor.addEventListener('pointerleave', () => setFocusNode('default', null));
    });
  }

  window.addEventListener('scroll', syncScrollPhase, { passive: true });
  window.addEventListener('resize', () => { state.resizeQueued = true; });
  window.addEventListener('orientationchange', () => { state.resizeQueued = true; });

  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => {
      state.resizeQueued = true;
      if (getReducedMotion() && state.isVisible) draw(0);
    });
    resizeObserver.observe(section);
  }

  if (typeof IntersectionObserver !== 'undefined') {
    const visibilityObserver = new IntersectionObserver((entries) => {
      state.isVisible = entries.some((entry) => entry.isIntersecting);
      if (state.isVisible) syncScrollPhase();
      syncState();
    }, { threshold: 0 });
    visibilityObserver.observe(section);
  } else {
    state.isVisible = true;
  }

  measure();
  syncScrollPhase();
  draw(0);

  return { syncState };
}

function useAboutAmbientField(getReducedMotion, getPageHidden) {
  const section = document.querySelector('#about');
  const canvas = document.querySelector('[data-about-canvas]');
  if (!section || !canvas) return { syncState: () => {} };

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) {
    canvas.classList.add('is-fallback');
    return { syncState: () => {} };
  }

  const tokens = Array.from(section.querySelectorAll('[data-context-node]'));
  const anchors = Array.from(section.querySelectorAll('[data-about-anchor]'));
  const finePointer = window.matchMedia('(pointer:fine)').matches;
  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    focusX: 0,
    focusY: 0,
    targetX: 0,
    targetY: 0,
    pointerActive: false,
    anchorActive: false,
    isVisible: false,
    resizeQueued: true,
    rafId: 0,
  };

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;

  const measure = () => {
    const rect = section.getBoundingClientRect();
    state.width = Math.max(1, Math.round(rect.width));
    state.height = Math.max(1, Math.round(rect.height));
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    if (!state.pointerActive && !state.anchorActive) {
      state.targetX = state.width * .22;
      state.targetY = state.height * .34;
      if (!state.focusX && !state.focusY) {
        state.focusX = state.targetX;
        state.focusY = state.targetY;
      }
    }
    state.resizeQueued = false;
  };

  const setTarget = (element) => {
    if (!element) {
      state.anchorActive = false;
      return;
    }
    const sectionRect = section.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    state.targetX = elementRect.left - sectionRect.left + elementRect.width * .5;
    state.targetY = elementRect.top - sectionRect.top + elementRect.height * .5;
    state.anchorActive = true;
  };

  const drawGlow = (x, y, radius, rgb, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gradient.addColorStop(.46, `rgba(${rgb}, ${(alpha * .42).toFixed(3)})`);
    gradient.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  const draw = (timestamp) => {
    state.rafId = 0;
    if (state.resizeQueued) measure();
    const reduced = getReducedMotion();
    const t = reduced ? 0 : timestamp * .00035;
    const { width, height, dpr } = state;
    if (!width || !height) return;

    if (!state.pointerActive && !state.anchorActive) {
      state.targetX = width * (.22 + Math.sin(t * 1.4) * .045);
      state.targetY = height * (.34 + Math.cos(t) * .08);
    }
    const follow = reduced ? 1 : .08;
    state.focusX = lerp(state.focusX, state.targetX, follow);
    state.focusY = lerp(state.focusY, state.targetY, follow);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'screen';

    const parallaxX = (state.focusX / width - .5) * 34;
    const parallaxY = (state.focusY / height - .5) * 24;
    const size = Math.min(width, height);
    drawGlow(width * (.18 + Math.sin(t * 1.2) * .035) + parallaxX, height * (.24 + Math.cos(t * .9) * .06) + parallaxY, size * .43, '212, 255, 78', .16);
    drawGlow(width * (.79 + Math.cos(t * .8) * .04) - parallaxX, height * (.64 + Math.sin(t * .7) * .07) - parallaxY, size * .38, '252, 91, 48', .14);
    drawGlow(width * (.57 + Math.sin(t * .55) * .05), height * (.13 + Math.cos(t * .8) * .04), size * .29, '143, 192, 255', .08);

    for (let i = 0; i < 30; i += 1) {
      const seed = i * 1.618;
      const x = ((i * 71) % 100) / 100 * width + Math.sin(t * (1 + (i % 3) * .24) + seed) * 18;
      const y = ((i * 43) % 100) / 100 * height + Math.cos(t * .8 + seed) * 14;
      const distance = Math.hypot(x - state.focusX, y - state.focusY);
      const proximity = clamp(1 - distance / (size * .72), 0, 1);
      const radius = .7 + (i % 4) * .35 + proximity * 1.2;
      const alpha = .06 + proximity * .22;
      const rgb = i % 5 === 0 ? '252, 91, 48' : i % 3 === 0 ? '143, 192, 255' : '212, 255, 78';
      ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
    if (!reduced && !getPageHidden() && state.isVisible) state.rafId = requestAnimationFrame(draw);
  };

  const syncState = () => {
    if (!getReducedMotion() && !getPageHidden() && state.isVisible) {
      if (!state.rafId) {
        state.resizeQueued = true;
        state.rafId = requestAnimationFrame(draw);
      }
    } else if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
      if (getReducedMotion()) draw(0);
    } else if (getReducedMotion()) draw(0);
  };

  if (finePointer) {
    section.addEventListener('pointermove', (event) => {
      if (getReducedMotion() || event.pointerType !== 'mouse') return;
      const rect = section.getBoundingClientRect();
      state.targetX = event.clientX - rect.left;
      state.targetY = event.clientY - rect.top;
      state.pointerActive = true;
    }, { passive: true });
    section.addEventListener('pointerleave', () => {
      state.pointerActive = false;
      if (!state.anchorActive) setTarget(null);
    });
    [...tokens, ...anchors].forEach((element) => {
      element.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') setTarget(element);
      });
      element.addEventListener('pointerleave', () => setTarget(null));
    });
  }

  window.addEventListener('resize', () => { state.resizeQueued = true; });
  window.addEventListener('orientationchange', () => { state.resizeQueued = true; });
  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => { state.resizeQueued = true; });
    resizeObserver.observe(section);
  }
  if (typeof IntersectionObserver !== 'undefined') {
    const visibilityObserver = new IntersectionObserver((entries) => {
      state.isVisible = entries.some((entry) => entry.isIntersecting);
      syncState();
    }, { threshold: 0 });
    visibilityObserver.observe(section);
  } else {
    state.isVisible = true;
  }

  measure();
  draw(0);
  return { syncState };
}

let isReducedMotion = false;
let isPageHidden = false;
let revealHook = null;
let pointerHook = null;
let aboutMotionHook = null;
let webglHook = null;

const getReducedMotion = () => isReducedMotion;
const getPageHidden = () => isPageHidden;

useStaggerGroups();
useViewportPresence('.ticker, .about, .experience');
useMobileMenu();

isReducedMotion = useReducedMotion((reduced) => {
  isReducedMotion = reduced;
  if (reduced && revealHook) revealHook.revealAll();
  if (pointerHook) pointerHook.syncState();
  if (aboutMotionHook) aboutMotionHook.syncState();
  if (webglHook) webglHook.syncState();
})();

isPageHidden = usePageVisibility((hidden) => {
  isPageHidden = hidden;
  if (pointerHook) pointerHook.syncState();
  if (aboutMotionHook) aboutMotionHook.syncState();
  if (webglHook) webglHook.syncState();
})();

revealHook = useRevealObserver(getReducedMotion);
pointerHook = useFinePointerInteractions(getReducedMotion, getPageHidden);
usePointerSurface(getReducedMotion);
aboutMotionHook = useAboutAmbientField(getReducedMotion, getPageHidden);
useExperienceLedger(getReducedMotion);
webglHook = useExperienceWebGL(getReducedMotion, getPageHidden);

const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
