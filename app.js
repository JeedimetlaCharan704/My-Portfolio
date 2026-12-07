/* ============================================================
   CHARAN J — INTERACTIVE MOTION & COMPONENT ENGINE
   ============================================================ */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ─── 1. Custom Floating Cursor ───────────────────────────── */
(function initCustomCursor() {
  const ring = document.getElementById('cursor-ring');
  const dot = document.getElementById('cursor-dot');
  if (!ring || !dot || !isFinePointer || prefersReducedMotion) {
    document.body.classList.remove('has-custom-cursor');
    return;
  }

  let mx = -100, my = -100;
  let rx = -100, ry = -100;
  let visible = false;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    dot.style.left = `${mx}px`;
    dot.style.top = `${my}px`;
    if (!visible) {
      visible = true;
      ring.style.opacity = '1';
      dot.style.opacity = '1';
    }
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    visible = false;
    ring.style.opacity = '0';
    dot.style.opacity = '0';
  });

  const hoverTargets = 'a, button, .skill-pill, .project-card, .contact-card, .mini-build-chip, #hero-network-canvas';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverTargets)) ring.classList.add('is-hover');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverTargets)) ring.classList.remove('is-hover');
  });

  function loop() {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.left = `${rx}px`;
    ring.style.top = `${ry}px`;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

/* ─── 2. Navbar Scroll, Progress Bar & Dropdown ───────────── */
const navbar = document.getElementById('navbar');
const scrollProgress = document.getElementById('scroll-progress');

function handleScroll() {
  const scrollY = window.scrollY;
  navbar?.classList.toggle('is-scrolled', scrollY > 20);
  if (scrollProgress) {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollY / docHeight) * 100) : 0;
    scrollProgress.style.width = `${pct}%`;
  }
}
window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();

const navDropdown = document.getElementById('nav-dropdown');
const navMoreBtn = document.getElementById('nav-more-btn');

navMoreBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = navDropdown.classList.toggle('open');
  navMoreBtn.setAttribute('aria-expanded', String(isOpen));
});

document.addEventListener('click', (e) => {
  if (navDropdown && !navDropdown.contains(e.target)) {
    navDropdown.classList.remove('open');
    navMoreBtn?.setAttribute('aria-expanded', 'false');
  }
});

/* Active nav underline via IntersectionObserver */
const sections = document.querySelectorAll('section[id]');
const navAnchors = document.querySelectorAll('.nav-links > li > a[data-section]');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navAnchors.forEach((a) => {
        a.classList.toggle('active', a.dataset.section === id);
      });
    }
  });
}, { rootMargin: '-36% 0px -54% 0px' });

sections.forEach((s) => sectionObserver.observe(s));

/* ─── 3. Mobile Drawer Menu ───────────────────────────────── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');

hamburger?.addEventListener('click', () => {
  const isOpen = hamburger.classList.toggle('open');
  mobileMenu.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', String(isOpen));
  mobileMenu.setAttribute('aria-hidden', String(!isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
});

function closeMenu() {
  hamburger?.classList.remove('open');
  mobileMenu?.classList.remove('open');
  hamburger?.setAttribute('aria-expanded', 'false');
  mobileMenu?.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}
window.closeMenu = closeMenu;

/* ─── 4. Hero Entrance Stagger ────────────────────────────── */
(function animateHero() {
  if (prefersReducedMotion) return;
  const items = document.querySelectorAll('.hero-enter');
  items.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(18px)';
    el.style.transition = `opacity .55s cubic-bezier(.22,1,.36,1) ${i * 0.08 + 0.05}s, transform .55s cubic-bezier(.22,1,.36,1) ${i * 0.08 + 0.05}s`;
    void el.offsetHeight;
    requestAnimationFrame(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    });
  });
})();

/* ─── 5. Scroll Reveal Observer ───────────────────────────── */
const revealTargets = document.querySelectorAll('.reveal');
if (prefersReducedMotion) {
  revealTargets.forEach((el) => el.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const siblings = Array.from(entry.target.parentElement?.querySelectorAll('.reveal:not(.visible)') || []);
        const idx = Math.max(0, siblings.indexOf(entry.target));
        entry.target.style.transitionDelay = `${Math.min(idx, 5) * 0.06}s`;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  revealTargets.forEach((el) => revealObserver.observe(el));
}

/* ─── 6. Interactive 3D Polyhedral Network Canvas & Ball Physics ── */
(function initHeroCanvas() {
  const hero = document.getElementById('hero');
  const stage = document.getElementById('network-stage');
  const wrap = document.getElementById('network-canvas-wrap');
  const dropzone = document.getElementById('network-dropzone');
  const hintEl = document.getElementById('network-hint');
  const canvas = document.getElementById('hero-network-canvas');
  const ballCanvas = document.getElementById('hero-ball-canvas');
  if (!canvas || !hero || !stage || !wrap || !ballCanvas) return;

  const ctx = canvas.getContext('2d');
  const ballCtx = ballCanvas.getContext('2d');
  if (!ctx || !ballCtx) return;

  let width = 0, height = 0;
  let heroW = 0, heroH = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Docked steering & spin state
  let pointerX = 0, pointerY = 0;
  let lastMoveX = null, lastMoveY = null;
  let isHovering = false;
  let velY = 0, velX = 0;
  let clickBoostY = 0, clickBoostX = 0;
  let clickPulse = 0;
  let offsetX = 0, offsetY = 0;

  // Detach & bouncing ball state (first page #hero)
  let isDetached = false;
  let dragState = 'none';
  let pressStartX = 0, pressStartY = 0, movedDist = 0;
  let dragLastX = null, dragLastY = null;
  let ballX = 0, ballY = 0, ballVX = 0, ballVY = 0;
  let throwVX = 0, throwVY = 0;
  let ballPulse = 0;
  const ballRadius = 60;

  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
    [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
    [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
  ].map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
  });

  const edges = [];
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const dist = Math.hypot(
        rawVerts[i].x - rawVerts[j].x,
        rawVerts[i].y - rawVerts[j].y,
        rawVerts[i].z - rawVerts[j].z
      );
      if (dist < 1.15) edges.push([i, j]);
    }
  }

  const labels = ['SOLIDITY', 'ERC-4626', 'LANGGRAPH', 'BASE L2', 'FASTAPI', 'FOUNDRY'];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    const rect = canvas.getBoundingClientRect();
    width = rect.width || 420;
    height = rect.height || 265;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const hRect = hero.getBoundingClientRect();
    heroW = hRect.width || window.innerWidth;
    heroH = hRect.height || window.innerHeight;
    ballCanvas.width = heroW * dpr;
    ballCanvas.height = heroH * dpr;
    ballCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function isPointInsideWrap(clientX, clientY, margin = 0) {
    const r = wrap.getBoundingClientRect();
    return (
      clientX >= r.left - margin &&
      clientX <= r.right + margin &&
      clientY >= r.top - margin &&
      clientY <= r.bottom + margin
    );
  }

  function detachBall(clientX, clientY) {
    isDetached = true;
    dragState = 'ball-drag';
    stage.classList.add('is-detached');
    if (hintEl) hintEl.textContent = 'HEY! BRING IT BACK';

    const hRect = hero.getBoundingClientRect();
    ballX = Math.max(ballRadius + 10, Math.min(heroW - ballRadius - 10, clientX - hRect.left));
    ballY = Math.max(76 + ballRadius, Math.min(heroH - ballRadius - 10, clientY - hRect.top));
    ballVX = 0;
    ballVY = 0;
    throwVX = 0;
    throwVY = 0;
    dragLastX = clientX;
    dragLastY = clientY;
    ballPulse = 1;
  }

  function dockBall() {
    isDetached = false;
    dragState = 'none';
    stage.classList.remove('is-detached');
    dropzone?.classList.remove('is-drop-ready');
    if (hintEl) hintEl.textContent = "DON'T DRAG ME OUTSIDE";
    clickBoostY = 0.28;
    clickBoostX = 0.08;
    clickPulse = 1;
    hero.style.cursor = '';
  }

  dropzone?.addEventListener('click', () => {
    if (isDetached) dockBall();
  });

  canvas.addEventListener('mousemove', (e) => {
    if (isDetached || dragState !== 'none') return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 1.4;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 1.4;
    isHovering = true;

    if (lastMoveX !== null && lastMoveY !== null) {
      const dx = e.clientX - lastMoveX;
      const dy = e.clientY - lastMoveY;
      velY += dx * 0.0045;
      velX += dy * 0.0034;
    }
    lastMoveX = e.clientX;
    lastMoveY = e.clientY;
  });

  canvas.addEventListener('mouseleave', () => {
    pointerX = 0;
    pointerY = 0;
    isHovering = false;
    lastMoveX = null;
    lastMoveY = null;
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (isDetached) return;
    e.preventDefault();
    dragState = 'dock-press';
    pressStartX = e.clientX;
    pressStartY = e.clientY;
    movedDist = 0;
    dragLastX = e.clientX;
    dragLastY = e.clientY;
  });

  window.addEventListener('pointerdown', (e) => {
    if (!isDetached || dragState !== 'none') return;
    const hRect = hero.getBoundingClientRect();
    if (e.clientY < hRect.top || e.clientY > hRect.bottom) return;
    const lx = e.clientX - hRect.left;
    const ly = e.clientY - hRect.top;
    if (Math.hypot(lx - ballX, ly - ballY) <= ballRadius + 24) {
      e.preventDefault();
      dragState = 'ball-drag';
      ballVX = 0;
      ballVY = 0;
      throwVX = 0;
      throwVY = 0;
      dragLastX = e.clientX;
      dragLastY = e.clientY;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (dragState === 'dock-press') {
      movedDist = Math.max(movedDist, Math.hypot(e.clientX - pressStartX, e.clientY - pressStartY));
      if (dragLastX !== null && dragLastY !== null) {
        velY += (e.clientX - dragLastX) * 0.006;
        velX += (e.clientY - dragLastY) * 0.0045;
      }
      dragLastX = e.clientX;
      dragLastY = e.clientY;

      if (!isPointInsideWrap(e.clientX, e.clientY, 6)) {
        detachBall(e.clientX, e.clientY);
      }
    } else if (dragState === 'ball-drag') {
      const hRect = hero.getBoundingClientRect();
      ballX = Math.max(ballRadius + 8, Math.min(heroW - ballRadius - 8, e.clientX - hRect.left));
      ballY = Math.max(74 + ballRadius, Math.min(heroH - ballRadius - 8, e.clientY - hRect.top));

      if (dragLastX !== null && dragLastY !== null) {
        const dx = e.clientX - dragLastX;
        const dy = e.clientY - dragLastY;
        throwVX = throwVX * 0.55 + dx * 0.65;
        throwVY = throwVY * 0.55 + dy * 0.65;
        velY += dx * 0.007;
        velX += dy * 0.005;
      }
      dragLastX = e.clientX;
      dragLastY = e.clientY;

      dropzone?.classList.toggle('is-drop-ready', isPointInsideWrap(e.clientX, e.clientY, 10));
    } else if (isDetached) {
      const hRect = hero.getBoundingClientRect();
      const lx = e.clientX - hRect.left;
      const ly = e.clientY - hRect.top;
      const nearBall = Math.hypot(lx - ballX, ly - ballY) <= ballRadius + 20;
      hero.style.cursor = nearBall ? 'grab' : '';
    }
  });

  function handlePointerRelease(e) {
    if (dragState === 'dock-press') {
      if (movedDist < 8) {
        const rect = canvas.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / rect.width - 0.5;
        const dir = relX >= 0 ? 1 : -1;
        clickBoostY = Math.max(-0.48, Math.min(0.48, clickBoostY + dir * 0.24));
        clickBoostX = Math.max(-0.18, Math.min(0.18, clickBoostX + 0.08));
        clickPulse = 1;
      }
      dragState = 'none';
    } else if (dragState === 'ball-drag') {
      if (isPointInsideWrap(e.clientX, e.clientY, 10)) {
        dockBall();
      } else {
        ballVX = Math.max(-22, Math.min(22, throwVX));
        ballVY = Math.max(-22, Math.min(22, throwVY));
        if (Math.hypot(ballVX, ballVY) < 3.5) {
          ballVX = (Math.random() > 0.5 ? 1 : -1) * 6;
          ballVY = -8;
        }
        dragState = 'none';
        dropzone?.classList.remove('is-drop-ready');
      }
    }
  }
  window.addEventListener('pointerup', handlePointerRelease);
  window.addEventListener('pointercancel', handlePointerRelease);

  let angleY = 0.4;
  let angleX = 0.25;

  function drawPolyhedron(targetCtx, cx, cy, radius, angY, angX, pulse, showLabels) {
    const cosY = Math.cos(angY), sinY = Math.sin(angY);
    const cosX = Math.cos(angX), sinX = Math.sin(angX);

    const projected = rawVerts.map((v, idx) => {
      const x1 = v.x * cosY - v.z * sinY;
      const z1 = v.z * cosY + v.x * sinY;
      const y2 = v.y * cosX - z1 * sinX;
      const z2 = z1 * cosX + v.y * sinX;
      const perspective = 2.6 / (2.6 - z2 * 0.7);
      return {
        x: cx + x1 * radius * perspective,
        y: cy + y2 * radius * perspective,
        z: z2,
        idx
      };
    });

    projected.forEach((p) => {
      const alpha = 0.12 + (p.z + 1) * 0.1;
      targetCtx.beginPath();
      targetCtx.moveTo(cx, cy);
      targetCtx.lineTo(p.x, p.y);
      targetCtx.strokeStyle = `rgba(123, 150, 255, ${alpha.toFixed(3)})`;
      targetCtx.lineWidth = 1;
      targetCtx.stroke();
    });

    edges.forEach(([i, j]) => {
      const a = projected[i];
      const b = projected[j];
      const depth = (a.z + b.z) * 0.5;
      const alpha = 0.18 + (depth + 1) * 0.26;
      targetCtx.beginPath();
      targetCtx.moveTo(a.x, a.y);
      targetCtx.lineTo(b.x, b.y);
      targetCtx.strokeStyle = `rgba(79, 110, 247, ${alpha.toFixed(3)})`;
      targetCtx.lineWidth = 1.4;
      targetCtx.stroke();
    });

    const coreGrad = targetCtx.createRadialGradient(cx, cy, 2, cx, cy, 22);
    coreGrad.addColorStop(0, 'rgba(79, 110, 247, 0.95)');
    coreGrad.addColorStop(1, 'rgba(79, 110, 247, 0.08)');
    targetCtx.beginPath();
    targetCtx.arc(cx, cy, 22, 0, Math.PI * 2);
    targetCtx.fillStyle = coreGrad;
    targetCtx.fill();

    targetCtx.beginPath();
    targetCtx.arc(cx, cy, 7, 0, Math.PI * 2);
    targetCtx.fillStyle = '#4f6ef7';
    targetCtx.fill();

    if (pulse > 0.02) {
      const pulseR = 16 + (1 - pulse) * radius * 0.95;
      targetCtx.beginPath();
      targetCtx.arc(cx, cy, pulseR, 0, Math.PI * 2);
      targetCtx.strokeStyle = `rgba(79, 110, 247, ${(pulse * 0.55).toFixed(3)})`;
      targetCtx.lineWidth = 2;
      targetCtx.stroke();
    }

    projected.slice().sort((a, b) => a.z - b.z).forEach((p) => {
      const r = 3.5 + (p.z + 1) * 2.2;
      targetCtx.beginPath();
      targetCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
      targetCtx.fillStyle = p.z > 0 ? '#4f6ef7' : '#94a3b8';
      targetCtx.fill();
      targetCtx.lineWidth = 1.5;
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.stroke();

      if (showLabels && p.idx < labels.length && p.z > -0.25) {
        targetCtx.font = '600 10px "JetBrains Mono", monospace';
        targetCtx.fillStyle = `rgba(15, 19, 41, ${(0.45 + (p.z + 1) * 0.27).toFixed(2)})`;
        targetCtx.fillText(labels[p.idx], p.x + 9, p.y + 3);
      }
    });
  }

  function stepBallPhysics() {
    if (dragState === 'ball-drag') return;
    const minX = ballRadius + 10;
    const maxX = Math.max(minX + 1, heroW - ballRadius - 10);
    const minY = 74 + ballRadius;
    const maxY = Math.max(minY + 1, heroH - ballRadius - 10);

    ballVY += 0.44;
    ballVX *= 0.996;
    ballVY *= 0.996;
    ballX += ballVX;
    ballY += ballVY;

    if (ballX <= minX) {
      ballX = minX;
      ballVX = Math.abs(ballVX) * 0.86;
      velY += 0.08;
      ballPulse = 0.75;
    } else if (ballX >= maxX) {
      ballX = maxX;
      ballVX = -Math.abs(ballVX) * 0.86;
      velY -= 0.08;
      ballPulse = 0.75;
    }

    if (ballY <= minY) {
      ballY = minY;
      ballVY = Math.abs(ballVY) * 0.84;
      ballPulse = 0.75;
    } else if (ballY >= maxY) {
      ballY = maxY;
      ballVY = -Math.abs(ballVY) * 0.84;
      if (Math.abs(ballVY) < 4.5) ballVY = -10.5;
      if (Math.abs(ballVX) < 1.8) ballVX += (ballVX >= 0 ? 1 : -1) * 2.8;
      ballPulse = 0.8;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ballCtx.clearRect(0, 0, heroW, heroH);

    if (!prefersReducedMotion) {
      const hoverSteerY = (!isDetached && isHovering) ? pointerX * 0.028 : 0;
      const hoverSteerX = (!isDetached && isHovering) ? pointerY * 0.018 : 0;
      const bounceSpin = isDetached ? ballVX * 0.016 : 0;

      angleY += 0.0055 + hoverSteerY + velY + clickBoostY + bounceSpin;
      angleX += 0.0016 + hoverSteerX + velX + clickBoostX;

      velY *= 0.91;
      velX *= 0.91;
      clickBoostY *= 0.955;
      clickBoostX *= 0.94;
      clickPulse *= 0.91;
      ballPulse *= 0.91;

      const targetOffX = (!isDetached && isHovering) ? pointerX * 14 : 0;
      const targetOffY = (!isDetached && isHovering) ? pointerY * 10 : 0;
      offsetX += (targetOffX - offsetX) * 0.1;
      offsetY += (targetOffY - offsetY) * 0.1;
    }

    if (!isDetached) {
      const cx = width / 2 + offsetX;
      const cy = height / 2 + offsetY;
      const radius = Math.min(width, height) * 0.34;
      drawPolyhedron(ctx, cx, cy, radius, angleY, angleX, clickPulse, true);
    } else {
      stepBallPhysics();
      const shellGrad = ballCtx.createRadialGradient(
        ballX - ballRadius * 0.28, ballY - ballRadius * 0.28, 6,
        ballX, ballY, ballRadius + 10
      );
      shellGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      shellGrad.addColorStop(0.6, 'rgba(238, 242, 255, 0.72)');
      shellGrad.addColorStop(1, 'rgba(79, 110, 247, 0.24)');

      ballCtx.beginPath();
      ballCtx.arc(ballX, ballY, ballRadius + 8, 0, Math.PI * 2);
      ballCtx.fillStyle = shellGrad;
      ballCtx.fill();
      ballCtx.lineWidth = 1.5;
      ballCtx.strokeStyle = 'rgba(79, 110, 247, 0.38)';
      ballCtx.stroke();

      drawPolyhedron(ballCtx, ballX, ballY, ballRadius, angleY, angleX, ballPulse, false);
    }

    if (!prefersReducedMotion) requestAnimationFrame(draw);
  }
  draw();
})();

/* ─── 7. Interactive Skill Inspector ──────────────────────── */
(function initSkillInspector() {
  const pills = document.querySelectorAll('.skill-pill');
  const titleEl = document.getElementById('inspector-title');
  const catEl = document.getElementById('inspector-category');
  const noteEl = document.getElementById('inspector-note');
  if (!pills.length || !titleEl || !catEl || !noteEl) return;

  function selectSkill(pill) {
    pills.forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    titleEl.textContent = pill.textContent.trim();
    catEl.textContent = pill.dataset.cat || 'Stack';
    noteEl.textContent = pill.dataset.note || '';
  }

  pills.forEach((pill) => {
    pill.addEventListener('mouseenter', () => selectSkill(pill));
    pill.addEventListener('focus', () => selectSkill(pill));
    pill.addEventListener('click', () => selectSkill(pill));
  });
})();

/* ─── 8. Project Filters & Subtle 3D Hover Tilt ───────────── */
(function initProjects() {
  const filterBtns = document.querySelectorAll('.filter-pill');
  const cards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const filter = btn.dataset.filter;
      cards.forEach((card) => {
        const cats = (card.dataset.category || '').split(/\s+/);
        const show = filter === 'all' || cats.includes(filter);
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  if (!prefersReducedMotion && isFinePointer) {
    cards.forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        card.style.transform = `translateY(-4px) rotateX(${-dy * 1.8}deg) rotateY(${dx * 1.8}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }
})();

/* ─── 9. Interactive Fanned Role Card Deck ────────────────── */
(function initExperienceDeck() {
  const cards = Array.from(document.querySelectorAll('#card-deck .deck-card'));
  const dots = Array.from(document.querySelectorAll('#deck-dots .deck-dot'));
  const prevBtn = document.getElementById('deck-prev');
  const nextBtn = document.getElementById('deck-next');
  if (!cards.length) return;

  let active = 0;

  function renderDeck() {
    const total = cards.length;
    cards.forEach((card, i) => {
      const offset = (i - active + total) % total;
      card.classList.remove('is-active', 'is-next-1', 'is-next-2', 'is-hidden-back');
      if (offset === 0) card.classList.add('is-active');
      else if (offset === 1) card.classList.add('is-next-1');
      else if (offset === 2) card.classList.add('is-next-2');
      else card.classList.add('is-hidden-back');
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === active);
      dot.setAttribute('aria-selected', String(i === active));
    });
  }

  prevBtn?.addEventListener('click', () => {
    active = (active - 1 + cards.length) % cards.length;
    renderDeck();
  });
  nextBtn?.addEventListener('click', () => {
    active = (active + 1) % cards.length;
    renderDeck();
  });
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      active = Number(dot.dataset.target || 0);
      renderDeck();
    });
  });

  renderDeck();
})();

/* ─── 10. Contact Form Handler ────────────────────────────── */
(function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form || !status) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cf-name')?.value.trim() || '';
    const email = document.getElementById('cf-email')?.value.trim() || '';
    const msg = document.getElementById('cf-message')?.value.trim() || '';

    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${msg}`);
    window.location.href = `mailto:jeedimetlacharan213@gmail.com?subject=${subject}&body=${body}`;

    status.textContent = 'Opening your email client with the pre-filled message!';
    form.reset();
  });
})();

/* ─── 11. Smooth Anchor Fallback ──────────────────────────── */
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', function (e) {
    const targetId = this.getAttribute('href');
    if (!targetId || targetId === '#') return;
    const target = document.querySelector(targetId);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      if (mobileMenu?.classList.contains('open')) closeMenu();
      navDropdown?.classList.remove('open');
    }
  });
});

/* ─── 12. Mobile Skills Accordion (<= 768px only) ────────── */
(function initMobileSkillsAccordion() {
  const groups = Array.from(document.querySelectorAll('#skills .skill-group'));
  if (!groups.length) return;
  const mq = window.matchMedia('(max-width: 768px)');

  groups.forEach((group) => {
    const title = group.querySelector('.skill-group-title');
    if (!title) return;

    const toggle = () => {
      if (!mq.matches) return;
      const willOpen = !group.classList.contains('is-open');
      groups.forEach((g) => {
        g.classList.remove('is-open');
        const t = g.querySelector('.skill-group-title');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        group.classList.add('is-open');
        title.setAttribute('aria-expanded', 'true');
      }
    };

    title.addEventListener('click', toggle);
    title.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && mq.matches) {
        e.preventDefault();
        toggle();
      }
    });
  });
})();

/* ─── 13. Mobile Certifications Card Deck (<= 768px) ─────── */
(function initMobileCertDeck() {
  const cards = Array.from(document.querySelectorAll('#certs-list .cert-card'));
  const dots = Array.from(document.querySelectorAll('#cert-dots .deck-dot'));
  const prevBtn = document.getElementById('cert-prev');
  const nextBtn = document.getElementById('cert-next');
  if (!cards.length) return;

  let active = 0;

  function renderCertDeck() {
    const total = cards.length;
    cards.forEach((card, i) => {
      const offset = (i - active + total) % total;
      card.classList.remove('is-active', 'is-next-1', 'is-next-2', 'is-hidden-back');
      if (offset === 0) card.classList.add('is-active');
      else if (offset === 1) card.classList.add('is-next-1');
      else if (offset === 2) card.classList.add('is-next-2');
      else card.classList.add('is-hidden-back');
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === active);
      dot.setAttribute('aria-selected', String(i === active));
    });
  }

  prevBtn?.addEventListener('click', () => {
    active = (active - 1 + cards.length) % cards.length;
    renderCertDeck();
  });
  nextBtn?.addEventListener('click', () => {
    active = (active + 1) % cards.length;
    renderCertDeck();
  });
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      active = Number(dot.dataset.target || 0);
      renderCertDeck();
    });
  });

  renderCertDeck();
})();
