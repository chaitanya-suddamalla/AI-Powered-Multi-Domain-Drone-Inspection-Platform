const domains = [
  { id: 'building', name: 'Building Inspection', description: 'Surface cracks, structural defects and visible damage.', icon: 'building', modelAvailable: false },
  { id: 'dam', name: 'Dam Inspection', description: 'Surface cracks, leakage indicators and concrete damage.', icon: 'dam', modelAvailable: false },
  { id: 'solar', name: 'Solar Panel Inspection', description: 'Panel cracks, surface defects and hotspot indicators.', icon: 'solar', modelAvailable: false },
  { id: 'railway', name: 'Railway Track Inspection', description: 'Track defects, rail damage and surface abnormalities.', icon: 'railway', modelAvailable: false },
  { id: 'wind-turbine', name: 'Wind Turbine Inspection', description: 'Blade damage, erosion and surface abnormalities.', icon: 'wind', modelAvailable: false },
  { id: 'pipeline', name: 'Pipeline Inspection', description: 'Leak indicators, corrosion and exposed damage.', icon: 'pipeline', modelAvailable: false },
  { id: 'road-bridge', name: 'Road & Bridge Inspection', description: 'Road surface defects, joints and bridge damage.', icon: 'bridge', modelAvailable: false },
  { id: 'industrial', name: 'Industrial Infrastructure', description: 'Plant structures, visible defects and equipment surfaces.', icon: 'industrial', modelAvailable: false }
];

const icons = {
  building: '<svg viewBox="0 0 24 24"><path d="M3 21V8l9-5 9 5v13M7 21v-8h10v8M10 8h4"/></svg>',
  dam: '<svg viewBox="0 0 24 24"><path d="M3 20h18M5 20V9l7-5 7 5v11M8 20v-7h8v7M12 4v9"/></svg>',
  solar: '<svg viewBox="0 0 24 24"><path d="M4 9h16l-2 8H6L4 9ZM12 17v4M8 21h8M7 13h10"/></svg>',
  railway: '<svg viewBox="0 0 24 24"><path d="M7 21 9 3M17 21 15 3M7 7h10M8 12h8M9 17h6"/></svg>',
  wind: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M12 10V2c4 1 5 4 2 8M14 13l7 4c-1 4-4 5-8 1M10 13l-7 4c1 4 4 5 8 1M12 14v7"/></svg>',
  pipeline: '<svg viewBox="0 0 24 24"><path d="M3 15h5a4 4 0 0 0 4-4V7h9M3 11h4M16 7v5"/><circle cx="16" cy="14" r="2"/></svg>',
  bridge: '<svg viewBox="0 0 24 24"><path d="M3 19h18M5 19V9m14 10V9M5 12h14M8 12v7m8-7v7M3 9c3-3 15-3 18 0"/></svg>',
  industrial: '<svg viewBox="0 0 24 24"><path d="M3 21V9l6 3V8l6 4V5h3v16M6 21v-5h3v5m4 0v-7h4v7"/></svg>'
};

const grid = document.getElementById('domainGrid');

grid.innerHTML = domains.map((domain) => `
  <article class="domain-card" data-domain="${domain.id}">
    <div class="domain-card-top">
      <div class="domain-icon">${icons[domain.icon]}</div>
      <span class="model-status ${domain.modelAvailable ? 'available' : 'unavailable'}">
        ${domain.modelAvailable ? 'Model available' : 'Model unavailable'}
      </span>
    </div>
    <h3>${domain.name}</h3>
    <p>${domain.description}</p>
    <a href="register.html" aria-label="Start ${domain.name}">Explore <span>→</span></a>
  </article>
`).join('');

AeroInspectApi.get('/domains').then((liveDomains) => {
  const byId = new Map(liveDomains.map((domain) => [domain.id, domain]));
  grid.querySelectorAll('[data-domain]').forEach((card) => {
    const domain = byId.get(card.dataset.domain);
    if (!domain) return;
    const badge = card.querySelector('.model-status');
    badge.className = `model-status ${domain.modelAvailable ? 'available' : 'unavailable'}`;
    badge.textContent = domain.modelAvailable ? 'YOLO model ready' : 'YOLO unavailable';
  });
}).catch(() => {
  grid.querySelectorAll('.model-status').forEach((badge) => {
    badge.textContent = 'YOLO service status unavailable';
  });
});

AeroInspectApi.get('/ai/status').then((status) => {
  document.getElementById('yoloStatus').textContent = status.modelAvailable ? 'Ready' : 'Unavailable';
}).catch(() => {
  document.getElementById('yoloStatus').textContent = 'Service offline';
});

const navToggle = document.querySelector('.nav-toggle');
const navMenu = document.querySelector('.nav-menu');
navToggle.addEventListener('click', () => {
  const open = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!open));
  navMenu.classList.toggle('open', !open);
});

document.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    navToggle.setAttribute('aria-expanded', 'false');
    navMenu.classList.remove('open');
  });
});

const sections = [...document.querySelectorAll('main section[id]')];
const navLinks = [...document.querySelectorAll('.nav-link')];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
  });
}, { rootMargin: '-35% 0px -55%', threshold: 0 });
sections.forEach((section) => observer.observe(section));
