// The stage on the unfolded Duo: its size, what that size squeezed, what a
// finger is asked to hit on it, and the places that mixed the screen's pixels
// with the stage's.
//
// The Duo's shape is 720 on its short side at 87% (.dense): 720x1024 on end,
// 1024x720 on its side. The test window is the tablet's, so the shape is put on
// by hand and fitStage() takes it off again.
function duoShape(kind) {
  var b = document.body, r = document.documentElement.style, app = document.querySelector('.app');
  // The clock a suite runs under does not drive CSS transitions, so a control
  // caught changing shape would be measured where it started, not where it ends.
  if (!document.getElementById('__duoStill')) {
    var st = document.createElement('style'); st.id = '__duoStill';
    st.textContent = '.app, .app *, .editpage, .editpage * { transition: none !important; }';
    document.head.appendChild(st);
  }
  ['compact', 'dense', 'fitpages', 'scaled'].forEach(function (c) { b.classList.toggle(c, !!kind); });
  b.classList.toggle('portrait', kind === 'end');
  if (!kind) { fitStage(); return; }
  var w = kind === 'end' ? 720 : 1024, h = kind === 'end' ? 1024 : 720;
  app.style.width = w + 'px'; app.style.height = h + 'px';
  app.style.transform = 'scale(0.869)'; app.style.transformOrigin = 'center center';
  r.setProperty('--fit', '0.869'); r.setProperty('--fit-w', w + 'px'); r.setProperty('--fit-h', h + 'px');
}
function duoWait(ms) { return new Promise(function (r) { setTimeout(r, ms || 60); }); }
// how far an element answers, in the screen's pixels, against how it is drawn
function duoReach(e) {
  var r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  function span(dx, dy) {
    var n = 0;
    for (var i = 1; i < 60; i++) { var h = document.elementFromPoint(cx + dx * i, cy + dy * i); if (h === e || (h && e.contains(h))) n = i; else break; }
    return n;
  }
  return { w: span(-1, 0) + span(1, 0) + 1, h: span(0, -1) + span(0, 1) + 1, dw: Math.round(r.width), dh: Math.round(r.height) };
}
function duoOverlap(a, b) {
  var x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
  return Math.min(Math.min(x.right, y.right) - Math.max(x.left, y.left), Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top));
}

test('the stage is 720 on its short side on the Duo, and the tablet keeps its own', function (T) {
  function sh(w, h) { var s = stageShape(w, h); return s.w + 'x' + s.h + (s.portrait ? ' end' : '') + (s.dense ? ' dense' : ''); }
  T.eq(sh(890, 626), '1024x720 dense', 'the Duo on its side');
  T.eq(sh(626, 890), '720x1024 end dense', 'the Duo on end');
  T.eq(sh(678, 466), '1048x720 dense', 'inside Decaid as an enlarged phone app, on its side');
  T.eq(sh(466, 678), '720x1048 end dense', 'and on end');
  T.eq(sh(1280, 800), '1280x800', 'the tablet');
  T.eq(sh(1024, 640), '1280x800', 'a smaller screen of the tablet\'s shape keeps the tablet\'s stage');
  T.eq(sh(1024, 768), '1100x825', 'an iPad on its side is as it was');
  T.eq(sh(768, 1024), '800x1067 end', 'and on end');
  T.near(Math.min(890 / 1024, 626 / 720), 0.869, 0.002, 'which is 87% on the Duo, where it was 78');
});

// A screen of w x h laid out as fitStage() lays it, without the window.
function ipadShape(w, h) {
  var sh = stageShape(w, h), s = Math.min(w / sh.w, h / sh.h), b = document.body, app = document.querySelector('.app');
  var reshaped = sh.portrait || sh.w < STAGE_W;
  duoShape(null);
  b.classList.toggle('portrait', sh.portrait); b.classList.toggle('compact', reshaped);
  b.classList.toggle('dense', reshaped && sh.dense); b.classList.toggle('fitpages', reshaped && s < 0.97);
  b.classList.toggle('tall', !sh.portrait && sh.h > STAGE_H);
  app.style.width = sh.w + 'px'; app.style.height = sh.h + 'px';
  return sh;
}

test('an iPad Air keeps the tablet\'s width on its side and the screen\'s on end', function (T) {
  function sh(w, h) { var s = stageShape(w, h); return s.w + 'x' + s.h + (s.portrait ? ' end' : '') + (s.dense ? ' dense' : ''); }
  T.eq(sh(1180, 820), '1280x889', 'the 11-inch on its side: the tablet\'s width, taller');
  T.eq(sh(820, 1180), '820x1180 end', 'and on end, as wide as the screen');
  T.eq(sh(1366, 1024), '1280x960', 'the 13-inch on its side');
  T.eq(sh(1024, 1366), '1024x1366 end', 'and on end');
  T.eq(sh(1133, 744), '1280x841', 'an iPad mini on its side, at 89%');
});

test('on an iPad Air the recipe\'s numbers stand clear of their buttons', function (T) {
  [[1180, 820], [820, 1180], [1366, 1024], [1024, 1366]].forEach(function (s) {
    ipadShape(s[0], s[1]);
    var f = T.el('.recipe').getBoundingClientRect().width / T.el('.recipe').offsetWidth;
    var name = s[0] + 'x' + s[1];
    T.eq(document.body.classList.contains('compact'), s[1] > s[0], name + ': only on end is the stage reshaped');
    T.eq(document.body.classList.contains('tall'), s[0] > s[1], name + ': on its side it is the tablet\'s, taller');
    T.all('#recipeNormal .dose-block').forEach(function (c) {
      if (!c.offsetWidth) return;
      var e = c.querySelector('.dose-num,.rv,.th-wrap'), btn = c.querySelectorAll('.dose-adj>.ms-btn');
      if (!e || btn.length < 2) return;
      var rg = document.createRange(); rg.selectNodeContents(e);
      var t = rg.getBoundingClientRect(), lo = btn[0].getBoundingClientRect(), hi = btn[btn.length - 1].getBoundingClientRect();
      T.atMost(Math.round(lo.right - t.left), -8 * f, name + ' ' + c.id + ' "' + e.textContent.trim() + '" 8px clear of its -');
      T.atMost(Math.round(t.right - hi.left), -8 * f, name + ' ' + c.id + ' 8px clear of its +');
    });
  });
  ipadShape(1180, 820);
  var minus = T.el('#cellDose .dose-adj>.ms-btn'), r = duoReach(minus);
  T.ok(r.w >= r.dw + 3, 'the narrower - still answers beyond what is drawn (' + r.w + ' for ' + r.dw + ')');
  duoShape(null);
});

test('a long chip in the bean list keeps to one line', function (T) {
  var box = document.createElement('div');
  box.className = 'ep-chips'; box.style.width = '150px';
  box.innerHTML = bgChip('Medium-Dark (2차 크랙 초반~절정)');
  document.body.appendChild(box);
  var c = box.firstChild;
  T.eq(c.offsetHeight, 26, 'as tall as a chip of one word');
  T.atMost(c.offsetWidth, 150, 'no wider than its row');
  T.ok(c.scrollWidth > c.clientWidth, 'the rest is cut, not wrapped');
  box.remove();
});

test('on its side a heavy cup does not run onto the dials', function (T) {
  duoShape('side');
  var w = T.el('#weightNum'), was = w.textContent;
  w.textContent = '345.2';
  var val = T.el('.weight-row .lt-val').getBoundingClientRect(), g = T.el('.live>.gauges').getBoundingClientRect();
  T.atMost(Math.round(val.right - g.left), 0, 'the weight ends before the dials begin');
  w.textContent = was;
  duoShape(null);
});

test('on end steam\'s controls each keep their own room', function (T) {
  duoShape('end');
  setRecipeMode('steam', true);
  var pane = T.el('#recipeSteam'), leaves = T.all('#recipeSteam button, #recipeSteam .dose-num').filter(function (e) { return e.getBoundingClientRect().width > 0; });
  T.ok(leaves.length >= 8, 'controls to check: ' + leaves.length);
  var worst = 0;
  for (var i = 0; i < leaves.length; i++) for (var j = i + 1; j < leaves.length; j++) {
    if (leaves[i].contains(leaves[j]) || leaves[j].contains(leaves[i])) continue;
    worst = Math.max(worst, duoOverlap(leaves[i], leaves[j]));
  }
  T.atMost(Math.round(worst), 1, 'no two of them over each other (px)');
  var card = T.el('.right .recipe');
  T.ok(card.offsetWidth >= 400, 'the recipe has the 400px it has at 800: ' + card.offsetWidth);
  setRecipeMode('espresso', true);
  duoShape(null);
});

test('the shot\'s line in the header is whole', function (T) {
  var wasLang = prefs.lang;
  ['en', 'ko'].forEach(function (lang) {
    prefs.lang = lang; applyI18n();
    ['side', 'end'].forEach(function (kind) {
      duoShape(kind);
      var s = T.el('#shotSum'), was = s.textContent;
      s.textContent = '90.0° · 18.0 → 36.0g · 1:2.0';
      T.atMost(s.scrollWidth - s.clientWidth, 1, lang + ' ' + kind + ': not cut to an ellipsis');
      T.all('.hdr-aux .act-btn').forEach(function (b) {
        if (!b.offsetWidth || b === s.closest('.act-btn')) return;
        ['.ab-head', '.ab-sum'].forEach(function (q) {
          var e = b.querySelector(q);
          T.atMost(e.scrollWidth - e.clientWidth, 1, lang + ' ' + kind + ': ' + b.id + ' ' + q + ' whole beside it');
        });
      });
      s.textContent = was;
    });
  });
  prefs.lang = wasLang; applyI18n();
  duoShape(null);
});

test('the recipe\'s numbers are whole, the sleep key says something, and the grinder sits under the recipe', function (T) {
  var gc = T.el('#grinderCard'), wasHidden = gc.hidden, wasOff = gc.classList.contains('off-mode');
  gc.hidden = false; gc.classList.remove('off-mode');
  var dO = T.el('#doseOutVal'), was = dO.textContent;
  ['side', 'end'].forEach(function (kind) {
    duoShape(kind);
    [['18.0', false], ['100.0', true]].forEach(function (v) {
      dO.textContent = v[0]; T.el('#doseOut').classList.toggle('long', v[1]);
      T.all('#recipeNormal .dose-block').forEach(function (c) {
        if (!c.offsetWidth) return;
        var e = c.querySelector('.dose-num,.rv,.th-wrap');
        T.atMost(e.scrollWidth - e.clientWidth, 1, kind + ' ' + c.id + ' "' + e.textContent.trim() + '" whole');
      });
    });
    var sl = T.el('#btnSleep'), seen = Array.prototype.some.call(sl.children, function (k) { return k.offsetWidth > 0; });
    T.ok(seen, kind + ': the sleep key shows its moon or its word');
    var g = gc.getBoundingClientRect(), r = T.el('.recipe').getBoundingClientRect(), car = T.el('#carouselCard').getBoundingClientRect();
    if (kind === 'end') {
      T.atMost(Math.abs(g.left - r.left), 1, 'end: the grinder lines up under the recipe');
      T.atMost(Math.abs(g.top - r.bottom), 12, 'end: right under it');
      T.atMost(Math.round(g.bottom - car.bottom), 1, 'end: no lower than the covers beside it');
    }
    var gv = T.el('#grindVal');
    T.atMost(gv.scrollWidth - gv.clientWidth, 1, kind + ': the grind setting is whole');
  });
  dO.textContent = was; T.el('#doseOut').classList.remove('long');
  gc.hidden = wasHidden; gc.classList.toggle('off-mode', wasOff);
  duoShape(null);
});

test('a graph\'s title on the main screen is one line', function (T) {
  var wasLang = prefs.lang;
  function lines(e) {
    var r = document.createRange(); r.selectNodeContents(e);
    var tops = {}; Array.prototype.forEach.call(r.getClientRects(), function (b) { if (b.width > 0) tops[Math.round(b.top)] = 1; });
    return Object.keys(tops).length;
  }
  ['ko', 'en'].forEach(function (lang) {
    prefs.lang = lang; applyI18n();
    ['side', 'end'].forEach(function (kind) {
      duoShape(kind);
      T.all('.app .chart-card .chart-title').forEach(function (e) {
        if (e.offsetWidth) T.eq(lines(e), 1, lang + ' ' + kind + ': "' + e.textContent.trim() + '" on one line');
      });
    });
  });
  prefs.lang = wasLang; applyI18n();
  duoShape(null);
});

test('a toast stands under the column that is there', function (T) {
  ['side', 'end'].forEach(function (kind) {
    duoShape(kind);
    toast('Saved');
    var e = T.el('#toast').getBoundingClientRect();
    var col = (kind === 'end' ? T.el('.app') : T.el('.app>.center')).getBoundingClientRect();
    T.atMost(Math.abs((e.left + e.right) / 2 - (col.left + col.right) / 2), 2, kind + ': its middle is the column\'s');
    T.el('#toast').textContent = 'A long message about something that went wrong while the shot was being saved to the gateway';
    toastPlace(T.el('#toast'));
    e = T.el('#toast').getBoundingClientRect();
    T.ok(e.left >= col.left - 1 && e.right <= col.right + 1, kind + ': a long one stays inside it: ' + Math.round(e.left) + '-' + Math.round(e.right) + ' in ' + Math.round(col.left) + '-' + Math.round(col.right));
    T.el('#toast').classList.remove('show');
  });
  duoShape(null);
});

test('profile covers stay three across, and the list\'s actions keep the title whole', function (T) {
  ['side', 'end'].forEach(function (kind) {
    duoShape(kind);
    openEditPage(); epSetView('list'); renderEpList();
    var cards = T.all('#epList .ep-card'), top = cards[0].getBoundingClientRect().top;
    var row = cards.filter(function (c) { return Math.abs(c.getBoundingClientRect().top - top) < 4; });
    T.eq(row.length, 3, kind + ': covers in the first row');
    T.atMost(T.el('#epTitle').offsetHeight, 36, kind + ': the title on one line');
    closeEditPage();
  });
  duoShape('end');
  openEditPage(); epSetView('list'); renderEpList();
  var acts = T.el('#epActs').getBoundingClientRect(), wide = T.el('#epWideBtn').getBoundingClientRect();
  T.ok(acts.top >= wide.bottom - 2, 'on end the library\'s actions sit under the page\'s');
  T.all('#editPage .ep-head button').forEach(function (b) {
    if (b.getBoundingClientRect().width) T.atMost(b.offsetHeight, 50, 'a button that broke its label in two: ' + b.textContent.trim());
  });
  closeEditPage();
  duoShape(null);
});

test('the shot log on its side is one page, and on end shows its shots two across', function (T) {
  duoShape('side');
  openShotLog();
  var d = T.el('#slDetail'), bar = T.el('#slDetail .ep-save-bar');
  T.eq(T.css(d, 'display'), 'block', 'the record and the notes are not two columns');
  if (bar) T.eq(T.css(bar, 'position'), 'fixed', 'the bar is held at the foot of the pane');
  closeShotLog();
  duoShape('end');
  openShotLog();
  T.eq(T.css(T.el('#slList'), 'gridTemplateColumns').split(' ').length, 2, 'two columns of shots');
  closeShotLog();
  duoShape(null);
});

test('on end settings and tags give their content the width', function (T) {
  duoShape('end');
  openSettingsPage();
  var nav = T.el('#spNav'), content = T.el('#settingsPage .sp-content');
  T.eq(T.css(nav, 'flexDirection'), 'row', 'the seven names go across');
  T.ok(nav.getBoundingClientRect().bottom <= content.getBoundingClientRect().top + 1, 'over the settings, not beside them');
  T.ok(content.offsetWidth > 600, 'which have the width: ' + content.offsetWidth);
  T.atMost(nav.scrollWidth - nav.clientWidth, 1, 'and all seven fit across');
  closeSettingsPage();
  openEditPage(); openTagPage();
  var tools = T.el('#tagTools'), body = T.el('#tagPage .ep-body');
  T.ok(tools.offsetWidth > body.clientWidth * 0.8, 'the tag panel is on top: ' + tools.offsetWidth + ' of ' + body.clientWidth);
  closeTagPage(); closeEditPage();
  duoShape(null);
});

test('small controls answer further than they are drawn', function (T) {
  duoShape('side');
  ['#cellDose .ms-btn:first-child', '#cellDose .ms-btn:last-child'].forEach(function (q) {
    var ms = duoReach(T.el(q));
    T.ok(ms.w >= ms.dw + 3, q + ': ' + ms.dw + ' drawn, ' + ms.w + ' answering');
  });
  var lg = duoReach(T.el('.legend-item.tog'));
  T.ok(lg.h >= lg.dh + 8, 'a legend switch: ' + lg.dh + ' tall, ' + lg.h + ' answering');
  setRecipeMode('steam', true);
  renderPresets('steam');
  var name = T.el('#steamPresets .pc-name'), pen = T.el('#steamPresets .pc-edit');
  if (name && pen) {
    var a = duoReach(name), b = duoReach(pen);
    T.ok(a.h >= 22 && a.w >= a.dw + 8, 'a preset\'s name: ' + a.dw + 'x' + a.dh + ' drawn, ' + a.w + 'x' + a.h + ' answering');
    T.ok(b.h >= 22 && b.w >= 22, 'its pencil: ' + b.dw + 'x' + b.dh + ' drawn, ' + b.w + 'x' + b.h + ' answering');
    T.atMost(Math.round(duoOverlap(name, pen)), 0, 'the two do not answer for each other');
  }
  setRecipeMode('espresso', true);
  openEditPage();
  epOpenEditor(allProfiles.filter(function (x) { return ((x.profile || {}).steps || []).length >= 6; })[0] || allProfiles[0]);
  // upstream 1.249 moved a step by its grip and dropped the row's buttons
  var wrap = T.el('#epEditor .ep-grid-wrap');
  T.atMost(wrap.scrollWidth - wrap.clientWidth, 1, 'the step table fits beside the step editor');
  closeEditPage();
  var pip = document.querySelector('.tc-pip') || (function () { var p = document.createElement('button'); p.className = 'tc-pip'; p.id = '__pip'; document.body.appendChild(p); return p; })();
  T.ok(parseFloat(T.css(pip, 'width')) >= 36 && parseFloat(T.css(pip, 'height')) >= 32, 'a taste pip is ' + T.css(pip, 'width') + ' by ' + T.css(pip, 'height'));
  if (pip.id === '__pip') pip.remove();
  duoShape(null);
});

// getBoundingClientRect() answers in the screen's pixels and a style is
// written in the stage's. On a scaled stage they differ, and three places
// wrote one as the other.
test('the ripple starts under the finger on a scaled stage', function (T) {
  duoShape('side');
  var fx = prefs.fx; prefs.fx = true;
  var host = T.el('#btnWorkflow'), r = host.getBoundingClientRect();
  T.near(duoScaleOf(host), 0.869, 0.01, 'the stage really is scaled here');
  var x = r.left + r.width * 0.85, y = r.top + r.height * 0.8;
  // upstream draws the swell on the next frame; the draw is what is measured
  rippleIn(host, x, y);
  T.eq(host.querySelector('.rip'), null, 'drawn on the next frame, not in the press');
  var lx = (x - r.left) / 0.869, ly = (y - r.top) / 0.869;
  rippleDraw(host, r.left + lx, r.top + ly);
  var rip = host.querySelector('.rip'), k = r.width / host.offsetWidth;
  T.ok(!!rip, 'a ripple');
  if (rip) {
    T.near(parseFloat(rip.style.left) * k, x - r.left, 1.5, 'across, in the screen\'s pixels');
    T.near(parseFloat(rip.style.top) * k, y - r.top, 1.5, 'and down');
    var w = host.offsetWidth, h = host.offsetHeight;
    var far = Math.max(Math.hypot(lx, ly), Math.hypot(w - lx, ly), Math.hypot(lx, h - ly), Math.hypot(w - lx, h - ly));
    T.near(parseFloat(rip.style.getPropertyValue('--rip-to')) * 96 / 2, far, 1, 'and it reaches the furthest corner, in the stage\'s pixels');
  }
  Array.prototype.forEach.call(host.querySelectorAll('.rip'), function (e) { e.remove(); });
  prefs.fx = fx;
  duoShape(null);
  var m = document.createElement('div'); m.style.cssText = 'position:fixed;left:0;top:0;width:100px;height:20px';
  document.body.appendChild(m);
  T.eq(duoScaleOf(m), 1, 'and off the stage, where nothing is scaled, nothing is corrected');
  m.remove();
});

test('the camera picture fills its pane on a scaled stage', function (T) {
  duoShape('side');
  var pane = T.el('#camPane'), img = T.el('#camImg'), wasHidden = pane.hidden, wasCam = prefs.cam, home = pane.parentElement;
  prefs.cam = true; pane.hidden = false; img.hidden = false;
  camPlace();
  var p = pane.getBoundingClientRect(), i = img.getBoundingClientRect();
  T.ok(p.width > 40, 'a pane to fill: ' + Math.round(p.width) + 'x' + Math.round(p.height));
  T.near(i.width, p.width, 1.5, 'the picture is as wide as its pane');
  T.near(i.height, p.height, 1.5, 'and as tall');
  prefs.cam = wasCam; pane.hidden = wasHidden; img.hidden = true;
  if (home && pane.parentElement !== home) home.appendChild(pane);
  camPlace();
  duoShape(null);
});

test('a step picked on the curve is brought all the way into the table', function (T) {
  ['side', 'end'].forEach(function (kind) {
    duoShape(kind);
    openEditPage();
    epOpenEditor(allProfiles.filter(function (x) { return ((x.profile || {}).steps || []).length >= 9; })[0] || allProfiles[0]);
    var wrap = T.el('#epEditor .ep-grid-wrap'), rows = T.all('#epStepGrid tr.gr'), last = rows.length - 1;
    T.ok(wrap.scrollHeight > wrap.clientHeight + 30, kind + ': a table that scrolls: ' + wrap.clientHeight + ' of ' + wrap.scrollHeight);
    wrap.scrollTop = 0;
    epScrollRowIntoView(last);
    var wb = wrap.getBoundingClientRect(), rb = rows[last].getBoundingClientRect();
    T.atMost(Math.round(rb.bottom - wb.bottom), 0, kind + ': the last row ends inside the box');
    closeEditPage();
  });
  duoShape(null);
});

// Upstream 1.230.0 added a four-stars-and-up switch above the shots. On end the
// list is a 200px strip, and a row of its own for the switch left no whole shot
// in it.
test('on end the liked switch shares the heading\'s row and a whole pair of shots shows', function (T) {
  var wasList = shotList, wasSel = slSel;
  shotList = [0, 1, 2, 3, 4, 5].map(function (i) {
    return { id: 'duo-liked-' + i, timestamp: '2026-11-1' + i + 'T08:00:00Z', annotations: { enjoyment: 8 },
      workflow: { profile: { title: 'Shot ' + i, steps: [] }, context: {} } }; });
  duoShape('end');
  document.getElementById('shotLogPage').classList.add('show');
  renderShotList();
  var list = T.el('#slList'), lk = T.el('#slLiked'), head = list.querySelector('.ep-group-head'), items = list.querySelectorAll('.ep-item');
  var lb = list.getBoundingClientRect(), kb = lk.getBoundingClientRect(), hb = head.getBoundingClientRect();
  T.ok(kb.top < hb.bottom && kb.bottom > hb.top, 'the switch is on the heading\'s row');
  T.ok(kb.left >= hb.right - 1, 'to the right of the heading, not over it');
  T.atMost(Math.round(kb.right - lb.right), 0, 'inside the list');
  T.ok(kb.height / 0.869 >= 38, 'tall enough for a finger: ' + Math.round(kb.height / 0.869));
  T.ok(items.length >= 2, 'shots to show');
  T.atMost(Math.round(items[1].getBoundingClientRect().bottom - lb.bottom), 0, 'the first pair of shots ends inside the strip');
  document.getElementById('shotLogPage').classList.remove('show');
  shotList = wasList; slSel = wasSel;
  duoShape(null);
});

test('turning the phone with the flow calibrator open redraws its chart at the new size', function (T) {
  var t0 = Date.parse('2026-12-02T14:31:00.000'), m = [], w = 0;
  for (var i = 0; i <= 120; i++) {
    var sec = i * 0.25, wf = sec < 10 ? 0 : 6, iso = new Date(t0 + sec * 1000).toISOString().replace('Z', '');
    if (wf) w += wf * 0.25;
    m.push({ machine: { timestamp: iso, state: { state: 'espresso', substate: 'pouring' }, flow: sec < 8 ? 2 : 5, pressure: 9, profileFrame: sec < 8 ? 0 : 1 },
      scale: { timestamp: iso, weight: w, weightFlow: wf } });
  }
  var shot = { id: 'duo-fcal', timestamp: '2026-12-02T14:31:00', annotations: {}, measurements: m,
    workflow: { profile: { title: 'Filter 3', steps: [{ pump: 'flow' }, { pump: 'flow' }] }, context: {},
      machine: { provenanceStatus: 'captured', flowCalibration: 1 } } };
  duoShape('side');
  return openFlowCal(shot).then(function () {
    var box = T.el('.fcal-chart'), cv = T.el('#fcalCurve');
    T.near(cv.height, cv.getBoundingClientRect().height * (window.devicePixelRatio || 1), 1.5, 'drawn at its box');
    box.style.height = '150px';
    window.dispatchEvent(new Event('resize'));
    return duoWait(120);
  }).then(function () {
    var cv = T.el('#fcalCurve');
    T.near(cv.height, cv.getBoundingClientRect().height * (window.devicePixelRatio || 1), 1.5, 'drawn again at the new height');
  }).then(function () {
    T.el('.fcal-chart').style.height = ''; closeFlowCal(); duoShape(null);
  }, function (e) {
    var b = document.querySelector('.fcal-chart'); if (b) b.style.height = ''; closeFlowCal(); duoShape(null); throw e;
  });
});
