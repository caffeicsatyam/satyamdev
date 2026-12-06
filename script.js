const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    entry.target.querySelectorAll('.reveal-text').forEach((text, index) => {
      setTimeout(() => text.classList.add('is-visible'), index * 110);
    });
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal, .hero-title, .contact-link').forEach((element) => {
  if (reducedMotion) {
    element.classList.add('is-visible');
    element.querySelectorAll('.reveal-text').forEach((text) => text.classList.add('is-visible'));
  } else revealObserver.observe(element);
});

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.menu');
menuButton?.addEventListener('click', () => {
  const open = menu.classList.toggle('is-open');
  menuButton.setAttribute('aria-expanded', open);
  menuButton.querySelector('span').textContent = open ? 'Close' : 'Index';
});
menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  menu.classList.remove('is-open');
  menuButton?.setAttribute('aria-expanded', 'false');
  if (menuButton) menuButton.querySelector('span').textContent = 'Index';
}));

if (window.matchMedia('(pointer:fine)').matches && !reducedMotion) {
  const cursor = document.querySelector('.cursor');
  let cursorX = -100, cursorY = -100, targetX = -100, targetY = -100;
  window.addEventListener('mousemove', (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    document.body.classList.add('has-cursor');
  });
  document.querySelectorAll('.js-project').forEach((project) => {
    project.addEventListener('mouseenter', () => cursor.querySelector('span').textContent = project.dataset.label);
    project.addEventListener('mouseleave', () => cursor.querySelector('span').textContent = '');
  });
  const renderCursor = () => {
    cursorX += (targetX - cursorX) * .16;
    cursorY += (targetY - cursorY) * .16;
    cursor.style.left = `${cursorX}px`;
    cursor.style.top = `${cursorY}px`;
    requestAnimationFrame(renderCursor);
  };
  renderCursor();

  document.querySelectorAll('.magnetic').forEach((element) => {
    element.addEventListener('mousemove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (event.clientY - rect.top - rect.height / 2) / rect.height;
      element.style.transform = `translate(${x * 9}px, ${y * 9}px)`;
    });
    element.addEventListener('mouseleave', () => element.style.transform = 'translate(0, 0)');
  });
}

document.querySelector('#year').textContent = new Date().getFullYear();

const EXPERIENCE_PHASES = [
  {
    mode: 'software',
    badge: 'Phase 01 · Software Matrix',
    counter: '01 / 02',
    summary: 'Jun — Oct 2026 · Software / Training',
  },
  {
    mode: 'ai',
    badge: 'Phase 02 · Virtual AI Field',
    counter: '02 / 02',
    summary: 'Oct — Dec 2026 · Virtual / AI',
  },
];

function buildExperienceNodes() {
  const rings = [
    { count: 1, radius: 0, speed: 0 },
    { count: 11, radius: 0.36, speed: 0.22 },
    { count: 21, radius: 0.68, speed: -0.14 },
    { count: 31, radius: 1.0, speed: 0.09 },
  ];
  const nodes = [];
  let ringIndex = 0;
  let ringOffset = 0;

  for (let i = 0; i < 64; i += 1) {
    while (ringOffset >= rings[ringIndex].count) {
      ringOffset -= rings[ringIndex].count;
      ringIndex += 1;
    }
    const ring = rings[ringIndex];
    const col = i % 8;
    const row = Math.floor(i / 8);
    nodes.push({
      gx: (col / 7 - 0.5) * 2,
      gy: (row / 7 - 0.5) * 2,
      orbitRadius: ring.radius,
      orbitAngle: (ringOffset / ring.count) * Math.PI * 2 + ringIndex * 0.45,
      orbitSpeed: ring.speed,
      phaseOffset: i * 0.37,
      px: 0,
      py: 0,
      localU: 0,
    });
    ringOffset += 1;
  }
  return nodes;
}

function mixChannel(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function initExperienceShowcase() {
  const section = document.querySelector('#experience');
  const canvas = document.querySelector('[data-experience-canvas]');
  const viewport = document.querySelector('[data-exp-viewport]');
  if (!section || !canvas || !viewport) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const instrument = section.querySelector('[data-exp-instrument]');
  const badgeEl = section.querySelector('[data-exp-badge]');
  const counterEl = section.querySelector('[data-exp-counter]');
  const summaryEl = section.querySelector('[data-exp-summary]');
  const telemetryEl = section.querySelector('[data-exp-telemetry]');
  const selectButtons = Array.from(section.querySelectorAll('[data-exp-select]'));
  const entryCards = Array.from(section.querySelectorAll('[data-exp-entry]'));
  const cycleButton = section.querySelector('[data-exp-cycle]');

  const nodes = buildExperienceNodes();
  const pointer = { active: false, x: 0, y: 0 };
  let activeIndex = 0;
  let morph = 0;
  let targetMorph = 0;
  let width = 0;
  let height = 0;
  let isVisible = false;
  let rafId = 0;

  const resizeCanvas = () => {
    const bounds = viewport.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion) renderFrame(0);
  };

  const renderFrame = (timeMs) => {
    if (width <= 1 || height <= 1) return;
    const t = timeMs * 0.001;

    if (!reducedMotion) {
      const delta = targetMorph - morph;
      morph = Math.abs(delta) < 0.001 ? targetMorph : morph + delta * 0.085;
    } else {
      morph = targetMorph;
    }

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.min(width, height) * 0.36;
    const accentR = mixChannel(252, 212, morph);
    const accentG = mixChannel(91, 255, morph);
    const accentB = mixChannel(48, 78, morph);

    // Subtle structural guides: crosshair for grid, concentric circles for orbital mode.
    ctx.save();
    ctx.strokeStyle = `rgba(242, 240, 233, ${0.08 * (1 - morph)})`;
    ctx.lineWidth = 1;
    if (1 - morph > 0.02) {
      ctx.beginPath();
      ctx.moveTo(cx - radius * 1.15, cy);
      ctx.lineTo(cx + radius * 1.15, cy);
      ctx.moveTo(cx, cy - radius * 1.15);
      ctx.lineTo(cx, cy + radius * 1.15);
      ctx.stroke();
    }
    if (morph > 0.02) {
      ctx.strokeStyle = `rgba(212, 255, 78, ${0.1 * morph})`;
      [0.36, 0.68, 1.0].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * r, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
    ctx.restore();

    const repelRadius = radius * 0.55;
    const scanPhase = ((t * 0.45) % 2.4) - 1.2;

    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const stagger = (i / (nodes.length - 1)) * 0.32;
      const raw = Math.max(0, Math.min(1, morph * 1.32 - stagger));
      const u = raw * raw * (3 - 2 * raw);
      node.localU = u;

      const angle = node.orbitAngle + (reducedMotion ? 0 : t * node.orbitSpeed);
      const breathe = reducedMotion ? 0 : Math.sin(t * 1.2 + node.phaseOffset) * 0.025;
      const ox = Math.cos(angle) * (node.orbitRadius + breathe);
      const oy = Math.sin(angle) * (node.orbitRadius + breathe);

      const bx = node.gx + (ox - node.gx) * u;
      const by = node.gy + (oy - node.gy) * u;

      let x = cx + bx * radius;
      let y = cy + by * radius;

      if (pointer.active) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.5 && dist < repelRadius) {
          const push = Math.pow(1 - dist / repelRadius, 2) * 20;
          x += (dx / dist) * push;
          y += (dy / dist) * push;
        }
      }

      node.px = x;
      node.py = y;
    }

    // Mode 0 orthogonal grid lattice with traveling horizontal scan pulse.
    if (1 - morph > 0.02) {
      const gridAlpha = (1 - morph) * 0.24;
      ctx.lineWidth = 1;
      for (let row = 0; row < 8; row += 1) {
        for (let col = 0; col < 8; col += 1) {
          const idx = row * 8 + col;
          const a = nodes[idx];
          const rowPulse = Math.max(0, 1 - Math.abs(a.gy - scanPhase) * 2.2);
          ctx.strokeStyle = rowPulse > 0.1
            ? `rgba(252, 91, 48, ${(0.18 + rowPulse * 0.48) * (1 - morph)})`
            : `rgba(242, 240, 233, ${gridAlpha * 0.55})`;

          if (col < 7) {
            const b = nodes[idx + 1];
            ctx.beginPath();
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(b.px, b.py);
            ctx.stroke();
          }
          if (row < 7) {
            const c = nodes[idx + 8];
            ctx.beginPath();
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(c.px, c.py);
            ctx.stroke();
          }
        }
      }
    }

    // Mode 1 orbital proximity manifold links.
    if (morph > 0.02) {
      const linkDist = radius * 0.45;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const d = Math.hypot(a.px - b.px, a.py - b.py);
          if (d < linkDist) {
            const strength = (1 - d / linkDist) * morph * 0.36;
            ctx.strokeStyle = `rgba(212, 255, 78, ${strength})`;
            ctx.beginPath();
            ctx.moveTo(a.px, a.py);
            ctx.lineTo(b.px, b.py);
            ctx.stroke();
          }
        }
      }
    }

    // Pointer vector tethers to nearest 5 nodes.
    if (pointer.active) {
      const nearest = nodes
        .map((node) => ({ node, dist: Math.hypot(node.px - pointer.x, node.py - pointer.y) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 5);

      ctx.strokeStyle = `rgba(${accentR}, ${accentG}, ${accentB}, 0.52)`;
      ctx.lineWidth = 1;
      nearest.forEach(({ node }) => {
        ctx.beginPath();
        ctx.moveTo(pointer.x, pointer.y);
        ctx.lineTo(node.px, node.py);
        ctx.stroke();
      });

      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${accentR}, ${accentG}, ${accentB}, 0.85)`;
      ctx.stroke();
    }

    // Render morphing nodes (square lattice -> circular orbital nodes).
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const u = node.localU;
      const scanEnergy = Math.max(0, 1 - Math.abs(node.gy - scanPhase) * 2.4) * (1 - u);
      const isHighlight = i % 5 === 0 || scanEnergy > 0.35;
      const size = (isHighlight ? 4.2 : 2.6) + scanEnergy * 1.4;

      if (u < 0.5) {
        ctx.save();
        ctx.translate(node.px, node.py);
        ctx.rotate(u * (Math.PI * 0.5));
        ctx.fillStyle = isHighlight
          ? `rgba(${accentR}, ${accentG}, ${accentB}, ${0.78 + scanEnergy * 0.22})`
          : 'rgba(242, 240, 233, 0.72)';
        const side = size * (1.5 - u * 0.35);
        ctx.fillRect(-side * 0.5, -side * 0.5, side, side);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(node.px, node.py, size * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = isHighlight
          ? `rgba(${accentR}, ${accentG}, ${accentB}, 0.92)`
          : 'rgba(242, 240, 233, 0.78)';
        ctx.fill();

        if (i % 7 === 0) {
          ctx.beginPath();
          ctx.arc(node.px, node.py, size * 1.9, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${accentR}, ${accentG}, ${accentB}, ${0.35 * u})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = (timeMs) => {
    renderFrame(timeMs);
    if (isVisible && !document.hidden && !reducedMotion) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const startLoop = () => {
    if (reducedMotion) {
      renderFrame(0);
      return;
    }
    if (!rafId && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const setActiveExperience = (nextIndex) => {
    const clamped = nextIndex === 1 ? 1 : 0;
    activeIndex = clamped;
    targetMorph = clamped;
    const phase = EXPERIENCE_PHASES[clamped];

    if (instrument) instrument.dataset.mode = phase.mode;
    if (badgeEl) badgeEl.textContent = phase.badge;
    if (counterEl) counterEl.textContent = phase.counter;
    if (summaryEl) summaryEl.textContent = phase.summary;

    selectButtons.forEach((button) => {
      const matches = Number(button.dataset.expSelect) === clamped;
      button.classList.toggle('is-active', matches);
      button.setAttribute('aria-pressed', String(matches));
    });

    entryCards.forEach((card) => {
      const matches = Number(card.dataset.expEntry) === clamped;
      card.classList.toggle('is-active', matches);
    });

    if (reducedMotion) renderFrame(0);
  };

  selectButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      setActiveExperience(Number(button.dataset.expSelect));
    });
  });

  entryCards.forEach((card) => {
    const idx = Number(card.dataset.expEntry);
    card.addEventListener('click', () => setActiveExperience(idx));
  });

  cycleButton?.addEventListener('click', (event) => {
    event.stopPropagation();
    setActiveExperience((activeIndex + 1) % EXPERIENCE_PHASES.length);
  });

  viewport.addEventListener('click', () => {
    setActiveExperience((activeIndex + 1) % EXPERIENCE_PHASES.length);
  });

  viewport.addEventListener('pointermove', (event) => {
    const rect = viewport.getBoundingClientRect();
    pointer.active = true;
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    if (telemetryEl && rect.width > 0 && rect.height > 0) {
      const nx = ((pointer.x / rect.width) - 0.5) * 2;
      const ny = ((pointer.y / rect.height) - 0.5) * 2;
      const fmt = (value) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;
      telemetryEl.textContent = `VEC ${fmt(nx)} · ${fmt(ny)}`;
    }
    if (reducedMotion) renderFrame(0);
  });

  viewport.addEventListener('pointerleave', () => {
    pointer.active = false;
    if (telemetryEl) telemetryEl.textContent = 'Move pointer · Click to morph';
    if (reducedMotion) renderFrame(0);
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(resizeCanvas).observe(viewport);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        if (isVisible) startLoop();
        else stopLoop();
      });
    },
    { threshold: 0.05 },
  );
  visibilityObserver.observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (isVisible) startLoop();
  });

  resizeCanvas();
  setActiveExperience(0);
}

initExperienceShowcase();
