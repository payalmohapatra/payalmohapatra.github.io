(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

  function remember(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Preferences still work for this visit when storage is blocked.
    }
  }

  function applyTheme() {
    const theme = root.dataset.theme;
    const dark = theme === 'dark' || (theme === 'auto' && systemTheme.matches);
    root.dataset.dark = dark ? 'yes' : 'no';
  }

  // Set the palette before the stylesheet loads to avoid a flash of the wrong theme.
  try {
    const choice = localStorage.getItem('journal-theme');
    if (['light', 'dark', 'auto'].includes(choice)) root.dataset.theme = choice;
    root.dataset.figures = localStorage.getItem('journal-figures') === 'no' ? 'no' : 'yes';
  } catch {
    root.dataset.figures = 'yes';
  }
  applyTheme();
  systemTheme.addEventListener('change', applyTheme);

  document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.folio-bar');
    const navigation = document.querySelector('#section-links');
    const links = [...navigation.querySelectorAll('a')]
      .filter(link => link.getAttribute('href').startsWith('#'));
    const sections = links.map(link => document.querySelector(link.hash));
    const menuButton = document.querySelector('.section-toggle');
    const themeButton = document.querySelector('.theme-button');
    const menu = document.querySelector('#appearance-menu');
    const themes = menu.querySelectorAll('[data-paint]');
    const figures = menu.querySelector('.fig-toggle');

    function updatePreferences() {
      applyTheme();
      for (const choice of themes) {
        choice.setAttribute('aria-pressed', choice.dataset.paint === root.dataset.theme);
      }
      figures?.setAttribute('aria-pressed', root.dataset.figures === 'yes');
    }
    for (const choice of themes) {
      choice.addEventListener('click', () => {
        root.dataset.theme = choice.dataset.paint;
        remember('journal-theme', root.dataset.theme);
        updatePreferences();
      });
    }
    figures?.addEventListener('click', () => {
      root.dataset.figures = root.dataset.figures === 'yes' ? 'no' : 'yes';
      remember('journal-figures', root.dataset.figures);
      updatePreferences();
      updateLocation();
    });
    updatePreferences();

    function closeMenus() {
      menu.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      themeButton.setAttribute('aria-expanded', 'false');
    }

    for (const button of [menuButton, themeButton]) {
      button.hidden = false;
      button.addEventListener('click', () => {
        const opening = button.getAttribute('aria-expanded') === 'false';
        closeMenus();
        button.setAttribute('aria-expanded', opening);
        if (button === themeButton) menu.hidden = !opening;
      });
    }
    navigation.addEventListener('click', closeMenus);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (!menu.hidden) themeButton.focus();
      if (menuButton.getAttribute('aria-expanded') === 'true') menuButton.focus();
      closeMenus();
    });
    function dismissOutside(event) {
      if (!header.contains(event.target)) closeMenus();
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);

    // The personal page has the same menus but no homepage sections.
    if (!links.length) return;

    // Redirect the old fragment once, even if scrolling triggers a resize.
    function redirectPersonalPage() {
      if (location.hash === '#beyond-academics') {
        location.replace(navigation.querySelector('.beyond-link').href);
      }
    }
    window.addEventListener('hashchange', redirectPersonalPage);
    redirectPersonalPage();

    // Keep native anchors and history. At the bottom, multiple targets can
    // share a scroll position, so prefer the section the reader just chose.
    let active;
    let queued = false;
    function updateLocation() {
      queued = false;
      const limit = header.offsetHeight + 22;
      let index = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= limit) index = i;
      });
      if (Math.ceil(window.scrollY + window.innerHeight) >= root.scrollHeight - 1) {
        const target = links.findIndex(link => link.hash === location.hash);
        index = target >= index ? target : links.length - 1;
      }
      if (active === index) return;
      active = index;
      for (const link of links) link.removeAttribute('aria-current');
      links[index].setAttribute('aria-current', 'location');
      menuButton.querySelector('span').textContent = links[index].textContent;
    }
    window.addEventListener('scroll', () => {
      if (!queued) requestAnimationFrame(updateLocation);
      queued = true;
    }, {passive: true});
    window.addEventListener('hashchange', updateLocation);
    window.addEventListener('resize', updateLocation);
    new ResizeObserver(() => {
      root.style.setProperty('--header-height', header.offsetHeight + 'px');
      updateLocation();
    }).observe(header);
    updateLocation();

    function setupPaperFilters() {
      const section = document.getElementById('publications');
      const controls = section.querySelector('.topics');
      const filters = controls.querySelectorAll('[data-topic]');
      const papers = [...section.querySelectorAll('[data-topics]')].map(item => ({
        item, topics: item.dataset.topics.split(/\s+/)
      }));
      const summary = controls.querySelector('.filter-summary');
      const reset = controls.querySelector('.clear-topics');
      const status = section.querySelector('.filter-status');
      let selected = null;

      function showTopic(filter) {
        selected = filter;
        const topic = filter?.dataset.topic;
        let count = 0;
        for (const {item, topics} of papers) {
          item.hidden = Boolean(topic) && !topics.includes(topic);
          if (!item.hidden) count++;
        }
        for (const button of filters) button.setAttribute('aria-pressed', button === selected);
        summary.hidden = !selected;
        status.textContent = count + ' of ' + papers.length + ' papers';
        updateLocation();
      }

      for (const filter of filters) {
        filter.addEventListener('click', () => {
          showTopic(filter === selected ? null : filter);
        });
      }
      reset.addEventListener('click', () => {
        selected?.focus({preventScroll: true});
        showTopic(null);
      });
      controls.hidden = false;
    }
    setupPaperFilters();

    // Normal links go to the exact source page, even without JavaScript.
    const viewer = document.getElementById('figure-viewer');
    if (viewer && typeof viewer.showModal === 'function') {
      const area = viewer.querySelector('.figure-scroll');
      const zoom = viewer.querySelector('.zoom-figure');
      function setZoom(enlarged) {
        area.classList.toggle('zoomed', enlarged);
        zoom.setAttribute('aria-pressed', enlarged);
        zoom.textContent = enlarged ? 'Fit to window' : 'Zoom in';
        area.scrollTo(0, 0);
      }
      zoom.addEventListener('click', () => setZoom(!area.classList.contains('zoomed')));
      viewer.addEventListener('click', event => {
        if (event.target !== viewer) return;
        const rect = viewer.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
      });
      for (const link of document.querySelectorAll('.folio-figure')) {
        link.setAttribute('aria-haspopup', 'dialog');
        link.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          const image = link.querySelector('img').cloneNode();
          image.loading = 'eager';
          area.replaceChildren(image);
          viewer.querySelector('#figure-title').textContent = link.dataset.figure;
          viewer.querySelector('#figure-source').href = link.href;
          viewer.showModal();
          setZoom(false);
        });
      }
    }

    const sound = document.querySelector('.sound');
    const recording = document.getElementById('pronunciation');
    recording.controls = false;
    sound.hidden = false;
    recording.addEventListener('play', () => sound.setAttribute('aria-pressed', 'true'));
    recording.addEventListener('pause', () => sound.setAttribute('aria-pressed', 'false'));
    sound.addEventListener('click', async () => {
      if (!recording.paused) {
        recording.pause();
        return;
      }
      recording.currentTime = 0;
      try {
        await recording.play();
      } catch {
        sound.hidden = true;
        recording.controls = true;
      }
    });
  });
})();
