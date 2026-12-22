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
