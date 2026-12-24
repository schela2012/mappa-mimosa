/* Mappa interattiva Camping La Mimosa – widget per il sito (senza iframe, senza popup).
   Nella pagina basta mettere:
     <div id="mimosa-mappa"></div>
     <script src="https://INDIRIZZO-DELLA-MAPPA/widget.js" defer></script>
   Opzioni sul div:
     data-altezza="80vh"      altezza del riquadro (anche "600px"); predefinita 80vh, min 480px, max 900px
     data-cerca="Piscina"     apre subito la scheda di un alloggio o servizio
   La mappa vive in uno Shadow DOM dentro al div: i suoi stili non toccano il sito e quelli del sito non toccano la mappa. */
(function () {
  'use strict';
  if (window.__mimosaWidget) return; window.__mimosaWidget = 1;
  var me = document.currentScript || [].slice.call(document.scripts).filter(function (s) { return /widget\.js/.test(s.src); }).pop();
  var BASE = new URL('./', me && me.src ? me.src : location.href).href;

  /* stili della pagina ospite: solo il riquadro, lo schermo intero e la stampa */
  var hostCss = document.createElement('style');
  hostCss.textContent =
    '.mimosa-mappa{position:relative;display:block;width:100%;padding:0!important;border:0!important;box-sizing:border-box!important;overflow:hidden;border-radius:16px;background:#e9f1e4;box-shadow:0 6px 24px rgba(20,40,50,.12);transform:translateZ(0);container:mimosa/size;isolation:isolate}' +
    '.mimosa-mappa.mm-full{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;max-height:none!important;min-height:0!important;border-radius:0;z-index:2147483000;margin:0!important}' +
    'html.mm-lock,html.mm-lock body{overflow:hidden!important}' +
    '#mimosa-stampa{display:none}' +
    '@media print{html.mm-printing body>*:not(#mimosa-stampa){display:none!important}html.mm-printing #mimosa-stampa{display:block!important}}';
  document.head.appendChild(hostCss);

  /* ---------- riscrittura degli stili della mappa per lo Shadow DOM ---------- */
  function vunits(t) {
    return t.replace(/(-?\d*\.?\d+)(?:d|s|l)?(vh|vw|vmin|vmax)\b/g, function (m, n, u) {
      return 'calc(var(--mm-' + u + ') * ' + n + ')';
    });
  }
  function sel(t) { /* html → .mm-html, body → .mm-body, :root → .mm-html */
    return t.replace(/:root\b/g, '.mm-html')
      .replace(/(^|[\s,>+~(}])html(?![\w-])/g, '$1.mm-html')
      .replace(/(^|[\s,>+~(}])body(?![\w-])/g, '$1.mm-body');
  }
  function rewriteCss(css) {
    var out = '', i = 0, n = css.length;
    /* separa selettori, @media e dichiarazioni: le unità vh/vw solo nelle dichiarazioni */
    var depth = 0, buf = '', stack = [];
    for (; i < n; i++) {
      var c = css[i];
      if (c === '/' && css[i + 1] === '*') { var e = css.indexOf('*/', i + 2); if (e < 0) e = n; i = e + 1; continue; }
      if (c === '"' || c === "'") { var j = i + 1; while (j < n && css[j] !== c) { if (css[j] === '\\') j++; j++; } buf += css.slice(i, j + 1); i = j; continue; }
      if (c === '{') {
        var head = buf.trim(), kind;
        if (/^@media/i.test(head)) {
          kind = 'at';
          if (!/print/i.test(head) && /(min|max)-(width|height)|orientation/i.test(head)) head = head.replace(/^@media/i, '@container mimosa');
        } else if (/^@(supports|layer|container|document)/i.test(head)) kind = 'at';
        else if (/^@/.test(head)) kind = 'raw';
        else { kind = 'rule'; head = sel(head); }
        if (stack.length && stack[stack.length - 1] === 'raw') kind = 'raw';
        out += head + '{'; stack.push(kind); buf = ''; continue;
      }
      if (c === '}') {
        var k = stack.pop();
        out += (k === 'rule' || k === 'raw') ? vunits(buf) : buf; out += '}'; buf = ''; continue;
      }
      if (c === ';' && (!stack.length || stack[stack.length - 1] === 'at')) { out += buf + ';'; buf = ''; continue; }
      buf += c;
    }
    return out + buf;
  }

  /* ---------- montaggio ---------- */
  function mount(box) {
    if (box.__mm) return; box.__mm = 1;
    box.classList.add('mimosa-mappa');
    var h = box.getAttribute('data-altezza');
    if (h) box.style.height = h;
    else if (!box.style.height && box.clientHeight < 50) { box.style.height = '80vh'; box.style.minHeight = '480px'; box.style.maxHeight = '900px'; }
    var sr = box.attachShadow({ mode: 'open' });
    sr.innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:600 15px system-ui,sans-serif;color:#4a6670">Caricamento mappa…</div>';
    fetch(BASE + 'index.html', { cache: 'no-cache' }).then(function (r) { return r.text(); })
      .then(function (html) { build(box, sr, html); })
      .catch(function (e) { sr.innerHTML = '<p style="padding:20px;font:15px system-ui">La mappa non si è caricata. <a href="' + BASE + '" target="_blank" rel="noopener">Apri la mappa</a></p>'; console.error(e); });
  }

  function build(box, sr, html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    sr.innerHTML = '';
    /* caratteri: devono stare nella pagina ospite */
    [].forEach.call(doc.querySelectorAll('link[rel=stylesheet]'), function (l) {
      var href = new URL(l.getAttribute('href'), BASE).href;
      if (!document.querySelector('link[href="' + href + '"]')) { var x = document.createElement('link'); x.rel = 'stylesheet'; x.href = href; document.head.appendChild(x); }
    });
    var base = document.createElement('style');
    base.textContent = ':host{all:initial;display:block}.mm-html{position:absolute;inset:0;overflow:hidden;--mm-vh:1px;--mm-vw:1px;--mm-vmin:1px;--mm-vmax:1px}.mm-body{position:absolute;inset:0;margin:0}';
    sr.appendChild(base);
    [].forEach.call(doc.head.querySelectorAll('style'), function (s) { var x = document.createElement('style'); if (s.id) x.id = s.id; x.textContent = rewriteCss(s.textContent); x.__mm = 1; sr.appendChild(x); });
    var R = document.createElement('div'), B = document.createElement('div');
    R.className = 'mm-html'; B.className = 'mm-body';
    [].forEach.call(doc.documentElement.attributes, function (a) { if (a.name === 'class') R.className += ' ' + a.value; else R.setAttribute(a.name === 'id' ? 'data-id' : a.name, a.value); });
    [].forEach.call(doc.body.attributes, function (a) { if (a.name === 'class') B.className += ' ' + a.value; else if (a.name !== 'id') B.setAttribute(a.name, a.value); });
    R.appendChild(B); sr.appendChild(R);
    var code = [];
    [].forEach.call(doc.head.querySelectorAll('script'), function (n) { var t = n.getAttribute('type'); if (!t || /javascript|module/i.test(t)) code.push(n.textContent); else { var d = document.createElement('script'); d.type = t; if (n.id) d.id = n.id; d.textContent = n.textContent; B.appendChild(d); } });
    [].slice.call(doc.body.childNodes).forEach(function (n) {
      if (n.nodeName === 'SCRIPT') {
        var t = n.getAttribute('type');
        if (t && !/javascript|module/i.test(t)) { var d = document.createElement('script'); d.type = t; if (n.id) d.id = n.id; d.textContent = n.textContent; B.appendChild(d); }
        else code.push(n.textContent);
        return;
      }
      if (n.nodeName === 'STYLE') { var x = document.createElement('style'); if (n.id) x.id = n.id; x.textContent = rewriteCss(n.textContent); x.__mm = 1; B.appendChild(x); return; }
      B.appendChild(document.importNode(n, true));
    });
    /* stili aggiunti dopo dalla mappa */
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeName === 'STYLE' && !n.__mm) { n.__mm = 1; n.textContent = rewriteCss(n.textContent); } }); });
    }).observe(sr, { childList: true, subtree: true });

    run(box, sr, R, B, code.join('\n;\n'));
  }

  function run(box, sr, R, B, code) {
    var W = window, D = document;
    var size = { w: box.clientWidth, h: box.clientHeight };
    function setVars() {
      size.w = box.clientWidth || 1; size.h = box.clientHeight || 1;
      R.style.setProperty('--mm-vh', size.h / 100 + 'px'); R.style.setProperty('--mm-vw', size.w / 100 + 'px');
      R.style.setProperty('--mm-vmin', Math.min(size.w, size.h) / 100 + 'px'); R.style.setProperty('--mm-vmax', Math.max(size.w, size.h) / 100 + 'px');
    }
    setVars();

    /* gli eventi che arrivano dalla mappa vedono il loro elemento vero, non il div ospite */
    var wrapped = new WeakMap();
    function evProxy(e) {
      return new Proxy(e, {
        get: function (t, k) {
          if (k === 'target' && t.composedPath) { var p = t.composedPath(); return p.length ? p[0] : t.target; }
          var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
        }
      });
    }
    function wrapFn(fn) {
      if (typeof fn !== 'function') return fn;
      var w = wrapped.get(fn);
      if (!w) { w = function (e) { return fn.call(this, e && e.composedPath ? evProxy(e) : e); }; wrapped.set(fn, w); }
      return w;
    }
    var resizeL = [];
    function fireResize() { setVars(); var ev = new Event('resize'); resizeL.slice().forEach(function (f) { try { f.call(W, ev); } catch (e) { console.error(e); } }); mqs.forEach(function (q) { q.__chk(); }); }
    function addL(target, type, fn, opt) {
      if (type === 'resize' && target === W) { resizeL.push(fn); return; }
      if ((type === 'load' || type === 'DOMContentLoaded') && D.readyState !== 'loading') { setTimeout(function () { fn.call(target, new Event(type)); }, 0); return; }
      target.addEventListener(type, wrapFn(fn), opt);
    }
    function remL(target, type, fn, opt) {
      if (type === 'resize' && target === W) { var i = resizeL.indexOf(fn); if (i >= 0) resizeL.splice(i, 1); return; }
      target.removeEventListener(type, wrapped.get(fn) || fn, opt);
    }
    /* media query sulla larghezza del riquadro, non della finestra */
    var mqs = [];
    function mm(q) {
      if (!/(min|max)-(width|height)|orientation/.test(q)) return W.matchMedia(q);
      function test() {
        return q.split(',').some(function (part) {
          var ok = true;
          part.replace(/\((min|max)-(width|height)\s*:\s*([\d.]+)px\)/g, function (_, mm, dim, v) { var x = dim === 'width' ? size.w : size.h; v = +v; if (mm === 'min' ? x < v : x > v) ok = false; });
          part.replace(/\(orientation\s*:\s*(portrait|landscape)\)/g, function (_, o) { if ((o === 'portrait') !== (size.h >= size.w)) ok = false; });
          if (/pointer|hover/.test(part)) ok = ok && W.matchMedia(part.replace(/\((min|max)-(width|height)[^)]*\)\s*(and)?/g, '').replace(/^\s*and\s*/, '') || 'all').matches;
          return ok;
        });
      }
      var L = [], o = { media: q, matches: test(), onchange: null,
        addEventListener: function (t, f) { L.push(f); }, removeEventListener: function (t, f) { var i = L.indexOf(f); if (i >= 0) L.splice(i, 1); },
        addListener: function (f) { L.push(f); }, removeListener: function (f) { var i = L.indexOf(f); if (i >= 0) L.splice(i, 1); },
        __chk: function () { var m = test(); if (m !== o.matches) { o.matches = m; var ev = { matches: m, media: q }; L.forEach(function (f) { f(ev); }); if (o.onchange) o.onchange(ev); } } };
      mqs.push(o); return o;
    }
    function sel(s) { return typeof s === 'string' ? s.replace(/:root\b/g, '.mm-html').replace(/(^|[\s,>+~(])html(?![\w-])/g, '$1.mm-html').replace(/(^|[\s,>+~(])body(?![\w-])/g, '$1.mm-body') : s; }
    function insertStyle(n) { if (n && n.nodeName === 'STYLE' && !n.__mm) { n.__mm = 1; n.textContent = rewriteCss(n.textContent); } return n; }
    var head = document.createElement('div'); head.className = 'mm-head'; head.hidden = true; sr.insertBefore(head, R);
    /* stampa: si stampa solo il foglio della mappa */
    function doPrint() {
      var ps = sr.getElementById('printSheet'); if (!ps) return;
      var out = D.getElementById('mimosa-stampa'); if (!out) { out = D.createElement('div'); out.id = 'mimosa-stampa'; D.body.appendChild(out); }
      out.innerHTML = ''; var c = ps.cloneNode(true); out.appendChild(c);
      var src = ps.querySelectorAll('canvas'), dst = c.querySelectorAll('canvas');
      [].forEach.call(src, function (s, i) { var im = D.createElement('img'); try { im.src = s.toDataURL('image/png'); } catch (e) { } im.style.cssText = 'display:block;margin:0 auto;max-width:100%;max-height:' + (getComputedStyle(ps).getPropertyValue('--pmax') || '199mm'); dst[i].replaceWith(im); });
      c.style.display = 'block';
      var pageCss = [].map.call(sr.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n').match(/@page[^{]*\{[^}]*\}/g) || [];
      var tmp = D.createElement('style'); tmp.textContent = pageCss.join('\n') + '#mimosa-stampa{font-family:"Instrument Sans",sans-serif;color:#111}#mimosa-stampa *{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
      /* gli stili del foglio di stampa, resi validi fuori dallo Shadow DOM */
      var sheetCss = [].map.call(sr.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n').match(/#printSheet[^{]*\{[^}]*\}/g) || [];
      tmp.textContent += sheetCss.map(function (r) { return r.replace(/#printSheet/g, '#mimosa-stampa #printSheet').replace(/\.mm-html[^\s]*\s*/g, ''); }).join('\n');
      D.head.appendChild(tmp); D.documentElement.classList.add('mm-printing');
      var done = function () { D.documentElement.classList.remove('mm-printing'); tmp.remove(); out.innerHTML = ''; W.removeEventListener('afterprint', done); };
      W.addEventListener('afterprint', done); W.print();
    }

    var docP = new Proxy(D, {
      get: function (t, k) {
        switch (k) {
          case 'getElementById': return function (id) { return sr.getElementById(id); };
          case 'querySelector': return function (s) { return sr.querySelector(sel(s)); };
          case 'querySelectorAll': return function (s) { return sr.querySelectorAll(sel(s)); };
          case 'getElementsByClassName': return function (c) { return R.getElementsByClassName(c); };
          case 'getElementsByTagName': return function (c) { return R.getElementsByTagName(c); };
          case 'documentElement': return R;
          case 'body': return B;
          case 'head': return head;
          case 'activeElement': return sr.activeElement || B;
          case 'styleSheets': return sr.styleSheets;
          case 'elementFromPoint': return function (x, y) { var h = HR(); return sr.elementFromPoint(x + h.left, y + h.top); };
          case 'elementsFromPoint': return function (x, y) { var h = HR(); return sr.elementsFromPoint(x + h.left, y + h.top); };
          case 'getSelection': return function () { return sr.getSelection ? sr.getSelection() : D.getSelection(); };
          case 'addEventListener': return function (ty, f, o) { addL(D, ty, f, o); };
          case 'removeEventListener': return function (ty, f, o) { remL(D, ty, f, o); };
          case 'currentScript': return null;
        }
        var v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      },
      set: function (t, k, v) { t[k] = v; return true; }
    });
    var winP = new Proxy(W, {
      get: function (t, k) {
        switch (k) {
          case 'document': return docP;
          case 'innerWidth': return size.w;
          case 'innerHeight': return size.h;
          case 'outerWidth': return size.w;
          case 'outerHeight': return size.h;
          case 'addEventListener': return function (ty, f, o) { addL(W, ty, f, o); };
          case 'removeEventListener': return function (ty, f, o) { remL(W, ty, f, o); };
          case 'matchMedia': return mm;
          case 'print': return doPrint;
          case 'fetch': return function (u, o) { return W.fetch(typeof u === 'string' ? new URL(u, BASE).href : u, o); };
          case 'window': case 'self': case 'globalThis': return winP;
          case 'top': case 'parent': return t[k] === t ? winP : t[k];
        }
        var v = t[k];
        if (typeof v === 'function' && !/^[A-Z]/.test(String(k))) return v.bind(t);
        return v;
      },
      set: function (t, k, v) { t[k] = v; return true; },
      has: function (t, k) { return k in t; }
    });
    var OVR = { document: 1, window: 1, self: 1, globalThis: 1, innerWidth: 1, innerHeight: 1, addEventListener: 1, removeEventListener: 1, matchMedia: 1, print: 1, fetch: 1, top: 1, parent: 1 };
    var scope = new Proxy({}, {
      has: function (t, k) { return OVR.hasOwnProperty(k); },
      get: function (t, k) { if (k === Symbol.unscopables) return undefined; return winP[k]; }
    });

    /* coordinate: la mappa ragiona come se il riquadro fosse l'intera finestra (angolo in alto a sinistra = 0,0).
       Per gli eventi e le misure che vengono dalla mappa si toglie la posizione del riquadro nella pagina. */
    installCoords(box, sr);
    W.MIMOSA_SITO = true; W.MIMOSA_HOST = box; W.MIMOSA_BASE = BASE;
    var q = box.getAttribute('data-cerca'); if (q) W.MIMOSA_CERCA = q;
    try { new Function('__mmScope', 'with(__mmScope){\n' + code + '\n}')(scope); }
    catch (e) { console.error('Mappa Mimosa:', e); }

    var last = '';
    new ResizeObserver(function () { var k = box.clientWidth + 'x' + box.clientHeight; if (k !== last) { last = k; fireResize(); } }).observe(box);
  }

  var GBR = Element.prototype.getBoundingClientRect, HBOX = null, HSR = null;
  function HR() { return HBOX ? GBR.call(HBOX) : { left: 0, top: 0 }; }
  function installCoords(box, sr) {
    HBOX = box; HSR = sr;
    Element.prototype.getBoundingClientRect = function () {
      var r = GBR.call(this);
      if (this !== HBOX && this.getRootNode && this.getRootNode() === HSR) { var h = GBR.call(HBOX); return new DOMRect(r.left - h.left, r.top - h.top, r.width, r.height); }
      return r;
    };
    var P = MouseEvent.prototype;
    function inside(ev) {
      if (ev.__mmIn === undefined) { var path = ev.composedPath ? ev.composedPath() : []; var t = path.length ? path[0] : ev.target; ev.__mmIn = !!(t && t !== HBOX && t.getRootNode && t.getRootNode() === HSR); }
      if (ev.__mmIn && !ev.__mmOff) ev.__mmOff = GBR.call(HBOX);
      return ev.__mmIn;
    }
    [['clientX', 'left'], ['clientY', 'top'], ['x', 'left'], ['y', 'top'], ['pageX', 'left'], ['pageY', 'top']].forEach(function (pr) {
      var d = Object.getOwnPropertyDescriptor(P, pr[0]); if (!d || !d.get) return; var g = d.get, side = pr[1], isPage = pr[0].indexOf('page') === 0;
      Object.defineProperty(P, pr[0], { configurable: true, enumerable: d.enumerable, get: function () {
        var v = g.call(this); if (!inside(this)) return v;
        return v - this.__mmOff[side] - (isPage ? (side === 'left' ? window.scrollX : window.scrollY) : 0);
      } });
    });
  }

  /* carica quando il riquadro sta per entrare nello schermo */
  function start() {
    [].slice.call(document.querySelectorAll('#mimosa-mappa,[data-mimosa-mappa]')).slice(0, 1).forEach(function (box) {
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); mount(box); } }, { rootMargin: '600px' });
        io.observe(box);
      } else mount(box);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
