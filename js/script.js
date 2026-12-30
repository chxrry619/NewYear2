// Fecha objetivo: 1 de enero de 2027 a las 00:00:00 (hora local)
const TARGET_DATE = new Date('2027-01-01T00:00:00').getTime();
const STORAGE_KEY = 'uvas_2027_messages';

let isSimulatedOpen = false;
let currentFilter = 'all';

// Cargar mensajes de localStorage (o ejemplos iniciales si está vacío)
let messages = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
  {
    id: 1,
    author: 'Val',
    type: 'uva',
    text: 'Que este 2027 nos traiga puro éxito en los proyectos y menos estrés con el código.',
    date: '2026-12-30'
  },
  {
    id: 2,
    author: 'Empresario Bicholudo',
    type: 'ema',
    text: '¡Feliz Año Nuevo! Que nunca falten las buenas ventas, el arte bonito y las risas.',
    date: '2026-12-30'
  }
];

// Referencias del DOM
const countdownEl = document.getElementById('countdown');
const statusMessageEl = document.getElementById('status-message');
const toggleSimBtn = document.getElementById('toggle-sim');
const grapesGroup = document.getElementById('grapes-group');
const emaGroup = document.getElementById('ema-group');
const messagesGrid = document.getElementById('messages-grid');
const msgCountEl = document.getElementById('msg-count');
const filterBar = document.getElementById('filter-bar');
const modalOverlay = document.getElementById('modal-overlay');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const wishForm = document.getElementById('wish-form');
const toastEl = document.getElementById('toast');

function saveMessages() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}

function isUnlocked() {
  return isSimulatedOpen || Date.now() >= TARGET_DATE;
}

// Actualizar contador cada segundo
function updateCountdown() {
  const now = Date.now();
  const diff = TARGET_DATE - now;

  if (isSimulatedOpen) {
    countdownEl.textContent = 'Vista previa: ¡Ya es 2027!';
    statusMessageEl.innerHTML = '¡Feliz Año Nuevo 2027!<br><em>Ya puedes leer todos los deseos.</em>';
    return;
  }

  if (diff <= 0) {
    countdownEl.textContent = '¡Feliz Año Nuevo 2027!';
    statusMessageEl.innerHTML = '¡Feliz Año Nuevo 2027!<br><em>Ya puedes leer todos los deseos.</em>';
    renderAll();
    return;
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  countdownEl.textContent =
    days > 0
      ? `Faltan ${days}d ${hours}h ${minutes}m`
      : `Faltan ${hours}h ${minutes}m ${seconds}s`;

  statusMessageEl.innerHTML =
    messages.length === 0
      ? 'Todavía no hay deseos.<br><em>Se revelan el 1 de enero.</em>'
      : `Hay ${messages.length} deseo${messages.length === 1 ? '' : 's'} sellado${messages.length === 1 ? '' : 's'}.<br><em>Se abren el 1 de enero.</em>`;
}

// Posiciones de las 12 uvas en forma de racimo
const grapeCoords = [
  [136, 134], [154, 134], [172, 134], [190, 134],
  [145, 150], [163, 150], [181, 150],
  [154, 166], [172, 166],
  [154, 182], [172, 182],
  [163, 198]
];

// Dibujar SVG del racimo y tablillas Ema
function renderCenterpiece() {
  grapesGroup.innerHTML = '';
  emaGroup.innerHTML = '';

  const uvaMessages = messages.filter(m => m.type === 'uva');
  const emaMessages = messages.filter(m => m.type === 'ema');

  // 12 uvas
  grapeCoords.forEach(([cx, cy], index) => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '9.5');
    circle.classList.add('grape-node');

    if (index < uvaMessages.length) {
      circle.setAttribute('fill', isUnlocked() ? '#c9a962' : '#5b4b6e');
      circle.setAttribute('stroke', '#faf9f6');
      circle.setAttribute('stroke-width', '1.5');
      circle.classList.add('filled');
    } else {
      circle.setAttribute('fill', '#e0ddd4');
      circle.setAttribute('stroke', '#c9c4b8');
      circle.setAttribute('stroke-width', '1');
    }
    grapesGroup.appendChild(circle);
  });

  // Hasta 4 tablillas Ema colgando a los lados del arco
  const emaPositions = [
    [102, 118],
    [118, 126],
    [214, 118],
    [198, 126]
  ];

  emaPositions.forEach(([x, y], idx) => {
    if (idx >= emaMessages.length) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

    // Hilo
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x);
    line.setAttribute('y1', 96);
    line.setAttribute('x2', x);
    line.setAttribute('y2', y);
    line.setAttribute('stroke', '#a8514a');
    line.setAttribute('stroke-width', '1.2');

    // Tablilla pentagonal
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', `${x},${y} ${x + 10},${y + 6} ${x + 10},${y + 20} ${x - 10},${y + 20} ${x - 10},${y + 6}`);
    poly.setAttribute('fill', isUnlocked() ? '#f7e5b7' : '#d8c3a5');
    poly.setAttribute('stroke', '#8c7355');
    poly.setAttribute('stroke-width', '1');

    g.appendChild(line);
    g.appendChild(poly);
    emaGroup.appendChild(g);
  });
}

// Renderizar tarjetas de mensajes
function renderMessages() {
  msgCountEl.textContent = messages.length;
  messagesGrid.innerHTML = '';

  const unlocked = isUnlocked();
  filterBar.classList.toggle('hidden', !unlocked);

  const filtered = currentFilter === 'all'
    ? messages
    : messages.filter(m => m.type === currentFilter);

  if (filtered.length === 0) {
    messagesGrid.innerHTML = `<div class="empty-state">Aún no hay mensajes en esta categoría. ¡Sé el primero en dejar uno!</div>`;
    return;
  }

  filtered.forEach(msg => {
    const card = document.createElement('article');
    card.className = unlocked ? 'message-card' : 'message-card locked';

    if (unlocked) {
      const icon = msg.type === 'ema' ? '⛩️ Tablilla Ema' : '🍇 Uva de deseo';
      card.innerHTML = `
        <div>
          <div class="card-tag">${icon}</div>
          <p class="card-body">${escapeHtml(msg.text)}</p>
        </div>
        <div class="card-author">— ${escapeHtml(msg.author)}</div>
      `;
    } else {
      card.innerHTML = `
        <div style="font-size:1.5rem; margin-bottom:6px;">${msg.type === 'ema' ? '⛩️' : '🍇'}</div>
        <div style="font-family:var(--font-serif); font-style:italic;">Sellado de <strong>${escapeHtml(msg.author)}</strong></div>
        <small style="font-size:0.75rem; margin-top:4px;">Se abre el 1 de enero</small>
      `;
    }

    messagesGrid.appendChild(card);
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&',
    '<': '<',
    '>': '>',
    '"': '"',
    "'": '''
  })[m]);
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.remove('hidden');
  setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function renderAll() {
  updateCountdown();
  renderCenterpiece();
  renderMessages();
}

// Eventos
openModalBtn.addEventListener('click', () => modalOverlay.classList.remove('hidden'));
closeModalBtn.addEventListener('click', () => modalOverlay.classList.add('hidden'));
modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
});

toggleSimBtn.addEventListener('click', () => {
  isSimulatedOpen = !isSimulatedOpen;
  toggleSimBtn.classList.toggle('active', isSimulatedOpen);
  toggleSimBtn.textContent = isSimulatedOpen ? 'Volver al modo sellado' : 'Simular 1 de enero';
  renderAll();
});

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderMessages();
  });
});

wishForm.addEventListener('submit', e => {
  e.preventDefault();
  const author = document.getElementById('sender-name').value.trim();
  const text = document.getElementById('wish-text').value.trim();
  const type = document.querySelector('input[name="wish-type"]:checked').value;

  if (!author || !text) return;

  messages.unshift({
    id: Date.now(),
    author,
    type,
    text,
    date: new Date().toISOString().split('T')[0]
  });

  saveMessages();
  wishForm.reset();
  modalOverlay.classList.add('hidden');
  showToast('Tu deseo quedó sellado para el 2027 ✨');
  renderAll();
});

// Animación sutil de partículas doradas cayendo
const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function initParticles() {
  particles = Array.from({ length: 40 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2 + 0.8,
    speed: Math.random() * 0.45 + 0.15,
    alpha: Math.random() * 0.45 + 0.15
  }));
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    p.y += p.speed;
    if (p.y > canvas.height) {
      p.y = -5;
      p.x = Math.random() * canvas.width;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(201, 169, 98, ${p.alpha})`;
    ctx.fill();
  });
  requestAnimationFrame(animateParticles);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
initParticles();
animateParticles();

// Iniciar
renderAll();
setInterval(updateCountdown, 1000);