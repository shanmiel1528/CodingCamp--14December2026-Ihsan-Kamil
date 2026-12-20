(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var burger = $('#burger'), menu = $('#menu');
  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  function closeDd(except) {
    all('.dd').forEach(function (d) {
      if (d !== except) { d.classList.remove('open'); $('button', d).setAttribute('aria-expanded', 'false'); }
    });
  }
  all('.dd > button').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var d = b.parentNode, open = !d.classList.contains('open');
      closeDd(d); d.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
    });
  });
  document.addEventListener('click', function () { closeDd(null); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDd(null); });
  all('.menu a').forEach(function (a) {
    a.addEventListener('click', function () { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); closeDd(null); });
  });

  var tabs = all('[role="tab"]');
  function pilih(t, fokus) {
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on);
      x.tabIndex = on ? 0 : -1;
      $('#' + x.getAttribute('aria-controls')).hidden = !on;
    });
    if (fokus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pilih(t, false); });
    t.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n === null) return;
      e.preventDefault(); pilih(tabs[(n + tabs.length) % tabs.length], true);
    });
  });
  all('[data-tab]').forEach(function (a) {
    a.addEventListener('click', function () { pilih($('#t-' + a.getAttribute('data-tab')), false); });
  });

  var TEMA_KEY = 'syariahid.tema.v1', TEMAS = ['terang', 'gelap', 'navy', 'hijau'];
  var NAMA = { terang: 'Terang', gelap: 'Gelap', navy: 'Navy', hijau: 'Hijau' };
  function bacaTema() {
    try { var v = JSON.parse(localStorage.getItem(TEMA_KEY)); return TEMAS.indexOf(v) > -1 ? v : 'terang'; }
    catch (e) { return 'terang'; }
  }
  function setTema(t) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('tema');
    if (b) b.textContent = NAMA[t];
    try { localStorage.setItem(TEMA_KEY, JSON.stringify(t)); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#tema')) return;
    var t = document.documentElement.getAttribute('data-theme') || 'terang';
    setTema(TEMAS[(TEMAS.indexOf(t) + 1) % TEMAS.length]);
  });
  setTema(bacaTema());

  $('#thn').textContent = new Date().getFullYear();
})();
