(function () {
  if (!('serviceWorker' in navigator)) return;
  var host = location.hostname.toLowerCase(), first = host.split('.')[0];
  var sandbox = /^(localhost|127\.0\.0\.1)$/.test(host) ||
    (/(\.lovable\.app|\.gpt-eng\.com|\.gptengineer\.run)$/.test(host) && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) || /^project--.+-dev$/.test(first))) ||
    /(^|\.)(lovableproject\.com|lovableproject-dev\.com|beta\.lovable\.dev)$/.test(host);
  var refused = window.self !== window.top || sandbox || new URLSearchParams(location.search).get('sw') === 'off';
  if (refused) {
    navigator.serviceWorker.getRegistrations().then(function (all) { all.forEach(function (r) { var w = r.active || r.waiting || r.installing; if (w && new URL(w.scriptURL).pathname === new URL('sw.js', location.href).pathname) r.unregister(); }); });
    return;
  }
  window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').then(function (r) { r.update(); }).catch(function () {}); });
})();
