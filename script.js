// Content and navigation links are available even if this script fails to load.
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('#primary-navigation');

if (navToggle && navLinks) {
  const nav = navToggle.closest('nav');
  const links = [...navLinks.querySelectorAll('a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const mobile = window.matchMedia('(max-width: 900px)');

  function setMenu(open) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    navLinks.classList.toggle('open', open);
  }

  nav.classList.add('nav-ready');
  navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
  mobile.addEventListener('change', () => setMenu(false));

  document.addEventListener('click', event => {
    if (!navToggle.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) {
      setMenu(false);
      navToggle.focus();
    }
  });

  // Section heights vary widely. Follow the heading nearest the top of the viewport.
  let activeIndex = -1;
  function updateLocation() {
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const threshold = Math.max(100, window.innerHeight * 0.28);
    let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);
    if (atEnd) {
      // On tall screens, Skills and Contact can share the same final scroll position.
      const target = links.findIndex(link => link.hash === location.hash);
      current = target >= 0 && sections[target].getBoundingClientRect().top >= 74 ? target : sections.length - 1;
    }
    if (current === activeIndex) return;
    activeIndex = current;
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', updateLocation, { passive: true });
  window.addEventListener('resize', updateLocation);
  window.addEventListener('hashchange', updateLocation);
  updateLocation();
}
