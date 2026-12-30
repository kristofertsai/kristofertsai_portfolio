// Content and navigation links are available even if this script fails to load.
const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

// Without JavaScript the category links jump to three fully expanded groups.
const tabList = document.querySelector('.research-tabs');
if (tabList && 'inert' in HTMLElement.prototype) {
  const tabs = [...tabList.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  function selectTab(index) {
    if (tabs[index].getAttribute('aria-selected') === 'true') return;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].inert = !selected;
    });
  }

  function followFragment() {
    const target = document.getElementById(location.hash.slice(1));
    const panel = target?.closest('.research-panel');
    if (panel) {
      const wasHidden = panel.inert;
      selectTab(panels.indexOf(panel));
      // A hidden panel has no layout box for the browser to scroll to.
      if (wasHidden) target.scrollIntoView({ block: 'start' });
    } else if (!location.hash || target?.closest('#projects')) {
      selectTab(Math.max(0, tabs.indexOf(target)));
    }
  }

  function chooseTab(index) {
    const tab = tabs[index];
    selectTab(index);
    if (location.hash !== tab.hash) history.pushState(null, '', tab.hash);
    const top = panels[index].getBoundingClientRect().top;
    if (tabList.getBoundingClientRect().top < 75 || top > window.innerHeight - 180) {
      panels[index].scrollIntoView({ block: 'start' });
    }
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);

    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      chooseTab(index);
    });
    tab.addEventListener('keydown', event => {
      const keys = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
        ' ': index
      };
      const next = keys[event.key];
      if (next === undefined || event.altKey || event.metaKey || event.ctrlKey) return;
      event.preventDefault();
      tabs[next].focus({ preventScroll: true });
      chooseTab(next);
    });
  });

  tabList.setAttribute('role', 'tablist');
  selectTab(0);
  followFragment();
  window.addEventListener('hashchange', followFragment);
}

const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('#primary-navigation');

if (navToggle && navLinks) {
  const nav = navToggle.closest('nav');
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
}

// Follow the current section on the homepage and in long articles.
const sectionNav = navLinks || document.querySelector('.contents');
if (sectionNav) {
  const links = [...sectionNav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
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
