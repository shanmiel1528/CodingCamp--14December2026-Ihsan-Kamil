(function () {
  'use strict';
  var AK = [
    { id: 'keluargaku', n: 'Keluargaku', c: '#C2566B', g: 'konsultasi hukum keluarga' },
    { id: 'keuanganku', n: 'Keuanganku', c: '#1F7A5C', g: 'konsultasi perencanaan keuangan syariah' },
    { id: 'umkm', n: 'UMKM', c: '#D9822B', g: 'pendampingan usaha' },
    { id: 'muamalah', n: 'Muamalah', c: '#2F6DB5', g: 'konsultasi akad dan muamalah' },
    { id: 'penerbitan', n: 'Penerbitan', c: '#7A4FA3', g: 'penjualan buku dan layanan terbit' },
    { id: 'edukasi', n: 'Edukasi', c: '#0E8A8F', g: 'pendaftaran pelatihan dan kelas' }
  ];
  var KEY = 'syariahid.analisis.v1', NOTE = 'syariahid.catatan.v1';
  var st = { akun: 'all', hari: 30, data: read(KEY, []) };
var SHEET_URL = 'https://script.google.com/macros/s/AKfycbw-MpDcU1h4pGc5DZevsfzK-p8yT3UfFQEMi6J7q1eBWFXcg9eYaN7h3W9BUYJi7lMp/exec';
var KUNCI_SHEET = 'kamil';

  var $ = function (s) { return document.querySelector(s); };

  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fmt(n) { return Number(n).toLocaleString('id-ID', { maximumFractionDigits: 1 }); }
  function pct(a, b) { return b > 0 ? (a / b * 100).toFixed(1).replace('.', ',') + '%' : '—'; }
  function rp(n) { return 'Rp' + fmt(Math.round(n)); }
  function sum(l, k) { return l.reduce(function (a, e) { return a + (Number(e[k]) || 0); }, 0); }
  function period() {
    var lim = new Date(); lim.setDate(lim.getDate() - st.hari);
    return st.data.filter(function (e) { return new Date(e.tanggal) >= lim; });
  }
  function byAkun(l, id) { return l.filter(function (e) { return e.akun === id; }); }
  function followers(ids) {
    var t = 0;
    ids.forEach(function (id) {
      var l = byAkun(st.data, id).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; })[0];
      if (l) t += Number(l.pengikut) || 0;
    });
    return t;
  }
  function set(id, v) { $('#' + id).textContent = v; }
function setStatus(t) { $('#status').textContent = t; }
function kirim(o) {
  if (!SHEET_URL) return;
  var p = Object.assign({}, o, { kunci: KUNCI_SHEET });
    fetch(SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
    .then(function (r) { return r.text(); })
    .then(function (t) {
      try {
        var j = JSON.parse(t);
        setStatus(j.ok ? 'Tersimpan di Google Sheets.' : 'Gagal: ' + j.error);
      } catch (e) {
        setStatus('Jawaban bukan JSON: ' + t.slice(0, 80));
      }
    })
    .catch(function (err) { setStatus('Gagal terhubung: ' + err.message); });
}
function muat() {
  if (!SHEET_URL) return;
  fetch(SHEET_URL + '?kunci=' + encodeURIComponent(KUNCI_SHEET))
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j.ok) return;
      st.data = j.data.map(function (e) {
        Object.keys(e).forEach(function (k) { if (k !== 'akun' && k !== 'tanggal') e[k] = Number(e[k]) || 0; });
        return e;
      });
      write(KEY, st.data); render();
    })
    .catch(function () {});
}
  function render() {
    var all = period();
    var ids = st.akun === 'all' ? AK.map(function (a) { return a.id; }) : [st.akun];
    var l = all.filter(function (e) { return ids.indexOf(e.akun) > -1; });
    var j = sum(l, 'jangkauan'), i = sum(l, 'interaksi'), k = sum(l, 'klik'), ld = sum(l, 'leads'), kv = sum(l, 'konversi'), b = sum(l, 'biaya');
    set('k-pengikut', l.length ? fmt(followers(ids)) : '—');
    set('k-jangkauan', l.length ? fmt(j) : '—');
    set('k-er', pct(i, j));
    set('k-konten', l.length ? fmt(sum(l, 'konten')) : '—');
    set('k-klik', l.length ? fmt(k) : '—');
    set('k-leads', l.length ? fmt(ld) : '—');
    set('k-konversi', l.length ? fmt(kv) : '—');
    set('k-rate', 'tingkat konversi dari leads: ' + pct(kv, ld));
    set('k-cpl', ld > 0 && b > 0 ? rp(b / ld) : '—');
    set('k-biaya', 'total biaya iklan: ' + (b > 0 ? rp(b) : '—'));
    corong([j, i, k, ld, kv]);
    banding(all);
    tujuan(all);
    tren(all);
    riwayat();
  }

  function corong(v) {
    var names = ['Jangkauan', 'Interaksi', 'Klik profil dan link', 'Leads', 'Konversi (klien)'];
    $('#corong').innerHTML = names.map(function (n, x) {
      var w = v[0] > 0 ? Math.max(3, Math.min(100, v[x] / v[0] * 100)) : 3;
      var r = x === 0 ? fmt(v[0]) : pct(v[x], v[x - 1]);
      return '<div class="bar"><span>' + n + '</span><div class="trk"><div class="fil" style="width:' + w + '%;background:#1F7A5C"></div></div><span>' + r + '</span></div>';
    }).join('');
  }

  function banding(all) {
    var rows = AK.map(function (a) {
      var l = byAkun(all, a.id), r = sum(l, 'jangkauan') > 0 ? sum(l, 'interaksi') / sum(l, 'jangkauan') : 0;
      return { a: a, r: r };
    });
    var max = Math.max.apply(null, rows.map(function (x) { return x.r; })) || 1;
    rows.sort(function (x, y) { return y.r - x.r; });
    $('#banding').innerHTML = rows.map(function (x) {
      return '<div class="bar"><span class="nm"><i class="dot" style="background:' + x.a.c + '"></i>' + x.a.n + '</span><div class="trk"><div class="fil" style="width:' + (x.r / max * 100) + '%;background:' + x.a.c + '"></div></div><span>' + (x.r ? (x.r * 100).toFixed(1).replace('.', ',') + '%' : '—') + '</span></div>';
    }).join('');
  }

  function tujuan(all) {
    $('#tujuan').innerHTML = AK.map(function (a) {
      var l = byAkun(all, a.id), ld = sum(l, 'leads'), b = sum(l, 'biaya');
      return '<div class="card goal"><b class="nm" style="display:flex;gap:8px;align-items:center"><i class="dot" style="background:' + a.c + '"></i>' + a.n + '</b><span class="sub">Tujuan: ' + a.g + '</span><span class="sub">Leads: ' + (l.length ? fmt(ld) : '—') + ' · Klien: ' + (l.length ? fmt(sum(l, 'konversi')) : '—') + ' · Biaya per lead: ' + (ld > 0 && b > 0 ? rp(b / ld) : '—') + '</span></div>';
    }).join('');
  }

  function tren(all) {
    var s = $('#tren'), W = 520, H = 220, out = '';
    var dates = all.map(function (e) { return +new Date(e.tanggal); });
    var vals = all.map(function (e) { return Number(e.jangkauan) || 0; });
    for (var g = 0; g < 4; g++) out += '<line x1="0" x2="' + W + '" y1="' + (20 + g * 60) + '" y2="' + (20 + g * 60) + '" stroke="#E3DDD0"/>';
    if (!all.length) { s.innerHTML = out + '<text x="260" y="115" text-anchor="middle" fill="#5B6B64" font-size="14">Belum ada data pada periode ini</text>'; return; }
    var x0 = Math.min.apply(null, dates), x1 = Math.max.apply(null, dates), vm = Math.max.apply(null, vals) || 1;
    AK.forEach(function (a) {
      var pts = byAkun(all, a.id).sort(function (p, q) { return p.tanggal < q.tanggal ? -1 : 1; }).map(function (e) {
        var x = x1 === x0 ? W / 2 : 8 + (+new Date(e.tanggal) - x0) / (x1 - x0) * (W - 16);
        return x.toFixed(1) + ',' + (200 - (Number(e.jangkauan) || 0) / vm * 180).toFixed(1);
      });
      if (pts.length > 1) out += '<polyline fill="none" stroke="' + a.c + '" stroke-width="3" points="' + pts.join(' ') + '"/>';
      pts.forEach(function (p) { var c = p.split(','); out += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="' + a.c + '"/>'; });
    });
    s.innerHTML = out;
  }

  function riwayat() {
    var l = st.data.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 6);
    $('#riwayat').innerHTML = l.length ? l.map(function (e) {
      var a = AK.filter(function (x) { return x.id === e.akun; })[0];
      return '<div class="item"><span>' + (a ? a.n : '') + ' · ' + e.tanggal + ' · jangkauan ' + fmt(e.jangkauan) + '</span><button type="button" data-del="' + e.id + '" aria-label="Hapus data ' + (a ? a.n : '') + ' ' + e.tanggal + '">Hapus</button></div>';
    }).join('') : '<p class="empty">Belum ada data. Isi form di sebelah kiri lalu klik Simpan data.</p>';
  }

  function tabs() {
    var h = '<button class="chip on" data-akun="all">Semua (Induk)</button>';
    AK.forEach(function (a) { h += '<button class="chip" data-akun="' + a.id + '"><i class="dot" style="background:' + a.c + '"></i>' + a.n + '</button>'; });
    $('#akun-tabs').innerHTML = h;
    $('#f-akun').innerHTML = AK.map(function (a) { return '<option value="' + a.id + '">' + a.n + '</option>'; }).join('');
  }
  function activate(box, attr, val) {
    box.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.getAttribute(attr) === String(val)); });
  }

  $('#akun-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    st.akun = b.getAttribute('data-akun'); activate(this, 'data-akun', st.akun); render();
  });
  $('#periode').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    st.hari = Number(b.getAttribute('data-hari')); activate(this, 'data-hari', st.hari); render();
  });
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(this), o = { id: Date.now() };
    f.forEach(function (v, k) { o[k] = (k === 'akun' || k === 'tanggal') ? v : Math.max(0, Number(v) || 0); });
    st.data.push(o); write(KEY, st.data); render(); kirim(o);
  });
  $('#riwayat').addEventListener('click', function (e) {
    var b = e.target.closest('[data-del]'); if (!b) return;
    st.data = st.data.filter(function (x) { return String(x.id) !== b.getAttribute('data-del'); });
    write(KEY, st.data); render();
  });
  $('#csv').addEventListener('click', function () {
    var cols = ['akun', 'tanggal', 'pengikut', 'jangkauan', 'interaksi', 'konten', 'klik', 'leads', 'konversi', 'biaya'];
    var rows = [cols.join(',')].concat(st.data.map(function (e) { return cols.map(function (c) { return e[c]; }).join(','); }));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    a.download = 'data-syariahid.csv'; a.click(); URL.revokeObjectURL(a.href);
  });
  $('#catatan').value = read(NOTE, '');
  $('#catatan').addEventListener('input', function () { write(NOTE, this.value); });
var TEMA_KEY = 'syariahid.tema.v1', TEMAS = ['terang', 'gelap', 'navy', 'hijau'];
var NAMA = { terang: 'Terang', gelap: 'Gelap', navy: 'Navy', hijau: 'Hijau' };
function setTema(t) {
  if (TEMAS.indexOf(t) < 0) t = 'terang';
  document.documentElement.setAttribute('data-theme', t);
  $('#tema').textContent = NAMA[t];
  write(TEMA_KEY, t);
}
$('#tema').addEventListener('click', function () {
  var t = document.documentElement.getAttribute('data-theme') || 'terang';
  setTema(TEMAS[(TEMAS.indexOf(t) + 1) % TEMAS.length]);
});
setTema(read(TEMA_KEY, 'terang'));

  tabs();
  $('#form').elements.tanggal.value = new Date().toISOString().slice(0, 10);
  render();
muat();
})();
