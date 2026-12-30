// Fecha objetivo: 1 de enero de 2027 a las 00:00:00 (hora local)
const TARGET_DATE = new Date('2027-01-01T00:00:00').getTime();
const BASE_URL = 'https://newyear2-six.vercel.app/';

// Leer el usuario desde la URL (?para=nombre). Si no hay parámetro, usa "chrry" por defecto
const urlParams = new URLSearchParams(window.location.search);
const muralOwnerRaw = urlParams.get('para') || 'chrry';
const muralOwner = muralOwnerRaw.trim().toLowerCase();
const displayOwner = muralOwner.charAt(0).toUpperCase() + muralOwner.slice(1);

// Clave única por persona en localStorage
const STORAGE_KEY = `uvas_2027_messages_${muralOwner}`;
const SHARE_URL = `${BASE_URL}?para=${encodeURIComponent(muralOwner)}`;

let isSimulatedOpen = false;
let currentFilter = 'all';

// Cargar mensajes desde localStorage (empieza vacío si no hay ninguno)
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

// Referencias nuevas (links y confirmación)
const shareLinkBtn = document.getElementById('share-link-btn');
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

// Actualizar título dinámico y enlace visible
const mainTitleEl = document.querySelector('.main-title');
if (mainTitleEl) {
  mainTitleEl.innerHTML = `<em>El mural de<br>${escapeHtml(displayOwner)}</em>`;
}
document.title = `El mural de ${displayOwner} · Uvas 2027`;

if (linkDisplayEl) {
  linkDisplayEl.textContent = SHARE_URL;
}

if (sentOwnerNameEl) {
  sentOwnerNameEl.textContent = displayOwner;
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

  // 12 uvas
  grapeCoords.forEach(([cx, cy], index) => {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', cx);
    circle.setAttribute('cy', cy);
    circle.setAttribute('r', '9.5');