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
}, { threshold: 0.04, rootMargin: '0px 0px -3% 0px' });

document.querySelectorAll('.reveal, .hero-title, .contact-link').forEach((element) => {
  if (reducedMotion) {
    element.classList.add('is-visible');
    element.querySelectorAll('.reveal-text').forEach((text) => text.classList.add('is-visible'));
  } else revealObserver.observe(element);
});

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

function initExperienceLedger() {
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

  if (!reducedMotion) {
    const focusObserver = new IntersectionObserver((entries) => {
      if (pointerHovering) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveRow(entry.target.dataset.expRow);
      });
    }, { rootMargin: '-25% 0px -25% 0px', threshold: 0 });

    rows.forEach((row) => focusObserver.observe(row));
  }
}

initExperienceLedger();

const experienceCanvas = document.querySelector('[data-experience-webgl]');
if (experienceCanvas) {
  const gl = experienceCanvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) {
    experienceCanvas.classList.add('is-fallback');
  } else {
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
    } else {
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        experienceCanvas.classList.add('is-fallback');
      } else {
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
          if (!reducedMotion && isCanvasVisible) {
            rafId = requestAnimationFrame(draw);
          }
        };
        const visibilityObserver = new IntersectionObserver((entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isCanvasVisible = visible;
          if (visible && !reducedMotion && !rafId) {
            resizeQueued = true;
            rafId = requestAnimationFrame(draw);
          } else if (!visible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }, { threshold: 0 });
        visibilityObserver.observe(experienceCanvas.parentElement);
        window.addEventListener('resize', () => { resizeQueued = true; });
        window.addEventListener('orientationchange', () => { resizeQueued = true; });
        resize();
        draw(0);
      }
    }
  }
}
