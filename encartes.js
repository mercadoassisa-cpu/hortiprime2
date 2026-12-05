/* Hortifruti Prime — aba "Encartes": editor de encartes em canvas */
(function () {
'use strict';
var W = 1055, H = 1491, SKEW = 0.13;
var $ = function (id) { return document.getElementById(id); };
var uid = function () { return Math.random().toString(36).slice(2, 10); };
var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

/* ---------- medidas lidas das camadas do modelo (TIF) ---------- */
var CARD = {
  A: { w: 244, h: 361, nameMax: 176, priceMax: 214,
       name: [57, 31, 126, 31, 'TOMATE'], photo: [30, 80, 188, 148],
       rs: [17, 273, 46, 37, 'R$'], int: [65, 248, 95, 83, '14'], comma: [151, 313, 14, 25, ','],
       cents: [161, 247, 58, 44, '99'], unit: [169, 297, 42, 31, 'KG'] },
  B: { w: 324, h: 455, nameMax: 236, priceMax: 280,
       name: [47, 28, 231, 32, 'BANANA PRATA'], photo: [28, 106, 271, 205],
       rs: [31, 367, 56, 44, 'R$'], int: [94, 339, 68, 101, '5'], comma: [155, 416, 16, 29, ','],
       cents: [178, 337, 68, 52, '99'], unit: [189, 397, 50, 36, 'KG'] }
};
/* story e feed: um produto por página (medidas das camadas dos TIFs) */
CARD.S = { w: 921, h: 760, nameMax: 565, priceMax: 800, track: -0.04, noRs: true,
  name: [198, 59, 538, 129, 'TOMATE'], rs: [0, 440, 105, 82, 'R$'], int: [98, 277, 475, 383, '14'], comma: [521, 587, 60, 106, ','],
  cents: [593, 281, 257, 182, '99'], unit: [581, 481, 279, 180, 'KG'] };
CARD.F = { w: 821, h: 650, nameMax: 505, priceMax: 710, track: -0.04, noRs: true,
  name: [162, 49, 490, 111, 'TOMATE'], rs: [0, 378, 95, 72, 'R$'], int: [69, 237, 434, 329, '14'], comma: [456, 502, 55, 92, ','],
  cents: [521, 240, 235, 156, '99'], unit: [511, 410, 253, 156, 'KG'] };
CARD.S.rs[0] = CARD.S.int[0] - 111; CARD.F.rs[0] = CARD.F.int[0] - 101;
var FORMATS = {
  encarte: { w: 1055, h: 1491, label: 'Encartes', res: [['2480x3508', 'A4 300 dpi'], ['1055x1491', 'Tela (1055x1491)']], logoY: 1436, logoH: 95 },
  story: { w: 941, h: 1672, label: 'Story', v: 'S', x: 2, y: 665, res: [['1080x1920', 'Story 1080 x 1920'], ['941x1672', 'Original 941 x 1672']], logoY: 1580, logoH: 95 },
  feed: { w: 1254, h: 1254, label: 'Feed', v: 'F', x: 217, y: 506, res: [['1080x1080', 'Feed 1080 x 1080'], ['1254x1254', 'Original 1254 x 1254']], logoY: 1210, logoH: 60 }
};
function fmtOf(p) { return (p || project).fmt || 'encarte'; }
function single() { return fmtOf() !== 'encarte'; }
function sizeUp() { var F = FORMATS[fmtOf()]; W = F.w; H = F.h; }
var PARTS = ['name', 'photo', 'rs', 'int', 'comma', 'cents', 'unit'];
var PART_LABEL = { name: 'Nome', photo: 'Foto', rs: 'R$', int: 'Reais', comma: 'Vírgula', cents: 'Centavos', unit: 'Unidade' };
/* etiquetas natalinas: mesmas medidas de corpo, com a arte (chapéu) ultrapassando as bordas */
CARD.An = Object.assign({}, CARD.A, { art: [-3, -23, 259, 377], nameMax: 168,
  name: [48, 28, 126, 31, 'TOMATE'], rs: [16, 281, 46, 37, 'R$'], int: [64, 256, 95, 83, '14'], comma: [150, 321, 14, 25, ','],
  cents: [160, 255, 58, 44, '99'], unit: [168, 305, 42, 31, 'KG'] });
CARD.Bn = Object.assign({}, CARD.B, { art: [1, -7, 343, 468], nameMax: 220, photo: [47, 128, 257, 192],
  name: [77, 56, 219, 30, 'BANANA PRATA'], rs: [50, 375, 52, 42, 'R$'], int: [109, 348, 65, 96, '5'], comma: [167, 422, 15, 27, ','],
  cents: [189, 346, 66, 50, '99'], unit: [200, 404, 48, 35, 'KG'] });
function geom(c) { var t = project.theme; if (t.set !== 'natal' || !CARD[c.v + 'n']) return CARD[c.v]; var C = CARD[c.v + 'n']; return c.v === 'B' && t.artB ? Object.assign({}, C, { art: t.artB }) : C; }
var MODEL_X = { classico: [14, 366, 718], natal: [14, 356, 693] };
var FONTS = ['ShowcardGothic', 'TitanOne', 'Arial', 'Impact', 'Georgia', 'Verdana'];

var BASE_THEME = { name: 'Hortifruti', bg: 'b:bg', cardA: 'b:cardA', cardB: 'b:cardB', hue: null, sat: 1, val: 1,
  nameFont: 'ShowcardGothic', nameColor: '#032a00', nameStroke: '#ffffff',
  priceFont: 'TitanOne', priceColor: '#fdf817', priceColorB: '#ffffff', priceStroke: '#000000', strokeW: 2 };
function theme(o) { return Object.assign(clone(BASE_THEME), o); }
var THEMES = [ theme({}),
  theme({ name: 'Fim de semana (azul)', hue: 212, nameColor: '#04204a' }),
  theme({ name: 'Açougue (vermelho)', hue: 356, nameColor: '#4a0505' }),
  theme({ name: 'Natal', set: 'natal', bg: 'b:natalBg', cardA: 'b:natalA', cardB: 'b:natalB' }),
  theme({ name: 'Natal com azevinho', set: 'natal', bg: 'b:natalBg', cardA: 'b:natalA', cardB: 'b:natalC', artB: window.ENC_HOLLY }),
  theme({ name: 'Ofertas roxas', hue: 280, nameColor: '#2a0845' }),
  theme({ name: 'Black Friday', hue: 120, sat: 0.05, val: 0.32, nameColor: '#111111' }),
  theme({ name: 'Story Natal', fmt: 'story', bg: 'b:storyBg', cardA: 'b:storyCard', nameFont: 'TitanOne', nameColor: '#013902', nameStrokeW: 5,
    priceColor: '#ffffff', priceStroke: '#013902', strokeW: 9, unitColor: '#fce402', unitStroke: '#013902' }),
  theme({ name: 'Feed Natal', fmt: 'feed', bg: 'b:feedBg', cardA: 'b:feedCard', nameFont: 'TitanOne', nameColor: '#013902', nameStrokeW: 5,
    priceColor: '#ffffff', priceStroke: '#013902', strokeW: 9, unitColor: '#013902', unitStroke: '#ffffff' }) ];
var customThemes = [];

/* ---------- estado ---------- */
var project, assets = {}, page = 0, sel = null, part = null, zoom = 0, started = false;
var undoStack = [], redoStack = [], lastSnap = '', saveTimer, guides = [];
var cv, cx;

function newCard(v, x, y, name, price, photo) {
  return { id: uid(), type: 'card', v: v, x: x, y: y, w: CARD[v].w, h: CARD[v].h, rot: 0, name: name, price: price, unit: 'KG', photo: photo, parts: {} };
}
function socialProject(fmt) {
  var F = FORMATS[fmt], els = [newCard(F.v, F.x, F.y, 'TOMATE', '14,99', null)];
  if (fmt === 'feed') els.push({ id: uid(), type: 'image', src: 'b:feedLogo', x: 514, y: 1181, w: 223, h: 58, rot: 0, role: 'logo' });
  return { id: uid(), fmt: fmt, name: F.label + ' Natal', theme: clone(THEMES.filter(function (t) { return t.fmt === fmt; })[0]), pages: [{ els: els }] };
}
function freshProject(fmt) { return fmt === 'encarte' ? modelProject() : socialProject(fmt); }
function themeList() { var f = fmtOf(); return THEMES.concat(customThemes.map(function (r) { return r.theme; })).filter(function (t) { return (t.fmt || 'encarte') === f; }); }
function pageCard() { return els().filter(function (e) { return e.type === 'card'; })[0] || null; }
function modelProject(natal) {
  var th = clone(natal ? THEMES.filter(function (t) { return t.name === 'Natal'; })[0] : THEMES[0]);
  var els = [16, 275, 536, 795].map(function (x) { return newCard('A', x, 558, 'TOMATE', '14,99', 'b:tomate'); })
    .concat(MODEL_X[natal ? 'natal' : 'classico'].map(function (x) { return newCard('B', x, 919, 'BANANA PRATA', '5,99', 'b:banana'); }));
  /* posição da foto do tomate igual à do modelo */
  els.slice(0, 4).forEach(function (c) { c.parts.photo = { dx: 2, dy: -1, s: 0.953 }; });
  els.push({ id: uid(), type: 'image', src: 'b:logo', x: 360, y: 1389, w: 335, h: 93, rot: 0, role: 'logo' });
  return { id: uid(), name: natal ? 'Encarte de Natal' : 'Encarte Hortifruti', theme: th, pages: [{ els: els }] };
}
function els() { return project.pages[page].els; }
function selected() { return els().filter(function (e) { return e.id === sel; })[0] || null; }

/* ---------- imagens, fontes e temas ---------- */
var imgCache = {}, tintCache = {};
function srcOf(id) { return id && id.indexOf('b:') === 0 ? window.ENC_ASSETS[id.slice(2)] : assets[id]; }
function getImg(id) {
  if (imgCache[id]) return imgCache[id].ok ? imgCache[id].img : null;
  var s = srcOf(id); if (!s) return null;
  var img = new Image(), rec = imgCache[id] = { img: img, ok: false };
  rec.p = new Promise(function (res) { img.onload = function () { rec.ok = true; res(); draw(); }; img.onerror = res; });
  img.src = s; return null;
}
function loadAll() {
  var ids = [project.theme.bg, project.theme.cardA, project.theme.cardB];
  project.pages.forEach(function (p) { p.els.forEach(function (e) { if (e.src) ids.push(e.src); if (e.photo) ids.push(e.photo); }); });
  return Promise.all(ids.map(function (i) { getImg(i); return imgCache[i] && imgCache[i].p; }));
}
/* troca só os tons de verde da arte pela cor do tema (amarelo, pele e madeira ficam iguais) */
function themed(id) {
  var t = project.theme, img = getImg(id);
  if (!img || t.hue === null) return img;
  var key = [id, t.hue, t.sat, t.val].join('|');
  if (tintCache[key]) return tintCache[key];
  var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  var g = c.getContext('2d'); g.drawImage(img, 0, 0);
  var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (var i = 0; i < p.length; i += 4) {
    var r = p[i], gr = p[i + 1], b = p[i + 2], mx = Math.max(r, gr, b), mn = Math.min(r, gr, b), df = mx - mn;
    if (!p[i + 3] || mx !== gr || df < 12) continue;
    var h = 60 * ((b - r) / df + 2); if (h < 68 || h > 175) continue;
    var k = Math.min(1, (h - 68) / 14, Math.max(0, (df / mx - 0.08) / 0.3));
    var s = Math.min(1, df / mx * t.sat), v = mx / 255 * t.val;
    var f = function (n) { var q = (n + t.hue / 60) % 6; return 255 * (v - v * s * Math.max(0, Math.min(q, 4 - q, 1))); };
    p[i] = r + (f(5) - r) * k; p[i + 1] = gr + (f(3) - gr) * k; p[i + 2] = b + (f(1) - b) * k;
  }
  g.putImageData(d, 0, 0); tintCache[key] = c; return c;
}
var fontsReady;
function loadFonts() {
  if (!fontsReady) fontsReady = Promise.all(Object.keys(window.ENC_FONTS).map(function (n) {
    var f = new FontFace(n, 'url(' + window.ENC_FONTS[n] + ')'); document.fonts.add(f); return f.load();
  }));
  return fontsReady;
}

/* ---------- desenho ---------- */
var mctx = document.createElement('canvas').getContext('2d');
function metrics(text, font) {
  mctx.font = '100px "' + font + '"'; var m = mctx.measureText(text);
  return { l: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
}
/* cada parte de texto é calibrada pela caixa do texto de referência no modelo */
function shape(box, text, font, track, calib) {
  var ref = metrics(box[4], font), size = 100 * box[3] / ref.h;
  var sx = (box[2] - SKEW * box[3]) / (ref.w * size / 100 + (calib ? (track || 0) * size * (box[4].length - 1) : 0));
  mctx.font = size + 'px "' + font + '"';
  var chars = Array.from(text), tr = (track || 0) * size, adv = 0, m = mctx.measureText(text);
  var w = chars.length ? (m.actualBoundingBoxLeft + m.actualBoundingBoxRight + tr * (chars.length - 1)) : 0;
  return { text: text, font: font, size: size, sx: sx, tr: tr, l: m.actualBoundingBoxLeft, w: w ? w * sx + SKEW * box[3] : 0, h: box[3],
           base: box[1] + ref.a * size / 100, y: box[1] };
}
function paintText(g, s, left, color, stroke, sw) {
  g.save(); g.translate(left, s.base); g.transform(1, 0, -SKEW, 1, 0, 0); g.scale(s.sx, 1);
  g.font = s.size + 'px "' + s.font + '"'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.miterLimit = 2;
  var list = s.tr ? Array.from(s.text) : [s.text];
  [0, 1].forEach(function (pass) {
    var x = s.l;
    list.forEach(function (ch) {
      if (!pass && sw > 0) { g.strokeStyle = stroke; g.lineWidth = sw * 2 / ((1 + s.sx) / 2); g.strokeText(ch, x, 0); }
      if (pass) { g.fillStyle = color; g.fillText(ch, x, 0); }
      x += g.measureText(ch).width + s.tr;
    });
  });
  g.restore();
}
/* devolve as caixas de cada parte do cartão, em coordenadas do cartão */
function layout(c) {
  var C = geom(c), t = project.theme, out = {};
  var tk = C.track, cal = tk !== undefined, hasRs = !C.noRs || c.showRs;
  var nm = shape(C.name, String(c.name || '').toUpperCase(), t.nameFont, tk, cal);
  var squeeze = Math.max(0.78, Math.min(1, C.nameMax / (nm.w || 1))); nm.sx *= squeeze; nm.w *= squeeze;
  var k = Math.min(1, C.nameMax / (nm.w || 1)), cxn = C.name[0] + C.name[2] / 2;
  out.name = { s: nm, x: cxn - nm.w * k / 2, y: C.name[1] + C.name[3] * (1 - k) / 2, w: nm.w * k, h: C.name[3] * k, k: k };
  var ph = C.photo; if (ph) out.photo = { x: ph[0], y: ph[1], w: ph[2], h: ph[3], k: 1 };
  var raw = String(c.price || '').replace(/R\$\s*/i, '').trim();
  if (raw) {
    var m = raw.replace(/\./g, ',').match(/^(.*?)(?:,(\d{0,2}))?$/);
    var integer = (m && m[1]) || '0', cents = ((m && m[2]) || '').padEnd(2, '0');
    var rs = shape(C.rs, hasRs ? 'R$' : '', t.priceFont, tk, cal), it = shape(C.int, integer, t.priceFont, tk, cal), co = shape(C.comma, ',', t.priceFont),
        ce = shape(C.cents, cents, t.priceFont, cal ? tk : -0.03, cal), un = shape(C.unit, String(c.unit || '').toUpperCase(), t.priceFont, cal ? tk : -0.03, cal);
    var gapR = C.int[0] - (C.rs[0] + C.rs[2]), end = C.int[0] + C.int[2];
    var uk = Math.min(1, (cal ? C.unit[2] * 1.06 : C.cents[2] * 1.05) / (un.w || 1));
    var pos = { rs: 0, int: hasRs ? rs.w + gapR : 0 };
    var iEnd = pos.int + it.w;
    pos.comma = iEnd + (C.comma[0] - end); pos.cents = iEnd + (C.cents[0] - end); pos.unit = iEnd + (C.unit[0] - end);
    var total = Math.max(pos.comma + co.w, pos.cents + ce.w, pos.unit + un.w * uk);
    var gk = Math.min(1, C.priceMax / total);
    var gc = ((hasRs ? C.rs[0] : C.int[0]) + Math.max(C.cents[0] + C.cents[2], C.unit[0] + C.unit[2])) / 2, gm = C.int[1] + C.int[3] / 2;
    var map = { rs: rs, int: it, comma: co, cents: ce, unit: un };
    Object.keys(map).forEach(function (key) {
      var s = map[key]; if (!s.text) return;
      var pk = key === 'unit' ? uk : 1;
      out[key] = { s: s, x: gc + (pos[key] - total / 2) * gk, y: gm + (s.y + s.h * (1 - pk) / 2 - gm) * gk, w: s.w * pk * gk, h: s.h * pk * gk, k: pk * gk };
    });
  }
  /* ajustes manuais de cada parte */
  Object.keys(out).forEach(function (key) {
    var o = out[key], a = c.parts[key]; if (!a) return;
    var mx = o.x + o.w / 2 + a.dx, my = o.y + o.h / 2 + a.dy;
    o.w *= a.s; o.h *= a.s; o.k *= a.s; o.x = mx - o.w / 2; o.y = my - o.h / 2;
  });
  return out;
}
function drawCard(g, c) {
  var C = geom(c), t = project.theme, art = themed(c.v === 'B' ? t.cardB : t.cardA), ab = C.art || [0, 0, C.w, C.h];
  g.scale(c.w / C.w, c.h / C.h);
  if (art) g.drawImage(art, ab[0], ab[1], ab[2], ab[3]);
  var L = layout(c);
  PARTS.forEach(function (key) {
    var o = L[key]; if (!o) return;
    if (key === 'photo') {
      var im = c.photo && getImg(c.photo); if (!im) return;
      var f = Math.min(o.w / im.naturalWidth, o.h / im.naturalHeight), w = im.naturalWidth * f, h = im.naturalHeight * f;
      g.drawImage(im, o.x + (o.w - w) / 2, o.y + (o.h - h) / 2, w, h); return;
    }
    var isName = key === 'name';
    g.save(); g.translate(o.x, o.y); g.scale(o.k, o.k); g.translate(0, -o.s.y);
    var small = (key === 'unit' || key === 'rs') && t.unitColor;
    paintText(g, o.s, 0, isName ? t.nameColor : small ? t.unitColor : c.v === 'B' ? t.priceColorB : t.priceColor,
      isName ? t.nameStroke : small ? t.unitStroke : t.priceStroke, isName && t.nameStrokeW !== undefined ? t.nameStrokeW : t.strokeW);
    g.restore();
  });
}
function textBox(e) {
  mctx.font = e.size + 'px "' + e.font + '"';
  var lines = String(e.text).split('\n');
  e.w = Math.max(20, Math.max.apply(null, lines.map(function (l) { return mctx.measureText(l).width; })));
  e.h = lines.length * e.size * 1.1; return lines;
}
function drawEl(g, e) {
  if (e.hidden) return;
  g.save(); g.translate(e.x + e.w / 2, e.y + e.h / 2); g.rotate(e.rot * Math.PI / 180); g.translate(-e.w / 2, -e.h / 2);
  if (e.type === 'card') drawCard(g, e);
  else if (e.type === 'image') { var im = getImg(e.src); if (im) g.drawImage(im, 0, 0, e.w, e.h); }
  else if (e.type === 'text') {
    var lines = textBox(e); g.font = e.size + 'px "' + e.font + '"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lines.forEach(function (l, i) {
      var y = (i + 0.5) * e.size * 1.1;
      if (e.strokeW > 0) { g.strokeStyle = e.stroke; g.lineWidth = e.strokeW * 2; g.strokeText(l, e.w / 2, y); }
      g.fillStyle = e.color; g.fillText(l, e.w / 2, y);
    });
  } else {
    g.beginPath();
    if (e.kind === 'ellipse') g.ellipse(e.w / 2, e.h / 2, e.w / 2, e.h / 2, 0, 0, 7);
    else if (e.kind === 'seal') for (var i = 0; i < 36; i++) { var a = i / 36 * Math.PI * 2, r = i % 2 ? 0.43 : 0.5; g.lineTo(e.w / 2 + Math.cos(a) * e.w * r, e.h / 2 + Math.sin(a) * e.h * r); }
    else if (g.roundRect) g.roundRect(0, 0, e.w, e.h, Math.min(e.w, e.h) * 0.18); else g.rect(0, 0, e.w, e.h);
    g.closePath(); g.fillStyle = e.color; g.fill();
    if (e.strokeW > 0) { g.strokeStyle = e.stroke; g.lineWidth = e.strokeW; g.stroke(); }
  }
  g.restore();
}
function renderPage(g, i) {
  sizeUp();
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  var bg = themed(project.theme.bg);
  if (bg) { var bw = bg.naturalWidth || bg.width, bh = bg.naturalHeight || bg.height, f = Math.max(W / bw, H / bh); g.drawImage(bg, (W - bw * f) / 2, (H - bh * f) / 2, bw * f, bh * f); }
  project.pages[i].els.forEach(function (e) { drawEl(g, e); });
}
function viewScale() {
  sizeUp(); var st = cv.parentElement, fit = Math.min((st.clientWidth - 30) / W, (window.innerWidth <= 900 ? window.innerHeight * 0.4 - 30 : Math.max(420, window.innerHeight - 260)) / H);
  return zoom || Math.max(0.15, fit);
}
var raf;
function draw() { if (!started || raf) return; raf = requestAnimationFrame(function () { raf = 0; paint(); }); }
function paint() {
  sizeUp(); var s = viewScale(), d = window.devicePixelRatio || 1;
  if ($('panel-encarte').classList.contains('hidden')) return;
  var pw = Math.round(W * s * d), ph = Math.round(H * s * d);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; }
  cx.setTransform(s * d, 0, 0, s * d, 0, 0);
  renderPage(cx, page);
  $('encZoomTxt').textContent = Math.round(s * 100) + '%';
  cx.lineWidth = 1.5 / s;
  guides.forEach(function (g) { cx.strokeStyle = '#ff00c8'; cx.beginPath(); if (g.x !== undefined) { cx.moveTo(g.x, 0); cx.lineTo(g.x, H); } else { cx.moveTo(0, g.y); cx.lineTo(W, g.y); } cx.stroke(); });
  var e = selected(); if (!e) return;
  cx.save(); cx.translate(e.x + e.w / 2, e.y + e.h / 2); cx.rotate(e.rot * Math.PI / 180); cx.translate(-e.w / 2, -e.h / 2);
  var box = { x: 0, y: 0, w: e.w, h: e.h };
  cx.strokeStyle = '#00a6ff'; cx.setLineDash(part ? [6 / s, 5 / s] : []); cx.strokeRect(0, 0, e.w, e.h); cx.setLineDash([]);
  if (part && e.type === 'card') { var pb = partBox(e, part); if (pb) { box = pb; cx.strokeStyle = '#ff00c8'; cx.strokeRect(pb.x, pb.y, pb.w, pb.h); } }
  if (!e.locked) {
    cx.fillStyle = '#fff'; cx.strokeStyle = '#00a6ff';
    var r = 7 / s; cx.beginPath(); cx.rect(box.x + box.w - r, box.y + box.h - r, r * 2, r * 2); cx.fill(); cx.stroke();
    if (!part) { cx.beginPath(); cx.moveTo(e.w / 2, 0); cx.lineTo(e.w / 2, -28 / s); cx.stroke(); cx.beginPath(); cx.arc(e.w / 2, -28 / s, r, 0, 7); cx.fill(); cx.stroke(); }
  }
  cx.restore();
}
function partBox(c, key) {
  var o = layout(c)[key]; if (!o) return null; var C = CARD[c.v], fx = c.w / C.w, fy = c.h / C.h;
  return { x: o.x * fx, y: o.y * fy, w: o.w * fx, h: o.h * fy };
}

/* ---------- mouse e toque ---------- */
function toPage(ev) { var r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; }
function toLocal(e, p) {
  var a = -e.rot * Math.PI / 180, dx = p.x - e.x - e.w / 2, dy = p.y - e.y - e.h / 2;
  return { x: dx * Math.cos(a) - dy * Math.sin(a) + e.w / 2, y: dx * Math.sin(a) + dy * Math.cos(a) + e.h / 2 };
}
var drag = null, lastTap = { t: 0 };
function inside(b, q, pad) { return q.x >= b.x - pad && q.x <= b.x + b.w + pad && q.y >= b.y - pad && q.y <= b.y + b.h + pad; }
function hitPart(c, q) {
  var order = ['unit', 'cents', 'comma', 'int', 'rs', 'name', 'photo'];
  for (var i = 0; i < order.length; i++) { var b = partBox(c, order[i]); if (b && inside(b, q, 2)) return order[i]; }
  return null;
}
function down(ev) {
  var p = toPage(ev), s = viewScale(), e = selected(), hs = (ev.pointerType === 'touch' ? 22 : 11) / s;
  cv.setPointerCapture(ev.pointerId);
  if (e && !e.locked) {
    var q = toLocal(e, p), box = part ? partBox(e, part) : { x: 0, y: 0, w: e.w, h: e.h };
    if (box && Math.abs(q.x - box.x - box.w) < hs && Math.abs(q.y - box.y - box.h) < hs) { drag = { mode: 'size', p: p, o: clone(e), box: box }; return; }
    if (!part && Math.hypot(q.x - e.w / 2, q.y + 28 / s) < hs) { drag = { mode: 'rot' }; return; }
    if (part && inside({ x: 0, y: 0, w: e.w, h: e.h }, q, 0)) {
      var hp = hitPart(e, q);
      if (hp) { part = hp; drag = { mode: 'move', p: p, o: clone(e) }; refresh(); return; }
    }
  }
  var hit = null, list = els();
  for (var i = list.length - 1; i >= 0; i--) { var it = list[i]; if (!it.hidden && inside({ x: 0, y: 0, w: it.w, h: it.h }, toLocal(it, p), 0)) { hit = it; break; } }
  var now = Date.now(), dbl = hit && hit.id === sel && now - lastTap.t < 350 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 20;
  lastTap = { t: now, x: p.x, y: p.y };
  if (!hit || hit.id !== sel) part = null;
  sel = hit ? hit.id : null;
  if (dbl && hit.type === 'card') part = hitPart(hit, toLocal(hit, p));
  if (dbl && hit.type === 'text') setTimeout(function () { var f = $('p-text'); if (f) { f.focus(); f.select(); } }, 30);
  if (hit && !hit.locked) drag = { mode: 'move', p: p, o: clone(hit) };
  refresh();
}
function snap(e) {
  guides = []; var tol = 6 / viewScale(), xs = [W / 2], ys = [H / 2];
  els().forEach(function (o) { if (o.id !== e.id && !o.hidden) { xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); } });
  [['x', 'w', xs], ['y', 'h', ys]].forEach(function (a) {
    var best = null;
    a[2].forEach(function (v) { [0, 0.5, 1].forEach(function (f) { var d = v - (e[a[0]] + e[a[1]] * f); if (Math.abs(d) < tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d: d, v: v }; }); });
    if (best) { e[a[0]] += best.d; var g = {}; g[a[0]] = best.v; guides.push(g); }
  });
}
function move(ev) {
  if (!drag) return; var e = selected(); if (!e) return; var p = toPage(ev), o = drag.o;
  if (drag.mode === 'rot') { var a = Math.atan2(p.y - e.y - e.h / 2, p.x - e.x - e.w / 2) * 180 / Math.PI + 90; e.rot = Math.abs(a - Math.round(a / 45) * 45) < 4 ? Math.round(a / 45) * 45 : Math.round(a); }
  else {
    var dx = p.x - drag.p.x, dy = p.y - drag.p.y;
    if (Math.hypot(dx, dy) < 2 && !drag.moved) return; drag.moved = true;
    var r = -o.rot * Math.PI / 180, lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
    if (part) {
      var C = CARD[e.v], base = o.parts[part] || { dx: 0, dy: 0, s: 1 }, n = Object.assign({}, base);
      if (drag.mode === 'move') { n.dx = base.dx + lx * C.w / e.w; n.dy = base.dy + ly * C.h / e.h; }
      else n.s = base.s * Math.max(0.15, 1 + (lx / drag.box.w + ly / drag.box.h));
      e.parts[part] = n;
    } else if (drag.mode === 'move') { e.x = o.x + dx; e.y = o.y + dy; if (!ev.altKey) snap(e); }
    else if (e.type === 'shape') { e.w = Math.max(15, o.w + lx); e.h = Math.max(15, o.h + ly); }
    else {
      var f = Math.max(0.1, 1 + (lx * o.w + ly * o.h) / (o.w * o.w + o.h * o.h));
      if (e.type === 'text') { e.size = Math.max(8, o.size * f); textBox(e); } else { e.w = o.w * f; e.h = o.h * f; }
    }
  }
  draw();
}
function up() { if (!drag) return; drag = null; guides = []; commit(); }

/* ---------- histórico e salvamento ---------- */
function commit() {
  var s = JSON.stringify(project);
  if (s !== lastSnap) { undoStack.push(lastSnap); if (undoStack.length > 80) undoStack.shift(); redoStack = []; lastSnap = s; scheduleSave(); }
  refresh();
}
function travel(from, to) { if (!from.length) return; to.push(lastSnap); lastSnap = from.pop(); project = JSON.parse(lastSnap); page = Math.min(page, project.pages.length - 1); if (!selected()) { sel = null; part = null; } scheduleSave(); loadAll(); refresh(); }
var dbp, mem = { projects: {}, themes: {} };
function db() {
  if (!dbp) dbp = new Promise(function (res) {
    try { var r = indexedDB.open('hortifruti_encartes', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('themes', { keyPath: 'id' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { res(null); };
    } catch (e) { res(null); }
  });
  return dbp;
}
function store(name, op, val) {
  return db().then(function (d) {
    if (!d) { if (op === 'put') mem[name][val.id] = val; if (op === 'delete') delete mem[name][val]; return op === 'getAll' ? Object.values(mem[name]) : mem[name][val]; }
    return new Promise(function (res, rej) {
      var t = d.transaction(name, op === 'get' || op === 'getAll' ? 'readonly' : 'readwrite'), r = t.objectStore(name)[op](val);
      t.oncomplete = function () { res(r.result); }; t.onerror = t.onabort = function () { rej(t.error); };
    });
  });
}
function usedAssets(obj) { var s = JSON.stringify(obj), out = {}; Object.keys(assets).forEach(function (k) { if (s.indexOf('"' + k + '"') >= 0) out[k] = assets[k]; }); return out; }
function record() { return { id: project.id, name: project.name, updated: Date.now(), project: clone(project), assets: usedAssets(project) }; }
function lastKey(f) { return 'hp_' + f + '_atual'; }
function saveNow() {
  clearTimeout(saveTimer); saveTimer = null;
  var rec = record();
  return store('projects', 'put', rec).then(function () { try { localStorage.setItem(lastKey(fmtOf(rec.project)), rec.id); } catch (e) {} listSaved(); }, function () { msg('Não foi possível salvar. Use "Exportar projeto" para guardar uma cópia.'); });
}
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 700); }
function openRecord(r) {
  Object.assign(assets, r.assets || {}); project = r.project; if (!project.theme.priceColorB) project.theme.priceColorB = '#ffffff'; page = 0; sel = part = null; undoStack = []; redoStack = []; lastSnap = JSON.stringify(project); zoom = 0;
  applyFormat(); loadAll(); refresh();
}
function listSaved() {
  return store('projects', 'getAll').then(function (all) {
    var s = $('encSaved'); s.innerHTML = '';
    all.filter(function (r) { return fmtOf(r.project) === fmtOf(); }).sort(function (a, b) { return b.updated - a.updated; }).forEach(function (r) { s.add(new Option(r.name + ' — ' + new Date(r.updated).toLocaleDateString('pt-BR'), r.id, false, r.id === project.id)); });
  });
}
function listThemes() { var s = $('encTheme'); s.innerHTML = ''; themeList().forEach(function (t, i) { s.add(new Option(t.name, i, false, t.name === project.theme.name)); }); }

/* ---------- ações ---------- */
function msg(t) { $('encMsg').textContent = t; }
function readImage(file, done) {
  var r = new FileReader();
  r.onload = function () {
    var img = new Image();
    img.onload = function () {
      var f = Math.min(1, 2600 / Math.max(img.width, img.height)), src = r.result;
      if (f < 1) { var c = document.createElement('canvas'); c.width = img.width * f; c.height = img.height * f; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c.toDataURL('image/png'); }
      var id = 'u:' + uid(); assets[id] = src; getImg(id); imgCache[id].p.then(function () { done(id, img.width, img.height); });
    };
    img.onerror = function () { msg('Não foi possível ler essa imagem.'); };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}
function pick(accept, done) { var i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = function () { if (i.files[0]) done(i.files[0]); }; i.click(); }
function add(e) { els().push(e); sel = e.id; part = null; commit(); }
function remove() { if (!sel) return; project.pages[page].els = els().filter(function (e) { return e.id !== sel; }); sel = part = null; commit(); }
function duplicate() { var e = selected(); if (!e) return; var c = clone(e); c.id = uid(); c.x += 20; c.y += 20; delete c.role; add(c); }
function layer(dir) { var l = els(), i = l.indexOf(selected()), j = i + dir; if (i < 0 || j < 0 || j >= l.length) return; var t = l[i]; l[i] = l[j]; l[j] = t; commit(); }

var GRIDS = { um: 1, modelo: 7, '2x2': 4, '3x2': 6, '3x3': 9, '4x3': 12, '4x4': 16 };
function arrange(kind, cards) {
  if (single()) kind = 'um';
  var per = GRIDS[kind], pages = Math.max(1, Math.ceil(cards.length / per));
  var others = project.pages.map(function (p) { return p.els.filter(function (e) { return e.type !== 'card'; }); });
  var out = [];
  for (var n = 0; n < pages; n++) {
    var group = cards.slice(n * per, (n + 1) * per);
    group.forEach(function (c, i) {
      var v, x, y, w, h;
      if (kind === 'um') {
        var F = FORMATS[fmtOf()]; v = F.v; w = CARD[v].w; h = CARD[v].h; x = F.x; y = F.y;
      } else if (kind === 'modelo') {
        v = i < 4 ? 'A' : 'B'; w = CARD[v].w; h = CARD[v].h;
        x = i < 4 ? [16, 275, 536, 795][i] : MODEL_X[project.theme.set === 'natal' ? 'natal' : 'classico'][i - 4]; y = i < 4 ? 558 : 919;
      } else {
        var cols = +kind[0], rows = +kind[2], aw = 1031, ah = 822, cw = aw / cols, ch = ah / rows, row = Math.floor(i / cols);
        v = row % 2 ? 'B' : 'A';
        var f = Math.min((cw - 10) / CARD[v].w, (ch - 8) / CARD[v].h); w = CARD[v].w * f; h = CARD[v].h * f;
        x = 12 + (i % cols) * cw + (cw - w) / 2; y = 560 + row * ch + (ch - h) / 2;
      }
      if (c.v !== v) c.parts = {};
      Object.assign(c, { v: v, x: x, y: y, w: w, h: h, rot: 0 });
    });
    var base = others[n] || clone(others[0]).map(function (e) { e.id = uid(); return e; });
    out.push({ els: group.concat(base) });
  }
  for (var k = pages; k < others.length; k++) if (others[k].some(function (e) { return e.role !== 'logo'; })) out.push({ els: others[k] });
  project.pages = out; page = Math.min(page, out.length - 1); sel = part = null;
}
function allCards() { return project.pages.reduce(function (a, p) { return a.concat(p.els.filter(function (e) { return e.type === 'card'; })); }, []); }
function importList(text) {
  var found = [], skipped = 0, old = allCards();
  text.split(/\r?\n/).forEach(function (line) {
    var s = line.trim(); if (!s || /^(produto|nome)\s*[|;,]/i.test(s)) return;
    var p = s.split(/\s*[|;\t]\s*/);
    if (p.length < 2) { var m = s.match(/^(.*?),\s*"?(?:R\$\s*)?(\d+(?:[.,]\d{1,2})?)"?(?:\s*,\s*([A-Za-zÀ-ú0-9]+))?$/); p = m ? [m[1], m[2], m[3]] : []; }
    if (!p[0] || !/\d/.test(p[1] || '')) { skipped++; return; }
    var name = p[0].replace(/^"|"$/g, '').toUpperCase(), prev = old.filter(function (c) { return c.name.toUpperCase() === name; })[0];
    var c = newCard(FORMATS[fmtOf()].v || 'A', 0, 0, name, p[1].replace(/R\$\s*/i, '').replace('.', ','), prev ? prev.photo : /TOMATE/.test(name) ? 'b:tomate' : /BANANA/.test(name) ? 'b:banana' : null);
    c.unit = (p[2] || 'KG').toUpperCase(); found.push(c);
  });
  if (!found.length) { msg('Nenhum produto reconhecido. Use: NOME | PREÇO | UNIDADE'); return; }
  arrange($('encGrid').value, found); found.forEach(function (c) { c.parts = clone((project.adj || {})[c.v] || {}); }); commit();
  msg(found.length + ' produto(s) em ' + project.pages.length + ' página(s).' + (skipped ? ' ' + skipped + ' linha(s) ignorada(s).' : ''));
}

/* ---------- exportação ---------- */
function pageCanvas(i, size) { sizeUp(); var c = document.createElement('canvas'), d = typeof size === 'string' ? size.split('x') : [W * size, H * size]; c.width = Math.round(d[0]); c.height = Math.round(d[1]); var g = c.getContext('2d'); g.scale(c.width / W, c.height / H); renderPage(g, i); return c; }
function blobOf(c, type) { return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('Falha ao gerar a imagem')); }, type, 0.95); }); }
function download(blob, name) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); }
function slug(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'encarte'; }
function makePdf(jpegs, w, h) {
  var enc = new TextEncoder(), chunks = [], len = 0, offs = [];
  function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; }
  function obj(n, body, stream) { offs[n] = len; put(n + ' 0 obj\n' + body + '\n'); if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); } put('endobj\n'); }
  put('%PDF-1.4\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Count ' + jpegs.length + ' /Kids [' + jpegs.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
  jpegs.forEach(function (j, i) {
    var n = 3 + i * 3, draw = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /I ' + (n + 2) + ' 0 R >> >> /Contents ' + (n + 1) + ' 0 R >>');
    obj(n + 1, '<< /Length ' + draw.length + ' >>', draw);
    obj(n + 2, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>', j);
  });
  var start = len, total = 3 + jpegs.length * 3;
  put('xref\n0 ' + total + '\n0000000000 65535 f \n');
  for (var k = 1; k < total; k++) put(String(offs[k]).padStart(10, '0') + ' 00000 n \n');
  put('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF');
  return new Blob(chunks, { type: 'application/pdf' });
}
function exportAs(kind) {
  var scale = $('encRes').value; msg('Gerando arquivo...');
  Promise.all([loadFonts(), loadAll()]).then(function () {
    var name = slug(project.name);
    if (kind === 'pdf') {
      return Promise.all(project.pages.map(function (_, i) { return blobOf(pageCanvas(i, scale), 'image/jpeg').then(function (b) { return b.arrayBuffer(); }).then(function (a) { return new Uint8Array(a); }); }))
        .then(function (j) { var d = scale.split('x'); download(makePdf(j, +d[0], +d[1]), name + '.pdf'); });
    }
    var type = kind === 'jpg' ? 'image/jpeg' : 'image/png';
    if (kind === 'zip') {
      var zip = new JSZip();
      return Promise.all(project.pages.map(function (_, i) { return blobOf(pageCanvas(i, scale), 'image/png').then(function (b) { zip.file(name + '-' + (i + 1) + '.png', b); }); }))
        .then(function () { return zip.generateAsync({ type: 'blob' }); }).then(function (b) { download(b, name + '.zip'); });
    }
    return blobOf(pageCanvas(page, scale), type).then(function (b) { download(b, name + '-pag' + (page + 1) + '.' + kind); });
  }).then(function () { msg('Arquivo pronto.'); }, function (e) { msg('Erro ao exportar: ' + e.message); });
}

/* ---------- painéis ---------- */
function h(tag, attrs, kids) {
  var n = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) { if (k in n && k !== 'list') n[k] = attrs[k]; else n.setAttribute(k, attrs[k]); });
  (kids || []).forEach(function (c) { n.append(c); }); return n;
}
function btn(label, fn, cls) { return h('button', { type: 'button', className: 'enc-btn ' + (cls || ''), textContent: label, onclick: fn }); }
function field(label, obj, key, type, opts, id) {
  var i;
  if (type === 'select') { i = h('select'); opts.forEach(function (o) { i.add(new Option(o[1], o[0], false, String(obj[key]) === String(o[0]))); }); }
  else if (type === 'area') i = h('textarea', { rows: 2, value: obj[key] });
  else { i = h('input', { type: type || 'text' }); if (opts) Object.assign(i, opts); i.value = obj[key]; }
  if (id) i.id = id;
  i.oninput = function () { obj[key] = type === 'number' || type === 'range' ? Number(i.value) : i.value; draw(); };
  i.onchange = function () { commit(); };
  return h('label', {}, [label, i]);
}
var fontOpts = FONTS.map(function (f) { return [f, f]; });
function renderProps() {
  var root = $('encProps'); root.innerHTML = '';
  var e = selected();
  if (!e) { root.append(h('div', { textContent: 'Clique em um item do encarte. Dois cliques em um produto editam cada parte (nome, foto, R$, reais, centavos).' })); return; }
  if (e.type === 'card') {
    var ps = h('select'); ps.add(new Option('Produto inteiro', ''));
    PARTS.filter(function (k) { return k !== 'photo' || geom(e).photo; }).forEach(function (k) { ps.add(new Option(PART_LABEL[k], k, false, k === part)); });
    ps.onchange = function () { part = ps.value || null; refresh(); };
    root.append(h('label', {}, ['Editar parte', ps]),
      h('div', { className: 'enc-grid3' }, [field('Nome', e, 'name'), field('Preço', e, 'price'), field('Un.', e, 'unit')]),
      single() ? btn(e.showRs ? 'Esconder R$' : 'Mostrar R$', function () { e.showRs = !e.showRs; part = null; commit(); }) :
      h('div', { className: 'enc-row' }, [btn('Trocar foto', function () { pick('image/*', function (f) { readImage(f, function (id) { e.photo = id; commit(); }); }); }),
        btn(e.v === 'A' ? 'Usar etiqueta verde' : 'Usar etiqueta amarela', function () { var cxm = e.x + e.w / 2, f = e.w / CARD[e.v].w; e.v = e.v === 'A' ? 'B' : 'A'; f = Math.min(f, e.h / CARD[e.v].h); e.w = CARD[e.v].w * f; e.h = CARD[e.v].h * f; e.x = cxm - e.w / 2; e.parts = {}; commit(); })]));
    if (part) {
      var a = e.parts[part] || { dx: 0, dy: 0, s: 1 };
      var set = function () { e.parts[part] = a; };
      var sz = h('input', { type: 'range', min: 0.3, max: 2, step: 0.01 }); sz.value = a.s; sz.oninput = function () { a.s = +sz.value; set(); draw(); }; sz.onchange = commit;
      root.append(h('label', {}, ['Tamanho: ' + PART_LABEL[part], sz]), btn('Restaurar esta parte', function () { delete e.parts[part]; commit(); }));
    }
    root.append(btn('Aplicar este ajuste a todos os produtos do mesmo tipo', function () { allCards().forEach(function (c) { if (c.v === e.v) c.parts = clone(e.parts); }); commit(); msg('Ajuste aplicado.'); }));
  } else if (e.type === 'text') {
    root.append(field('Texto', e, 'text', 'area', null, 'p-text'), field('Fonte', e, 'font', 'select', fontOpts),
      h('div', { className: 'enc-two' }, [field('Tamanho', e, 'size', 'number', { min: 8, max: 500 }), field('Traçado (px)', e, 'strokeW', 'number', { min: 0, max: 30, step: 0.5 }), field('Cor', e, 'color', 'color'), field('Cor do traçado', e, 'stroke', 'color')]));
  } else if (e.type === 'shape') {
    root.append(h('div', { className: 'enc-two' }, [field('Cor', e, 'color', 'color'), field('Cor da borda', e, 'stroke', 'color'), field('Borda (px)', e, 'strokeW', 'number', { min: 0, max: 40 })]));
  } else root.append(btn('Trocar imagem', function () { pick('image/*', function (f) { readImage(f, function (id, w, ht) { e.src = id; var cy = e.y + e.h / 2; e.h = e.w * ht / w; e.y = cy - e.h / 2; commit(); }); }); }));
  root.append(field('Girar (graus)', e, 'rot', 'number'),
    h('div', { className: 'enc-row' }, [btn('Duplicar', duplicate), btn('Excluir', remove)]),
    h('div', { className: 'enc-row' }, [btn('Trazer p/ frente', function () { layer(1); }), btn('Enviar p/ trás', function () { layer(-1); })]),
    h('div', { className: 'enc-row' }, [btn(e.locked ? 'Destravar' : 'Travar', function () { e.locked = !e.locked; commit(); }), btn('Ocultar', function () { e.hidden = true; sel = part = null; commit(); })]));
}
function swap(a, b) { ['name', 'price', 'unit', 'photo'].forEach(function (k) { var t = a[k]; a[k] = b[k]; b[k] = t; }); commit(); }
function renderProducts() {
  var root = $('encProducts'); root.innerHTML = '';
  var cards = els().filter(function (e) { return e.type === 'card'; });
  cards.forEach(function (c, i) {
    var box = h('div', { className: 'enc-prod' + (c.id === sel ? ' sel' : '') });
    var up_ = btn('↑', function () { swap(c, cards[i - 1]); }), dn = btn('↓', function () { swap(c, cards[i + 1]); });
    up_.disabled = !i; dn.disabled = i === cards.length - 1;
    box.append(h('div', { className: 'enc-grid3' }, [field('Produto ' + (i + 1), c, 'name'), field('Preço', c, 'price'), field('Un.', c, 'unit')]),
      h('div', { className: 'enc-row' }, [btn('Selecionar', function () { sel = c.id; part = null; refresh(); })].concat(single() ? [] : [btn('Foto', function () { pick('image/*', function (f) { readImage(f, function (id) { c.photo = id; commit(); }); }); }), up_, dn], [
        btn('✕', function () { sel = c.id; remove(); })])));
    root.append(box);
  });
}
function renderThemeFields() {
  var root = $('encThemeFields'), t = project.theme; root.innerHTML = '';
  var art = function (label, key) { return btn(label, function () { pick('image/*', function (f) { readImage(f, function (id) { t[key] = id; commit(); }); }); }); };
  var hueObj = { hue: t.hue === null ? 'x' : t.hue };
  var hs = field('Cor da arte (troca o verde)', hueObj, 'hue', 'select', [['x', 'Original'], [0, 'Vermelho'], [25, 'Laranja'], [145, 'Verde-água'], [212, 'Azul'], [280, 'Roxo'], [330, 'Rosa'], [356, 'Vinho']].concat([[120, 'Neutro'], [t.hue, 'Atual']].filter(function (o) { return o[1] === 'Atual' && [null, 0, 25, 145, 212, 280, 330, 356].indexOf(t.hue) < 0; })));
  hs.querySelector('select').onchange = function (ev) { t.hue = ev.target.value === 'x' ? null : +ev.target.value; t.sat = 1; t.val = 1; commit(); };
  hs.querySelector('select').oninput = null;
  root.append(hs,
    h('div', { className: 'enc-row' }, [art('Fundo', 'bg'), art(single() ? 'Etiqueta' : 'Etiqueta 1', 'cardA')].concat(single() ? [] : [art('Etiqueta 2', 'cardB')])),
    h('div', { className: 'enc-row' }, [btn('Trocar logo', function () { pick('image/*', function (f) { readImage(f, function (id, w, ht) {
      project.pages.forEach(function (p) { var l = p.els.filter(function (e) { return e.role === 'logo'; })[0]; if (!l) { l = { id: uid(), type: 'image', role: 'logo', rot: 0 }; p.els.push(l); }
        var F = FORMATS[fmtOf()], k = Math.min(380 / w, F.logoH / ht); Object.assign(l, { src: id, w: w * k, h: ht * k, x: (W - w * k) / 2, y: F.logoY - ht * k / 2 }); }); commit(); }); }); })]),
    h('div', { className: 'enc-two' }, [field('Fonte do nome', t, 'nameFont', 'select', fontOpts), field('Fonte do preço', t, 'priceFont', 'select', fontOpts),
      field('Cor do nome', t, 'nameColor', 'color'), field('Traçado do nome', t, 'nameStroke', 'color'),
      field(single() ? 'Preço' : 'Preço: etiqueta 1', t, 'priceColor', 'color'), single() ? field('KG e R$', t, 'unitColor', 'color') : field('Preço: etiqueta 2', t, 'priceColorB', 'color'),
      field('Traçado do preço', t, 'priceStroke', 'color'), single() ? field('Traçado de KG e R$', t, 'unitStroke', 'color') : '', single() ? field('Traçado do nome (px)', t, 'nameStrokeW', 'number', { min: 0, max: 20, step: 0.5 }) : '',
      field('Espessura do traçado', t, 'strokeW', 'number', { min: 0, max: 12, step: 0.5 })]),
    field('Nome do tema', t, 'name'),
    btn('Salvar como meu tema', function () {
      if (single()) t.fmt = fmtOf();
      if (THEMES.some(function (x) { return x.name === t.name; })) t.name = t.name + ' (meu)';
      var old = customThemes.filter(function (r) { return r.theme.name === t.name; })[0];
      var rec = { id: old ? old.id : uid(), theme: clone(t), assets: usedAssets(t) };
      customThemes = customThemes.filter(function (r) { return r.id !== rec.id; }).concat(rec);
      store('themes', 'put', rec).then(function () { msg('Tema salvo.'); }, function () { msg('Não foi possível salvar o tema.'); }); listThemes(); commit();
    }, 'go'));
}
function refresh() {
  if (!started) return;
  var active = document.activeElement;
  renderProps(); syncAdjust(); renderProducts(); renderThemeFields(); listThemes();
  $('encName').value = project.name;
  var ps = $('encPage'); ps.innerHTML = ''; project.pages.forEach(function (_, i) { ps.add(new Option('Página ' + (i + 1) + ' de ' + project.pages.length, i, false, i === page)); });
  $('encUndo').disabled = !undoStack.length; $('encRedo').disabled = !redoStack.length;
  var hidden = els().filter(function (e) { return e.hidden; }).length; $('encShow').disabled = !hidden;
  draw();
}

/* ---------- ajustes por configurações (sem arrastar) ---------- */
var ADJ = ['name', 'int', 'comma', 'cents', 'unit', 'rs', 'photo'];
var ADJ_LABEL = { name: 'Nome', int: 'Preço principal (reais)', comma: 'Vírgula', cents: 'Centavos', unit: 'KG / unidade', rs: 'R$', photo: 'Foto' };
var ADJ_FIELDS = [['dx', '↔ Horizontal', 1, -400, 400], ['dy', '↕ Vertical', 1, -400, 400], ['s', 'Tamanho %', 2, 20, 300]];
var adjTarget = 'sel';
function adjCards() {
  if (adjTarget === 'sel') { var e = selected() || (single() ? pageCard() : null); return e && e.type === 'card' ? [e] : []; }
  return allCards().filter(function (c) { return adjTarget === 'all' || c.v === adjTarget; });
}
function adjKinds() { return single() ? [FORMATS[fmtOf()].v] : ['A', 'B']; }
function adjTargets() {
  var s = $('encAdjTarget'); s.innerHTML = '';
  (single() ? [['sel', 'Produto desta página'], ['all', 'Todas as páginas']] : [['sel', 'Somente o produto selecionado'], ['A', 'Todas as etiquetas amarelas (de cima)'], ['B', 'Todas as etiquetas verdes (de baixo)'], ['all', 'Todos os produtos']]).forEach(function (o) { s.add(new Option(o[1], o[0])); });
  adjTarget = 'sel';
}
function adjRead(c, key, f) { var a = (c && c.parts[key]) || { dx: 0, dy: 0, s: 1 }; return Math.round(f === 's' ? a.s * 100 : a[f]); }
/* o ajuste feito em grupo fica guardado para os produtos criados depois */
function adjRemember(v, key, f, val) {
  project.adj = project.adj || {}; var t = project.adj[v] = project.adj[v] || {};
  if (f === null) { delete t[key]; return; }
  t[key] = t[key] || { dx: 0, dy: 0, s: 1 }; t[key][f] = val;
}
function adjSet(key, f, shown) {
  var list = adjCards();
  if (!list.length) { msg('Clique em um produto no encarte ou escolha um grupo em "Aplicar em".'); return false; }
  var val = f === 's' ? Math.max(20, Math.min(300, shown)) / 100 : Math.max(-400, Math.min(400, shown));
  list.forEach(function (c) { var a = Object.assign({ dx: 0, dy: 0, s: 1 }, c.parts[key]); a[f] = val; c.parts[key] = a; });
  if (adjTarget !== 'sel') (adjTarget === 'all' ? adjKinds() : [adjTarget]).forEach(function (v) { adjRemember(v, key, f, val); });
  draw(); return true;
}
function adjReset(keys) {
  var list = adjCards(); if (!list.length) return msg('Escolha um produto ou um grupo.');
  keys.forEach(function (key) {
    list.forEach(function (c) { delete c.parts[key]; });
    if (adjTarget !== 'sel') (adjTarget === 'all' ? adjKinds() : [adjTarget]).forEach(function (v) { adjRemember(v, key, null); });
  });
  commit();
}
function buildAdjust() {
  var root = $('encAdjust'), target = h('select', { id: 'encAdjTarget' });
  target.onchange = function () { adjTarget = target.value; syncAdjust(); };
  root.append(h('label', {}, ['Aplicar em', target]), h('div', { id: 'encAdjInfo', className: 'enc-hint' }));
  ADJ.forEach(function (key) {
    var box = h('div', { className: 'enc-prod', id: 'adjbox-' + key }, [h('div', { className: 'enc-row' }, [h('strong', { textContent: ADJ_LABEL[key] }), btn('Restaurar', function () { adjReset([key]); }, 'enc-mini')])]);
    ADJ_FIELDS.forEach(function (d) {
      var f = d[0], input = h('input', { type: 'number', id: 'adj-' + key + '-' + f, step: 1, min: d[3], max: d[4] });
      input.setAttribute('aria-label', ADJ_LABEL[key] + ' ' + d[1]);
      var bump = function (n) { var c = adjCards()[0]; if (adjSet(key, f, adjRead(c, key, f) + n)) commit(); };
      input.oninput = function () { if (input.value !== '' && input.value !== '-' && (f !== 's' || +input.value >= 20)) adjSet(key, f, +input.value); };
      input.onchange = function () { if (input.value !== '') adjSet(key, f, +input.value); commit(); };
      input.onfocus = function () { var e = selected(); if (e && e.type === 'card') { part = key; draw(); } };
      var minus = btn('−', function () { bump(-d[2]); }), plus = btn('+', function () { bump(d[2]); });
      minus.id = 'adj-' + key + '-' + f + '-menos'; plus.id = 'adj-' + key + '-' + f + '-mais';
      box.append(h('div', { className: 'enc-step' }, [h('span', { textContent: d[1] }), minus, input, plus]));
    });
    root.append(box);
  });
  root.append(btn('Restaurar tudo', function () { adjReset(ADJ); }));
}
function syncAdjust() {
  $('adjbox-photo').style.display = single() ? 'none' : '';
  var list = adjCards(), c = list[0];
  $('encAdjInfo').textContent = !c ? 'Clique em um produto no encarte, ou escolha um grupo acima.' : adjTarget === 'sel' ? 'Ajustando: ' + c.name : 'Ajustando ' + list.length + ' produto(s).';
  ADJ.forEach(function (key) { ADJ_FIELDS.forEach(function (d) {
    var id = 'adj-' + key + '-' + d[0], i = $(id);
    if (document.activeElement !== i) i.value = c ? adjRead(c, key, d[0]) : '';
    i.disabled = $(id + '-menos').disabled = $(id + '-mais').disabled = !c;
  }); });
}

/* ---------- montagem ---------- */
var HTML = '<aside class="enc-side">' +
 '<details open><summary>Item selecionado</summary><div id="encProps"></div></details>' +
 '<details open><summary>Ajustar nome e preço</summary><div id="encAdjust"></div></details>' +
 '<details open><summary>Produtos desta página</summary><div><div id="encProducts" style="display:flex;flex-direction:column;gap:7px"></div><button type="button" class="enc-btn go" id="encAddCard">+ Adicionar produto</button></div></details>' +
 '<details><summary>Lista de produtos e disposição</summary><div><textarea id="encList" rows="6" placeholder="TOMATE | 14,99 | KG&#10;BANANA PRATA | 5,99 | KG"></textarea>' +
 '<label>Disposição<select id="encGrid"><option value="modelo">Modelo (4 em cima + 3 embaixo)</option><option value="2x2">2 x 2</option><option value="3x2">3 x 2</option><option value="3x3">3 x 3</option><option value="4x3">4 x 3</option><option value="4x4">4 x 4</option></select></label>' +
 '<div class="enc-row"><button type="button" class="enc-btn go" id="encImport">Gerar da lista</button><button type="button" class="enc-btn" id="encCsv">Abrir CSV</button><button type="button" class="enc-btn" id="encArrange">Só reorganizar</button></div></div></details>' +
 '<details><summary>Tema</summary><div><label>Tema<select id="encTheme"></select></label><div id="encThemeFields" style="display:flex;flex-direction:column;gap:8px"></div></div></details>' +
 '<details><summary>Meus encartes</summary><div><label>Nome deste encarte<input id="encName"></label><label>Salvos neste navegador<select id="encSaved"></select></label>' +
 '<div class="enc-row"><button type="button" class="enc-btn" id="encOpen">Abrir</button><button type="button" class="enc-btn" id="encNew">Novo (modelo)</button><button type="button" class="enc-btn go" id="encNewNatal">Novo de Natal</button><button type="button" class="enc-btn" id="encCopy">Salvar cópia</button><button type="button" class="enc-btn" id="encDel">Apagar</button></div>' +
 '<div class="enc-row"><button type="button" class="enc-btn" id="encExpProj">Exportar projeto</button><button type="button" class="enc-btn" id="encImpProj">Importar projeto</button></div></div></details>' +
 '</aside><section class="enc-main"><div class="enc-bar">' +
 '<button type="button" class="enc-btn" id="encUndo">↶ Desfazer</button><button type="button" class="enc-btn" id="encRedo">↷ Refazer</button>' +
 '<button type="button" class="enc-btn" id="encText">+ Texto</button><button type="button" class="enc-btn" id="encImage">+ Imagem</button>' +
 '<select id="encShape"><option value="">+ Forma</option><option value="seal">Selo de oferta</option><option value="rect">Retângulo</option><option value="ellipse">Círculo</option></select>' +
 '<button type="button" class="enc-btn" id="encShow">Mostrar ocultos</button>' +
 '<button type="button" class="enc-btn" id="encOut">−</button><span id="encZoomTxt"></span><button type="button" class="enc-btn" id="encIn">+</button><button type="button" class="enc-btn" id="encFit">Ajustar</button></div>' +
 '<div class="enc-bar"><select id="encPage"></select><button type="button" class="enc-btn" id="encPageAdd">Duplicar página</button><button type="button" class="enc-btn" id="encPageDel">Excluir página</button>' +
 '<select id="encRes"><option value="2.35">A4 300 dpi</option><option value="1">Tela (1055x1491)</option></select>' +
 '<button type="button" class="enc-btn go" id="encPng">PNG</button><button type="button" class="enc-btn go" id="encJpg">JPG</button><button type="button" class="enc-btn go" id="encPdf">PDF</button><button type="button" class="enc-btn" id="encZip">ZIP (todas)</button></div>' +
 '<div class="enc-stage"><canvas id="encCanvas"></canvas></div><div class="enc-msg" id="encMsg"></div></section>';

function wire() {
  var on = function (id, fn) { $(id).onclick = fn; };
  cv = $('encCanvas'); cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  on('encUndo', function () { travel(undoStack, redoStack); }); on('encRedo', function () { travel(redoStack, undoStack); });
  on('encText', function () { var e = { id: uid(), type: 'text', text: 'OFERTAS DA SEMANA', font: 'TitanOne', size: 50, color: '#fdf817', stroke: '#000000', strokeW: 2, x: 0, y: 700, rot: 0 }; textBox(e); e.x = (W - e.w) / 2; add(e); });
  on('encImage', function () { pick('image/*', function (f) { readImage(f, function (id, w, ht) { var k = Math.min(1, 400 / Math.max(w, ht)); add({ id: uid(), type: 'image', src: id, w: w * k, h: ht * k, x: (W - w * k) / 2, y: 600, rot: 0 }); }); }); });
  $('encShape').onchange = function () { var k = this.value; this.value = ''; if (k) add({ id: uid(), type: 'shape', kind: k, color: '#e30613', stroke: '#fdf817', strokeW: 4, x: 427, y: 600, w: 200, h: k === 'rect' ? 100 : 200, rot: 0 }); };
  on('encShow', function () { els().forEach(function (e) { delete e.hidden; }); commit(); });
  on('encIn', function () { zoom = Math.min(3, viewScale() * 1.25); draw(); }); on('encOut', function () { zoom = Math.max(0.2, viewScale() / 1.25); draw(); }); on('encFit', function () { zoom = 0; draw(); });
  $('encPage').onchange = function () { page = +this.value; sel = part = null; refresh(); };
  on('encPageAdd', function () { var p = clone(project.pages[page]); p.els.forEach(function (e) { e.id = uid(); }); project.pages.splice(++page, 0, p); sel = part = null; commit(); });
  on('encPageDel', function () { if (project.pages.length < 2) return msg('O encarte precisa ter ao menos uma página.'); project.pages.splice(page, 1); page = Math.max(0, page - 1); sel = part = null; commit(); });
  ['png', 'jpg', 'pdf', 'zip'].forEach(function (k) { on('enc' + k[0].toUpperCase() + k.slice(1), function () { exportAs(k); }); });
  on('encAddCard', function () {
    if (single()) {
      var kept = els().filter(function (e) { return e.role === 'logo'; }).map(function (e) { var k = clone(e); k.id = uid(); return k; });
      var F = FORMATS[fmtOf()], nc = newCard(F.v, F.x, F.y, 'PRODUTO', '0,00', null); nc.parts = clone((project.adj || {})[F.v] || {});
      project.pages.push({ els: [nc].concat(kept) }); page = project.pages.length - 1; sel = nc.id; part = null; commit(); return;
    }
    var n = els().filter(function (e) { return e.type === 'card'; }).length, c = newCard('A', 405 + (n % 5) * 15, 700 + (n % 5) * 15, 'PRODUTO', '0,00', null);
    c.parts = clone((project.adj || {}).A || {}); add(c); msg('Produto adicionado. Arraste-o ou use "Só reorganizar" para encaixar na grade.');
  });
  on('encImport', function () { importList($('encList').value); });
  on('encCsv', function () { pick('.csv,.txt', function (f) { f.text().then(function (t) { $('encList').value = t; importList(t); }); }); });
  on('encArrange', function () { arrange($('encGrid').value, allCards()); commit(); });
  $('encTheme').onchange = function () {
    var chosen = themeList()[+this.value], c = customThemes.filter(function (r) { return r.theme === chosen; })[0];
    if (c) Object.assign(assets, c.assets);
    var from = MODEL_X[project.theme.set === 'natal' ? 'natal' : 'classico'];
    project.theme = Object.assign(clone(BASE_THEME), clone(chosen));
    var to = MODEL_X[project.theme.set === 'natal' ? 'natal' : 'classico'];
    /* etiquetas que estão na posição do modelo acompanham o modelo do novo tema */
    allCards().forEach(function (k) { var j = from.indexOf(k.x); if (k.v === 'B' && k.y === 919 && j >= 0) k.x = to[j]; });
    loadAll(); commit();
  };
  $('encName').onchange = function () { project.name = this.value.trim() || 'Encarte'; commit(); };
  on('encOpen', function () { var id = $('encSaved').value; (saveTimer ? saveNow() : Promise.resolve()).then(function () { return store('projects', 'get', id); }).then(function (r) { if (r) { openRecord(r); saveNow(); msg('Encarte aberto.'); } }); });
  on('encNewNatal', function () { (saveTimer ? saveNow() : Promise.resolve()).then(function () { openRecord({ project: modelProject(true) }); saveNow(); }); });
  on('encNew', function () { (saveTimer ? saveNow() : Promise.resolve()).then(function () { openRecord({ project: freshProject(fmtOf()) }); saveNow(); }); });
  on('encCopy', function () { saveNow().then(function () { project.id = uid(); project.name += ' (cópia)'; commit(); saveNow(); }); });
  on('encDel', function () { var id = $('encSaved').value; if (!id || !confirm('Apagar este encarte salvo?')) return; clearTimeout(saveTimer); saveTimer = null; store('projects', 'delete', id).then(function () { if (id === project.id) openRecord({ project: freshProject(fmtOf()) }); listSaved(); }); });
  on('encExpProj', function () { download(new Blob([JSON.stringify(record())], { type: 'application/json' }), slug(project.name) + '.encarte.json'); });
  on('encImpProj', function () { pick('.json', function (f) { f.text().then(function (t) { var r = JSON.parse(t); if (!r.project || !r.project.pages || !r.project.theme) throw 0; r.project.id = uid(); openRecord(r); saveNow(); msg('Projeto importado.'); }).catch(function () { msg('Esse arquivo não é um projeto de encarte válido.'); }); }); });
  document.addEventListener('keydown', function (ev) {
    if ($('panel-encarte').classList.contains('hidden') || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    var k = ev.key.toLowerCase(), mod = ev.ctrlKey || ev.metaKey, e = selected();
    if (mod && k === 'z') { ev.preventDefault(); ev.shiftKey ? travel(redoStack, undoStack) : travel(undoStack, redoStack); }
    else if (mod && k === 'y') { ev.preventDefault(); travel(redoStack, undoStack); }
    else if (mod && k === 'd') { ev.preventDefault(); duplicate(); }
    else if (k === 'delete' || k === 'backspace') { if (e && !e.locked) { ev.preventDefault(); remove(); } }
    else if (k === 'escape') { if (part) part = null; else sel = null; refresh(); }
    else if (e && !e.locked && /^arrow/.test(k)) {
      ev.preventDefault(); var st = ev.shiftKey ? 10 : 1, dx = k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, dy = k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0;
      if (part) { var a = e.parts[part] || { dx: 0, dy: 0, s: 1 }; a.dx += dx; a.dy += dy; e.parts[part] = a; } else { e.x += dx; e.y += dy; }
      commit();
    }
  });
  window.addEventListener('resize', draw);
  window.addEventListener('pagehide', function () { if (saveTimer) saveNow(); });
}
function applyFormat() {
  var f = fmtOf(), F = FORMATS[f], one = f !== 'encarte';
  sizeUp();
  var r = $('encRes'); r.innerHTML = ''; F.res.forEach(function (o) { r.add(new Option(o[1], o[0])); });
  [$('encGrid').parentElement, $('encArrange'), $('encNewNatal'), $('encPdf')].forEach(function (n) { n.style.display = one ? 'none' : ''; });
  $('encNew').textContent = one ? 'Novo (modelo)' : 'Novo (modelo)';
  $('encAddCard').textContent = one ? '+ Novo produto (nova página)' : '+ Adicionar produto';
  $('encList').placeholder = 'TOMATE | 14,99 | KG\nBANANA PRATA | 5,99 | KG' + (one ? '\n(uma página para cada produto)' : '');
  adjTargets(); markTabs();
}
var switching = Promise.resolve();
function openFormat(fmt) {
  if (!started) return start(fmt);
  switching = switching.then(function () {
    if (fmtOf() === fmt) { draw(); return; }
    var last; try { last = localStorage.getItem(lastKey(fmt)); } catch (e) {}
    return (saveTimer ? saveNow() : Promise.resolve()).then(function () { return last ? store('projects', 'get', last) : null; })
      .then(function (r) { openRecord(r || { project: freshProject(fmt) }); msg(''); return saveNow(); });
  }).catch(function () { msg('Não foi possível trocar de formato.'); });
}
function start(fmt) {
  project = freshProject(fmt); sizeUp(); lastSnap = JSON.stringify(project);
  $('panel-encarte').innerHTML = HTML; buildAdjust(); started = true; wire(); applyFormat(); refresh();
  var f = fmtOf(), last; try { last = localStorage.getItem(lastKey(f)) || (f === 'encarte' ? localStorage.getItem('hp_encarte_atual') : null); } catch (e) {}
  Promise.all([store('themes', 'getAll'), last ? store('projects', 'get', last) : null]).then(function (r) {
    customThemes = r[0] || []; if (r[1]) openRecord(r[1]); else refresh(); return listSaved();
  }).catch(function () { msg('Não foi possível ler os encartes salvos.'); });
  Promise.all([loadFonts(), loadAll()]).then(function () { refresh(); window.__encReady = true; }, function () { msg('Falha ao carregar as fontes.'); });
}

var tabs = document.querySelector('.tabs'), tabEls = {}, current = null;
var panel = h('div', { id: 'panel-encarte', className: 'hidden' });
$('panel-batch').parentElement.appendChild(panel);
function markTabs() { Object.keys(tabEls).forEach(function (k) { tabEls[k].classList.toggle('active', current !== null && k === fmtOf()); }); }
function show(on) {
  panel.classList.toggle('hidden', !on); if (!on) { current = null; Object.keys(tabEls).forEach(function (k) { tabEls[k].classList.remove('active'); }); }
  document.querySelector('.template-picker').classList.toggle('hidden', on);
}
Object.keys(FORMATS).forEach(function (f) {
  var tab = tabEls[f] = h('button', { type: 'button', className: 'tab', id: 'tab-' + f, textContent: FORMATS[f].label });
  tabs.appendChild(tab);
  tab.onclick = function () {
    ['single', 'batch'].forEach(function (n) { $('tab-' + n).classList.remove('active'); $('panel-' + n).classList.add('hidden'); });
    current = f; show(true); openFormat(f); Object.keys(tabEls).forEach(function (k) { tabEls[k].classList.toggle('active', k === f); });
  };
});
['tab-single', 'tab-batch'].forEach(function (id) { $(id).addEventListener('click', function () { show(false); }); });
window.__enc = { get project() { return project; }, pageCanvas: function (i, s) { return pageCanvas(i, s); } };
})();
