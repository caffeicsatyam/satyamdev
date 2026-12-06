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
