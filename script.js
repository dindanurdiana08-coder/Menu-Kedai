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
const STATUS = ['Pesanan Diterima', 'Sedang Dibuat', 'Diantar ke Meja'];
const BANNER = { judul: 'Menu Best Seller', sub: 'Smoky, gurih, porsi mantap', tombol: 'Lihat Menu', kecil: 'Untuk periode hari ini saja', promo: 'BUY 2 BAKMIE GET 1 ICE CREAM' };
const FIELD = [['judul', 'Slide 1: judul', 30], ['sub', 'Slide 1: kalimat bawah', 45], ['tombol', 'Slide 1: tulisan tombol', 16], ['kecil', 'Slide 2: tulisan kecil', 40], ['promo', 'Slide 2: tulisan besar', 40]];
const ICON = { 'Semua Menu': '🍽️', Bakmie: '🍜', Nasi: '🍚', Minuman: '🥤', Dessert: '🍨' };

// Isi jam buka & alamat di sini (website lama belum punya datanya)
const JAM_BUKA = '';
const ALAMAT = '';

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
function toast(t) { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(e.t); e.t = setTimeout(() => e.style.display = 'none', 3000); }

// ===== KEADAAN =====
let meja = (par.get('meja') || '').replace(/\D/g, '');
let metode = load('kb-metode', 'kasir'), pesananSaya = load('kb-orders', []), lang = 'id', faq = [false, false];
let data = { orders: {}, calls: {}, habis: {}, banner: {} };
let cart = load('kb-cart', []);
let nama = load('kb-nama', ''), slide = 0;
const no2 = m => /^\d+$/.test(m || '') ? String(m).padStart(2, '0') : '-';
const KAT = { Bakmie: 'M3 12h18a9 8 0 01-18 0zM7 9c2-2 0-3 2-6M12 9c2-2 0-3 2-6', Nasi: 'M3 13h18a9 7 0 01-18 0zM5 13a7 7 0 0114 0', Minuman: 'M6 8h12l-2 13H8zM5 8h14M12 8l2-6h3', Dessert: 'M7 11a5 5 0 1110 0zM7 11l5 11 5-11' };
const kepala = judul => `<div class="atas"><button class="bulat" data-a="view" data-v="menu" aria-label="Kembali">${SVG('M15 5l-7 7 7 7')}</button><h2>${judul}</h2></div>`;
let view = kasir ? 'daftar' : 'menu', cat = 'Bakmie', sel = null, login = false, seen = null, audio;
let geser = Date.now();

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
        nama: val.nama, meja: val.meja, pesananText: val.items.map(i => `${i.qty}x ${i.nama}`).join(', ') + (val.metode === 'qris' ? ' [Bayar: QRIS]' : ''),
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
const jumlah = id => cart.filter(c => c.id === id).reduce((t, c) => t + c.qty, 0);
function kontrol(id) {
  if (habis(id)) return '<span class="habis">Habis</span>';
  const n = jumlah(id);
  return n ? `<div class="stepper"><button data-a="kurang" data-v="${id}" aria-label="Kurangi">−</button><b>${n}</b><button data-a="add" data-v="${id}" aria-label="Tambah">+</button></div>`
    : `<button class="tambah" data-a="add" data-v="${id}">+ Tambah</button>`;
}
function vMenu() {
  const t = { ...BANNER, ...data.banner };
  const list = MENU.filter(m => m.cat === cat);
  return `<div class="hero" id="hero">
      <div class="slide"><img src="${src('banner-1')}" alt="Semangkuk bakmie ayam torch"><div class="teks"><h2>${esc(t.judul)}</h2><p>${esc(t.sub)}</p><button data-a="lihat">${esc(t.tombol)}</button></div></div>
      <div class="slide"><img src="${src('banner-2')}" alt="Bakmie diangkat dengan sumpit"><div class="teks"><small>${esc(t.kecil)}</small><h2>${esc(t.promo)}</h2></div></div></div>
    <div class="dots">${[0, 1].map(i => `<button class="${i === slide ? 'on' : ''}" data-a="slide" data-v="${i}" aria-label="Banner ${i + 1}"></button>`).join('')}</div>` +
    `<div class="pills">${Object.keys(KAT).map(c => `<button class="${c === cat ? 'on' : ''}" data-a="cat" data-v="${c}"><i>${SVG(KAT[c])}</i>${c}</button>`).join('')}</div>
    <div class="grid">${list.map(m => `<div class="item">${foto(m)}<b>${m.nama}</b><small>${m.ket}</small><span>${rp(m.harga)}</span>
    ${kontrol(m.id)}</div>`).join('')}</div>`;
}
const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const TONG = SVG('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5');
const namaMetode = m => m === 'qris' ? 'Bayar di Aplikasi QRIS' : 'Bayar di Kasir';
function vCart() {
  const isi = cart.filter(c => menu(c.id));
  const jml = total({ items: isi.map(c => ({ harga: menu(c.id).harga, qty: c.qty })) });
  return kepala('Keranjang Saya') + (cart.map((c, i) => {
    const m = menu(c.id);
    if (!m) return '';
    return `<div class="card baris">${foto(m)}<div class="grow"><b>${m.nama}</b><br><span class="harga">${rp(m.harga)}</span>${habis(m.id) ? ' (Habis, hapus dulu)' : ''}
    <div class="row between"><div class="pil"><button data-a="qty" data-v="${i}" data-d="-1" aria-label="Kurangi">−</button><b>${c.qty}</b><button data-a="qty" data-v="${i}" data-d="1" aria-label="Tambah">+</button></div>
    <button class="ikon" data-a="del" data-v="${i}" aria-label="Hapus ${m.nama}">${TONG}</button></div></div>
    <input class="full" data-note="${i}" value="${esc(c.note)}" maxlength="150" placeholder="Catatan: pedas level 3, es teh tawar"></div>`;
  }).join('') || '<p class="card">Keranjang masih kosong. Pilih menu dulu.</p>') +
    `<button class="full garis" data-a="view" data-v="menu">+ Tambah menu lain</button>
    <div class="bayar">${['kasir', 'qris'].map(k => `<button class="${metode === k ? 'dipilih' : ''}" aria-pressed="${metode === k}" data-a="metode" data-v="${k}"><i class="radio"></i><span class="grow">${namaMetode(k)}</span>${k === 'qris' ? '<em>QRIS</em>' : SVG('M4 11h16v9H4zM7 11V5h6v6M8 15h.01M12 15h.01M16 15h.01')}</button>`).join('')}</div>
    ${metode === 'qris' && isi.length ? `<div class="card">${blokQris(jml)}</div>` : ''}
    <div class="jumlah"><div class="row between"><span>Subtotal</span><span>${rp(jml)}</span></div><div class="row between total"><b>Total</b><b class="harga">${rp(jml)}</b></div></div>
    <label for="pemesan"><b>Nama Pemesan</b> <small>(opsional)</small></label><input class="full" id="pemesan" maxlength="30" autocomplete="given-name" placeholder="Tamu" value="${esc(nama)}">
    <button class="p full besar" data-a="pesan" ${isi.length ? '' : 'disabled'}>Pesan Sekarang</button>`;
}
const blokQris = jml => `<div class="qris"><img src="img/qris.jpg" alt="QRIS Kedai Bakor"><h3>Scan QR untuk membayar</h3><small>Total yang harus dibayar</small><b class="nominal">${rp(jml)}</b></div>`;
function tampilQris(jml) {
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div class="card" role="dialog" aria-label="QRIS">${blokQris(jml)}<button class="p full besar" data-a="tutup">Tutup</button></div>`;
  document.body.append(d);
}
function vMine() {
  pesananSaya.forEach(o => { const s = (data.orders || {})[o.id]; if (s) { o.status = s.status; o.bayar = s.bayar; } });
  save('kb-orders', pesananSaya);
  const LANGKAH = ['M5 12l5 5 9-10', 'M5 9h12v5a6 6 0 01-12 0zM17 10h2a2 2 0 010 5h-2', 'M3 18h18M5 18a7 7 0 0114 0M12 8v3'];
  return kepala('Pesanan Saya') + (pesananSaya.length ? '' : `<div class="kosong"><i>${SVG('M8 4H6v17h12V4h-2M9 3h6v3H9zM9 11h6M9 14h6M9 17h4')}</i><h2>Belum ada pesanan</h2><p>Yuk, lihat menu dan pesan makanan favoritmu.</p><button class="p besar" data-a="view" data-v="menu">Lihat Menu →</button></div>`) +
    [...pesananSaya].reverse().map(o => `<div class="card"><div class="row between"><span class="lencana">${STATUS[o.status]}</span><span class="estimasi">${SVG('M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l3 2')}<span><small>Estimasi</small><br><b>10-15 menit</b></span></span></div>
    <div class="alur">${STATUS.map((t, i) => `<div class="${i < o.status ? 'lewat' : i === o.status ? 'kini' : ''}"><i>${SVG(LANGKAH[i < o.status ? 0 : i])}</i><b>${t}</b><small>${i < o.status ? 'Selesai' : i === o.status ? 'Proses sekarang' : 'Menunggu'}</small></div>`).join('')}</div></div>
    <div class="card meja"><small>Nomor Meja</small><br><b>Meja ${no2(o.meja)} - ${esc(o.nama || 'Tamu')}</b></div>
    <div class="row between"><h3>Daftar Item</h3><span class="harga">${o.items.length} item</span></div>
    ${o.items.map(i => { const m = MENU.find(x => x.nama === i.nama); return `<div class="card row">${m ? foto(m) : ''}<div class="grow"><b>${esc(i.nama)}</b>${i.note ? `<br><small>${esc(i.note)}</small>` : ''}<br><span class="qty">x${i.qty}</span></div><div class="kanan"><b>${rp(i.harga)}</b><br><small>${rp(i.harga * i.qty)}</small></div></div>`; }).join('')}
    <div class="card"><div class="row between"><span><small>Metode Pembayaran</small><br><b>${namaMetode(o.metode)}</b></span><span class="lencana ${o.bayar ? 'lunas' : 'belum'}">${o.bayar ? '✓ Lunas' : 'Belum dibayar'}</span></div><hr>
    <div class="row between"><span>Subtotal</span><span>${rp(total(o))}</span></div><div class="row between total"><b>Total Harga</b><b class="harga">${rp(total(o))}</b></div>
    ${o.metode === 'qris' && !o.bayar ? '<button class="full garis" data-a="qris" data-v="${o.id}">Tampilkan QRIS</button>' : ''}</div>`).join('') +
    (pesananSaya.length ? '<button class="p full besar" data-a="view" data-v="menu">+ Tambah Menu Lagi</button>' : '');
}

// ===== HALAMAN BANTUAN =====
const TEKS = {
  id: { judul: 'Bantuan', sub: 'Tim kami akan segera datang ke meja kamu', umum: 'Pertanyaan Umum', ketuk: 'Ketuk untuk melihat jawaban', panggil: 'Panggil Pelayan', toast: 'Pelayan dipanggil, mohon tunggu sebentar', jam: 'Jam buka', alamat: 'Alamat', kosong: 'Belum tersedia',
    faq: [['Cara pesan gimana?', 'Pilih menu lalu klik + Tambah. Buka Keranjang, cek pesanan, pilih cara bayar, lalu klik Pesan Sekarang.'],
      ['Cara bayar di kasir / QRIS gimana?', 'Bayar di Kasir: pesan dulu, lalu bayar di kasir (tunai atau QRIS). Bayar di Aplikasi QRIS: klik Pesan Sekarang, lalu scan gambar QRIS yang muncul.']],
    nav: ['Menu', 'Keranjang', 'Pesanan', 'Bantuan'], tag: 'MAKANAN • MINUMAN • SANTAPAN', meja: 'Meja' },
  en: { judul: 'Help', sub: 'Our team will come to your table shortly', umum: 'Common Questions', ketuk: 'Tap to see the answer', panggil: 'Call Waiter', toast: 'Waiter called, please wait a moment', jam: 'Opening hours', alamat: 'Address', kosong: 'Not available yet',
    faq: [['How do I order?', 'Pick a dish and tap + Tambah (Add). Open Cart, check your order, choose how to pay, then tap Pesan Sekarang (Order Now).'],
      ['How do I pay at the cashier / with QRIS?', 'Pay at cashier: order first, then pay at the cashier (cash or QRIS). Pay in app with QRIS: tap Pesan Sekarang (Order Now), then scan the QRIS image that appears.']],
    nav: ['Menu', 'Cart', 'Orders', 'Help'], tag: 'FOOD • DRINKS • TREATS', meja: 'Table' }
};
function vBantuan() {
  const t = TEKS[lang];
  return `<div class="row between judul"><h2>${t.judul}</h2><div class="bahasa">${['id', 'en'].map(l => `<button class="${lang === l ? 'p' : ''}" data-a="lang" data-v="${l}">${l.toUpperCase()}</button>`).join('')}</div></div>
    <button class="panggil" data-a="panggil"><i>${SVG('M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4')}</i><span class="grow"><b>${t.panggil}</b><br>${t.sub}</span><span>›</span></button>
    <div class="row between"><h3>${t.umum}</h3><small>${t.ketuk}</small></div>
    ${t.faq.map(([q, a], i) => `<div class="card"><button class="tanya" data-a="faq" data-v="${i}" aria-expanded="${faq[i]}"><i class="i${i}">${SVG(i ? 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6' : 'M5 8h14l-1 13H6zM9 8a3 4 0 016 0')}</i><span class="grow">${q}</span><span class="panah">${faq[i] ? '⌄' : '›'}</span></button>${faq[i] ? `<p>${a}</p>` : ''}</div>`).join('')}
    <div class="card info"><h3>${NAMA_KEDAI}</h3><small>${t.jam}</small><p>${esc(JAM_BUKA || t.kosong)}</p><small>${t.alamat}</small><p>${esc(ALAMAT || t.kosong)}</p>${ALAMAT ? `<a href="https://maps.google.com/?q=${encodeURIComponent(ALAMAT)}" target="_blank" rel="noopener">Maps ›</a>` : ''}</div>`;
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
  const t = TEKS[view === 'bantuan' ? lang : 'id'];
  $('#meja').textContent = kasir ? 'Kasir' : `${t.meja} ${no2(meja)}`;
  $('header').hidden = !kasir && view !== 'menu';
  $('header p').textContent = t.tag;
  document.documentElement.lang = view === 'bantuan' ? lang : 'id';
  if (kasir && !login) {
    $('#nav').hidden = true; $('#nav').style.display = 'none';
    $('#app').innerHTML = '<h2>Masuk kasir</h2><input id="pin" type="password" inputmode="numeric" placeholder="PIN kasir"> <button class="p" data-a="masuk">Masuk</button>';
    return;
  }
  $('#nav').style.display = 'grid';
  const IKON = ['M3 11l9-8 9 8v10h-6v-6H9v6H3z', 'M3 4h2l3 11h10l3-8H6M9 20h.01M17 20h.01', 'M8 4H6v17h12V4h-2M9 3h6v3H9zM9 11h6M9 14h6M9 17h4', 'M4 15v-3a8 8 0 0116 0v3M4 13h3v6H5a1 1 0 01-1-1zM20 13h-3v6h2a1 1 0 001-1zM17 19c0 2-2 2-5 2'];
  const n = cart.reduce((a, c) => a + c.qty, 0);
  const tabs = kasir ? [['daftar', 'Pesanan'], ['kelola', 'Banner & stok'], ['laporan', 'Laporan'], ['qr', 'QR meja']]
    : ['menu', 'keranjang', 'saya', 'bantuan'].map((v, i) => [v, SVG(IKON[i]) + t.nav[i] + (i === 1 ? `<i class="badge">${n}</i>` : '')]);
  $('#nav').innerHTML = tabs.map(([v, label]) => `<button class="${v === view ? 'on' : ''}" data-a="view" data-v="${v}">${label}</button>`).join('');
  $('#app').innerHTML = { menu: vMenu, keranjang: vCart, saya: vMine, bantuan: vBantuan, daftar: vDaftar, detail: vDetail, kelola: vKelola, laporan: vLaporan, qr: vQR }[view]();
  const h = $('#hero');
  if (h) { h.scrollLeft = slide * h.clientWidth; h.onscroll = () => { geser = Date.now(); slide = Math.round(h.scrollLeft / h.clientWidth); document.querySelectorAll('.dots button').forEach((d, i) => d.classList.toggle('on', i === slide)); }; }
}

// ===== AKSI =====
let busy = false;
async function act(a, v, el) {
  const o = () => structuredClone(data.orders[sel]);
  if (a === 'view') { view = v; scrollTo(0, 0); }
  else if (a === 'cat') cat = v;
  else if (a === 'slide') { const h = $('#hero'); h.scrollTo({ left: v * h.clientWidth, behavior: 'smooth' }); return; }
  else if (a === 'add') { const c = cart.find(c => c.id === v && !c.note); c ? c.qty++ : cart.push({ id: v, qty: 1, note: '' }); }
  else if (a === 'kurang') { const i = cart.map(c => c.id).lastIndexOf(v); if (i >= 0 && --cart[i].qty < 1) cart.splice(i, 1); }
  else if (a === 'metode') metode = v, save('kb-metode', v);
  else if (a === 'lang') lang = v;
  else if (a === 'faq') faq[v] = !faq[v];
  else if (a === 'panggil') return toast(TEKS[lang].toast);
  else if (a === 'qris') return tampilQris(total(pesananSaya.find(o => o.id === v)));
  else if (a === 'tutup') return $('.modal').remove();
  else if (a === 'qty') { cart[v].qty += +el.dataset.d; if (cart[v].qty < 1) cart.splice(v, 1); }
  else if (a === 'del') { cart.splice(v, 1); }
  else if (a === 'pesan') {
    if (!cart.length) return;
    await sync();
    if (cart.some(c => habis(c.id))) { render(); return toast('Ada menu yang habis. Hapus dari keranjang.'); }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const pesanan = { id, nama: nama.trim().replace(/^[=+\-@]+/, '') || 'Tamu', meja: meja || '-', metode, waktu: Date.now(), status: 0, items: cart.map(c => ({ nama: menu(c.id).nama, harga: menu(c.id).harga, qty: c.qty, note: c.note })) };
    if (!await write('orders/' + id, pesanan)) return;
    pesananSaya.push(pesanan); save('kb-orders', pesananSaya);
    cart = []; view = 'saya'; scrollTo(0, 0);
    if (metode === 'qris') tampilQris(total(pesanan));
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
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]');
  if (!b || busy) return;
  busy = true;
  try { await act(b.dataset.a, b.dataset.v, b); } finally { busy = false; }
});
document.addEventListener('input', e => { if (e.target.id === 'pemesan') { nama = e.target.value; save('kb-nama', nama); } if (e.target.dataset.note) { cart[e.target.dataset.note].note = e.target.value; save('kb-cart', cart); } });
setInterval(() => {
  const h = $('#hero');
  if (h && Date.now() - geser >= 4000) { geser = Date.now(); h.scrollTo({ left: (slide + 1) % 2 * h.clientWidth, behavior: 'smooth' }); }
}, 500);
render();
sync();
setInterval(sync, 3000);
