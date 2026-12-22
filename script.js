// ===== PENGATURAN =====
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbyy2yNom243Xy96BBkH5oQgTf67cq_ysoZd80-KathyXBExx1nPibawvdjHqlKhMF6Qjg/exec';
const NAMA_KEDAI = 'Kedai Bakor';
const PIN_KASIR = '1234';

// ===== MENU =====
const M = (cat, id, nama, harga, ket = '', img = id) => ({ cat, id, nama, harga, ket, img });
const B = (id, nama, harga, ket) => M('Bakmie', id, nama, harga, ket, 'bakmie');
const MENU = [
  B('b1', 'Bakmie Original', 25000, 'Bakmie dengan ayam torch, smoky and juicy'),
  B('b2', 'Bakmie Bakso', 30000, 'Bakmie ayam torch dengan bakso'),
  B('b3', 'Bakmie Ayam Sambal Matah', 35000, 'Bakmie ayam torch dengan sambal matah'),
  B('b4', 'Bakmie Ayam Mozzarella', 33000, 'Bakmie ayam torch dengan lelehan mozzarella'),
  B('b5', 'Bakmie Komplit', 42000, 'Bakmie ayam torch dengan semua topping'),
  M('Nasi', 'ayam-bakar', 'Ayam Bakar', 35000),
  M('Nasi', 'soto-ayam', 'Soto Ayam', 28000),
  M('Nasi', 'pecel-ayam', 'Pecel Ayam', 30000),
  M('Nasi', 'pecel-lele', 'Pecel Lele', 28000),
  M('Nasi', 'nasi', 'Nasi', 8000),
  M('Minuman', 'matcha-latte', 'Matcha Latte', 25000),
  M('Minuman', 'chocolate', 'Chocolate', 25000),
  M('Minuman', 'coffee-gula-aren', 'Coffee Gula Aren', 25000),
  M('Minuman', 'ice-tea', 'Ice Tea', 12000),
  M('Dessert', 'klepon', 'Klepon', 18000),
  M('Dessert', 'ice-cream', 'Ice Cream', 22000),
  M('Dessert', 'roti-bakar', 'Roti Bakar', 22000),
  M('Dessert', 'pisang-bakar', 'Pisang Bakar', 22000)
];
const STATUS = ['Pesanan Diterima', 'Sedang Disiapkan', 'Siap Diambil'];
const BANNER = { judul: 'Bakmie Ayam Torch', sub: 'Smoky, gurih, porsi mantap', tombol: 'Lihat Menu', kecil: 'Untuk periode hari ini saja', promo: 'BUY 2 BAKMIE GET 1 ICE CREAM' };
const FIELD = [['judul', 'Slide 1: judul', 30], ['sub', 'Slide 1: kalimat bawah', 45], ['tombol', 'Slide 1: tulisan tombol', 16], ['kecil', 'Slide 2: tulisan kecil', 40], ['promo', 'Slide 2: tulisan besar', 40]];
const ICON = { 'Semua Menu': '🍽️', Bakmie: '🍜', Nasi: '🍚', Minuman: '🥤', Dessert: '🍨' };

// ===== BANTUAN =====
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rp = n => 'Rp' + n.toLocaleString('id-ID');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const par = new URLSearchParams(location.search);
const kasir = par.has('kasir') || location.hash === '#kasir';
const src = n => (window.IMG && window.IMG[n]) || `img/${n}.jpg`;
const foto = m => `<img class="foto" src="${src(m.img)}" alt="${esc(m.nama)}" onerror="this.removeAttribute('src')">`;
const menu = id => MENU.find(m => m.id === id);
const habis = id => !!(data.habis || {})[id];
const orders = () => Object.values(data.orders || {}).sort((a, b) => b.waktu - a.waktu);
const total = o => (o.items || []).reduce((t, i) => t + i.harga * i.qty, 0);
const siapa = o => `Meja ${o.meja}${o.nama ? ' - ' + esc(o.nama) : ''}`;
const dipanggil = () => Date.now() < callUntil;
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e.t); e.t = setTimeout(() => e.style.display = 'none', 3000); }

// ===== KEADAAN =====
let meja = (par.get('meja') || '').replace(/\D/g, '');
let data = { orders: {}, calls: {}, habis: {}, banner: {} };
let cart = load('kb-cart', []), mine = load('kb-mine', []);
let nama = '', draft = '', slide = 0, callUntil = load('kb-call', 0);
let view = kasir ? 'daftar' : 'menu', cat = 'Semua Menu', sel = null, login = false, seen = null, audio;
let geser = Date.now();
try { nama = sessionStorage.getItem('kb-nama') || ''; meja ||= sessionStorage.getItem('kb-meja') || ''; } catch {}

// ===== PENYIMPANAN: GOOGLE SHEET =====
const STATUS_SHEET = ['Baru', 'Sedang Disiapkan', 'Siap Diambil'];
const statusKeAngka = s => Math.max(0, STATUS_SHEET.indexOf(s));
async function kirim(payload) {
  await fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(payload) });
}
async function write(path, val) {
  const k = path.split('/'), last = k.pop();
  const sudahAda = path.startsWith('orders/') && !!(data.orders || {})[last];
  let o = data;
  k.forEach(x => o = o[x] ||= {});
  if (val === null) delete o[last]; else o[last] = val;
  if (!path.startsWith('orders/') || !val) return true;
  try {
    if (sudahAda) {
      await kirim({ action: 'updateStatus', id: val.id, status: STATUS_SHEET[val.status] || 'Baru', bayar: val.bayar || '', items: val.items, total: total(val) });
    } else {
      await kirim({ action: 'create', id: val.id, jam: new Date(val.waktu).toLocaleTimeString('id-ID'),
        nama: val.nama, meja: val.meja, pesananText: val.items.map(i => `${i.qty}x ${i.nama}`).join(', '),
        items: val.items, total: total(val) });
    }
  } catch { toast('Gagal mengirim. Cek koneksi internet.'); return false; }
  return true;
}
async function sync() {
  try {
    const r = await fetch(SHEET_URL);
    const d = await r.json();
    const baru = {};
    (d.orders || []).forEach((o, i) => {
      baru[o.id] = { id: o.id, nama: o.nama, meja: String(o.meja), waktu: Date.now() - i,
        status: statusKeAngka(o.status), bayar: o.bayar || undefined, items: o.items || [] };
    });
    const berubah = JSON.stringify(Object.keys(baru)) !== JSON.stringify(Object.keys(data.orders || {}))
      || Object.values(baru).some(o => (data.orders[o.id] || {}).status !== o.status || (data.orders[o.id] || {}).bayar !== o.bayar);
    data.orders = baru;
    notify();
    if (berubah && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) render();
  } catch {}
}
function beep() {
  if (!audio) return;
  const o = audio.createOscillator(); o.frequency.value = 880; o.connect(audio.destination); o.start(); o.stop(audio.currentTime + .4);
}
function notify() {
  if (!kasir || !login) return;
  const now = Object.keys(data.orders || {});
  const baru = seen ? now.filter(x => !seen.includes(x)) : [];
  seen = now;
  if (!baru.length) return;
  beep();
  toast('Ada pesanan baru');
}

// ===== PELANGGAN =====
function vMenu() {
  const t = { ...BANNER, ...data.banner };
  const list = cat === 'Semua Menu' ? MENU : MENU.filter(m => m.cat === cat);
  return `<div class="hero" id="hero">
      <div class="slide"><img src="${src('banner-1')}" alt="Semangkuk bakmie ayam torch"><div class="teks"><h2>${esc(t.judul)}</h2><p>${esc(t.sub)}</p><button data-a="lihat">${esc(t.tombol)}</button></div></div>
      <div class="slide"><img src="${src('banner-2')}" alt="Bakmie diangkat dengan sumpit"><div class="teks"><small>${esc(t.kecil)}</small><h2>${esc(t.promo)}</h2></div></div></div>
    <div class="dots">${[0, 1].map(i => `<button class="${i === slide ? 'on' : ''}" data-a="slide" data-v="${i}" aria-label="Banner ${i + 1}"></button>`).join('')}</div>` +
    `<div class="pills">${['Semua Menu', 'Bakmie', 'Nasi', 'Minuman', 'Dessert'].map(c => `<button class="${c === cat ? 'p' : ''}" data-a="cat" data-v="${c}">${ICON[c]} ${c}</button>`).join('')}</div>
    <div class="grid">${list.map(m => `<div class="item">${foto(m)}<b>${m.nama}</b><small>${m.ket}</small><span>${rp(m.harga)}</span>
    <button class="p" data-a="add" data-v="${m.id}" ${habis(m.id) ? 'disabled' : ''}>${habis(m.id) ? 'Habis' : 'Tambah'}</button></div>`).join('')}</div>`;
}
function vCart() {
  if (!cart.length) return '<h2>Keranjang</h2><p>Keranjang masih kosong. Pilih menu dulu.</p>';
  return '<h2>Keranjang</h2>' + cart.map((c, i) => {
    const m = menu(c.id);
    if (!m) return '';
    return `<div class="card"><div class="row">${foto(m)}<div class="grow"><b>${m.nama}</b><br>${rp(m.harga)}${habis(m.id) ? ' (Habis, hapus dulu)' : ''}</div>
    <button data-a="qty" data-v="${i}" data-d="-1" aria-label="Kurangi">−</button><b>${c.qty}</b><button data-a="qty" data-v="${i}" data-d="1" aria-label="Tambah">+</button>
    <button data-a="del" data-v="${i}" aria-label="Hapus">Hapus</button></div>
    <input class="full" data-note="${i}" value="${esc(c.note)}" maxlength="150" placeholder="Catatan: pedas level 3, es teh tawar"></div>`;
  }).join('') +
    `<div class="row between"><b>Total</b><b>${rp(total({ items: cart.filter(c => menu(c.id)).map(c => ({ harga: menu(c.id).harga, qty: c.qty })) }))}</b></div>
    <input class="full" id="nomeja" inputmode="numeric" placeholder="Nomor meja" value="${meja}" ${par.get('meja') ? 'readonly' : ''}>
    <button class="p full" data-a="pesan">Pesan sekarang</button><p><small>Pembayaran di kasir, QRIS atau cash.</small></p>`;
}
const steps = s => `<div class="steps">${STATUS.map((t, i) => `<span class="${i <= s ? 'on' : ''}">${t}</span>`).join('')}</div>`;
const lines = o => (o.items || []).map(i => `<div class="row between"><span>${i.qty}× ${esc(i.nama)}${i.note ? `<br><small>Catatan: ${esc(i.note)}</small>` : ''}</span><span>${rp(i.harga * i.qty)}</span></div>`).join('');
function vMine() {
  const l = orders().filter(o => mine.includes(o.id));
  return '<h2>Pesanan saya</h2>' + (l.map(o => `<div class="card"><b>#${o.id.slice(-4)} · ${siapa(o)}</b>${lines(o)}<div class="row between"><b>Total</b><b>${rp(total(o))}</b></div>
    <small>${o.bayar ? 'Lunas (' + o.bayar + ')' : 'Belum dibayar, silakan bayar di kasir'}</small>${steps(o.status)}</div>`).join('') || '<p>Belum ada pesanan.</p>');
}

// ===== KASIR =====
const card = o => `<div class="card"><div class="row between"><b>${siapa(o)} · #${o.id.slice(-4)}</b><span>${rp(total(o))}</span></div>
  <small>${STATUS[o.status]} · ${o.bayar ? 'Lunas' : 'Belum bayar'}</small>
  <button class="p full" data-a="buka" data-v="${o.id}">Lihat detail</button></div>`;
function vDaftar() {
  const l = orders().filter(o => !o.bayar || o.status < 2);
  return '<h2>Pesanan masuk</h2>' + (l.map(card).join('') || '<p>Belum ada pesanan aktif.</p>');
}
function vDetail() {
  const o = (data.orders || {})[sel];
  if (!o) return vDaftar();
  return `<h2>Pembayaran ${siapa(o)}</h2><div class="card">${lines(o)}<div class="row between"><b>Total</b><b>${rp(total(o))}</b></div>${steps(o.status)}
    ${o.status < 2 ? `<button class="full" data-a="maju">Ubah ke: ${STATUS[o.status + 1]}</button>` : ''}</div>
    <div class="card"><b>Item gratis (promo)</b><div class="row"><select class="grow" id="gratis">${MENU.map(m => `<option value="${m.id}">${m.nama}</option>`).join('')}</select><button data-a="gratis">Tambah item gratis Rp0</button></div></div>
    ${o.bayar ? `<p>Lunas dengan ${o.bayar}.</p>` : `<div class="card"><b>Metode bayar</b><p><label><input type="radio" name="by" value="QRIS"> QRIS</label> &nbsp; <label><input type="radio" name="by" value="Cash"> Cash</label></p><button class="p full" data-a="lunas">Lunas</button></div>`}`;
}
function vKelola() {
  const t = { ...BANNER, ...data.banner };
  return `<h2>Teks banner</h2>${FIELD.map(([k, label, max]) => `<label for="b-${k}">${label}</label><input class="full" id="b-${k}" maxlength="${max}" value="${esc(t[k])}">`).join('')}
    <button class="p full" data-a="banner">Simpan banner</button>
    <h2>Stok menu</h2>${MENU.map(m => `<div class="card row between"><span>${m.nama}</span><button class="${habis(m.id) ? 'p' : ''}" data-a="habis" data-v="${m.id}">${habis(m.id) ? 'Habis · aktifkan lagi' : 'Tandai habis'}</button></div>`).join('')}`;
}
function vLaporan() {
  const l = orders().filter(o => o.bayar);
  const sum = b => l.filter(o => !b || o.bayar === b).reduce((t, o) => t + total(o), 0);
  return `<h2>Laporan hari ini</h2>${[['Total penjualan', sum()], ['Total QRIS', sum('QRIS')], ['Total cash', sum('Cash')]].map(([a, b]) => `<div class="card row between"><span>${a}</span><b>${rp(b)}</b></div>`).join('')}<p>${l.length} transaksi lunas</p>${l.map(card).join('')}`;
}
function vQR() {
  return `<h2>QR meja</h2><p>Buka halaman ini dari alamat online, lalu buat QR tiap meja dan cetak.</p><div class="row"><input id="noqr" inputmode="numeric" value="1" aria-label="Nomor meja"><button class="p" data-a="qr">Buat QR</button></div><div id="qr"></div><p id="link" style="word-break:break-all"></p>`;
}

function render() {
  $('#nama').textContent = NAMA_KEDAI;
  $('#meja').textContent = kasir ? 'Kasir' : nama ? `Halo, ${nama}${meja ? ' · Meja ' + meja : ''}` : meja ? 'Meja ' + meja : 'Tamu';
  if (!kasir && (!nama || !meja)) {
    $('#nav').style.display = 'none';
    $('#app').innerHTML = `<h2>Selamat datang</h2><label for="tamu">Nama kamu</label><input class="full" id="tamu" maxlength="30" autocomplete="given-name" value="${esc(draft || nama)}">
      ${par.get('meja') ? '' : `<label for="mejaawal">Nomor meja</label><input class="full" id="mejaawal" inputmode="numeric" value="${meja}">`}
      <p id="warn" role="alert"></p><button class="p full" id="lanjut" data-a="lanjut">Lanjut</button>`;
    cek();
    return;
  }
  if (kasir && !login) {
    $('#nav').hidden = true; $('#nav').style.display = 'none';
    $('#app').innerHTML = '<h2>Masuk kasir</h2><input id="pin" type="password" inputmode="numeric" placeholder="PIN kasir"> <button class="p" data-a="masuk">Masuk</button>';
    return;
  }
  $('#nav').style.display = 'grid';
  const tabs = kasir ? [['daftar', 'Pesanan'], ['kelola', 'Banner & stok'], ['laporan', 'Laporan'], ['qr', 'QR meja']]
    : [['menu', 'Menu'], ['keranjang', `Keranjang (${cart.reduce((t, c) => t + c.qty, 0)})`], ['saya', 'Pesanan'], ['panggil', dipanggil() ? 'Dipanggil' : 'Panggil']];
  $('#nav').innerHTML = tabs.map(([v, t]) => `<button class="${v === view ? 'p' : ''}${v === 'panggil' ? ' call' : ''}" data-a="view" data-v="${v}" ${v === 'panggil' && dipanggil() ? 'disabled' : ''}>${t}</button>`).join('');
  $('#app').innerHTML = { menu: vMenu, keranjang: vCart, saya: vMine, daftar: vDaftar, detail: vDetail, kelola: vKelola, laporan: vLaporan, qr: vQR }[view]();
  const h = $('#hero');
  if (h) { h.scrollLeft = slide * h.clientWidth; h.onscroll = () => { geser = Date.now(); slide = Math.round(h.scrollLeft / h.clientWidth); document.querySelectorAll('.dots button').forEach((d, i) => d.classList.toggle('on', i === slide)); }; }
}

// ===== AKSI =====
let busy = false;
async function act(a, v, el) {
  const o = () => structuredClone(data.orders[sel]);
  if (a === 'view') { if (v === 'panggil') return panggil(); view = v; scrollTo(0, 0); }
  else if (a === 'cat') cat = v;
  else if (a === 'slide') { const h = $('#hero'); h.scrollTo({ left: v * h.clientWidth, behavior: 'smooth' }); return; }
  else if (a === 'lanjut') {
    nama = $('#tamu').value.trim(); if ($('#mejaawal')) meja = $('#mejaawal').value.replace(/\D/g, '');
    try { sessionStorage.setItem('kb-nama', nama); sessionStorage.setItem('kb-meja', meja); } catch {}
  }
  else if (a === 'add') { const c = cart.find(c => c.id === v && !c.note); c ? c.qty++ : cart.push({ id: v, qty: 1, note: '' }); toast(menu(v).nama + ' masuk keranjang'); }
  else if (a === 'qty') { cart[v].qty += +el.dataset.d; if (cart[v].qty < 1) cart.splice(v, 1); }
  else if (a === 'del') { cart.splice(v, 1); }
  else if (a === 'pesan') {
    meja = $('#nomeja').value.replace(/\D/g, '');
    if (!meja) return toast('Isi nomor meja dulu');
    await sync();
    if (cart.some(c => habis(c.id))) { render(); return toast('Ada menu yang habis. Hapus dari keranjang.'); }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ok = await write('orders/' + id, { id, nama, meja, waktu: Date.now(), status: 0, items: cart.map(c => ({ nama: menu(c.id).nama, harga: menu(c.id).harga, qty: c.qty, note: c.note })) });
    if (!ok) return;
    mine.push(id); save('kb-mine', mine); cart = []; view = 'saya';
  }
  else if (a === 'masuk') { if ($('#pin').value !== PIN_KASIR) return toast('PIN salah'); login = true; audio = new AudioContext(); notify(); }
  else if (a === 'buka') { sel = v; view = 'detail'; }
  else if (a === 'maju') { await sync(); const x = o(); x.status = Math.min(2, x.status + 1); await write('orders/' + sel, x); }
  else if (a === 'gratis') { await sync(); const x = o(); x.items.push({ nama: menu($('#gratis').value).nama + ' (GRATIS)', harga: 0, qty: 1, note: '' }); if (await write('orders/' + sel, x)) toast('Item gratis dicatat'); }
  else if (a === 'lunas') {
    const by = $('input[name=by]:checked');
    if (!by) return toast('Pilih QRIS atau Cash dulu');
    await sync(); const x = o(); x.bayar = by.value; x.lunasAt = Date.now();
    if (await write('orders/' + sel, x)) toast('Pembayaran lunas');
  }
  else if (a === 'banner') { const t = Object.fromEntries(FIELD.map(([k]) => [k, $('#b-' + k).value.trim()])); if (await write('banner', t)) toast('Banner disimpan'); }
  else if (a === 'lihat') { $('.pills').scrollIntoView({ behavior: 'smooth' }); return; }
  else if (a === 'habis') await write('habis/' + v, habis(v) ? null : true);
  else if (a === 'selesai') await write('calls/' + v, null);
  else if (a === 'qr') {
    const url = location.href.split(/[?#]/)[0] + '?meja=' + ($('#noqr').value.replace(/\D/g, '') || 1);
    $('#qr').innerHTML = ''; $('#link').textContent = url;
    if (window.QRCode) new QRCode($('#qr'), { text: url, width: 220, height: 220 });
    return;
  }
  save('kb-cart', cart);
  render();
}
function cek() {
  const n = $('#tamu').value.trim(), m = $('#mejaawal') ? $('#mejaawal').value.replace(/\D/g, '') : meja;
  $('#lanjut').disabled = n.length < 2 || !m;
  $('#warn').textContent = n.length < 2 ? 'Isi nama dulu ya' : !m ? 'Isi nomor meja ya' : '';
}
async function panggil() {
  if (dipanggil()) return;
  const t = Date.now();
  if (!await write(`calls/meja${meja}_${t}`, { meja, nama, waktu: t })) return;
  callUntil = t + 60000; save('kb-call', callUntil);
  setTimeout(render, 60100);
  toast('Pelayan dipanggil untuk Meja ' + meja);
  render();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || busy) return;
  busy = true;
  try { await act(b.dataset.a, b.dataset.v, b); } finally { busy = false; }
});
document.addEventListener('input', e => { if (e.target.id === 'tamu' || e.target.id === 'mejaawal') { draft = $('#tamu').value; cek(); } if (e.target.dataset.note) { cart[e.target.dataset.note].note = e.target.value; save('kb-cart', cart); } });
if (dipanggil()) setTimeout(render, callUntil - Date.now() + 100);
setInterval(() => {
  const h = $('#hero');
  if (h && Date.now() - geser >= 4000) { geser = Date.now(); h.scrollTo({ left: (slide + 1) % 2 * h.clientWidth, behavior: 'smooth' }); }
}, 500);
render();
sync();
setInterval(sync, 3000);
