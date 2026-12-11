/**
 * BARQ UAE STORE – Google Apps Script backend
 * -------------------------------------------------------------
 * Paste this whole file into  Extensions ▸ Apps Script  of your Google Sheet,
 * then follow SETUP.md (create sheets ▸ deploy as Web app ▸ sign up on the site ▸ make yourself admin).
 *
 * Sheets used:  Products · Orders · Requests · Users · Settings
 * Admin access = a normal customer account whose  role  is "admin"  (Users sheet, or the BARQ Store menu).
 * Do NOT rename the header row (row 1) of any sheet. You may reorder columns.
 */

const SHEET_HEADERS = {
  Products: ['id', 'name', 'brand', 'category', 'condition', 'storage', 'color', 'price', 'oldPrice', 'stock', 'badge', 'warranty', 'description', 'images', 'specs', 'featured', 'active', 'createdAt', 'updatedAt', 'nameAr', 'descriptionAr'],
  Orders: ['id', 'createdAt', 'status', 'name', 'phone', 'email', 'method', 'emirate', 'address', 'notes', 'items', 'subtotal', 'delivery', 'total', 'payment', 'userId', 'history', 'trackingNote', 'extra'],
  Requests: ['id', 'createdAt', 'status', 'type', 'name', 'phone', 'device', 'storage', 'condition', 'battery', 'expected', 'message', 'userId', 'quoteAmount', 'quoteNote', 'quoteExpires', 'quotedAt', 'response', 'history', 'images', 'extra', 'handover', 'location', 'category'],
  Users: ['id', 'createdAt', 'name', 'email', 'phone', 'address', 'emirate', 'role', 'salt', 'passHash'],
  Settings: ['key', 'value'],
};
const NUMERIC_COLS = ['price', 'oldPrice', 'stock', 'subtotal', 'delivery', 'total', 'battery', 'expected', 'quoteAmount'];
const BOOL_COLS = ['featured', 'active'];

const DEFAULT_SETTINGS = {
  storeName: 'BARQ',
  storeNameAr: 'برق',
  tagline: 'Smart Electronics • Super Fast Services',
  phone: '+971 50 000 0000',
  whatsapp: '971500000000',
  email: 'hello@barq.ae',
  address: 'Dubai, United Arab Emirates',
  hours: 'Sat – Thu: 10:00 AM – 10:00 PM · Fri: 2:00 PM – 10:00 PM',
  instagram: '',
  facebook: '',
  tiktok: '',
  announcement: 'Free delivery across the UAE on orders over AED 500 · Cash on delivery available',
  freeDeliveryThreshold: '500',
  deliveryFee: '25',
  deliveryNote: 'Same-day delivery in Dubai & Sharjah, 1–2 days across the rest of the UAE.',
  warrantyNote: 'Every device is tested before sale and comes with Barq store warranty.',
  // Arabic versions (shown when the visitor switches the site to Arabic)
  taglineAr: '',
  announcementAr: '',
  addressAr: '',
  hoursAr: '',
  deliveryNoteAr: '',
  warrantyNoteAr: '',
};

const ORDER_STATUSES = ['New', 'Confirmed', 'Out for delivery', 'Ready for pickup', 'Delivered', 'Cancelled'];
const REQUEST_STATUSES = ['New', 'Contacted', 'Quoted', 'Accepted', 'Declined', 'Completed', 'Rejected'];
const USER_TOKEN_DAYS = 30;
const PW_ROUNDS = 150;
const DEFAULT_CITIES = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah', 'Al Ain'];
const DEFAULT_SLOTS = ['10:00 AM – 12:00 PM', '12:00 PM – 2:00 PM', '2:00 PM – 4:00 PM', '4:00 PM – 6:00 PM', '6:00 PM – 8:00 PM'];
const IMAGE_FOLDER_NAME = 'BARQ Product Images';

/* ============================================================
 *  SETUP  (run from the sheet menu:  BARQ Store ▸ …)
 * ============================================================ */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('BARQ Store')
    .addItem('1. Create / repair sheets', 'setup')
    .addItem('2. Make a user an admin', 'makeAdmin')
    .addItem('3. Add sample products (optional)', 'addSampleProducts')
    .addItem('4. Check sheets (diagnose)', 'diagnose')
    .addToUi();
}

function setup() {
  Object.keys(SHEET_HEADERS).forEach(function (name) {
    const headers = SHEET_HEADERS[name];
    let sh = ss_().getSheetByName(name);
    if (!sh) sh = ss_().insertSheet(name);
    // add any missing headers to the right
    const existing = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (v) { return String(v).trim(); }) : [];
    // repair: a blank header cell in the middle (e.g. a missing "id") is filled with the first missing expected header
    existing.forEach(function (h, i) {
      if (h !== '') return;
      const miss = headers.filter(function (x) { return existing.indexOf(x) === -1; })[0];
      if (miss) { existing[i] = miss; sh.getRange(1, i + 1).setValue(miss); }
    });
    headers.forEach(function (h) {
      if (existing.indexOf(h) === -1) {
        sh.getRange(1, existing.length + 1).setValue(h);
        existing.push(h);
      }
    });
    sh.getRange(1, 1, 1, existing.length).setFontWeight('bold').setBackground('#1b1d21').setFontColor('#8ecfd3');
    sh.setFrozenRows(1);
    // keep ids, dates, phones etc. as plain text; numbers stay numbers
    existing.forEach(function (h, i) {
      if (NUMERIC_COLS.indexOf(h) === -1 && BOOL_COLS.indexOf(h) === -1) {
        sh.getRange(2, i + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('@');
      }
    });
    if (name !== 'Settings') sh.autoResizeColumns(1, Math.min(existing.length, 8));
  });

  // default settings (only keys that do not exist yet)
  const sh = ss_().getSheetByName('Settings');
  const have = {};
  readTable_('Settings').forEach(function (r) { have[r.key] = r; });
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (!have[k]) {
      // write as plain text first, otherwise "+971 50 …" is read as a formula and shows #ERROR!
      const row = sh.getLastRow() + 1;
      sh.getRange(row, 1, 1, 2).setNumberFormat('@').setValues([[k, DEFAULT_SETTINGS[k]]]);
    } else if (/^#(ERROR|NAME|VALUE|REF|N\/A)/i.test(String(have[k].value))) {
      // repair a value that an earlier version turned into a formula error
      sh.getRange(have[k]._row, 2).setNumberFormat('@').setValue(DEFAULT_SETTINGS[k]);
    }
  });
  sh.setColumnWidth(1, 180);
  sh.setColumnWidth(2, 520);

  // remove the empty default sheet if it is still there
  const blank = ss_().getSheetByName('Sheet1') || ss_().getSheetByName('Sheet 1');
  if (blank && blank.getLastRow() === 0 && ss_().getSheets().length > 1) ss_().deleteSheet(blank);

  getImageFolder_(); // triggers the Drive permission prompt now instead of at first upload
  toast_('Sheets are ready. Next: deploy the web app, sign up on your website, then BARQ Store ▸ Make a user an admin.');
}

/** Menu helper: shows the header row and row count of every sheet and what is missing. */
function diagnose() {
  const lines = [];
  Object.keys(SHEET_HEADERS).forEach(function (name) {
    const sh = ss_().getSheetByName(name);
    if (!sh) { lines.push(name + ': SHEET MISSING'); return; }
    const hs = headersOf_(sh);
    const missing = SHEET_HEADERS[name].filter(function (h) { return hs.indexOf(h) === -1; });
    const blanks = hs.filter(function (h) { return h === ''; }).length;
    lines.push(name + ' (' + Math.max(sh.getLastRow() - 1, 0) + ' rows): ' + hs.map(function (h) { return h || '[BLANK]'; }).join(' | ') +
      (missing.length ? '\n   ⚠ missing: ' + missing.join(', ') : '') + (blanks ? '\n   ⚠ ' + blanks + ' blank header cell(s)' : ''));
  });
  SpreadsheetApp.getUi().alert('Sheet check', lines.join('\n\n') + '\n\nIf anything shows ⚠, run  1. Create / repair sheets  and check again.', SpreadsheetApp.getUi().ButtonSet.OK);
}

/** Menu helper: promote an existing customer account (by email) to admin. */
function makeAdmin() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Make a user an admin', 'Enter the email of an account that is already signed up on your website:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const email = String(r.getResponseText() || '').trim().toLowerCase();
  const row = readTable_('Users').filter(function (u) { return String(u.email).toLowerCase() === email; })[0];
  if (!row) {
    ui.alert('No account found with that email.\n\nSign up on your website first, then run this again. (Or type  admin  in the "role" column of the Users sheet.)');
    return;
  }
  updateCells_('Users', row._row, { role: 'admin' });
  ui.alert(row.name + ' (' + email + ') is now an admin. ✔\nThey can open  /admin  on the website.');
}

function addSampleProducts() {
  if (readTable_('Products').length) {
    toast_('Products sheet already has data – nothing added.');
    return;
  }
  const t = new Date().toISOString();
  [
    ['iPhone 15 Pro Max', 'Apple', 'iPhones', 'Brand New', '256GB', 'Natural Titanium', 4299, 4699, 6, 'Hot', '1 year Apple warranty', 'Brand new sealed iPhone 15 Pro Max.', [], [{ k: 'Chip', v: 'A17 Pro' }, { k: 'Display', v: '6.7" Super Retina XDR' }], true],
    ['iPhone 13', 'Apple', 'iPhones', 'Good', '128GB', 'Midnight', 1699, 1899, 7, '', '6 months Barq warranty', 'Good condition iPhone 13, fully tested.', [], [{ k: 'Battery Health', v: '88%' }], false],
    ['AirPods Pro (2nd Gen)', 'Apple', 'Accessories', 'Brand New', '', 'White', 799, 899, 12, 'Deal', '1 year warranty', 'Active Noise Cancellation, USB-C case.', [], [], true],
  ].forEach(function (a) {
    saveProduct_({ name: a[0], brand: a[1], category: a[2], condition: a[3], storage: a[4], color: a[5], price: a[6], oldPrice: a[7], stock: a[8], badge: a[9], warranty: a[10], description: a[11], images: a[12], specs: a[13], featured: a[14], active: true });
  });
  toast_('3 sample products added. Replace them with your real stock.');
}

/* ============================================================
 *  WEB APP ENTRY POINTS
 * ============================================================ */

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'bootstrap';
  try {
    if (action === 'bootstrap') return json_({ ok: true, data: bootstrap_() });
    return json_({ ok: true, data: 'BARQ API is running.' });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Bad request' });
  }
  try {
    return json_({ ok: true, data: route_(body) });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err), code: err.code || '' });
  }
}

function route_(b) {
  switch (b.action) {
    // ---------- public ----------
    case 'bootstrap': return bootstrap_();
    case 'createOrder': return createOrder_(b.order || {}, b.userToken);
    case 'createRequest': return createRequest_(b.request || {}, b.userToken);

    // ---------- customer accounts ----------
    case 'userSignup': return userSignup_(b);
    case 'userLogin': return userLogin_(b);
    case 'userMe': return userMe_(b.userToken);
    case 'userUpdate': return withLock_(function () { return userUpdate_(b.userToken, b.profile || {}); });
    case 'userChangePassword': return withLock_(function () { return userChangePassword_(b.userToken, b.current, b.next); });
    case 'trackLookup': return trackLookup_(b.id, b.phone);
    case 'respondQuote': return withLock_(function () { return respondQuote_(b); });

    // ---------- admin ----------
    case 'adminData': requireAdmin_(b.userToken); return adminData_();
    case 'saveProduct': requireAdmin_(b.userToken); return withLock_(function () { return { product: saveProduct_(b.product || {}) }; });
    case 'deleteProduct': requireAdmin_(b.userToken); return withLock_(function () { deleteById_('Products', b.id); bust_(); return {}; });
    case 'setOrderStatus': requireAdmin_(b.userToken); return withLock_(function () { setOrderStatus_(b.id, b.status, b.note); return {}; });
    case 'setOrderNote': requireAdmin_(b.userToken); return withLock_(function () { setOrderNote_(b.id, b.note); return {}; });
    case 'sendQuote': requireAdmin_(b.userToken); return withLock_(function () { sendQuote_(b.id, b.amount, b.note, b.validDays); return {}; });
    case 'resetUserPassword': requireAdmin_(b.userToken); return withLock_(function () { return resetUserPassword_(b.id); });
    case 'setUserRole': return withLock_(function () { return setUserRole_(requireAdmin_(b.userToken), b.id, b.role); });
    case 'deleteUser': return withLock_(function () { return deleteUser_(requireAdmin_(b.userToken), b.id); });
    case 'deleteOrder': requireAdmin_(b.userToken); return withLock_(function () { deleteById_('Orders', b.id); return {}; });
    case 'setRequestStatus': requireAdmin_(b.userToken); return withLock_(function () { setRequestStatus_(b.id, b.status); return {}; });
    case 'deleteRequest': requireAdmin_(b.userToken); return withLock_(function () { deleteById_('Requests', b.id); return {}; });
    case 'saveSiteConfig': requireAdmin_(b.userToken); return withLock_(function () { return { config: saveSiteConfig_(b.config) }; });
    case 'saveSettings': requireAdmin_(b.userToken); return withLock_(function () { return { settings: saveSettings_(b.settings || {}) }; });
    case 'uploadImage': requireAdmin_(b.userToken); return uploadImage_(b.name, b.dataUrl);
    default: throw new Error('Unknown action');
  }
}

/* ============================================================
 *  PUBLIC
 * ============================================================ */

function bootstrap_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('bootstrap');
  if (hit) return JSON.parse(hit);
  const out = {
    products: readTable_('Products').map(toProduct_).filter(function (p) { return p.active; }),
    settings: getSettings_(),
    config: getSiteConfig_(),
  };
  const s = JSON.stringify(out);
  if (s.length < 90000) cache.put('bootstrap', s, 60); // CacheService values are limited to 100 KB
  return out;
}

function createOrder_(o, userToken) {
  requireCustomer_(userToken);
  const name = clean_(o.name, 80);
  const phone = cleanPhone_(o.phone);
  if (name.length < 2) throw new Error('Please enter your name.');
  if (!phone) throw new Error('Please enter a valid phone number.');
  if (!o.items || !o.items.length || o.items.length > 30) throw new Error('Your cart is empty.');

  const cache = CacheService.getScriptCache();
  const dupKey = 'ord_' + phone.replace(/\D/g, '');
  if (cache.get(dupKey)) throw new Error('We already received your order a moment ago. Please wait a few seconds.');

  return withLock_(function () {
    const settings = getSettings_();
    const products = readTable_('Products').map(toProduct_);
    const items = [];
    let subtotal = 0;
    // Prices come from the sheet – never trust prices sent by the browser.
    o.items.forEach(function (it) {
      const qty = Math.floor(Number(it.qty));
      const p = products.filter(function (x) { return x.id === it.id; })[0];
      if (!p || !p.active) throw new Error('Sorry, an item in your cart is no longer available.');
      if (!(qty >= 1)) throw new Error('Invalid quantity.');
      if (p.stock < qty) throw new Error('Sorry, only ' + p.stock + ' of "' + p.name + '" left in stock.');
      items.push({ id: p.id, name: p.name, storage: p.storage, color: p.color, price: p.price, qty: qty });
      subtotal += p.price * qty;
    });
    const pickup = o.method === 'pickup';
    const free = Number(settings.freeDeliveryThreshold) || 0;
    const fee = Number(settings.deliveryFee) || 0;
    const delivery = pickup ? 0 : (free > 0 && subtotal >= free ? 0 : fee);
    const id = 'BQ-' + Math.floor(100000 + Math.random() * 900000);

    // reserve stock
    items.forEach(function (it) {
      const row = readTable_('Products').filter(function (r) { return String(r.id) === it.id; })[0];
      updateCells_('Products', row._row, { stock: Math.max(0, Number(row.stock) - it.qty) });
    });
    const nowIso = new Date().toISOString();
    appendRow_('Orders', {
      userId: optionalUserId_(userToken), history: JSON.stringify([{ status: 'New', at: nowIso }]), trackingNote: '',
      id: id, createdAt: nowIso, status: 'New',
      name: name, phone: phone, email: clean_(o.email, 120),
      method: pickup ? 'pickup' : 'delivery',
      emirate: clean_(o.emirate, 40), address: clean_(o.address, 300), notes: clean_(o.notes, 400),
      items: JSON.stringify(items), subtotal: subtotal, delivery: delivery, total: subtotal + delivery,
      payment: pickup ? 'Pay in store' : 'Cash on delivery',
      extra: JSON.stringify(cleanExtra_(o.extra)),
    });
    bust_();
    cache.put(dupKey, '1', 20);
    return { id: id };
  });
}

function createRequest_(r, userToken) {
  // Contact-form messages (type Enquiry) stay open to visitors; selling and trade-ins need a customer login.
  if (r.type === 'Enquiry') rejectAdmin_(userToken); else requireCustomer_(userToken);
  const name = clean_(r.name, 80);
  const phone = cleanPhone_(r.phone);
  if (name.length < 2) throw new Error('Please enter your name.');
  if (!phone) throw new Error('Please enter a valid phone number.');
  const type = ['Sell', 'Trade-in', 'Enquiry'].indexOf(r.type) > -1 ? r.type : 'Enquiry';
  const cache = CacheService.getScriptCache();
  const dupKey = 'req_' + phone.replace(/\D/g, '');
  if (cache.get(dupKey)) throw new Error('We already received your request a moment ago. Please wait a few seconds.');
  const photos = saveSellImages_(r.images, phone);
  return withLock_(function () {
    const id = 'RQ-' + Math.floor(100000 + Math.random() * 900000);
    const nowIso = new Date().toISOString();
    appendRow_('Requests', {
      userId: optionalUserId_(userToken), history: JSON.stringify([{ status: 'New', at: nowIso }]),
      id: id, createdAt: nowIso, status: 'New', type: type,
      name: name, phone: phone, category: clean_(r.category, 40), device: clean_(r.device, 80), storage: clean_(r.storage, 20),
      condition: clean_(r.condition, 30), battery: clean_(r.battery, 5), expected: clean_(r.expected, 10),
      message: clean_(r.message, 600),
      images: photos.join(String.fromCharCode(10)), extra: JSON.stringify(cleanExtra_(r.extra)),
    });
    cache.put(dupKey, '1', 20);
    return { id: id };
  });
}

/** Orders and sell requests need a valid customer login (not a guest, not an admin). */
function requireCustomer_(token) {
  if (!token) throw authErr_('Please log in to continue.');
  const row = userRowFromToken_(token);
  if (isAdminRow_(row)) throw new Error('Admin accounts cannot place orders or requests. Please use a customer account.');
  return row;
}

/** Admin accounts only manage the shop – they cannot order, sell or send enquiries. */
function rejectAdmin_(token) {
  if (!token) return;
  let row = null;
  try { row = userRowFromToken_(token); } catch (e) { return; }
  if (isAdminRow_(row)) throw new Error('Admin accounts cannot place orders or requests. Please use a customer account.');
}

/** Answers to admin-made form fields: a short list of { k: label, v: value }. */
function cleanExtra_(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 15).map(function (x) {
    return x && typeof x === 'object' ? { k: clean_(x.k, 80), v: clean_(x.v, 500) } : null;
  }).filter(function (x) { return x && x.k && x.v; });
}

/** Saves the customer's device photos (data URLs) to Drive and returns their links. */
function saveSellImages_(list, label) {
  if (!Array.isArray(list) || !list.length) return [];
  const cache = CacheService.getScriptCache();
  const n = Math.min(list.length, 4);
  const used = Number(cache.get('sellimg_n') || 0);
  if (used + n > 40) throw new Error('Too many photo uploads right now. Please try again in a few minutes, or send the photos on WhatsApp.');
  cache.put('sellimg_n', String(used + n), 600);
  const urls = [];
  list.slice(0, 4).forEach(function (d, i) {
    const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(String(d || ''));
    if (!m) throw new Error('One of the photos is not a supported image (use JPG, PNG or WEBP).');
    const bytes = Utilities.base64Decode(m[3]);
    if (bytes.length > 1024 * 1024) throw new Error('A photo is too large. Please use smaller photos.');
    const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
    const file = getImageFolder_().createFile(Utilities.newBlob(bytes, m[1], 'sell-' + Date.now() + '-' + (i + 1) + '-' + String(label).replace(/\D/g, '').slice(-4) + '.' + ext));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    urls.push('https://lh3.googleusercontent.com/d/' + file.getId() + '=w1100');
  });
  return urls;
}

/* ============================================================
 *  HASHING HELPERS
 * ============================================================ */

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function hash_(salt, pw) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pw, Utilities.Charset.UTF_8));
}

function safeEq_(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/* ============================================================
 *  ADMIN ACTIONS
 * ============================================================ */

function adminData_() {
  const byNewest = function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); };
  return {
    products: readTable_('Products').map(toProduct_).sort(byNewest),
    orders: readTable_('Orders').map(toOrder_).sort(byNewest),
    requests: readTable_('Requests').map(toRequest_).sort(byNewest),
    users: readTable_('Users').map(toUser_).sort(byNewest),
    settings: getSettings_(),
    config: getSiteConfig_(),
  };
}

function saveProduct_(p) {
  const name = clean_(p.name, 120);
  if (name.length < 2) throw new Error('Product name is required.');
  const price = Number(p.price);
  if (!(price > 0)) throw new Error('Price must be above 0.');
  const now = new Date().toISOString();
  const fields = {
    name: name,
    brand: clean_(p.brand, 60),
    category: clean_(p.category, 60),
    condition: clean_(p.condition, 30),
    storage: clean_(p.storage, 30),
    color: clean_(p.color, 40),
    price: price,
    oldPrice: Number(p.oldPrice) > price ? Number(p.oldPrice) : '', // only a higher "was" price makes sense
    stock: Math.max(0, Math.floor(Number(p.stock) || 0)),
    badge: clean_(p.badge, 16),
    warranty: clean_(p.warranty, 120),
    description: clean_(p.description, 3000),
    nameAr: clean_(p.nameAr, 120),
    descriptionAr: clean_(p.descriptionAr, 3000),
    images: (p.images || []).map(normalizeImageUrl_).filter(Boolean).join('\n'),
    specs: (p.specs || []).filter(function (s) { return s && s.k && s.v; }).map(function (s) { return clean_(s.k, 60) + ': ' + clean_(s.v, 200); }).join('\n'),
    featured: p.featured === true || p.featured === 'true',
    active: p.active !== false && p.active !== 'false',
    updatedAt: now,
  };
  let id = p.id ? String(p.id) : '';
  if (id) {
    const row = readTable_('Products').filter(function (r) { return String(r.id) === id; })[0];
    if (!row) throw new Error('Product not found – it may have been deleted.');
    updateCells_('Products', row._row, fields);
  } else {
    id = 'P' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    fields.id = id;
    fields.createdAt = now;
    appendRow_('Products', fields);
  }
  bust_();
  return toProduct_(readTable_('Products').filter(function (r) { return String(r.id) === id; })[0]);
}

function setOrderStatus_(id, status, note) {
  if (ORDER_STATUSES.indexOf(status) === -1) throw new Error('Invalid status.');
  const row = readTable_('Orders').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Order not found.');
  const was = row.status;
  if (was === status) return;
  const history = pushHistory_(row.history, status, note);
  const items = toOrder_(row).items;
  const adjust = function (sign) {
    items.forEach(function (it) {
      const pr = readTable_('Products').filter(function (r) { return String(r.id) === String(it.id); })[0];
      if (pr) updateCells_('Products', pr._row, { stock: Math.max(0, Number(pr.stock || 0) + sign * it.qty) });
    });
    bust_();
  };
  if (status === 'Cancelled') adjust(+1);      // put stock back
  else if (was === 'Cancelled') adjust(-1);    // order revived – take stock again
  updateCells_('Orders', row._row, { status: status, history: history });
}

function setOrderNote_(id, note) {
  const row = readTable_('Orders').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Order not found.');
  updateCells_('Orders', row._row, { trackingNote: clean_(note, 300, true) });
}

function setRequestStatus_(id, status) {
  if (REQUEST_STATUSES.indexOf(status) === -1) throw new Error('Invalid status.');
  const row = readTable_('Requests').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Request not found.');
  updateCells_('Requests', row._row, { status: status, history: pushHistory_(row.history, status) });
}

function sendQuote_(id, amount, note, validDays) {
  const row = readTable_('Requests').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Request not found.');
  const amt = Math.round(Number(amount));
  if (!(amt > 0)) throw new Error('Enter a quote amount above 0.');
  const days = Math.min(30, Math.max(1, Math.floor(Number(validDays) || 3)));
  const now = new Date();
  updateCells_('Requests', row._row, {
    status: 'Quoted', response: '',
    quoteAmount: amt, quoteNote: clean_(note, 400, true),
    quotedAt: now.toISOString(), quoteExpires: new Date(now.getTime() + days * 86400000).toISOString(),
    history: pushHistory_(row.history, 'Quoted', 'Quote: AED ' + amt),
  });
}

function saveSettings_(s) {
  const sh = sheet_('Settings');
  const rows = readTable_('Settings');
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
    if (!(k in s)) return;
    let v = clean_(s[k], 500, true);
    if (k === 'whatsapp') v = v.replace(/\D/g, '');
    if (k === 'deliveryFee' || k === 'freeDeliveryThreshold') v = String(Math.max(0, Number(v) || 0));
    if (k === 'storeName' && !v) v = DEFAULT_SETTINGS.storeName;
    const row = rows.filter(function (r) { return r.key === k; })[0];
    if (row) updateCells_('Settings', row._row, { value: v });
    else appendRow_('Settings', { key: k, value: v });
  });
  bust_();
  return getSettings_();
}

/* ---------- website content (banners, texts, FAQs, forms, theme) ---------- */

function getSiteConfig_() {
  const row = readTable_('Settings').filter(function (r) { return r.key === 'siteConfig'; })[0];
  if (!row || !row.value) return null;
  try {
    const o = JSON.parse(String(row.value));
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch (e) { return null; }
}

/** Recursively cleans admin-supplied JSON: bounded size/depth, plain text only, links limited to / or https. */
function cleanConfig_(v, key, depth) {
  if (depth > 7) return null;
  if (typeof v === 'string') {
    if (key === 'image' || key === 'mobile') return /^(\/(?!\/)|https?:\/\/)/.test(v) ? clean_(v, 600, true) : '';
    if (key === 'link') return /^(\/(?!\/)|https:\/\/)/.test(v) ? clean_(v, 600, true) : '';
    return clean_(v, 1500, true);
  }
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.slice(0, 60).map(function (x) { return cleanConfig_(x, key, depth + 1); });
  if (v && typeof v === 'object') {
    const out = {};
    Object.keys(v).slice(0, 80).forEach(function (k) {
      if (/^[\w\-]{1,40}$/.test(k)) out[k] = cleanConfig_(v[k], k, depth + 1);
    });
    return out;
  }
  return null;
}

function saveSiteConfig_(cfg) {
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('Invalid website settings.');
  const out = {};
  ['banners', 'promos', 'texts', 'faqs', 'forms', 'sellCategories', 'cities', 'slots', 'visitDays', 'theme'].forEach(function (k) {
    if (k in cfg) out[k] = cleanConfig_(cfg[k], k, 0);
  });
  const text = JSON.stringify(out);
  if (text.length > 45000) throw new Error('The website settings are too large (limit 45,000 characters). Please shorten some texts.');
  const row = readTable_('Settings').filter(function (r) { return r.key === 'siteConfig'; })[0];
  if (row) updateCells_('Settings', row._row, { value: text });
  else appendRow_('Settings', { key: 'siteConfig', value: text });
  bust_();
  return getSiteConfig_();
}

function uploadImage_(name, dataUrl) {
  const m = /^data:(image\/(jpeg|png|webp));base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Unsupported image. Use JPG, PNG or WEBP.');
  const bytes = Utilities.base64Decode(m[3]);
  if (bytes.length > 4 * 1024 * 1024) throw new Error('Image is too large (max 4 MB).');
  const ext = m[2] === 'jpeg' ? 'jpg' : m[2];
  const safe = String(name || 'product').replace(/[^\w\- ]/g, '').slice(0, 40) || 'product';
  const file = getImageFolder_().createFile(Utilities.newBlob(bytes, m[1], Date.now() + '-' + safe + '.' + ext));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w1100' };
}

/* ============================================================
 *  SHEET HELPERS
 * ============================================================ */

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" is missing. Run  BARQ Store ▸ Create / repair sheets.');
  return sh;
}

function headersOf_(sh) {
  return sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(function (h) { return String(h).trim(); });
}

function readTable_(name) {
  const sh = sheet_(name);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const headers = headersOf_(sh);
  const vals = sh.getRange(2, 1, last - 1, headers.length).getValues();
  const out = [];
  vals.forEach(function (r, i) {
    const o = { _row: i + 2 };
    headers.forEach(function (h, c) { if (h) o[h] = r[c]; });
    if (r.some(function (v) { return String(v === undefined || v === null ? '' : v).trim() !== ''; })) out.push(o);
  });
  return out;
}

/** Text columns are always written as plain text, so "+971 50 123 4567" or "=1+1" can never be read as a formula / number. */
function isTextCol_(h) { return NUMERIC_COLS.indexOf(h) === -1 && BOOL_COLS.indexOf(h) === -1; }

function appendRow_(name, obj) {
  const sh = sheet_(name);
  const headers = headersOf_(sh);
  const rng = sh.getRange(sh.getLastRow() + 1, 1, 1, headers.length);
  rng.setNumberFormats([headers.map(function (h) { return isTextCol_(h) ? '@' : 'General'; })]);
  rng.setValues([headers.map(function (h) { return obj[h] === undefined ? '' : obj[h]; })]);
}

function updateCells_(name, rowIndex, obj) {
  const sh = sheet_(name);
  const headers = headersOf_(sh);
  Object.keys(obj).forEach(function (k) {
    const c = headers.indexOf(k);
    if (c < 0) return;
    const cell = sh.getRange(rowIndex, c + 1);
    if (isTextCol_(k)) cell.setNumberFormat('@');
    cell.setValue(obj[k]);
  });
}

function deleteById_(name, id) {
  const row = readTable_(name).filter(function (r) { return String(r[SHEET_HEADERS[name][0]]) === String(id); })[0];
  if (!row) throw new Error('Not found – it may already be deleted.');
  sheet_(name).deleteRow(row._row);
}

function getSettings_() {
  const out = {};
  Object.keys(DEFAULT_SETTINGS).forEach(function (k) { out[k] = DEFAULT_SETTINGS[k]; });
  readTable_('Settings').forEach(function (r) {
    if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value === null || r.value === undefined ? '' : String(r.value);
  });
  return out;
}

/* ---------- row ➜ object ---------- */

function toBool_(v) { return v === true || /^(true|yes|1|y)$/i.test(String(v).trim()); }
function toNum_(v) { const n = Number(String(v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? 0 : n; }
function iso_(v) { return v instanceof Date ? v.toISOString() : String(v || ''); }

function toProduct_(r) {
  return {
    id: String(r.id),
    name: String(r.name || ''),
    brand: String(r.brand || ''),
    category: String(r.category || ''),
    condition: String(r.condition || ''),
    storage: String(r.storage || ''),
    color: String(r.color || ''),
    price: toNum_(r.price),
    oldPrice: toNum_(r.oldPrice),
    stock: Math.max(0, Math.floor(toNum_(r.stock))),
    badge: String(r.badge || ''),
    warranty: String(r.warranty || ''),
    description: String(r.description || ''),
    nameAr: String(r.nameAr || ''),
    descriptionAr: String(r.descriptionAr || ''),
    images: String(r.images || '').split(/[\s|,]+/).map(normalizeImageUrl_).filter(Boolean),
    specs: String(r.specs || '').split(/\n|\|/).map(function (line) {
      const i = line.indexOf(':');
      return i > 0 ? { k: line.slice(0, i).trim(), v: line.slice(i + 1).trim() } : null;
    }).filter(function (s) { return s && s.k && s.v; }),
    // a row with an empty "active" cell counts as live so hand-typed rows just work
    active: r.active === '' || r.active === undefined ? true : toBool_(r.active),
    featured: toBool_(r.featured),
    createdAt: iso_(r.createdAt),
    updatedAt: iso_(r.updatedAt),
  };
}

function toOrder_(r) {
  let items = [];
  try { items = JSON.parse(r.items || '[]'); } catch (e) { items = []; }
  return {
    id: String(r.id), createdAt: iso_(r.createdAt), status: String(r.status || 'New'),
    name: String(r.name || ''), phone: String(r.phone || ''), email: String(r.email || ''),
    method: String(r.method || ''), emirate: String(r.emirate || ''), address: String(r.address || ''), notes: String(r.notes || ''),
    items: items, subtotal: toNum_(r.subtotal), delivery: toNum_(r.delivery), total: toNum_(r.total), payment: String(r.payment || ''),
    userId: String(r.userId || ''), history: parseHistory_(r.history), trackingNote: String(r.trackingNote || ''),
    extra: parseJsonList_(r.extra),
  };
}

function toRequest_(r) {
  return {
    id: String(r.id), createdAt: iso_(r.createdAt), status: String(r.status || 'New'), type: String(r.type || ''),
    name: String(r.name || ''), phone: String(r.phone || ''), device: String(r.device || ''), storage: String(r.storage || ''),
    condition: String(r.condition || ''), battery: String(r.battery || ''), expected: String(r.expected || ''), message: String(r.message || ''),
    userId: String(r.userId || ''), quoteAmount: toNum_(r.quoteAmount), quoteNote: String(r.quoteNote || ''),
    quoteExpires: iso_(r.quoteExpires), quotedAt: iso_(r.quotedAt), response: String(r.response || ''), history: parseHistory_(r.history),
    images: String(r.images || '').split(/[\s|,]+/).map(normalizeImageUrl_).filter(Boolean), extra: parseJsonList_(r.extra),
    handover: String(r.handover || ''), location: parseJsonObj_(r.location), category: String(r.category || ''),
  };
}

/* ---------- misc helpers ---------- */

function parseJsonObj_(v) {
  try { const o = JSON.parse(v || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; }
}

/** City names the admin allows for home visits (Website ▸ Home visits). Falls back to the UAE defaults. */
function allowedCities_() { return allowedList_('cities', DEFAULT_CITIES); }
function allowedSlots_() { return allowedList_('slots', DEFAULT_SLOTS); }

function allowedList_(key, fallback) {
  const cfg = getSiteConfig_();
  if (cfg && Array.isArray(cfg[key])) {
    return cfg[key].map(function (c) { return c && typeof c === 'object' ? [String(c.en || '').trim(), String(c.ar || '').trim()] : []; })
      .reduce(function (a, p) { return a.concat(p); }, []).filter(Boolean);
  }
  return fallback;
}

function parseJsonList_(v) {
  try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}

/** Turns Google Drive share links into embeddable image links; leaves other URLs alone. */
function normalizeImageUrl_(u) {
  u = String(u || '').trim();
  if (!u) return '';
  const m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || u.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/);
  if (m) return 'https://lh3.googleusercontent.com/d/' + m[1] + '=w1100';
  return /^https?:\/\//i.test(u) ? u : '';
}

/** Strips characters that could make a spreadsheet treat user text as a formula. */
function clean_(v, max, allowLeading) {
  let s = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (!allowLeading) s = s.replace(/^[=+\-@\s]+/, '');
  return s.slice(0, max || 200);
}

function cleanPhone_(v) {
  const s = String(v || '').trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15 || !/^[+\d\s()\-]+$/.test(s)) return '';
  return s.slice(0, 20);
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function bust_() { CacheService.getScriptCache().remove('bootstrap'); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function toast_(msg) {
  try { ss_().toast(msg, 'BARQ Store', 8); } catch (e) { Logger.log(msg); }
}

function getImageFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('IMAGE_FOLDER_ID');
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (e) { /* recreate below */ }
  }
  const folder = DriveApp.createFolder(IMAGE_FOLDER_NAME);
  props.setProperty('IMAGE_FOLDER_ID', folder.getId());
  return folder;
}


/* ============================================================
 *  CUSTOMER ACCOUNTS  (signup · login · profile · tracking · quotes)
 * ============================================================ */

function authErr_(msg) {
  const e = new Error(msg || 'Please log in again.');
  e.code = 'AUTH';
  return e;
}

function tokenSecret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('TOKEN_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('TOKEN_SECRET', s);
  }
  return s;
}

function b64_(x) { return Utilities.base64EncodeWebSafe(x); }

/** Signed, stateless login token: payload.signature (valid 30 days). */
function signUserToken_(uid, passHash) {
  // "v" ties the token to the current password – changing / resetting the password signs out every old session
  const payload = b64_(JSON.stringify({ u: uid, e: Date.now() + USER_TOKEN_DAYS * 86400000, v: String(passHash || '').slice(0, 12) }));
  const sig = b64_(Utilities.computeHmacSha256Signature(payload, tokenSecret_()));
  return payload + '.' + sig;
}

function decodeUserToken_(token) {
  const t = String(token || '');
  const i = t.indexOf('.');
  if (i < 1) throw authErr_();
  const payload = t.slice(0, i);
  const sig = t.slice(i + 1);
  if (!safeEq_(sig, b64_(Utilities.computeHmacSha256Signature(payload, tokenSecret_())))) throw authErr_();
  let d;
  try { d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(payload)).getDataAsString()); } catch (e) { throw authErr_(); }
  if (!d || !d.u || d.e < Date.now()) throw authErr_();
  return d;
}

function verifyUserToken_(token) { return decodeUserToken_(token).u; }

function userRowFromToken_(token) {
  const d = decodeUserToken_(token);
  const row = readTable_('Users').filter(function (r) { return String(r.id) === String(d.u); })[0];
  if (!row || String(d.v || '') !== String(row.passHash).slice(0, 12)) throw authErr_();
  return row;
}

/** Used when a logged-in customer places an order/request. A bad token just means "guest". */
function optionalUserId_(token) {
  if (!token) return '';
  try { return String(userRowFromToken_(token).id); } catch (e) { return ''; }
}

function isAdminRow_(row) { return String(row.role || '').toLowerCase() === 'admin'; }

/** Every admin action goes through here: valid login token AND role = admin (re-read from the sheet each time). */
function requireAdmin_(token) {
  const row = userRowFromToken_(token);
  if (!isAdminRow_(row)) {
    const e = new Error('Your account does not have admin access.');
    e.code = 'FORBIDDEN';
    throw e;
  }
  return row;
}

function setUserRole_(actor, id, role) {
  if (role !== 'admin' && role !== 'user') throw new Error('Invalid role.');
  const row = readTable_('Users').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Customer not found.');
  if (role === 'user') {
    if (String(row.id) === String(actor.id)) throw new Error('You cannot remove your own admin access.');
    const admins = readTable_('Users').filter(isAdminRow_).length;
    if (isAdminRow_(row) && admins < 2) throw new Error('At least one admin is required.');
  }
  updateCells_('Users', row._row, { role: role });
  return {};
}

function deleteUser_(actor, id) {
  if (String(id) === String(actor.id)) throw new Error('You cannot delete your own account.');
  const row = readTable_('Users').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Customer not found.');
  if (isAdminRow_(row)) throw new Error('Remove admin access first, then delete this account.');
  sheet_('Users').deleteRow(row._row);
  return {};
}

function pwHash_(salt, pw) {
  let h = salt + ':' + pw;
  for (let i = 0; i < PW_ROUNDS; i++) h = hash_(h, pw + i);
  return h;
}

function toUser_(r) {
  return { id: String(r.id), createdAt: iso_(r.createdAt), name: String(r.name || ''), email: String(r.email || ''), phone: String(r.phone || ''), address: String(r.address || ''), emirate: String(r.emirate || ''), role: String(r.role || '').toLowerCase() === 'admin' ? 'admin' : 'user' };
}

function last9_(v) { return String(v || '').replace(/\D/g, '').slice(-9); }

function parseHistory_(v) {
  try {
    const h = JSON.parse(v || '[]');
    return Array.isArray(h) ? h : [];
  } catch (e) { return []; }
}

function pushHistory_(current, status, note) {
  const h = parseHistory_(current);
  const entry = { status: status, at: new Date().toISOString() };
  if (note) entry.note = clean_(note, 200, true);
  h.push(entry);
  return JSON.stringify(h);
}

function userSignup_(b) {
  const name = clean_(b.name, 80);
  const email = clean_(b.email, 120).toLowerCase();
  const phone = cleanPhone_(b.phone);
  const pw = String(b.password || '');
  if (name.length < 2) throw new Error('Please enter your full name.');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email address.');
  if (!phone) throw new Error('Please enter a valid phone number.');
  if (pw.length < 8 || pw.length > 100) throw new Error('Password must be at least 8 characters.');
  const cache = CacheService.getScriptCache();
  if (Number(cache.get('signup_n') || 0) >= 30) throw new Error('Too many sign-ups right now. Please try again in a little while.');
  return withLock_(function () {
    const users = readTable_('Users');
    if (users.some(function (u) { return String(u.email).toLowerCase() === email; })) throw new Error('An account with this email already exists. Please log in.');
    if (users.some(function (u) { return last9_(u.phone) === last9_(phone); })) throw new Error('An account with this phone number already exists. Please log in.');
    const id = 'U' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
    const salt = Utilities.getUuid();
    const passHash = pwHash_(salt, pw);
    appendRow_('Users', { id: id, createdAt: new Date().toISOString(), name: name, email: email, phone: phone, address: '', emirate: '', role: 'user', salt: salt, passHash: passHash });
    cache.put('signup_n', String(Number(cache.get('signup_n') || 0) + 1), 3600);
    return { token: signUserToken_(id, passHash), user: toUser_(readTable_('Users').filter(function (r) { return String(r.id) === id; })[0]) };
  });
}

function userLogin_(b) {
  const ident = clean_(b.identifier, 120).toLowerCase();
  const pw = String(b.password || '');
  if (!ident || !pw) throw new Error('Enter your email or phone and password.');
  const cache = CacheService.getScriptCache();
  const key = 'ul_' + ident.replace(/[^a-z0-9]/g, '').slice(0, 60);
  const fails = Number(cache.get(key) || 0);
  if (fails >= 6) throw new Error('Too many failed attempts. Try again in 15 minutes.');
  const digits = last9_(ident);
  const row = readTable_('Users').filter(function (u) {
    return String(u.email).toLowerCase() === ident || (/^[+\d\s()\-]+$/.test(ident) && digits.length === 9 && last9_(u.phone) === digits);
  })[0];
  if (!row || !safeEq_(pwHash_(String(row.salt), pw), String(row.passHash))) {
    cache.put(key, String(fails + 1), 900);
    throw new Error('Incorrect email/phone or password.');
  }
  cache.remove(key);
  return { token: signUserToken_(String(row.id), row.passHash), user: toUser_(row) };
}

function userMe_(token) {
  const row = userRowFromToken_(token);
  const byNewest = function (a, c) { return String(c.createdAt).localeCompare(String(a.createdAt)); };
  return {
    user: toUser_(row),
    orders: readTable_('Orders').filter(function (o) { return String(o.userId) === String(row.id); }).map(toOrder_).sort(byNewest),
    requests: readTable_('Requests').filter(function (o) { return String(o.userId) === String(row.id); }).map(toRequest_).sort(byNewest),
  };
}

function userUpdate_(token, p) {
  const row = userRowFromToken_(token);
  const name = clean_(p.name, 80);
  const phone = cleanPhone_(p.phone);
  if (name.length < 2) throw new Error('Please enter your full name.');
  if (!phone) throw new Error('Please enter a valid phone number.');
  const clash = readTable_('Users').some(function (u) { return String(u.id) !== String(row.id) && last9_(u.phone) === last9_(phone); });
  if (clash) throw new Error('That phone number is used by another account.');
  updateCells_('Users', row._row, { name: name, phone: phone, address: clean_(p.address, 300), emirate: clean_(p.emirate, 40) });
  return { user: toUser_(readTable_('Users').filter(function (r) { return String(r.id) === String(row.id); })[0]) };
}

function userChangePassword_(token, current, next) {
  const row = userRowFromToken_(token);
  if (!safeEq_(pwHash_(String(row.salt), String(current || '')), String(row.passHash))) throw new Error('Your current password is incorrect.');
  const pw = String(next || '');
  if (pw.length < 8 || pw.length > 100) throw new Error('New password must be at least 8 characters.');
  const salt = Utilities.getUuid();
  const newHash = pwHash_(salt, pw);
  updateCells_('Users', row._row, { salt: salt, passHash: newHash });
  return { token: signUserToken_(String(row.id), newHash) }; // old sessions (other devices) stop working
}

/** Guest tracking: reference number + the phone number used on the order/request. */
function trackLookup_(id, phone) {
  const ref = clean_(id, 20).toUpperCase();
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('track_fails') || 0);
  if (fails >= 40) throw new Error('Too many lookups. Please try again in a few minutes.');
  const isOrder = ref.indexOf('BQ-') === 0;
  const isReq = ref.indexOf('RQ-') === 0;
  const table = isOrder ? 'Orders' : isReq ? 'Requests' : '';
  const row = table ? readTable_(table).filter(function (r) { return String(r.id).toUpperCase() === ref; })[0] : null;
  if (!row || last9_(row.phone).length < 9 || last9_(row.phone) !== last9_(phone)) {
    cache.put('track_fails', String(fails + 1), 600);
    throw new Error('We could not find a match. Check the reference number and the phone number you used.');
  }
  return isOrder ? { kind: 'order', item: toOrder_(row) } : { kind: 'request', item: toRequest_(row) };
}

function respondQuote_(b) {
  const response = b.response === 'Accepted' ? 'Accepted' : b.response === 'Declined' ? 'Declined' : '';
  if (!response) throw new Error('Invalid response.');
  const row = readTable_('Requests').filter(function (r) { return String(r.id) === String(b.id); })[0];
  if (!row) throw new Error('Request not found.');
  let allowed = false;
  if (b.userToken) allowed = String(row.userId) !== '' && String(row.userId) === String(userRowFromToken_(b.userToken).id);
  else allowed = last9_(row.phone).length === 9 && last9_(row.phone) === last9_(b.phone);
  if (!allowed) throw new Error('You are not allowed to respond to this quote.');
  if (row.status !== 'Quoted') throw new Error('This quote is no longer open.');
  const exp = iso_(row.quoteExpires);
  if (exp && new Date(exp).getTime() < Date.now()) throw new Error('This quote has expired. Please contact us for a new one.');
  let handover = '';
  let location = '';
  let note = 'Customer ' + response.toLowerCase() + ' the quote';
  if (response === 'Accepted') {
    handover = b.handover === 'home' ? 'home' : 'shop';
    if (handover === 'home') {
      const l = b.location || {};
      const city = clean_(l.city, 40);
      if (allowedCities_().indexOf(city) === -1) throw new Error('Please choose your city from the list.');
      const cfg = getSiteConfig_();
      const maxDays = Math.min(30, Math.max(1, Math.floor(Number(cfg && cfg.visitDays)) || 7));
      const uae = Date.now() + 4 * 3600000; // UAE time (UTC+4)
      const today = new Date(uae).toISOString().slice(0, 10);
      const last = new Date(uae + maxDays * 86400000).toISOString().slice(0, 10);
      const date = String(l.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > last) throw new Error('Please choose a visit day from the list.');
      const slot = clean_(l.slot, 40);
      const slots = allowedSlots_();
      if (slots.length && slots.indexOf(slot) === -1) throw new Error('Please choose a time slot from the list.');
      const loc = { city: city, street: clean_(l.street, 80), address: clean_(l.address, 160), plot: clean_(l.plot, 30), floor: clean_(l.floor, 20), date: date, slot: slots.length ? slot : '' };
      if (loc.street.length < 2 || loc.address.length < 4 || !loc.plot) throw new Error('Please fill in your street, address and plot number.');
      location = JSON.stringify(loc);
      note += ' – home visit';
    } else note += ' – will visit the shop';
  }
  updateCells_('Requests', row._row, { status: response, response: response, handover: handover, location: location, history: pushHistory_(row.history, response, note) });
  return {};
}

function resetUserPassword_(id) {
  const row = readTable_('Users').filter(function (r) { return String(r.id) === String(id); })[0];
  if (!row) throw new Error('Customer not found.');
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let temp = '';
  for (let i = 0; i < 10; i++) temp += chars.charAt(Math.floor(Math.random() * chars.length));
  const salt = Utilities.getUuid();
  updateCells_('Users', row._row, { salt: salt, passHash: pwHash_(salt, temp) });
  return { password: temp };
}
