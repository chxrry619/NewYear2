// Fecha objetivo: 1 de enero de 2027 a las 00:00:00 (hora local)
const TARGET_DATE = new Date('2027-01-01T00:00:00').getTime();
const BASE_URL = 'https://newyear2-six.vercel.app/';

// Clave donde cada navegador guarda su propio token de mural
const MY_TOKEN_KEY = 'uvas_2027_my_token';

// Generador de token único corto (ej. "k9x2m7p4a1")
function generateToken() {
  if (window.crypto && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  }
  return Math.random().toString(36).slice(2, 7) + Date.now().toString(36).slice(-5);
}

// Obtener o crear el token propio de este navegador
let myToken = localStorage.getItem(MY_TOKEN_KEY);
if (!myToken) {
  myToken = generateToken();
  localStorage.setItem(MY_TOKEN_KEY, myToken);
}

// Leer el token del mural desde la URL (?t=token)
const urlParams = new URLSearchParams(window.location.search);
let currentToken = urlParams.get('t');

// Si entró sin ?t=, le asignamos su propio token y actualizamos la URL
if (!currentToken) {
  currentToken = myToken;
  const newUrl = `${window.location.pathname}?t=${encodeURIComponent(currentToken)}`;
  window.history.replaceState({}, '', newUrl);
}

const isMyMural = currentToken === myToken;
const STORAGE_KEY = `uvas_2027_messages_${currentToken}`;
const SHARE_URL = `${BASE_URL}?t=${encodeURIComponent(currentToken)}`;

let isSimulatedOpen = false;
let currentFilter = 'all';

// Cargar mensajes correspondientes a este token
let messages = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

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

// Referencias de botones y confirmaciones
const actionLabelEl = document.getElementById('action-label');
const shareLinkBtn = document.getElementById('share-link-btn');
const createOwnBtn = document.getElementById('create-own-btn');
const sentModalOverlay = document.getElementById('sent-modal-overlay');
const closeSentBtn = document.getElementById('close-sent-btn');
const sentOwnerNameEl = document.getElementById('sent-owner-name');
const linkDisplayEl = document.getElementById('current-link-display');

// Función segura para escapar HTML
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Actualizar interfaz según si estás en TU mural o en el de un amigo
const mainTitleEl = document.querySelector('.main-title');
if (mainTitleEl) {
  mainTitleEl.innerHTML = isMyMural
    ? `<em>Tu mural de<br>Año Nuevo</em>`
    : `<em>El mural de<br>Año Nuevo</em>`;
}
document.title = isMyMural ? 'Tu mural · Uvas 2027' : 'El mural · Uvas 2027';

if (linkDisplayEl) {
  linkDisplayEl.textContent = SHARE_URL;
}
if (sentOwnerNameEl) {
  sentOwnerNameEl.textContent = 'este mural';
}

// REGLA PRINCIPAL: En tu propio mural NO puedes escribirte automensajes
if (isMyMural) {
  if (openModalBtn) openModalBtn.classList.add('hidden');
  if (createOwnBtn) createOwnBtn.classList.add('hidden');
  if (shareLinkBtn) shareLinkBtn.classList.remove('hidden');
  if (actionLabelEl) {
    actionLabelEl.textContent = 'Comparte tu link para recibir mensajes de Año Nuevo:';
  }
} else {
  if (openModalBtn) openModalBtn.classList.remove('hidden');
  if (createOwnBtn) createOwnBtn.classList.remove('hidden');
  if (shareLinkBtn) shareLinkBtn.classList.add('hidden');
  if (actionLabelEl) {
    actionLabelEl.textContent = 'Déjale un deseo de Año Nuevo aquí:';
  }
}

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

  const emaPositions = [
    [102, 118],
    [118, 126],
    [214, 118],
    [198, 126]
  ];

  emaPositions.forEach(([x, y], idx) => {
    if (idx >= emaMessages.length) return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x);
    line.setAttribute('y1', 96);
    line.setAttribute('x2', x);
    line.setAttribute('y2', y);
    line.setAttribute('stroke', '#a8514a');
    line.setAttribute('stroke-width', '1.2');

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
    messagesGrid.innerHTML = isMyMural
      ? `<div class="empty-state">Aún no tienes mensajes. ¡Comparte tu link para que tus amigos te dejen sus deseos!</div>`
      : `<div class="empty-state">Aún no hay mensajes aquí. ¡Sé el primero en dejar un deseo!</div>`;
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

// Eventos del modal de escribir deseo (bloqueado si es tu propio mural)
if (openModalBtn) {
  openModalBtn.addEventListener('click', () => {
    if (isMyMural) {
      showToast('No puedes escribirte mensajes en tu propio mural');
      return;
    }
    modalOverlay.classList.remove('hidden');
  });
}

if (closeModalBtn) {
  closeModalBtn.addEventListener('click', () => modalOverlay.classList.add('hidden'));
}
if (modalOverlay) {
  modalOverlay.addEventListener('click', e => {
    if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
  });
}

// Botón "¿Quieres tu propio mural? Crea tu link aquí"
if (createOwnBtn) {
  createOwnBtn.addEventListener('click', () => {
    window.location.href = `${window.location.pathname}?t=${encodeURIComponent(myToken)}`;
  });
}

// Botón "Compartir mi link"
if (shareLinkBtn) {
  shareLinkBtn.addEventListener('click', async () => {
    const shareData = {
      title: 'Mi mural de Año Nuevo 2027',
      text: 'Déjame un deseo de Año Nuevo 2027 en mi mural. Se abre el 1 de enero a las 12:00 am ✨',
      url: SHARE_URL
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // Si el usuario cancela, no mostramos error
      }
    }

    try {
      await navigator.clipboard.writeText(SHARE_URL);
      showToast('¡Link copiado al portapapeles! 🔗');
    } catch (err) {
      prompt('Copia tu link para compartir:', SHARE_URL);
    }
  });
}

// Cerrar ventana de "Mensaje enviado"
if (closeSentBtn && sentModalOverlay) {
  closeSentBtn.addEventListener('click', () => sentModalOverlay.classList.add('hidden'));
  sentModalOverlay.addEventListener('click', e => {
    if (e.target === sentModalOverlay) sentModalOverlay.classList.add('hidden');
  });
}

// Simular 1 de enero
toggleSimBtn.addEventListener('click', () => {
  isSimulatedOpen = !isSimulatedOpen;
  toggleSimBtn.classList.toggle('active', isSimulatedOpen);
  toggleSimBtn.textContent = isSimulatedOpen ? 'Volver al modo sellado' : 'Simular 1 de enero';
  renderAll();
});

// Filtros
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderMessages();
  });
});

// Enviar mensaje (con doble validación para impedir automensajes)
wishForm.addEventListener('submit', e => {
  e.preventDefault();

  if (isMyMural) {
    modalOverlay.classList.add('hidden');
    showToast('No puedes enviarte deseos a ti mismo');
    return;
  }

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

  if (sentModalOverlay) {
    sentModalOverlay.classList.remove('hidden');
  } else {
    showToast('Tu deseo quedó sellado para el 2027 ✨');
  }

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