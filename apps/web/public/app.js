const API_BASE = localStorage.getItem('shega_public_api_base') || `${window.location.protocol}//${window.location.hostname}:6001`;

const SAMPLE_HOMES = [
  {
    title: 'Modern Villa in Bole',
    price: 32500000,
    bedrooms: 5,
    bathrooms: 4,
    area: 420,
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'],
    address: { street: 'Bole Medhanialem', city: 'Addis Ababa' }
  },
  {
    title: 'Family Home in CMC',
    price: 18900000,
    bedrooms: 4,
    bathrooms: 3,
    area: 280,
    images: ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1200&q=80'],
    address: { street: 'CMC', city: 'Addis Ababa' }
  },
  {
    title: 'Luxury Apartment in Kazanchis',
    price: 14200000,
    bedrooms: 3,
    bathrooms: 2,
    area: 190,
    images: ['https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1200&q=80'],
    address: { street: 'Kazanchis', city: 'Addis Ababa' }
  }
];

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80';

const modeTabs = document.getElementById('modeTabs');
const menuNav = document.getElementById('menuNav');
const queryInput = document.getElementById('queryInput');
const cityInput = document.getElementById('cityInput');
const typeInput = document.getElementById('typeInput');
const searchBtn = document.getElementById('searchBtn');
const statusEl = document.getElementById('status');
const resultsEl = document.getElementById('results');
const sectionTitle = document.getElementById('sectionTitle');
const sectionSub = document.getElementById('sectionSub');
const heroTitle = document.getElementById('heroTitle');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const stickySearch = document.getElementById('stickySearch');
const stickyQueryInput = document.getElementById('stickyQueryInput');
const stickySearchBtn = document.getElementById('stickySearchBtn');
const detailModal = document.getElementById('detailModal');
const detailBackdrop = document.getElementById('detailBackdrop');
const detailClose = document.getElementById('detailClose');
const detailImage = document.getElementById('detailImage');
const detailPrice = document.getElementById('detailPrice');
const detailMeta = document.getElementById('detailMeta');
const detailAddr = document.getElementById('detailAddr');

let mode = 'sale';
let refreshTimer = null;
const REFRESH_MS = 10000;
let allHomes = [...SAMPLE_HOMES];
let slideStart = 0;
const PAGE_SIZE = 3;

function activeTabsUI() {
  modeTabs.querySelectorAll('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
}

function formatPrice(price) {
  const n = Number(price || 0);
  return n ? `ETB ${n.toLocaleString()}` : 'Price on request';
}

function getImage(item) {
  if (!Array.isArray(item.images)) return FALLBACK_IMAGE;
  for (const img of item.images) {
    if (typeof img === 'string' && img) return img;
    if (img && img.url) return img.url;
  }
  return FALLBACK_IMAGE;
}

function cardHtml(item) {
  return `
    <article class="card" data-id="${item._id || item.title}">
      <div class="image-wrap">
        <img src="${getImage(item)}" alt="${item.title || 'Property'}" />
        <div class="badges">
          <span class="badge red">NEW LISTING</span>
          <span class="badge purple">3D TOUR</span>
        </div>
      </div>
      <div class="card-body">
        <div class="price-row">
          <div class="price">${formatPrice(item.price)}</div>
          <div class="icons">↗ ♡</div>
        </div>
        <div class="meta">${Number(item.bedrooms || 0)} beds  ${Number(item.bathrooms || 0)} baths  ${Number(item.area || 0)} sq.ft</div>
        <div class="addr">${item.address?.street || item.miniCity || 'Prime Area'}, ${item.address?.city || 'Addis Ababa'}</div>
      </div>
    </article>
  `;
}

function currentPageHomes() {
  return allHomes.slice(slideStart, slideStart + PAGE_SIZE);
}

function renderHomes(homes, fromSample = false) {
  allHomes = homes.length ? homes : [...SAMPLE_HOMES];
  if (slideStart >= allHomes.length) slideStart = 0;
  resultsEl.innerHTML = currentPageHomes().map(cardHtml).join('');
  if (fromSample) {
    statusEl.textContent = 'Showing sample homes (live listings will replace these automatically).';
  } else {
    statusEl.textContent = `Showing ${allHomes.length} homes · Synced ${new Date().toLocaleTimeString()}`;
  }
}

function applyModeText() {
  if (mode === 'rent') {
    heroTitle.innerHTML = 'Local rentals<br/>at your fingertips';
    sectionTitle.textContent = 'Popular rentals in Addis Ababa';
    sectionSub.textContent = 'Most viewed and favorite rentals in the past day.';
  } else {
    heroTitle.innerHTML = 'Local homes<br/>at your fingertips';
    sectionTitle.textContent = 'Popular in Addis Ababa';
    sectionSub.textContent = 'Most viewed and favorite homes in the past day.';
  }
}

async function loadListings() {
  const params = new URLSearchParams();
  params.set('listingType', mode === 'rent' ? 'rent' : 'sale');
  params.set('city', cityInput.value || 'Addis Ababa');
  if (queryInput.value.trim()) params.set('q', queryInput.value.trim());
  if (typeInput.value) params.set('propertyType', typeInput.value);
  params.set('limit', '24');

  try {
    const res = await fetch(`${API_BASE}/api/search/listings?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || data?.message || 'Failed to load homes');

    const homes = data.properties || [];
    if (!homes.length) {
      renderHomes(SAMPLE_HOMES, true);
      return;
    }

    renderHomes(homes, false);
  } catch (_error) {
    renderHomes(SAMPLE_HOMES, true);
  }
}

function startLiveSync() {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    loadListings();
  }, REFRESH_MS);
}

function nextPage() {
  if (!allHomes.length) return;
  slideStart = (slideStart + PAGE_SIZE) % allHomes.length;
  resultsEl.innerHTML = currentPageHomes().map(cardHtml).join('');
}

function prevPage() {
  if (!allHomes.length) return;
  slideStart = (slideStart - PAGE_SIZE + allHomes.length) % allHomes.length;
  resultsEl.innerHTML = currentPageHomes().map(cardHtml).join('');
}

function openDetailById(id) {
  const home = allHomes.find((item) => String(item._id || item.title) === String(id));
  if (!home) return;
  detailImage.src = getImage(home);
  detailPrice.textContent = formatPrice(home.price);
  detailMeta.textContent = `${Number(home.bedrooms || 0)} beds • ${Number(home.bathrooms || 0)} baths • ${Number(home.area || 0)} sq.ft`;
  detailAddr.textContent = `${home.address?.street || home.miniCity || 'Prime Area'}, ${home.address?.city || 'Addis Ababa'}`;
  detailModal.classList.add('open');
}

function closeDetail() {
  detailModal.classList.remove('open');
}

function onModeChange(selected) {
  if (selected === 'sell') {
    statusEl.textContent = 'Sell flow is available in app and internal console.';
    return;
  }
  mode = selected;
  applyModeText();
  activeTabsUI();
  loadListings();
}

modeTabs.addEventListener('click', (event) => {
  const button = event.target.closest('.tab');
  if (!button) return;
  onModeChange(button.dataset.mode);
});

menuNav.addEventListener('click', (event) => {
  const button = event.target.closest('.menu-item');
  if (!button) return;
  onModeChange(button.dataset.mode || 'sale');
});

searchBtn.addEventListener('click', loadListings);
queryInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') loadListings();
});
cityInput.addEventListener('change', loadListings);
typeInput.addEventListener('change', loadListings);
prevBtn.addEventListener('click', prevPage);
nextBtn.addEventListener('click', nextPage);

window.addEventListener('scroll', () => {
  stickySearch.classList.toggle('show', window.scrollY > 230);
});
stickySearch.querySelectorAll('.sticky-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    const selected = pill.dataset.mode;
    stickySearch.querySelectorAll('.sticky-pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    onModeChange(selected);
  });
});
stickySearchBtn.addEventListener('click', () => {
  queryInput.value = stickyQueryInput.value;
  loadListings();
});
stickyQueryInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    queryInput.value = stickyQueryInput.value;
    loadListings();
  }
});

resultsEl.addEventListener('click', (event) => {
  const card = event.target.closest('.card');
  if (!card) return;
  openDetailById(card.dataset.id);
});
detailBackdrop.addEventListener('click', closeDetail);
detailClose.addEventListener('click', closeDetail);
window.addEventListener('focus', loadListings);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') loadListings();
});

applyModeText();
activeTabsUI();
renderHomes(SAMPLE_HOMES, true);
loadListings();
startLiveSync();
