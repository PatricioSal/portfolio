/* ==========================================================================
   PATRICIO SALAZAR-LOPEZ — PORTFOLIO INTERACTION ENGINE
   Theme persistence, hero spec tabs, scroll spy, modal briefs, contact form
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const htmlRoot = document.documentElement;

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage unavailable (private/sandboxed context)
    }
  }

  function makeSvgIcon(symbolId) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(svgNS, 'use');
    use.setAttribute('href', `#${symbolId}`);
    svg.appendChild(use);
    return svg;
  }

  // ------------------------------------------------------------------------
  // 1. Dynamic Year
  // ------------------------------------------------------------------------
  const yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // ------------------------------------------------------------------------
  // 2. Theme Toggle (Dark Graphite / Light Drafting Paper)
  // ------------------------------------------------------------------------
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = readStorage('theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    htmlRoot.setAttribute('data-theme', savedTheme);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = htmlRoot.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      htmlRoot.setAttribute('data-theme', next);
      writeStorage('theme', next);
      showToast(`Switched to ${next} theme`, 'success');
    });
  }

  // ------------------------------------------------------------------------
  // 3. Hero Engineering Spec Tabs
  // ------------------------------------------------------------------------
  const specTabs = Array.from(document.querySelectorAll('[data-spec-tab]'));
  const specCodeEl = document.getElementById('specCode');
  const specCodes = {
    sapi: 'ERP-INGEST',
    hvac: 'ACCA-MAN-D'
  };

  function activateSpecTab(tabBtn) {
    const targetKey = tabBtn.getAttribute('data-spec-tab');
    specTabs.forEach((btn) => {
      const isSelected = btn === tabBtn;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        panel.hidden = !isSelected;
      }
    });
    if (specCodeEl && targetKey && specCodes[targetKey]) {
      specCodeEl.textContent = specCodes[targetKey];
    }
  }

  specTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateSpecTab(btn));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = specTabs[(idx + dir + specTabs.length) % specTabs.length];
        activateSpecTab(nextBtn);
        nextBtn.focus();
      }
    });
  });

  // ------------------------------------------------------------------------
  // 4. Scroll Spy (handles bottom section on tall viewports)
  // ------------------------------------------------------------------------
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const trackedSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href')?.slice(1);
      return id ? document.getElementById(id) : null;
    })
    .filter(Boolean);

  let scrollTicking = false;

  function updateActiveNav() {
    scrollTicking = false;
    if (trackedSections.length === 0) return;

    const scrollPos = window.scrollY;
    const atBottom =
      window.innerHeight + scrollPos >= document.documentElement.scrollHeight - 4;

    let activeId = '';
    if (atBottom) {
      activeId = trackedSections[trackedSections.length - 1].id;
    } else {
      const probe = scrollPos + 120;
      for (const section of trackedSections) {
        if (probe >= section.offsetTop) {
          activeId = section.id;
        }
      }
    }

    navLinks.forEach((link) => {
      const matches = activeId !== '' && link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('active', matches);
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateActiveNav);
      }
    },
    { passive: true }
  );
  updateActiveNav();

  // ------------------------------------------------------------------------
  // 5. Mobile Navigation Drawer
  // ------------------------------------------------------------------------
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    mobileDrawer.classList.toggle('open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    mobileDrawer.inert = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.contains('open');
      setDrawerOpen(!isOpen);
    });

    mobileNavLinks.forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });
  }

  // ------------------------------------------------------------------------
  // 6. Project Filtering
  // ------------------------------------------------------------------------
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectsGrid = document.getElementById('projectsGrid');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filterVal = btn.getAttribute('data-filter') || 'all';

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      if (projectsGrid) {
        projectsGrid.classList.toggle('is-filtered', filterVal !== 'all');
      }

      projectCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        const visible = filterVal === 'all' || category === filterVal;
        card.classList.toggle('is-hidden', !visible);
      });
    });
  });

  // ------------------------------------------------------------------------
  // 7. Project Architecture Brief Modal (safe DOM construction, focus return)
  // ------------------------------------------------------------------------
  const projectModal = document.getElementById('projectModal');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalEyebrow = document.getElementById('modalEyebrow');
  const modalContent = document.getElementById('modalContent');
  const openModalBtns = document.querySelectorAll('.open-modal-btn');

  let lastFocusedTrigger = null;

  const projectDossiers = {
    sapi: {
      eyebrow: 'Architecture brief · Enterprise automation',
      title: 'SAPI_WATCHER: Automated ERP order ingestion',
      subtitle: 'Software Engineering Internship · Sapi Technologies LLC',
      brandClass: 'brand-sapi',
      image: 'assets/images/logos/sapi_logo.jpg',
      imageAlt: 'Sapi Technologies logo',
      tags: ['Python', 'Flask', 'Node.js', 'PostgreSQL', 'MS SQL Server', 'PyODBC', 'CustomTkinter', 'PyMuPDF'],
      github: 'https://github.com/PatricioSal/ColinasOrder',
      overview:
        'SAPI_WATCHER cuts out manual re-entry of customer orders sent over chat and PDF purchase orders. It parses incoming messages and attachments, matches line items against the inventory catalog with fuzzy string matching, stages orders in PostgreSQL for operator review, and writes approved orders into remote Microsoft SQL Server ERP tables.',
      architecture: [
        {
          num: '01',
          title: 'WhatsApp inbound listener (:3000)',
          desc: 'Node.js service (whatsapp-web.js) captures incoming customer messages, group alerts, and attached PDF invoices.'
        },
        {
          num: '02',
          title: 'Flask webhook & PDF extraction (:5050)',
          desc: 'Python Flask backend receives payloads, reads line items out of PDF purchase orders with PyMuPDF, and normalizes quantities.'
        },
        {
          num: '03',
          title: 'Fuzzy NLP catalog matching',
          desc: 'Matches informal item wording and customer aliases against the master product catalog.'
        },
        {
          num: '04',
          title: 'PostgreSQL staging & operator console',
          desc: 'Staged orders show up in a CustomTkinter desktop app with QR code sign-in, live logs, and edit modals.'
        },
        {
          num: '05',
          title: 'Production MS SQL ERP commit',
          desc: 'PyODBC syncs customer profiles and tiered pricing tables, then writes approved orders to production SQL Server.'
        }
      ],
      highlights: [
        'Replaced manual invoice typing with an automated staging queue reviewed by warehouse staff.',
        'Split fast local caching and review (PostgreSQL) from production accounting writes (remote MS SQL Server).',
        'Wrote repeatable workstation setup scripts (SAPI_WATCHER.bat and setup_prerequisites.ps1) for staff machines.'
      ]
    },
    hvac: {
      eyebrow: 'Engineering specification · Mechanical airflow',
      title: 'Residential HVAC air duct & ventilation design',
      subtitle: 'New Results Heating & Cooling · Custom home construction',
      brandClass: 'brand-newresults',
      image: 'assets/images/logos/new_results_logo.png',
      imageAlt: 'New Results Heating and Cooling logo',
      tags: ['ACCA Manual J', 'ACCA Manual D', 'CFM sizing', 'Static pressure', 'Blueprint routing', 'IRC'],
      github: null,
      overview:
        'Designed full supply and return air distribution networks for new single-family and two-story custom homes across Central Texas. Turned architectural framing plans into code-compliant ductwork layouts sized for static pressure, even room temperatures, and physical framing clearances.',
      architecture: [
        {
          num: '01',
          title: 'Thermal load calculation (Manual J)',
          desc: 'Computed room-by-room heating and cooling loads from floor area, window orientation, ceiling height, and insulation specs.'
        },
        {
          num: '02',
          title: 'CFM airflow distribution',
          desc: 'Assigned required Cubic Feet per Minute (CFM) per zone across living spaces, bedrooms, kitchens, and offices.'
        },
        {
          num: '03',
          title: 'Friction rate & duct sizing (Manual D)',
          desc: 'Calculated available external static pressure and friction rates to size supply trunks, branches, and return pathways.'
        },
        {
          num: '04',
          title: 'Structural framing routing',
          desc: 'Routed trunks and chases around load-bearing beams, engineered trusses, and plumbing stacks before framing lock.'
        },
        {
          num: '05',
          title: 'Field coordination & balancing',
          desc: 'Checked clearances and damper placements directly with general contractors and install crews before drywall went up.'
        }
      ],
      highlights: [
        'Delivered layouts that met ACCA Manual D and J standards and International Residential Code (IRC) rules.',
        'Caught trunk-to-truss framing conflicts on paper before rough-in, avoiding field rework.',
        'Sized return pathways to keep air handlers from starving for return air and cut seasonal energy waste.'
      ]
    },
    atx: {
      eyebrow: 'Architecture brief · Full-stack web',
      title: 'ATX Teens Need Jobs',
      subtitle: 'Admin-curated community employment board · Greater Austin',
      brandClass: 'brand-atx',
      image: 'assets/images/logos/atx_teens_logo.png',
      imageAlt: 'ATX Teens Need Jobs logo',
      tags: ['JavaScript', 'HTML5 & CSS3', 'Supabase', 'PostgreSQL RLS', 'Supabase Storage', 'Vercel'],
      github: 'https://github.com/PatricioSal/ATX-Teens-Need-Jobs',
      overview:
        'A community job directory helping high school and teen job seekers (ages 14-19) in Greater Austin find vetted local work. Every listing is researched, verified, and published by an admin through an authenticated dashboard, and each posting links straight to the employer\'s official application page.',
      architecture: [
        {
          num: '01',
          title: 'Public job directory (index.html & jobs.html)',
          desc: 'Mobile-first directory with keyword and category filtering, perk tags, and direct links to official employer application portals.'
        },
        {
          num: '02',
          title: 'Supabase PostgreSQL schema with RLS',
          desc: 'Stores jobs, moderated community reviews, and placement stats, with Row-Level Security limiting writes to signed-in admins.'
        },
        {
          num: '03',
          title: 'Authenticated admin dashboard (admin.html)',
          desc: 'Handles manual job creation, editing, deletion, review moderation, stat updates, and company logo uploads to Supabase Storage.'
        }
      ],
      highlights: [
        'Locked all write, update, and delete paths behind Supabase Auth and PostgreSQL Row-Level Security policies.',
        'Connected Supabase Storage (company-logos bucket) with upload progress feedback for employer cards.',
        'Built moderated student and business reviews backed by live counts from the database.'
      ]
    },
    evo: {
      eyebrow: 'Architecture brief · Mobile & synchronization',
      title: 'EVO App: Team presence & 2FA sync',
      subtitle: 'UT Dallas CS1200 · Cross-platform mobile collaboration project',
      brandClass: 'brand-evo',
      image: 'assets/images/logos/evo_logo.png',
      imageAlt: 'EVO App logo',
      tags: ['React Native 0.81', 'Expo SDK 54', 'React 19', 'Node.js HTTP', '2FA verification', 'Expo Camera'],
      github: 'https://github.com/PatricioSal/EVO_App',
      overview:
        'Built for UT Dallas CS1200, EVO App is a cross-platform mobile app paired with a small Node.js HTTP sync server. It tracks active team members, syncs account state across devices, runs a 6-digit two-factor authentication check, and supports native camera and video capture on iOS, Android, and Web.',
      architecture: [
        {
          num: '01',
          title: 'React Native & Expo mobile client',
          desc: 'Bottom-tab and stack navigation (@react-navigation) covering member presence (ViewUsers.js), auth, 2FA, and camera capture.'
        },
        {
          num: '02',
          title: 'Node.js HTTP sync microservice (userSyncServer.js)',
          desc: 'REST server on port :3001 exposing /add-user, /send-2fa-code, and /update-password endpoints.'
        },
        {
          num: '03',
          title: 'Client synchronization routines',
          desc: 'Sync modules (syncUsers.js, userSync.js) keep member status and credential changes consistent across devices.'
        }
      ],
      highlights: [
        'Built account sign-up, 6-digit 2FA verification code dispatch, and password recovery flows.',
        'Wired native camera capture and media playback with expo-camera and expo-av.',
        'Shipped with a UT Dallas CS1200 student engineering team.'
      ]
    }
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function openModal(projectId, triggerEl) {
    const data = projectDossiers[projectId];
    if (!data || !projectModal || !modalContent) return;

    lastFocusedTrigger = triggerEl || document.activeElement;

    if (modalEyebrow) {
      modalEyebrow.textContent = data.eyebrow;
    }

    modalContent.textContent = '';

    // Header brand + title row
    const brandRow = el('div', 'modal-brand-row');
    const brandBadge = el('div', `project-brand-badge ${data.brandClass}`);
    const logoImg = document.createElement('img');
    logoImg.src = data.image;
    logoImg.alt = data.imageAlt;
    brandBadge.appendChild(logoImg);

    const titleWrap = el('div');
    const titleEl = el('h3', 'modal-title', data.title);
    titleEl.id = 'modalTitle';
    const subEl = el('div', 'modal-subtitle', data.subtitle);
    titleWrap.append(titleEl, subEl);
    brandRow.append(brandBadge, titleWrap);
    modalContent.appendChild(brandRow);

    // Overview
    const overviewSec = el('div', 'modal-section');
    overviewSec.append(el('h4', '', 'Overview'), el('p', '', data.overview));
    modalContent.appendChild(overviewSec);

    // System flow
    const archSec = el('div', 'modal-section');
    archSec.appendChild(el('h4', '', 'System architecture'));
    const archList = el('ol', 'arch-list');
    data.architecture.forEach((step) => {
      const li = el('li', 'arch-item');
      const num = el('span', 'arch-num', step.num);
      const textWrap = el('div');
      textWrap.append(el('strong', '', step.title), el('span', '', step.desc));
      li.append(num, textWrap);
      archList.appendChild(li);
    });
    archSec.appendChild(archList);
    modalContent.appendChild(archSec);

    // Outcomes
    const highSec = el('div', 'modal-section');
    highSec.appendChild(el('h4', '', 'What I built'));
    const ul = el('ul', 'modal-bullets');
    data.highlights.forEach((item) => {
      ul.appendChild(el('li', '', item));
    });
    highSec.appendChild(ul);
    modalContent.appendChild(highSec);

    // Technologies
    const techSec = el('div', 'modal-section');
    techSec.appendChild(el('h4', '', 'Stack & standards'));
    const tagsWrap = el('div', 'mono-tags');
    data.tags.forEach((tag) => {
      tagsWrap.appendChild(el('span', '', tag));
    });
    techSec.appendChild(tagsWrap);
    modalContent.appendChild(techSec);

    // Footer actions (wired properly to closeModal)
    const actionsRow = el('div', 'modal-footer-actions');
    if (data.github) {
      const ghLink = el('a', 'btn btn-primary btn-sm');
      ghLink.href = data.github;
      ghLink.target = '_blank';
      ghLink.rel = 'noopener noreferrer';
      ghLink.append(makeSvgIcon('icon-github'), el('span', '', 'View source on GitHub'), makeSvgIcon('icon-arrow-up-right'));
      actionsRow.appendChild(ghLink);
    }

    const closeFooterBtn = el('button', 'btn btn-secondary btn-sm', 'Close');
    closeFooterBtn.type = 'button';
    closeFooterBtn.addEventListener('click', closeModal);
    actionsRow.appendChild(closeFooterBtn);
    modalContent.appendChild(actionsRow);

    modalContent.scrollTop = 0;
    projectModal.classList.add('open');
    projectModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (modalCloseBtn) {
      modalCloseBtn.focus();
    }
  }

  function closeModal() {
    if (!projectModal || !projectModal.classList.contains('open')) return;
    projectModal.classList.remove('open');
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus();
      lastFocusedTrigger = null;
    }
  }

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const projId = btn.getAttribute('data-project');
      if (projId) openModal(projId, btn);
    });
  });

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
  }

  if (projectModal) {
    projectModal.addEventListener('click', (e) => {
      if (e.target === projectModal) {
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (projectModal && projectModal.classList.contains('open')) {
      closeModal();
    } else if (mobileDrawer && mobileDrawer.classList.contains('open')) {
      setDrawerOpen(false);
      if (menuToggle) menuToggle.focus();
    }
  });

  // ------------------------------------------------------------------------
  // 8. Copy Email Helper
  // ------------------------------------------------------------------------
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = copyEmailBtn.getAttribute('data-email') || 'pato.sallopez14@gmail.com';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const temp = document.createElement('textarea');
          temp.value = email;
          temp.setAttribute('readonly', '');
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        showToast('Email copied to clipboard', 'success');
      } catch {
        showToast(`Copy failed. Email: ${email}`, 'error');
      }
    });
  }

  // ------------------------------------------------------------------------
  // 9. Contact Form (preserves user text so nothing is lost)
  // ------------------------------------------------------------------------
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('nameInput')?.value.trim() || '';
      const email = document.getElementById('emailInput')?.value.trim() || '';
      const subject = document.getElementById('subjectInput')?.value.trim() || '';
      const message = document.getElementById('messageInput')?.value.trim() || '';

      if (!name || !email || !subject || !message) {
        showToast('Please fill out all fields before sending', 'error');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
      }

      const body = `Hi Patricio,\n\n${message}\n\nFrom: ${name} (${email})`;
      const mailtoUrl =
        `mailto:pato.sallopez14@gmail.com?subject=${encodeURIComponent(subject)}` +
        `&body=${encodeURIComponent(body)}`;

      showToast(`Opening mail client for ${name}`, 'success');
      window.location.href = mailtoUrl;
    });
  }

  // ------------------------------------------------------------------------
  // 10. Toast Notification Helper (XSS-safe via textContent)
  // ------------------------------------------------------------------------
  function showToast(message, type = 'success') {
    const toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) return;

    const toast = el('div', `toast toast-${type}`);
    const iconWrap = el('span', 'toast-icon');
    iconWrap.appendChild(makeSvgIcon(type === 'success' ? 'icon-check' : 'icon-alert'));
    const msgSpan = el('span', '', message);

    toast.append(iconWrap, msgSpan);
    toastContainer.appendChild(toast);

    window.requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    window.setTimeout(() => {
      toast.classList.remove('visible');
      window.setTimeout(() => {
        toast.remove();
      }, 220);
    }, 3400);
  }
});
