/*
 * Quick links menu for the static HTML pages in public/ (a plain-JS copy of
 * app/_components/DevQuickLinksMenu.tsx, which these pages cannot render). The list comes from
 * /api/dev-quick-links, so it stays in step with the app's routes and the pages in public/.
 *
 *   <script src="/dev-quick-links.js" data-left="84"></script>
 *
 * data-left: distance from the left edge in px (default 64, same as the app). Everything is built
 * with textContent / setAttribute, never innerHTML.
 */
(function () {
  var script = document.currentScript;
  var left = Number(script && script.dataset.left) || 64;

  var root = document.createElement('div');
  root.style.cssText =
    'position:fixed;bottom:12px;left:' + left + 'px;z-index:9998;display:flex;flex-direction:column;align-items:flex-start;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

  var menu = document.createElement('div');
  menu.style.cssText =
    'margin-bottom:8px;flex-direction:column;gap:2px;padding:6px;min-width:148px;max-height:70vh;overflow:auto;background:#fff;border:1px solid #e5e7eb;border-radius:8px;box-shadow:0 20px 25px -5px rgba(0,0,0,.1),0 8px 10px -6px rgba(0,0,0,.1)';

  var button = document.createElement('button');
  button.type = 'button';
  button.title = 'Quick links';
  button.setAttribute('aria-haspopup', 'true');
  button.setAttribute('aria-expanded', 'false');
  button.style.cssText =
    'width:28px;height:28px;padding:0;border:0;border-radius:50%;overflow:hidden;cursor:pointer;background:#fff;box-shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -2px rgba(0,0,0,.1);transition:transform .15s';
  button.addEventListener('mouseenter', function () { button.style.transform = 'scale(1.1)'; });
  button.addEventListener('mouseleave', function () { button.style.transform = ''; });

  var img = document.createElement('img');
  img.src = 'https://media.ffycdn.net/eu/episerver/YKPBoHJ87Gba79trvfkP.png?width=28';
  img.alt = 'Optimizely quick links';
  img.width = 28;
  img.height = 28;
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block';
  button.appendChild(img);

  // Closed by default. display is set here, not via the hidden attribute: the menu's own
  // display:flex would override [hidden] and leave it showing.
  function setOpen(open) {
    menu.style.display = open ? 'flex' : 'none';
    button.setAttribute('aria-expanded', String(open));
  }

  function render(links) {
    menu.textContent = '';
    links.forEach(function (link) {
      // Only same-site paths: the list is ours, but a stray value must never become a foreign link.
      if (typeof link.href !== 'string' || link.href.charAt(0) !== '/' || link.href.charAt(1) === '/') return;
      var a = document.createElement('a');
      a.href = link.href;
      a.textContent = String(link.label);
      a.style.cssText = 'display:block;padding:6px 12px;border-radius:6px;font-size:12px;font-weight:500;color:#374151;text-decoration:none;white-space:nowrap';
      a.addEventListener('mouseenter', function () { a.style.background = '#f3f4f6'; });
      a.addEventListener('mouseleave', function () { a.style.background = ''; });
      a.addEventListener('click', function () { setOpen(false); });
      menu.appendChild(a);
    });
  }

  render([{ label: 'Home', href: '/' }]);
  fetch('/api/dev-quick-links')
    .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error(String(res.status))); })
    .then(function (links) { if (Array.isArray(links) && links.length) render(links); })
    .catch(function () { /* keep the Home-only fallback */ });

  button.addEventListener('click', function (e) {
    e.stopPropagation();
    setOpen(menu.style.display === 'none');
  });
  document.addEventListener('click', function (e) { if (!root.contains(e.target)) setOpen(false); });
  // Capture phase: reveal.js also listens for keys (Escape opens its overview), so close first.
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.style.display !== 'none') setOpen(false); }, true);

  setOpen(false);
  root.appendChild(menu);
  root.appendChild(button);
  document.body.appendChild(root);
})();
