(function () {
  var D = window.MAJOR_DATA, Y = D.years, n = Y.length;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (v) { return v.toLocaleString('en-US'); };
  var COLORS = ['#2f6f9f', '#e08a00', '#6a4c93', '#2a9d8f', '#8d6e63', '#999999'];

  // Group programs by major name.
  var majors = {};
  D.programs.forEach(function (p) { (majors[p.major] = majors[p.major] || []).push(p); });
  var list = Object.keys(majors).map(function (name) {
    var tot = Y.map(function (_, i) { return majors[name].reduce(function (s, p) { return s + p.counts[i]; }, 0); });
    return { name: name, progs: majors[name], totals: tot, latest: tot[n - 1], peak: Math.max.apply(null, tot) };
  }).sort(function (a, b) { return a.name.localeCompare(b.name); });
  var byName = {}; list.forEach(function (m) { byName[m.name] = m; });

  var input = $('mj-input'), ul = $('mj-list'), active = -1, shown = [];

  function matches(q) {
    q = q.trim().toLowerCase(); if (!q) return [];
    var words = q.split(/\s+/);
    return list.filter(function (m) { var s = m.name.toLowerCase(); return words.every(function (w) { return s.indexOf(w) > -1; }); })
      .sort(function (a, b) { return (b.name.toLowerCase().indexOf(q) === 0) - (a.name.toLowerCase().indexOf(q) === 0) || b.peak - a.peak; })
      .slice(0, 12);
  }
  function renderList() {
    shown = matches(input.value); active = -1;
    ul.innerHTML = '';
    shown.forEach(function (m, i) {
      var li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = 'mj-opt' + i;
      li.textContent = m.name; var s = document.createElement('small');
      s.textContent = m.latest ? fmt(m.latest) + ' students in 2025' : 'no longer offered'; li.appendChild(s);
      li.addEventListener('mousedown', function (e) { e.preventDefault(); pick(m.name); });
      ul.appendChild(li);
    });
    ul.hidden = !shown.length; input.setAttribute('aria-expanded', String(!!shown.length));
    if (input.value.trim() && !shown.length) { ul.hidden = false; ul.innerHTML = '<li>No majors match “' + input.value.replace(/</g, '&lt;') + '”</li>'; }
  }
  function mark() {
    Array.prototype.forEach.call(ul.children, function (li, i) { li.setAttribute('aria-selected', i === active); });
    if (shown[active]) input.setAttribute('aria-activedescendant', 'mj-opt' + active);
  }
  input.addEventListener('input', renderList);
  input.addEventListener('focus', renderList);
  input.addEventListener('blur', function () { ul.hidden = true; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { active = Math.min(active + 1, shown.length - 1); mark(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(active - 1, 0); mark(); e.preventDefault(); }
    else if (e.key === 'Enter') { var m = shown[active >= 0 ? active : 0]; if (m) pick(m.name); }
    else if (e.key === 'Escape') ul.hidden = true;
  });

  // Suggestions
  ['Journalism', 'Nursing', 'Computer Science', 'Psychology', 'Biological Sciences'].forEach(function (q) {
    var m = list.filter(function (x) { return x.name.toLowerCase().indexOf(q.toLowerCase()) === 0 && x.latest; })[0];
    if (!m) return;
    var b = document.createElement('button'); b.type = 'button'; b.textContent = m.name;
    b.addEventListener('click', function () { pick(m.name); }); $('mj-suggest').appendChild(b);
  });

  function pick(name) {
    input.value = name; ul.hidden = true; input.blur();
    var m = byName[name]; if (!m) return;
    $('mj-empty').hidden = true; $('mj-result').hidden = false;
    $('mj-name').textContent = name;
    stats(m); chart(m); table(m);
    if (history.replaceState) history.replaceState(null, '', '#' + encodeURIComponent(name));
  }

  function stats(m) {
    var t = m.totals, last = t[n - 1], first = t[0], peak = m.peak, py = Y[t.indexOf(peak)];
    var ch = first ? (last - first) / first * 100 : null, cls = ch === null ? '' : ch >= 0 ? 'up' : 'down';
    var chTxt = first ? (ch >= 0 ? '+' : '') + Math.round(ch) + '%' : 'New since 2016';
    if (!first && !last) chTxt = '—';
    $('mj-stats').innerHTML =
      '<div class="mj-stat"><b>' + fmt(last) + '</b><span>students, Fall ' + Y[n - 1] + '</span></div>' +
      '<div class="mj-stat"><b class="' + cls + '">' + chTxt + '</b><span>change since Fall ' + Y[0] + ' (' + fmt(first) + ')</span></div>' +
      '<div class="mj-stat"><b>' + fmt(peak) + '</b><span>peak, Fall ' + py + '</span></div>';
  }

  function chart(m) {
    var W = 760, H = 340, L = 52, R = 20, T = 20, B = 36, pw = W - L - R, ph = H - T - B;
    var series = [{ label: 'Total', vals: m.totals, color: '#ba1f1f', w: 3.5 }];
    if (m.progs.length > 1) m.progs.slice().sort(function (a, b) { return b.counts[n - 1] - a.counts[n - 1] || Math.max.apply(null, b.counts) - Math.max.apply(null, a.counts); })
      .slice(0, 5).forEach(function (p, i) { series.push({ label: p.college + ' · ' + p.degree, vals: p.counts, color: COLORS[i], w: 1.8 }); });
    var max = Math.max.apply(null, m.totals), step = niceStep(max / 4), top = Math.ceil(max / step) * step || step;
    var x = function (i) { return L + pw * i / (n - 1); }, y = function (v) { return T + ph - ph * v / top; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Line chart of ' + m.name + ' enrollment, Fall ' + Y[0] + ' to Fall ' + Y[n - 1] + '">';
    for (var v = 0; v <= top; v += step) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#e3e3e3"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="12" fill="#515151">' + fmt(v) + '</text>';
    Y.forEach(function (yr, i) { s += '<text x="' + x(i) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="12" fill="#515151">' + yr + '</text>'; });
    series.slice().reverse().forEach(function (sr) {
      s += '<polyline fill="none" stroke="' + sr.color + '" stroke-width="' + sr.w + '" stroke-linejoin="round" points="' + sr.vals.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ') + '"/>';
    });
    m.totals.forEach(function (v, i) { s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4.5" fill="#fff" stroke="#ba1f1f" stroke-width="2.5"/>'; });
    s += '<text x="' + x(0) + '" y="' + (y(m.totals[0]) - 12) + '" text-anchor="start" font-size="13" font-weight="700" fill="#222">' + fmt(m.totals[0]) + '</text>';
    s += '<text x="' + x(n - 1) + '" y="' + (y(m.totals[n - 1]) - 12) + '" text-anchor="end" font-size="13" font-weight="700" fill="#222">' + fmt(m.totals[n - 1]) + '</text>';
    s += '<line id="mj-vl" y1="' + T + '" y2="' + (T + ph) + '" stroke="#999" stroke-dasharray="3" visibility="hidden"/>';
    s += '<rect id="mj-hit" x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg><div class="mj-tip" hidden></div>';
    var box = $('mj-chart'); box.innerHTML = s;
    var svg = box.querySelector('svg'), tip = box.querySelector('.mj-tip'), vl = svg.querySelector('#mj-vl');
    function move(e) {
      var r = svg.getBoundingClientRect(), cx = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      var i = Math.max(0, Math.min(n - 1, Math.round(((cx / r.width * W) - L) / pw * (n - 1))));
      vl.setAttribute('x1', x(i)); vl.setAttribute('x2', x(i)); vl.setAttribute('visibility', 'visible');
      tip.hidden = false; tip.textContent = 'Fall ' + Y[i] + ': ' + fmt(m.totals[i]) + ' students';
      tip.style.left = (x(i) / W * r.width) + 'px'; tip.style.top = (y(m.totals[i]) / H * r.height) + 'px';
    }
    var hit = svg.querySelector('#mj-hit');
    hit.addEventListener('mousemove', move); hit.addEventListener('touchstart', move); hit.addEventListener('touchmove', move);
    hit.addEventListener('mouseleave', function () { tip.hidden = true; vl.setAttribute('visibility', 'hidden'); });
    $('mj-legend').innerHTML = series.length > 1 ? series.map(function (sr) { return '<span><i style="background:' + sr.color + '"></i>' + sr.label + '</span>'; }).join('') : '';
  }
  function niceStep(r) { if (r <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }

  function table(m) {
    var h = '<tr><th>College · degree</th>' + Y.map(function (y) { return '<th>' + y + '</th>'; }).join('') + '</tr>';
    m.progs.slice().sort(function (a, b) { return b.counts[n - 1] - a.counts[n - 1]; }).forEach(function (p) {
      h += '<tr><td>' + p.college + ' · ' + p.degree + '</td>' + p.counts.map(function (c) { return '<td>' + (c ? fmt(c) : '–') + '</td>'; }).join('') + '</tr>';
    });
    if (m.progs.length > 1) h += '<tr class="total"><td>Total</td>' + m.totals.map(function (c) { return '<td>' + fmt(c) + '</td>'; }).join('') + '</tr>';
    $('mj-table').innerHTML = h;
  }

  var hash = decodeURIComponent(location.hash.slice(1)); if (byName[hash]) pick(hash);
})();
