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

const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);

const initArchivePlayground = (playground) => {
  const stage = playground.querySelector('.achievement-stage');
  const resetButton = playground.querySelector('.achievement-reset');
  const instructions = playground.querySelector('[data-reduced-text]');
  const statusRegion = playground.querySelector('[data-playground-status]');
  if (!stage || !resetButton) return;

  const tiles = [...stage.querySelectorAll('[data-tile]')];
  const tileStates = new Map(tiles.map((tile) => [tile, { x: 0, y: 0, tilt: 0, frame: 0 }]));
  let highestLayer = tiles.length + 4;
  let activeDrag = null;

  const updateTile = (tile) => {
    const state = tileStates.get(tile);
    tile.style.setProperty('--offset-x', `${state.x}px`);
    tile.style.setProperty('--offset-y', `${state.y}px`);
    tile.style.setProperty('--drag-tilt', `${state.tilt}deg`);
  };

  const getBounds = (tile) => {
    const state = tileStates.get(tile);
    const tileRect = tile.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();

    return {
      minimumX: state.x + stageRect.left - tileRect.left,
      maximumX: state.x + stageRect.right - tileRect.right,
      minimumY: state.y + stageRect.top - tileRect.top,
      maximumY: state.y + stageRect.bottom - tileRect.bottom,
    };
  };

  const keepTileInStage = (tile) => {
    const state = tileStates.get(tile);
    const bounds = getBounds(tile);
    state.x = clamp(state.x, bounds.minimumX, bounds.maximumX);
    state.y = clamp(state.y, bounds.minimumY, bounds.maximumY);
    updateTile(tile);
  };

  const bringToFront = (tile) => {
    highestLayer += 1;
    tile.style.zIndex = highestLayer;
  };

  const stopMotion = (tile) => {
    const state = tileStates.get(tile);
    if (state.frame) cancelAnimationFrame(state.frame);
    state.frame = 0;
    tile.classList.remove('is-moving');
  };

  const throwTile = (tile, velocityX, velocityY) => {
    const state = tileStates.get(tile);
    let speedX = velocityX;
    let speedY = velocityY;
    let lastTime = performance.now();
    tile.classList.add('is-moving');

    const step = (now) => {
      const dt = Math.min((now - lastTime) / 16.667, 2.5);
      lastTime = now;
      const bounds = getBounds(tile);
      state.x += speedX * dt;
      state.y += speedY * dt;

      if (state.x < bounds.minimumX || state.x > bounds.maximumX) {
        state.x = clamp(state.x, bounds.minimumX, bounds.maximumX);
        speedX *= -0.4;
      }
      if (state.y < bounds.minimumY || state.y > bounds.maximumY) {
        state.y = clamp(state.y, bounds.minimumY, bounds.maximumY);
        speedY *= -0.4;
      }

      const decay = Math.pow(0.92, dt);
      speedX *= decay;
      speedY *= decay;
      const targetTilt = clamp(speedX * 0.5, -8, 8);
      state.tilt += (targetTilt - state.tilt) * Math.min(0.24 * dt, 1);
      updateTile(tile);

      if (Math.abs(speedX) + Math.abs(speedY) < 0.14) {
        state.frame = 0;
        state.tilt = 0;
        tile.classList.remove('is-moving');
        updateTile(tile);
        return;
      }
      state.frame = requestAnimationFrame(step);
    };

    state.frame = requestAnimationFrame(step);
  };

  const clearDrag = () => {
    if (!activeDrag) return;
    const { tile } = activeDrag;
    activeDrag = null;
    playground.classList.remove('is-dragging');
    tile.classList.remove('is-dragging');
    const state = tileStates.get(tile);
    state.tilt = 0;
    updateTile(tile);
  };

  const resetTiles = () => {
    activeDrag = null;
    playground.classList.remove('is-dragging');
    highestLayer = tiles.length + 4;
    tiles.forEach((tile, index) => {
      stopMotion(tile);
      const state = tileStates.get(tile);
      state.x = 0;
      state.y = 0;
      state.tilt = 0;
      tile.classList.remove('is-dragging');
      tile.style.zIndex = index + 2;
      updateTile(tile);
    });
    if (statusRegion) statusRegion.textContent = 'Card layout reset.';
  };

  resetButton.addEventListener('click', resetTiles);

  if (reducedMotion) {
    if (instructions?.dataset.reducedText) instructions.textContent = instructions.dataset.reducedText;
  } else {
    tiles.forEach((tile) => {
      tile.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        stopMotion(tile);
        bringToFront(tile);
        tile.focus({ preventScroll: true });
        tile.setPointerCapture(event.pointerId);

        const state = tileStates.get(tile);
        activeDrag = {
          tile,
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originX: state.x,
          originY: state.y,
          previousX: event.clientX,
          previousY: event.clientY,
          previousTime: event.timeStamp,
          velocityX: 0,
          velocityY: 0,
        };
        playground.classList.add('is-dragging');
        tile.classList.add('is-dragging');
      });

      tile.addEventListener('pointermove', (event) => {
        if (!activeDrag || activeDrag.tile !== tile || activeDrag.pointerId !== event.pointerId) return;
        const state = tileStates.get(tile);
        const bounds = getBounds(tile);
        const elapsed = Math.max(event.timeStamp - activeDrag.previousTime, 4);

        state.x = clamp(activeDrag.originX + event.clientX - activeDrag.startX, bounds.minimumX, bounds.maximumX);
        state.y = clamp(activeDrag.originY + event.clientY - activeDrag.startY, bounds.minimumY, bounds.maximumY);

        const instantVx = clamp(((event.clientX - activeDrag.previousX) / elapsed) * 16, -20, 20);
        const instantVy = clamp(((event.clientY - activeDrag.previousY) / elapsed) * 16, -20, 20);
        activeDrag.velocityX = activeDrag.velocityX * 0.45 + instantVx * 0.55;
        activeDrag.velocityY = activeDrag.velocityY * 0.45 + instantVy * 0.55;
        state.tilt += (clamp(activeDrag.velocityX * 0.45, -8, 8) - state.tilt) * 0.35;

        activeDrag.previousX = event.clientX;
        activeDrag.previousY = event.clientY;
        activeDrag.previousTime = event.timeStamp;
        updateTile(tile);
      });

      const releaseTile = (event) => {
        if (!activeDrag || activeDrag.tile !== tile || activeDrag.pointerId !== event.pointerId) return;
        const stale = event.timeStamp - activeDrag.previousTime > 90;
        const velocityX = stale ? activeDrag.velocityX * 0.15 : activeDrag.velocityX;
        const velocityY = stale ? activeDrag.velocityY * 0.15 : activeDrag.velocityY;
        activeDrag = null;
        playground.classList.remove('is-dragging');
        tile.classList.remove('is-dragging');
        if (tile.hasPointerCapture(event.pointerId)) tile.releasePointerCapture(event.pointerId);
        throwTile(tile, velocityX, velocityY);
      };

      tile.addEventListener('pointerup', releaseTile);
      tile.addEventListener('pointercancel', releaseTile);
      tile.addEventListener('lostpointercapture', clearDrag);
      tile.addEventListener('keydown', (event) => {
        const moves = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] };
        const move = moves[event.key];
        if (!move) return;
        event.preventDefault();
        stopMotion(tile);
        bringToFront(tile);
        const state = tileStates.get(tile);
        const bounds = getBounds(tile);
        state.x = clamp(state.x + move[0], bounds.minimumX, bounds.maximumX);
        state.y = clamp(state.y + move[1], bounds.minimumY, bounds.maximumY);
        state.tilt = 0;
        updateTile(tile);
      });
    });

    window.addEventListener('blur', clearDrag);
  }

  window.addEventListener('resize', () => tiles.forEach(keepTileInStage));
};

document.querySelectorAll('.achievement-playground').forEach(initArchivePlayground);

const initWorkStack = (stack) => {
  const cards = [...stack.querySelectorAll('.project')];
  if (!cards.length) return;

  cards.forEach((card, index) => card.style.setProperty('--card-index', index));
  if (reducedMotion) return;

  let frame = 0;

  const updateStack = () => {
    frame = 0;
    // Batch layout reads before writing CSS properties to avoid layout thrashing.
    const metrics = cards.map((card) => ({
      card,
      top: card.getBoundingClientRect().top,
      height: card.offsetHeight,
    }));

    const stepBase = window.innerWidth <= 700 ? 26 : 36;

    for (let i = 0; i < metrics.length; i += 1) {
      const current = metrics[i];
      let depth = 0;

      for (let j = i + 1; j < metrics.length; j += 1) {
        const later = metrics[j];
        const step = Math.max((j - i) * stepBase, 1);
        const overlap = clamp((current.top + current.height - later.top) / Math.max(current.height - step, 1), 0, 1);
        depth += overlap;
      }

      current.card.style.setProperty('--stack-progress', clamp(depth, 0, 3).toFixed(4));
    }
  };

  const requestUpdate = () => {
    if (!frame) frame = requestAnimationFrame(updateStack);
  };

  updateStack();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
};

document.querySelectorAll('[data-work-stack]').forEach(initWorkStack);
