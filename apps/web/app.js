let API_BASE = localStorage.getItem('shega_api_base') || `${window.location.protocol}//${window.location.hostname}:6001`;
let API_KEY = localStorage.getItem('shega_api_key') || '';
let accessToken = localStorage.getItem('shega_access_token') || '';
let pendingPhone = '';
let uploadedImageUrls = [];

const apiBaseInput = document.getElementById('apiBaseInput');
const apiKeyInput = document.getElementById('apiKeyInput');
const configStatus = document.getElementById('configStatus');

const phoneInput = document.getElementById('phoneInput');
const otpInput = document.getElementById('otpInput');
const roleInput = document.getElementById('roleInput');
const authStatus = document.getElementById('authStatus');

const custFirstName = document.getElementById('custFirstName');
const custLastName = document.getElementById('custLastName');
const custEmail = document.getElementById('custEmail');
const custPhone = document.getElementById('custPhone');
const custType = document.getElementById('custType');
const customerTypeFilter = document.getElementById('customerTypeFilter');
const customerList = document.getElementById('customerList');

const listingTitle = document.getElementById('listingTitle');
const listingType = document.getElementById('listingType');
const propertyType = document.getElementById('propertyType');
const listingPrice = document.getElementById('listingPrice');
const listingArea = document.getElementById('listingArea');
const listingBeds = document.getElementById('listingBeds');
const listingBaths = document.getElementById('listingBaths');
const listingCity = document.getElementById('listingCity');
const listingMiniCity = document.getElementById('listingMiniCity');
const listingDesc = document.getElementById('listingDesc');
const listingList = document.getElementById('listingList');

const imageFileInput = document.getElementById('imageFileInput');
const uploadImagesBtn = document.getElementById('uploadImagesBtn');
const manualImageUrl = document.getElementById('manualImageUrl');
const imageList = document.getElementById('imageList');

function setConfigStatus(text) {
  configStatus.textContent = text;
}

function setAuthStatus(text) {
  authStatus.textContent = text;
}

function withHeaders(extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders
  };

  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (API_KEY) headers['x-api-key'] = API_KEY;
  return headers;
}

async function api(path, options = {}) {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: isFormData
      ? {
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...(API_KEY ? { 'x-api-key': API_KEY } : {}),
          ...(options.headers || {})
        }
      : withHeaders(options.headers || {})
  });

  let data = null;
  try {
    data = await response.json();
  } catch (_error) {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  }

  return data;
}

function saveConfig() {
  API_BASE = apiBaseInput.value.trim() || window.location.origin;
  API_KEY = apiKeyInput.value.trim();

  localStorage.setItem('shega_api_base', API_BASE);
  localStorage.setItem('shega_api_key', API_KEY);

  setConfigStatus(`Saved. API: ${API_BASE}`);
}

async function requestOtp() {
  const phone = phoneInput.value.trim();
  if (!phone) return setAuthStatus('Enter phone number first.');

  try {
    await api('/api/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, purpose: 'login', role: roleInput.value })
    });
    pendingPhone = phone;
    setAuthStatus('OTP sent. Enter code then verify.');
  } catch (error) {
    setAuthStatus(error.message);
  }
}

async function verifyOtp() {
  const code = otpInput.value.trim();
  if (!pendingPhone) return setAuthStatus('Request OTP first.');
  if (!code) return setAuthStatus('Enter OTP code.');

  try {
    const data = await api('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({
        phone: pendingPhone,
        code,
        purpose: 'login',
        role: roleInput.value
      })
    });

    accessToken = data.accessToken || data.token || '';
    localStorage.setItem('shega_access_token', accessToken);

    setAuthStatus(`Logged in: ${data.user?.phone || 'unknown'} (${data.user?.primaryRole || roleInput.value})`);
  } catch (error) {
    setAuthStatus(error.message);
  }
}

function renderCustomers(customers = []) {
  customerList.innerHTML = '';
  customers.forEach((customer) => {
    const item = document.createElement('li');
    item.innerHTML = `
      <strong>${customer.firstName || ''} ${customer.lastName || ''}</strong>
      <div>${customer.email || '-'} • ${customer.phone || '-'}</div>
      <div>Type: ${customer.customerType || '-'} • Status: ${customer.status || '-'}</div>
    `;
    customerList.appendChild(item);
  });
}

async function loadCustomers() {
  try {
    const params = new URLSearchParams();
    if (customerTypeFilter.value) params.set('customerType', customerTypeFilter.value);
    params.set('limit', '50');

    const data = await api(`/api/customers?${params.toString()}`, { method: 'GET' });
    renderCustomers(data.customers || []);
  } catch (error) {
    customerList.innerHTML = `<li>${error.message}</li>`;
  }
}

async function createOrUpdateCustomer() {
  const email = custEmail.value.trim();
  if (!email) {
    setConfigStatus('Customer email is required.');
    return;
  }

  try {
    await api('/api/customers', {
      method: 'POST',
      body: JSON.stringify({
        firstName: custFirstName.value.trim(),
        lastName: custLastName.value.trim(),
        email,
        phone: custPhone.value.trim(),
        customerType: custType.value,
        preferredLanguage: 'en'
      })
    });

    setConfigStatus('Customer saved.');
    await loadCustomers();
  } catch (error) {
    setConfigStatus(error.message);
  }
}

function renderImageList() {
  imageList.innerHTML = '';
  uploadedImageUrls.forEach((url, idx) => {
    const item = document.createElement('li');
    item.innerHTML = `
      <div class="imgRow">
        <a href="${url}" target="_blank" rel="noreferrer">Image ${idx + 1}</a>
        <button data-index="${idx}" class="danger small">Remove</button>
      </div>
      <div class="small">${url}</div>
    `;
    imageList.appendChild(item);
  });

  imageList.querySelectorAll('button[data-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const index = Number(btn.getAttribute('data-index'));
      uploadedImageUrls.splice(index, 1);
      renderImageList();
    });
  });
}

async function signUpload() {
  return api('/api/media/sign-upload', {
    method: 'POST',
    body: JSON.stringify({
      folder: 'shega/listings',
      tags: ['listing', listingType.value, propertyType.value].join(',')
    })
  });
}

async function uploadOneFile(file, signed, index) {
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('signature', signed.signature);
  form.append('folder', signed.folder);
  form.append('overwrite', String(signed.overwrite));
  if (signed.tags) form.append('tags', signed.tags);
  if (signed.context) form.append('context', signed.context);

  const uploadUrl = signed.uploadUrl;
  const response = await fetch(uploadUrl, { method: 'POST', body: form });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || `Upload failed for file ${index + 1}`);
  }

  return data.secure_url;
}

async function uploadImages() {
  const files = Array.from(imageFileInput.files || []);
  if (!files.length) {
    setConfigStatus('Pick image files first.');
    return;
  }

  try {
    setConfigStatus('Uploading images...');
    const signed = await signUpload();

    for (let i = 0; i < files.length; i += 1) {
      const url = await uploadOneFile(files[i], signed, i);
      uploadedImageUrls.push(url);
    }

    renderImageList();
    setConfigStatus('Images uploaded.');
    imageFileInput.value = '';
  } catch (error) {
    setConfigStatus(error.message);
  }
}

function addManualImageUrl() {
  const url = manualImageUrl.value.trim();
  if (!url) return;
  uploadedImageUrls.push(url);
  manualImageUrl.value = '';
  renderImageList();
}

function renderListings(properties = []) {
  listingList.innerHTML = '';
  properties.forEach((property) => {
    const item = document.createElement('li');
    item.innerHTML = `
      <strong>${property.title}</strong>
      <div>${Number(property.price || 0).toLocaleString()} ETB • ${property.listingType} • ${property.propertyType}</div>
      <div>${property.address?.street || '-'}, ${property.address?.city || '-'}</div>
      <div>ID: ${property._id}</div>
    `;
    listingList.appendChild(item);
  });
}

async function loadListings() {
  try {
    const params = new URLSearchParams();
    if (listingCity.value.trim()) params.set('city', listingCity.value.trim());
    if (listingType.value) params.set('listingType', listingType.value);
    params.set('limit', '50');

    const data = await api(`/api/properties?${params.toString()}`);
    renderListings(data.properties || []);
  } catch (error) {
    listingList.innerHTML = `<li>${error.message}</li>`;
  }
}

async function createListing() {
  if (!listingTitle.value.trim() || !listingPrice.value || !listingArea.value || !listingCity.value.trim()) {
    setConfigStatus('Title, price, area, and city are required.');
    return;
  }

  try {
    await api('/api/properties', {
      method: 'POST',
      body: JSON.stringify({
        title: listingTitle.value.trim(),
        description: listingDesc.value.trim() || `${listingTitle.value.trim()} created from console`,
        propertyType: propertyType.value,
        listingType: listingType.value,
        price: Number(listingPrice.value || 0),
        area: Number(listingArea.value || 0),
        bedrooms: Number(listingBeds.value || 0),
        bathrooms: Number(listingBaths.value || 0),
        images: uploadedImageUrls.map((url) => ({ url })),
        address: {
          street: listingMiniCity.value.trim() || undefined,
          city: listingCity.value.trim(),
          country: 'Ethiopia'
        }
      })
    });

    setConfigStatus('Listing created.');
    uploadedImageUrls = [];
    renderImageList();
    await loadListings();
  } catch (error) {
    setConfigStatus(error.message);
  }
}

function boot() {
  apiBaseInput.value = API_BASE;
  apiKeyInput.value = API_KEY;
  setAuthStatus(accessToken ? 'Access token loaded from localStorage' : 'Not logged in');
  setConfigStatus(`Console ready. API: ${API_BASE}`);
}

document.getElementById('saveConfigBtn').addEventListener('click', saveConfig);
document.getElementById('requestOtpBtn').addEventListener('click', requestOtp);
document.getElementById('verifyOtpBtn').addEventListener('click', verifyOtp);
document.getElementById('createCustomerBtn').addEventListener('click', createOrUpdateCustomer);
document.getElementById('loadCustomersBtn').addEventListener('click', loadCustomers);
document.getElementById('uploadImagesBtn').addEventListener('click', uploadImages);
document.getElementById('addManualImageBtn').addEventListener('click', addManualImageUrl);
document.getElementById('createListingBtn').addEventListener('click', createListing);
document.getElementById('loadListingsBtn').addEventListener('click', loadListings);

boot();
