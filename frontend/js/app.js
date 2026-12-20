const appShell = {
  nav(active) {
    const links = [
      ['dashboard.html','▦','Dashboard','dashboard'],
      ['create-inspection.html','＋','Create Inspection','create'],
      ['history.html','≡','Inspection History','history'],
      ['profile.html','◯','Profile','profile']
    ];
    return `<aside class="sidebar" id="sidebar">
      <a class="brand" href="index.html"><span class="brand-mark"><svg viewBox="0 0 48 48"><path d="M24 6 38 14v18L24 40 10 32V14Z"/><path d="m24 14 8 5v10l-8 5-8-5V19Z"/><circle cx="24" cy="24" r="3"/></svg></span><span>Aero<span>Inspect</span></span></a>
      <nav class="sidebar-nav">${links.map(([href,icon,label,key]) => `<a class="${active === key ? 'active' : ''}" href="${href}"><span class="nav-symbol">${icon}</span>${label}</a>`).join('')}</nav>
      <div class="sidebar-footer"><div class="sidebar-profile"><div class="avatar">AI</div><div><strong>AeroInspect User</strong><span>Field Operator</span></div></div></div>
    </aside>`;
  },
  topbar(title) {
    return `<header class="topbar"><button class="icon-button mobile-menu" id="mobileMenu" aria-label="Open menu">☰</button><h1>${title}</h1><div class="topbar-actions"><button class="icon-button" aria-label="Notifications">♢</button><a class="avatar" href="profile.html" aria-label="Profile">AI</a></div></header>`;
  },
  init(active, title) {
    const root = document.getElementById('appShell');
    root.innerHTML = `${this.nav(active)}<main class="app-main">${this.topbar(title)}<div id="appContent"></div></main>`;
    document.getElementById('mobileMenu').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
  }
};
