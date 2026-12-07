// ==UserScript==
// @name         pay_mena CNT after Approved Finder
// @namespace    http://tampermonkey.net/
// @version      1.1.1
// @description  Ищет тикеты, где после статуса Approved или Credited to another account позже выставили Create new Transaction (ошибка очередности статусов): подсвечивает их в таблице на экране, показывает список в панели и выгружает Excel (Ошибки / Детализация / Сводка)
// @match        *://th-managment.com/*
// @match        *://*.th-managment.com/*
// @match        *://webmanegment.com/*
// @match        *://*.webmanegment.com/*
// @match        *://my-managment.com/*
// @match        *://*.my-managment.com/*
// @match        *://managment.io/*
// @match        *://*.managment.io/*
// @require      https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js
// @grant        GM_addStyle
// @run-at       document-idle
// @homepageURL  https://github.com/partenkoEgor/double_mistake_finder
// @updateURL    https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_cnt_after_approved_finder.user.js
// @downloadURL  https://raw.githubusercontent.com/partenkoEgor/double_mistake_finder/main/pay_mena_cnt_after_approved_finder.user.js
// ==/UserScript==
// Отдельный скрипт на основе In Progress Finder (тот же репозиторий): оттуда взяты
// перехват списка после APPLY, обход страниц, чтение истории тикета
// (/admin/backoffice/paymentsupporthistory) с повторами и потоками, makeDraggable,
// Excel с закреплённой шапкой. Своё здесь — только детектор, панель и подсветка строк.
(function(){'use strict';

// ════════════════════════════════════════════════════
// DETECTOR — чистая логика без DOM (тестируется в Node)
// ════════════════════════════════════════════════════
var Detector = (function(){
  function norm(s){
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function parseDate(s){
    var d = new Date(String(s || '').replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
  }
  function str(v){ return v == null ? '' : String(v).trim(); }

  // Ответ /paymentsupporthistory (resp.data) → строки, отсортированные от старых к новым
  // (API отдаёт новые сверху). Поля — как в In Progress Finder.
  function normalizeHistory(data){
    var rows = (Array.isArray(data) ? data : []).filter(Boolean).map(function(r, idx){
      return {
        idx: idx,
        date: str(r.dateEdit),
        admin: str(r.adminProcessedLogin),
        status: str(r.nameExternalStatus),
        internalStatus: str(r.nameInternalStatus),
        comment: str(r.commentSupport),
        userId: str(r.idUser),
        agent: str(r.nameAgent),
        subagent: str(r.nameSubagent),
        department: str(r.nameDepartment),
        ticketType: str(r.requestTypeName)
      };
    });
    rows.sort(function(a, b){
      var da = parseDate(a.date), db = parseDate(b.date);
      var diff = (da ? da.getTime() : 0) - (db ? db.getTime() : 0);
      // при одинаковой дате: в API новые сверху, значит больший idx — раньше
      return diff || (b.idx - a.idx);
    });
    // API иногда отдает одну и ту же запись дважды
    var seen = {};
    return rows.filter(function(r){
      var k = r.date + '|' + r.status + '|' + r.internalStatus + '|' + r.admin + '|' + r.comment;
      if(seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  // «Approved» / «Approved (M)» — у разных типов тикета свой статус, название начинается одинаково
  function isApproved(status){ return /^approved\b/.test(norm(status)); }
  // «Credited to another account (M)» — после него Create new Transaction тоже ошибка (с 1.1.0)
  function isCredited(status){ return /^credited to another account\b/.test(norm(status)); }
  // Статус, после которого Create new Transaction ставить нельзя
  function isFinal(status){ return isApproved(status) || isCredited(status); }
  // «Create new Transaction» (с «(M)» и без, регистр не важен)
  function isCnt(status){ return /^create new transaction\b/.test(norm(status)); }
  // Create new Transaction ищем и во внешнем, и во внутреннем статусе строки истории
  function rowIsCnt(r){ return isCnt(r.status) || isCnt(r.internalStatus); }

  function lastFilled(rows, key){
    for(var i = rows.length - 1; i >= 0; i--) if(rows[i][key]) return rows[i][key];
    return '';
  }

  // Ошибка: в истории есть Approved или Credited to another account (дальше — «Approved»),
  // а ПОЗЖЕ — Create new Transaction. В эпизоде поле approved — строка этого статуса.
  // Один эпизод = Approved → первый Create new Transaction после него. Несколько CNT подряд
  // без нового Approved считаются одним эпизодом; новый Approved и снова CNT — второй эпизод.
  // Возвращает null для пустой истории.
  function analyze(data){
    var rows = normalizeHistory(data);
    if(!rows.length) return null;
    var episodes = [], lastApproved = null, open = false;
    rows.forEach(function(r){
      if(isFinal(r.status)){ lastApproved = r; open = true; return; }
      if(open && rowIsCnt(r)){
        episodes.push({approved: lastApproved, cnt: r});
        open = false;
      }
    });
    var last = rows[rows.length - 1];
    function pick(key){ return lastFilled(rows, key); }
    return {
      episodes: episodes,
      isError: episodes.length > 0,
      status: last.status,
      date: last.date,
      firstDate: rows[0].date,
      userId: pick('userId'),
      ticketType: pick('ticketType'),
      agent: pick('agent'),
      subagent: pick('subagent'),
      department: pick('department')
    };
  }

  return {
    norm: norm, normalizeHistory: normalizeHistory,
    isApproved: isApproved, isCredited: isCredited, isFinal: isFinal, isCnt: isCnt, analyze: analyze
  };
})();

// Node (тесты): отдаём детектор и не трогаем DOM
if(typeof module !== 'undefined' && module.exports){ module.exports = Detector; return; }

// не запускаться во фреймах и не инжектиться дважды
if(window.top !== window.self) return;
if(window.__pm_cnf_loaded) return;
window.__pm_cnf_loaded = true;

// ════════════════════════════════════════════════════
// КОНФИГ
// ════════════════════════════════════════════════════
var VERSION       = '1.1.1';
var DELAY_MIN     = 150;
var DELAY_MAX     = 600;
var DELAY_STEP    = 50;
var MAX_RETRIES   = 5;
var POLL_INTERVAL = 800;
var POLL_MAX      = 8;
var LIST_RETRIES  = 8;      // повторов страницы списка при сбое/пустом ответе
var LIST_RETRY_BASE_MS = 3000;
var PAGE_WAIT_MS  = 400;
var DEFAULT_THREADS = 4;   // параллельных запросов истории (1–5)

// ════════════════════════════════════════════════════
// STATE
// ════════════════════════════════════════════════════
var state = {
  running:false, source:'', total:0, done:0, skipped:0, currentPage:1,
  processedIds:{}, found:[], startTime:0, _delay:DELAY_MIN, _finishing:false
};
// Найденные тикеты для подсветки строк таблицы — живут до следующего запуска
var hitIds = {};
var _listUrl = null, _listPayload = null;
var _keepaliveTimer = null, _speedTimer = null;

// ════════════════════════════════════════════════════
// УТИЛИТЫ
// ════════════════════════════════════════════════════
function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function getHeaders(json){
  var h = {'X-Requested-With':'XMLHttpRequest','Accept':'application/json'};
  h['Content-Type'] = json ? 'application/json' : 'application/x-www-form-urlencoded';
  var csrf = document.head.querySelector('meta[name="csrf-token"]');
  if(csrf) h['X-CSRF-TOKEN'] = csrf.getAttribute('content');
  return h;
}
function adaptDelay(ok){
  if(ok) state._delay = Math.max(DELAY_MIN, state._delay - DELAY_STEP);
  else   state._delay = Math.min(DELAY_MAX, state._delay + DELAY_STEP * 2);
}
function parseIds(text){
  var seen = {}, out = [];
  (String(text || '').match(/\d{5,}/g) || []).forEach(function(id){
    if(!seen[id]){ seen[id] = 1; out.push(id); }
  });
  return out;
}
function startKeepalive(){
  stopKeepalive();
  _keepaliveTimer = setInterval(function(){
    if(!state.running) return;
    fetch('/admin/backoffice', {credentials:'include', method:'GET', cache:'no-store'}).catch(function(){});
  }, 3 * 60 * 1000);
}
function stopKeepalive(){ if(_keepaliveTimer){ clearInterval(_keepaliveTimer); _keepaliveTimer = null; } }

// ════════════════════════════════════════════════════
// INTERCEPTOR — ловим запрос списка после APPLY
// ════════════════════════════════════════════════════
// Тело запроса списка тикетов. Встречаются два вида:
//   Payment Support: {page, perPage, dateFrom, idTicket, externalStatus, ...}
//   Reporter:        {numberPage, dateFrom, ...}
function _isListBody(b){
  return b && typeof b === 'object' && typeof b.dateFrom !== 'undefined' &&
    (typeof b.page !== 'undefined' || typeof b.numberPage !== 'undefined');
}
// Ответ списка: {success, data:[{idTicket,...}], otherData:{hasMore}} или старый {is_polling, data}
function _isListResp(r){
  return r && (typeof r.is_polling !== 'undefined' || (Array.isArray(r.data) && (r.otherData || r.success)));
}
function _pageKey(payload){ return typeof payload.page !== 'undefined' ? 'page' : 'numberPage'; }
function _applyCapture(url, payload){
  if(state.running) return; // наши собственные запросы страниц во время сбора не перехватываем
  _listUrl = url;
  _listPayload = JSON.parse(JSON.stringify(payload));
  console.log('%c[CNF ' + VERSION + '] ✅ Список перехвачен', 'color:#3fa;font-weight:bold');
  updateApplyState();
}
(function(){
  var _open = XMLHttpRequest.prototype.open;
  var _send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(m, u){ this._cnf_m = m; this._cnf_u = u; return _open.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function(body){
    var self = this;
    if(this._cnf_m === 'POST' && body){
      try{
        var p = typeof body === 'string' ? JSON.parse(body) : body;
        if(_isListBody(p)){
          self.addEventListener('load', function(){
            try{
              var r = JSON.parse(self.responseText);
              if(_isListResp(r)) _applyCapture(self.responseURL || self._cnf_u, p);
            }catch(e){}
          });
        }
      }catch(e){}
    }
    return _send.apply(this, arguments);
  };
})();
(function(){
  var _orig = window.fetch;
  window.fetch = function(url, opts){
    var res = _orig.apply(this, arguments);
    if(opts && opts.method === 'POST' && opts.body){
      try{
        var p = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body;
        if(_isListBody(p)){
          res.then(function(r){
            r.clone().json().then(function(d){
              if(_isListResp(d)) _applyCapture(r.url || (typeof url === 'string' ? url : ''), p);
            }).catch(function(){});
          }).catch(function(){});
        }
      }catch(e){}
    }
    return res;
  };
})();

// ════════════════════════════════════════════════════
// ════════════════════════════════════════════════════
// CSS
// ════════════════════════════════════════════════════
GM_addStyle(`
/* Кнопка-«таблетка» в едином виде; левый нижний угол, над In Progress */
#cnf-fab{position:fixed;left:16px;bottom:174px;z-index:2147483647;display:flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;background:rgba(12,18,35,.9);border:1px solid rgba(255,95,180,.55);color:#ffb7dd;font:600 13px system-ui,Arial,sans-serif;line-height:1.2;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.25);user-select:none;white-space:nowrap;}
#cnf-fab:hover{border-color:#ff5fb4;box-shadow:0 4px 14px rgba(0,0,0,.3),0 0 10px rgba(255,95,180,.35);}
#cnf-fab .dot{width:7px;height:7px;border-radius:50%;background:#ff5fb4;flex-shrink:0;}
#cnf-fab .cnt{display:none;min-width:16px;padding:0 5px;border-radius:999px;background:#ff5fb4;color:#1a0a14;font:800 11px system-ui,Arial,sans-serif;text-align:center;}
#cnf-fab.has-hits .cnt{display:inline-block;}
#cnf-fab.running .dot{animation:cnfpulse 1.2s ease-in-out infinite;}
@keyframes cnfpulse{0%,100%{opacity:1;}50%{opacity:.3;}}
/* Подсветка строк таблицы с ошибкой */
tr.cnf-hit > td{background:rgba(255,95,180,.28) !important;}
tr.cnf-hit > td:first-child{box-shadow:inset 4px 0 0 #ff2d95;}
#cnf-wrap{position:fixed;inset:0;z-index:2147483646;background:rgba(4,8,18,.6);display:none;align-items:center;justify-content:center;}
#cnf-wrap.open{display:flex;}
#cnf-panel{zoom:var(--cnf-z,1);width:calc(92vw / var(--cnf-z,1));max-width:900px;max-height:calc(88vh / var(--cnf-z,1));background:rgba(12,18,32,.96);border:1px solid rgba(255,95,180,.4);border-radius:16px;display:flex;flex-direction:column;overflow:hidden;font:13px Arial,sans-serif;color:#e8f0ff;box-shadow:0 24px 64px rgba(0,0,0,.7);}
#cnf-hdr{display:flex;align-items:center;gap:10px;padding:12px 18px;border-bottom:1px solid rgba(255,95,180,.3);}
#cnf-hdr .t{font-weight:800;color:#ffb7dd;}
#cnf-hdr .v{font-size:10px;color:#a0708a;border:1px solid rgba(255,95,180,.3);border-radius:4px;padding:1px 6px;}
.cnf-zoom{margin-left:auto;display:flex;align-items:center;gap:4px;}
.cnf-zoom button{width:24px;height:24px;border-radius:6px;border:1px solid rgba(255,95,180,.4);background:rgba(255,95,180,.12);color:#ffd6ec;font:700 14px Arial,sans-serif;cursor:pointer;line-height:1;padding:0;}
.cnf-zoom span{min-width:42px;text-align:center;font-size:11px;color:rgba(255,220,240,.7);cursor:pointer;}
#cnf-close{background:none;border:none;color:rgba(255,255,255,.4);font-size:18px;cursor:pointer;}
#cnf-body{display:flex;gap:16px;padding:16px 18px;overflow:hidden;flex:1;min-height:0;}
#cnf-side{width:280px;flex-shrink:0;display:flex;flex-direction:column;gap:10px;overflow-y:auto;}
#cnf-main{flex:1;display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;}
.cnf-sec{font-size:9px;font-weight:700;color:#a0708a;text-transform:uppercase;letter-spacing:.7px;}
.cnf-field{border-radius:8px;padding:8px 10px;font-size:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);}
.cnf-field.ok{border-color:rgba(63,250,130,.4);color:#5fd876;background:rgba(63,250,130,.07);}
.cnf-field.warn{border-color:rgba(240,165,0,.35);color:#f0a500;background:rgba(240,165,0,.06);}
#cnf-ids{width:100%;box-sizing:border-box;height:90px;resize:vertical;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#e0ecff;font:12px monospace;outline:none;}
.cnf-btn{width:100%;padding:9px;border-radius:8px;border:1px solid rgba(255,95,180,.6);background:rgba(255,95,180,.16);color:#ffd6ec;font:800 12px Arial,sans-serif;cursor:pointer;}
.cnf-btn:disabled{opacity:.35;cursor:not-allowed;}
#cnf-stop{display:none;border-color:rgba(250,80,80,.4);background:rgba(250,80,80,.08);color:#f06060;}
.cnf-metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;}
.cnf-metric{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:9px;padding:8px 4px;text-align:center;}
.cnf-metric .val{font-size:20px;font-weight:800;color:#fff;}
.cnf-metric .lbl{font-size:8px;color:rgba(255,210,235,.45);text-transform:uppercase;letter-spacing:.6px;margin-top:3px;}
#cnf-found{flex:1;overflow-y:auto;min-height:120px;}
.cnf-item{padding:6px 9px;margin-bottom:4px;border-radius:7px;background:rgba(255,95,180,.09);border:1px solid rgba(255,95,180,.3);font-size:11px;}
.cnf-item b{color:#ffb7dd;}
.cnf-item .sub{color:rgba(255,220,240,.55);margin-top:2px;}
#cnf-pb-wrap{height:3px;background:rgba(255,255,255,.06);border-radius:2px;overflow:hidden;}
#cnf-pb{height:100%;width:0;background:linear-gradient(90deg,#a03a70,#ff7fc4);transition:width .3s;}
#cnf-status{font-size:11px;color:rgba(255,210,235,.6);min-height:16px;}
#cnf-toast{zoom:var(--cnf-z,1);position:fixed;bottom:222px;left:16px;z-index:2147483647;padding:12px 18px;border-radius:12px;color:#e0ecff;font:600 12px Arial,sans-serif;max-width:340px;box-shadow:0 8px 24px rgba(0,0,0,.5);pointer-events:none;}
`);

// ════════════════════════════════════════════════════
// HTML
// ════════════════════════════════════════════════════
// ════════════════════════════════════════════════════
// ---------------------------------------------------------------------------
// makeDraggable — плавающую кнопку можно перетащить мышью.
// Общий хелпер (одинаковый во всех скриптах), но каждый скрипт несёт свою копию
// и работает без остальных. Позиция хранится локально в браузере пользователя
// (GM_setValue, если он выдан скрипту, иначе localStorage) под ключом storeKey.
// Запоминается ближайший угол экрана и отступ от него, поэтому при изменении
// размера окна кнопка держится своего угла и не уезжает за край.
// Клик после перетаскивания не срабатывает. Alt+клик — вернуть кнопку на место.
//   opts.exclude — селектор внутренних элементов, за которые не тащим (например, меню).
// ---------------------------------------------------------------------------
function makeDraggable(el, storeKey, opts) {
  opts = opts || {};
  if (!el || el.__dragInit) return;
  el.__dragInit = true;
  var THRESHOLD = 5, MARGIN = 4;
  var hasGM = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
  var load = function () {
    try {
      var raw = hasGM ? GM_getValue(storeKey, null) : localStorage.getItem(storeKey);
      var p = raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null;
      return p && typeof p.dx === 'number' && typeof p.dy === 'number' ? p : null;
    } catch (e) { return null; }
  };
  var save = function (p) {
    try {
      var s = p ? JSON.stringify(p) : null;
      if (hasGM) GM_setValue(storeKey, s);
      else if (s) localStorage.setItem(storeKey, s);
      else localStorage.removeItem(storeKey);
    } catch (e) { /* хранилище недоступно — просто не запоминаем */ }
  };
  var initial = { left: el.style.left, top: el.style.top, right: el.style.right, bottom: el.style.bottom };
  var clamp = function (v, max) { return Math.max(MARGIN, Math.min(v, Math.max(MARGIN, max - MARGIN))); };
  var place = function (left, top) {
    var r = el.getBoundingClientRect();
    el.style.left = clamp(left, window.innerWidth - r.width) + 'px';
    el.style.top = clamp(top, window.innerHeight - r.height) + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  };
  var dragging = false;
  var apply = function () {
    if (dragging) return;
    var p = load();
    if (!p) return;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return; // скрыта — разместим, когда появится
    place(p.h === 'right' ? window.innerWidth - r.width - p.dx : p.dx,
          p.v === 'bottom' ? window.innerHeight - r.height - p.dy : p.dy);
  };
  var toAnchor = function () {
    var r = el.getBoundingClientRect();
    var right = window.innerWidth - r.right, bottom = window.innerHeight - r.bottom;
    return {
      h: r.left <= right ? 'left' : 'right', dx: Math.round(Math.max(0, r.left <= right ? r.left : right)),
      v: r.top <= bottom ? 'top' : 'bottom', dy: Math.round(Math.max(0, r.top <= bottom ? r.top : bottom)),
    };
  };

  var start = null, suppressClick = false, prevUserSelect = '';
  el.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.altKey) return;
    if (opts.exclude && e.target.closest && e.target.closest(opts.exclude)) return;
    var r = el.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, id: e.pointerId };
    dragging = false;
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', finish, true);
    window.addEventListener('pointercancel', finish, true);
  });
  var onMove = function (e) {
    if (!start || e.pointerId !== start.id) return;
    var dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragging) {
      if (Math.abs(dx) < THRESHOLD && Math.abs(dy) < THRESHOLD) return;
      dragging = true;
      prevUserSelect = document.body.style.userSelect;
      document.body.style.userSelect = 'none';
      el.style.cursor = 'grabbing';
    }
    e.preventDefault();
    place(start.left + dx, start.top + dy);
  };
  var finish = function (e) {
    if (!start || (e && e.pointerId !== start.id)) return;
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', finish, true);
    window.removeEventListener('pointercancel', finish, true);
    if (dragging) {
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      document.body.style.userSelect = prevUserSelect;
      el.style.cursor = '';
      save(toAnchor());
    }
    start = null;
    dragging = false;
  };
  // Глушим клик, который браузер шлёт после перетаскивания, и Alt+клик (сброс позиции).
  window.addEventListener('click', function (e) {
    if (!el.contains(e.target)) return;
    if (suppressClick) {
      suppressClick = false;
      e.preventDefault(); e.stopImmediatePropagation();
    } else if (e.altKey) {
      e.preventDefault(); e.stopImmediatePropagation();
      save(null);
      el.style.left = initial.left; el.style.top = initial.top;
      el.style.right = initial.right; el.style.bottom = initial.bottom;
    }
  }, true);

  window.addEventListener('resize', apply);
  if (typeof ResizeObserver === 'function') new ResizeObserver(apply).observe(el);
  apply();
}


var fab = document.createElement('button');
fab.id = 'cnf-fab';
fab.title = 'Alt+C — открыть/закрыть';
fab.innerHTML = '<span class="dot"></span><span>CNT после Approved/Credited</span><span class="cnt" id="cnf-fab-cnt">0</span>';
document.body.appendChild(fab);
makeDraggable(fab, 'cnf-fab-pos');

var wrap = document.createElement('div');
wrap.id = 'cnf-wrap';
wrap.innerHTML =
  '<div id="cnf-panel">' +
    '<div id="cnf-hdr"><span class="t">🚩 Create new Transaction после Approved / Credited</span><span class="v">' + VERSION + '</span><div class="cnf-zoom" title="Масштаб окна (клик по % — сброс)"><button id="cnf-zoom-out">−</button><span id="cnf-zoom-val">100%</span><button id="cnf-zoom-in">+</button></div><button id="cnf-close">✕</button></div>' +
    '<div id="cnf-body">' +
      '<div id="cnf-side">' +
        '<div class="cnf-sec">Вариант 1 — тикеты на экране</div>' +
        '<button class="cnf-btn" id="cnf-run-screen">▶ Проверить экран</button>' +
        '<div class="cnf-sec" style="margin-top:6px">Вариант 2 — весь фильтр</div>' +
        '<div class="cnf-field warn" id="cnf-apply">⚠ Нажми APPLY в фильтре — перехвачу список</div>' +
        '<button class="cnf-btn" id="cnf-run-apply" disabled>▶ Проверить по APPLY</button>' +
        '<div class="cnf-sec" style="margin-top:6px">Вариант 3 — свои ID тикетов</div>' +
        '<textarea id="cnf-ids" placeholder="23739196863&#10;23739196864&#10;… (любой разделитель)"></textarea>' +
        '<button class="cnf-btn" id="cnf-run-ids">▶ Проверить список</button>' +
        '<button class="cnf-btn" id="cnf-stop">⏹ Стоп — экспорт</button>' +
        '<label style="font-size:11px;color:rgba(255,220,240,.6);display:flex;align-items:center;gap:8px">Потоков (1–5): <input id="cnf-threads" type="number" min="1" max="5" value="' + DEFAULT_THREADS + '" style="width:48px;padding:4px;border-radius:6px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#e0ecff"></label>' +
        '<div style="font-size:10px;color:rgba(255,220,240,.45);line-height:1.4">Ошибка — в истории тикета после <b>Approved</b> или <b>Credited to another account</b> позже выставлен <b>Create new Transaction</b>. Такие тикеты подсвечиваются розовым в таблице на странице, попадают в список справа и в Excel.</div>' +
      '</div>' +
      '<div id="cnf-main">' +
        '<div class="cnf-metrics">' +
          '<div class="cnf-metric"><div class="val" id="cnf-m-total">—</div><div class="lbl">Тикетов</div></div>' +
          '<div class="cnf-metric"><div class="val" id="cnf-m-done">0</div><div class="lbl">Проверено</div></div>' +
          '<div class="cnf-metric"><div class="val" id="cnf-m-found" style="color:#ff7fc4">0</div><div class="lbl">Ошибок</div></div>' +
          '<div class="cnf-metric"><div class="val" id="cnf-m-skip" style="color:#f93">0</div><div class="lbl">Пропущено</div></div>' +
        '</div>' +
        '<div class="cnf-sec">Тикеты с ошибкой</div>' +
        '<div id="cnf-found"></div>' +
        '<div id="cnf-pb-wrap"><div id="cnf-pb"></div></div>' +
        '<div id="cnf-status">Готов к запуску</div>' +
      '</div>' +
    '</div>' +
  '</div>';
document.body.appendChild(wrap);

function $(id){ return document.getElementById(id); }
function togglePanel(){ wrap.classList.toggle('open'); }
fab.addEventListener('click', togglePanel);
$('cnf-close').addEventListener('click', function(){ wrap.classList.remove('open'); });

// ── Масштаб окна (как в In Progress Finder). Запоминается в localStorage.
var SCALE_MIN = 0.8, SCALE_MAX = 2, SCALE_STEP = 0.1, SCALE_KEY = 'cnf_scale';
var uiScale = 1;
try { uiScale = parseFloat(localStorage.getItem(SCALE_KEY)) || 1; } catch(e){}
function applyScale(v){
  uiScale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, Math.round(v * 10) / 10));
  document.documentElement.style.setProperty('--cnf-z', String(uiScale));
  $('cnf-zoom-val').textContent = Math.round(uiScale * 100) + '%';
  try { localStorage.setItem(SCALE_KEY, String(uiScale)); } catch(e){}
}
$('cnf-zoom-in').addEventListener('click', function(){ applyScale(uiScale + SCALE_STEP); });
$('cnf-zoom-out').addEventListener('click', function(){ applyScale(uiScale - SCALE_STEP); });
$('cnf-zoom-val').addEventListener('click', function(){ applyScale(1); });
applyScale(uiScale);

wrap.addEventListener('click', function(e){ if(e.target === wrap) wrap.classList.remove('open'); });
document.addEventListener('keydown', function(e){
  if(e.altKey && (e.code === 'KeyC' || e.key === 'c' || e.key === 'C')){ e.preventDefault(); e.stopPropagation(); togglePanel(); }
}, true);

// ════════════════════════════════════════════════════
// ТАБЛИЦА НА ЭКРАНЕ — чтение Ticket ID и подсветка
// ════════════════════════════════════════════════════
// Строки таблицы и колонка Ticket ID — как в «Состоянии тикетов» (по названию из шапки)
function getTicketRows(){
  return Array.from(document.querySelectorAll('.table-wrapper tbody tr[data-table-row]'));
}
function ticketColumnIndex(){
  var idx = 9; // резервный номер, если шапку не нашли
  document.querySelectorAll('.table-wrapper thead th').forEach(function(th, i){
    if(th.textContent.trim().toLowerCase() === 'ticket id') idx = i + 1;
  });
  return idx;
}
function rowTicketId(row, col){
  var cell = row.querySelector('td:nth-child(' + col + ')');
  var m = cell ? /\d{5,}/.exec(cell.textContent) : null;
  return m ? m[0] : '';
}
function screenTicketIds(){
  var col = ticketColumnIndex(), seen = {}, out = [];
  getTicketRows().forEach(function(row){
    var id = rowTicketId(row, col);
    if(id && !seen[id]){ seen[id] = 1; out.push(id); }
  });
  return out;
}
// Подсветка: найденные тикеты — розовым. Таблица перерисовывается при листании и
// сортировке, поэтому подсветку обновляем по MutationObserver (с задержкой).
function highlightRows(){
  var col = ticketColumnIndex();
  getTicketRows().forEach(function(row){
    var id = rowTicketId(row, col);
    var hit = !!(id && hitIds[id]);
    if(row.classList.contains('cnf-hit') !== hit) row.classList.toggle('cnf-hit', hit);
    if(hit) row.title = 'Create new Transaction после Approved/Credited: ' + hitIds[id];
  });
  var n = Object.keys(hitIds).length;
  fab.classList.toggle('has-hits', n > 0);
  $('cnf-fab-cnt').textContent = n;
}
var _hlTimer = null;
function scheduleHighlight(){
  if(_hlTimer) return;
  _hlTimer = setTimeout(function(){ _hlTimer = null; if(Object.keys(hitIds).length) highlightRows(); }, 300);
}
new MutationObserver(function(muts){
  for(var i = 0; i < muts.length; i++){
    var t = muts[i].target;
    if(t && t.closest && t.closest('#cnf-wrap, #cnf-fab')) continue;
    scheduleHighlight();
    return;
  }
}).observe(document.body, {childList:true, subtree:true});

// ════════════════════════════════════════════════════
// UI HELPERS
// ════════════════════════════════════════════════════
function setStatus(m){ $('cnf-status').textContent = m; }
function showToast(msg, type){
  var old = $('cnf-toast'); if(old) old.remove();
  var t = document.createElement('div');
  t.id = 'cnf-toast';
  t.style.background = type === 'ok' ? 'rgba(0,80,30,.92)' : type === 'err' ? 'rgba(90,15,15,.92)' : 'rgba(70,50,10,.92)';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(function(){ t.remove(); }, 4500);
}
function updateApplyState(){
  var el = $('cnf-apply'); if(!el) return;
  if(_listUrl){
    el.className = 'cnf-field ok';
    el.textContent = '✅ Фильтр пойман' + (_listPayload && _listPayload.dateFrom ? ' (с ' + _listPayload.dateFrom + ')' : '');
  }
  $('cnf-run-apply').disabled = !_listUrl || state.running;
}
function setProgress(){
  var total = Math.max(state.total, state.expectedTotal || 0);
  $('cnf-m-total').textContent = total || '—';
  $('cnf-m-done').textContent = state.done;
  $('cnf-m-found').textContent = state.found.length;
  $('cnf-m-skip').textContent = state.skipped;
  $('cnf-pb').style.width = (total ? Math.round(state.done / total * 100) : 0) + '%';
}
function addFoundItem(f){
  var e = f.episodes[f.episodes.length - 1];
  var div = document.createElement('div');
  div.className = 'cnf-item';
  div.innerHTML = '<b>#' + esc(f.ticketId) + '</b>' + (f.episodes.length > 1 ? ' — ×' + f.episodes.length : '') +
    (f.ticketType ? ' · ' + esc(f.ticketType) : '') + ' · сейчас: ' + esc(f.status || '—') +
    '<div class="sub">' + esc(e.approved.status) + ' ' + esc(e.approved.date) + ' (' + esc(e.approved.admin || '—') + ') → ' +
    esc(e.cnt.status || e.cnt.internalStatus) + ' ' + esc(e.cnt.date) + ' (' + esc(e.cnt.admin || '—') + ')</div>';
  var box = $('cnf-found');
  box.insertBefore(div, box.firstChild);
}
function setRunning(on){
  state.running = on;
  fab.classList.toggle('running', on);
  $('cnf-run-ids').disabled = on;
  $('cnf-run-screen').disabled = on;
  $('cnf-stop').style.display = on ? 'block' : 'none';
  updateApplyState();
}

// ════════════════════════════════════════════════════
// FETCH — СПИСОК СТРАНИЦ
// Возвращает {tickets:[{ticketId,country}], hasMore} или null, если страница пустая.
// ════════════════════════════════════════════════════
function fetchListPage(pageNum, pollAttempt){
  pollAttempt = pollAttempt || 0;
  var payload = JSON.parse(JSON.stringify(_listPayload));
  payload[_pageKey(payload)] = pageNum;
  var pageSize = Number(payload.countOfItemPage || payload.perPage) || 0;
  function fail(reason){ return {ok:false, reason:reason, tickets:[]}; }
  return fetch(_listUrl, {method:'POST', headers:getHeaders(true), credentials:'include', body:JSON.stringify(payload)})
    .then(function(r){ return r.text().then(function(text){ return {status:r.status, ok:r.ok, text:text}; }); })
    .then(function(res){
      var t = res.text.replace(/^\s+/, '');
      if(t.indexOf('<!DOCTYPE') === 0 || t.indexOf('<html') === 0) throw new Error('SESSION_EXPIRED');
      if(!res.ok) return fail('HTTP ' + res.status);
      var resp; try{ resp = JSON.parse(res.text); }catch(e){ return fail('ответ не JSON'); }
      if(resp.is_polling && resp.count < 5 && pollAttempt < POLL_MAX){
        setStatus('⏳ Загружаю стр.' + pageNum + '... (' + (pollAttempt + 1) + '/' + POLL_MAX + ')');
        return sleep(POLL_INTERVAL).then(function(){ return fetchListPage(pageNum, pollAttempt + 1); });
      }
      // Общее число тикетов: {total} лежит рядом с массивом тикетов в data (ExtendedPaymentRequestList)
      var total = null;
      (Array.isArray(resp.data) ? resp.data : []).forEach(function(x){
        if(x && !Array.isArray(x) && typeof x.total === 'number') total = x.total;
      });
      var raw = Array.isArray(resp.data) ? resp.data : [];
      if(Array.isArray(raw[0])) raw = raw[0];
      var tickets = raw.map(function(item){
        var t2 = Array.isArray(item) ? item[0] : item; if(!t2) return null;
        return {
          ticketId:String(t2.idTicket || t2.idTkt || ''), country:t2.nameCountry || '',
          status:String(t2.nameExternalStatus || t2.externalStatus || ''),
          userId:String(t2.idUser || t2.userId || ''),
          subagent:t2.nameSubagent || t2.transactionSubagentName || '',
          referral:t2.nameRef || '',
          agent:t2.nameAgent || '',
          department:t2.department || t2.nameDepartment || '',
          ticketType:t2.requestTypeName || '',
          createdAt:t2.dtCreate || ''
        };
      }).filter(function(t2){ return t2 && /^\d{5,}$/.test(t2.ticketId); });
      var size = pageSize || tickets.length || 1;
      // Сервер присылает настоящий total только на стр.1, на следующих — {total: 0}.
      // Поэтому решаем по total за весь прогон (максимум из положительных), а не по total этой страницы.
      var known = Math.max(state.expectedTotal || 0, total > 0 ? total : 0) || null;
      var serverHasMore = resp.otherData ? resp.otherData.hasMore : undefined;
      console.log('[CNF] стр.' + pageNum + ': тикетов ' + tickets.length + ', total ' + total + ' (за прогон ' + known + '), is_polling ' + resp.is_polling + ', count ' + resp.count);

      if(!tickets.length){
        // Пустая страница: это конец, только если сервер так и говорит (или total за прогон это подтверждает).
        // Иначе сервер ещё не подготовил страницу — сигнализируем ошибку, чтобы её перезапросили.
        if(serverHasMore === false) return {ok:true, tickets:[], hasMore:false, total:total};
        if(known != null && (pageNum - 1) * size >= known) return {ok:true, tickets:[], hasMore:false, total:total};
        if(known == null && !resp.is_polling) return {ok:true, tickets:[], hasMore:false, total:total};
        return fail(resp.is_polling ? 'сервер ещё готовит страницу (is_polling)' : 'пустая страница, хотя total = ' + known);
      }
      var hasMore;
      if(serverHasMore === false) hasMore = false;                 // PaymentSupport list
      else if(known != null) hasMore = pageNum * size < known;     // ExtendedPaymentRequestList
      else hasMore = true;                                         // total неизвестен — идём до пустой страницы
      return {ok:true, tickets:tickets, hasMore:hasMore, total:total};
    })
    .catch(function(e){ if(e.message === 'SESSION_EXPIRED') throw e; return fail('сеть: ' + (e && e.message)); });
}

// ════════════════════════════════════════════════════
// FETCH — ИСТОРИЯ ТИКЕТА (как в Reporter)
// ════════════════════════════════════════════════════
function fetchTicket(ticketId, attempt){
  attempt = attempt || 1;
  return fetch('/admin/backoffice/paymentsupporthistory', {
    method:'POST', headers:getHeaders(false), credentials:'include',
    body:'ticketId=' + encodeURIComponent(ticketId) + '&is_iframe=1'
  }).then(function(r){
    if([429, 502, 503, 504, 529].indexOf(r.status) !== -1){
      adaptDelay(false);
      if(attempt <= MAX_RETRIES){
        setStatus('⏳ ' + r.status + ' — #' + ticketId + ', retry ' + attempt + '/' + MAX_RETRIES);
        return sleep(attempt * 2000).then(function(){ return fetchTicket(ticketId, attempt + 1); });
      }
      state.skipped++; return null;
    }
    adaptDelay(true);
    return r.text().then(function(text){
      var t = text.replace(/^\s+/, '');
      if(t.indexOf('<!DOCTYPE') === 0 || t.indexOf('<html') === 0) throw new Error('SESSION_EXPIRED');
      try{ return JSON.parse(text); }
      catch(e){
        if(attempt <= MAX_RETRIES) return sleep(3500).then(function(){ return fetchTicket(ticketId, attempt + 1); });
        state.skipped++; return null;
      }
    });
  }).catch(function(e){
    if(e.message === 'SESSION_EXPIRED') throw e;
    if(attempt <= MAX_RETRIES) return sleep(3500).then(function(){ return fetchTicket(ticketId, attempt + 1); });
    state.skipped++; return null;
  });
}


// ════════════════════════════════════════════════════
// ОБРАБОТКА
// ════════════════════════════════════════════════════
function handleTicket(t, resp){
  if(!resp || !resp.success || !resp.data){
    if(resp) state.skipped++;
    return;
  }
  var r = Detector.analyze(resp.data);
  if(!r){ state.skipped++; return; }
  if(!r.isError) return;
  var e = r.episodes[r.episodes.length - 1];
  var f = {
    ticketId:t.ticketId,
    userId:t.userId || r.userId,
    subagent:t.subagent || r.subagent,
    agent:t.agent || r.agent,
    department:t.department || r.department,
    ticketType:t.ticketType || r.ticketType,
    country:t.country || '',
    status:t.status || r.status,
    lastDate:r.date,
    episodes:r.episodes
  };
  state.found.push(f);
  hitIds[f.ticketId] = e.approved.status + ' ' + e.approved.date + ' → ' + (e.cnt.status || e.cnt.internalStatus) + ' ' + e.cnt.date;
  addFoundItem(f);
  scheduleHighlight();
}

function getThreads(){
  var n = parseInt(($('cnf-threads') || {}).value, 10);
  return Math.min(5, Math.max(1, n || DEFAULT_THREADS));
}
function fmtEta(){
  var total = Math.max(state.total, state.expectedTotal || 0);
  if(!state.done || !total || state.done >= total) return '';
  var msPer = (Date.now() - state.startTime) / state.done;
  var min = Math.round(msPer * (total - state.done) / 60000);
  return min >= 60 ? ' | ~' + Math.floor(min / 60) + ' ч ' + (min % 60) + ' мин' : ' | ~' + min + ' мин';
}
// Параллельная обработка: N воркеров разбирают общую очередь тикетов
function runPool(tickets){
  var idx = 0;
  function worker(){
    if(!state.running || idx >= tickets.length) return Promise.resolve();
    var t = tickets[idx++];
    return fetchTicket(t.ticketId).then(function(resp){
      handleTicket(t, resp);
      state.done++;
      setProgress();
      setStatus((state.source === 'apply' ? 'Стр.' + state.currentPage + ' | ' : '') +
        state.done + '/' + Math.max(state.total, state.expectedTotal || 0) + ' → #' + t.ticketId + fmtEta());
      return sleep(state._delay);
    }).then(worker);
  }
  var workers = [];
  for(var w = 0; w < Math.min(getThreads(), tickets.length); w++) workers.push(worker());
  return Promise.all(workers);
}

function resetRun(source){
  state.source = source; state.total = 0; state.done = 0; state.skipped = 0; state.currentPage = 1;
  state.processedIds = {}; state.found = []; state._delay = DELAY_MIN; state._finishing = false; state.expectedTotal = 0;
  state.stopReason = ''; state.pagesDone = 0;
  state.startTime = Date.now();
  hitIds = {};
  highlightRows();
  $('cnf-found').innerHTML = '';
  setProgress();
  setRunning(true);
  startKeepalive();
}

function onError(e){
  if(e && e.message === 'SESSION_EXPIRED'){
    showToast('🔐 Сессия истекла — войди заново. Выгружаю найденное.', 'err');
    finishCollection('🔐 Сессия истекла');
    return;
  }
  console.error('[CNF]', e);
  finishCollection('⚠ Ошибка: ' + (e && e.message));
}

// Обход страниц фильтра — как в In Progress Finder
function collectPage(attempt){
  attempt = attempt || 0;
  fetchListPage(state.currentPage).then(function(page){
    if(!state.running){ finishCollection(); return; }
    if(page.total > 0) state.expectedTotal = Math.max(state.expectedTotal || 0, page.total);
    if(!page.ok){
      if(attempt < LIST_RETRIES){
        var wait = Math.min(LIST_RETRY_BASE_MS * (attempt + 1), 20000);
        setStatus('⚠ Стр.' + state.currentPage + ': ' + page.reason + '. Повтор ' + (attempt + 1) + '/' + LIST_RETRIES + ' через ' + Math.round(wait / 1000) + ' с');
        return sleep(wait).then(function(){ if(state.running) collectPage(attempt + 1); else finishCollection(); });
      }
      state.stopReason = 'стр.' + state.currentPage + ' не загрузилась после ' + LIST_RETRIES + ' повторов: ' + page.reason;
      finishCollection('⚠ ' + state.stopReason);
      return;
    }
    if(!page.tickets.length){ finishCollection(); return; }
    var fresh = page.tickets.filter(function(t){
      if(state.processedIds[t.ticketId]) return false;
      state.processedIds[t.ticketId] = 1;
      return true;
    });
    state.pagesDone = state.currentPage;
    if(!fresh.length){
      state.stopReason = 'стр.' + state.currentPage + ' повторяет уже проверенные тикеты';
      finishCollection('⚠ ' + state.stopReason);
      return;
    }
    state.total += fresh.length;
    setProgress();
    return runPool(fresh).then(function(){
      if(!state.running || !page.hasMore){ finishCollection(); return; }
      state.currentPage++;
      setTimeout(function(){ collectPage(0); }, PAGE_WAIT_MS);
    });
  }).catch(onError);
}

function runIds(ids, source){
  resetRun(source);
  state.total = ids.length;
  setProgress();
  setStatus('Запуск...');
  var tickets = ids.map(function(id){ return {ticketId:id, country:''}; });
  runPool(tickets).then(function(){ finishCollection(); }).catch(onError);
}

$('cnf-run-screen').addEventListener('click', function(){
  if(state.running) return;
  var ids = screenTicketIds();
  if(!ids.length){ showToast('⚠ На экране нет таблицы тикетов', 'warn'); return; }
  runIds(ids, 'screen');
});

$('cnf-run-apply').addEventListener('click', function(){
  if(state.running) return;
  if(!_listUrl){ showToast('⚠ Сначала нажми APPLY в фильтре', 'warn'); return; }
  resetRun('apply');
  setStatus('Запуск...');
  collectPage();
});

$('cnf-run-ids').addEventListener('click', function(){
  if(state.running) return;
  var ids = parseIds($('cnf-ids').value);
  if(!ids.length){ showToast('⚠ Вставь ID тикетов (5+ цифр)', 'warn'); return; }
  runIds(ids, 'ids');
});

$('cnf-stop').addEventListener('click', function(){
  if(!state.running) return;
  state.running = false; // цикл остановится на следующем тикете и вызовет finishCollection
  setStatus('⏹ Останавливаю...');
});

function finishCollection(reason){
  if(state._finishing) return;
  state._finishing = true;
  setRunning(false);
  stopKeepalive();
  highlightRows();
  var secs = Math.max(1, Math.round((Date.now() - state.startTime) / 1000));
  console.log('[CNF ' + VERSION + '] Проверено: ' + state.done + ' | ошибок: ' + state.found.length + ' | пропущено: ' + state.skipped + ' | ' + secs + ' с');
  if(!state.done){
    setStatus((reason ? reason + ' — ' : '') + 'нет проверенных тикетов');
    return;
  }
  if(!state.found.length){
    setStatus((reason ? reason + ' | ' : '✅ ') + 'проверено ' + state.done + ', ошибок нет' + (state.skipped ? ', пропущено ' + state.skipped : ''));
    showToast('✅ Ошибок нет: проверено ' + state.done, 'ok');
    return;
  }
  try{
    var fn = buildXLSX();
    setStatus((reason ? reason + ' | ' : '🚩 ') + fn + ' | проверено ' + state.done + ', ошибок ' + state.found.length);
    showToast('🚩 Ошибок: ' + state.found.length + ' из ' + state.done + ' — ' + fn, 'warn');
  }catch(e){
    console.error('[CNF] Excel', e);
    setStatus('⚠ Ошибка Excel: ' + e.message);
  }
}

// ════════════════════════════════════════════════════
// EXCEL
// ════════════════════════════════════════════════════
var XC = {W:'FFFFFFFF', alt:'FFF4F8FB', DT:'FF1F1F1F', rB:'FFFFC7CE', rF:'FF9C0006', yB:'FFFFEB9C', yF:'FF9C6500'};
function xhdr(){ return {font:{bold:true,color:{rgb:'FF000000'},name:'Arial',sz:10},fill:{patternType:'solid',fgColor:{rgb:'FFD7E4F0'}},alignment:{horizontal:'center',vertical:'center',wrapText:true},border:{bottom:{style:'thin',color:{rgb:'FF999999'}},right:{style:'thin',color:{rgb:'FF999999'}}}}; }
function xcs(bg, fg){ return {font:{color:{rgb:fg || XC.DT},name:'Arial',sz:10},fill:{patternType:'solid',fgColor:{rgb:bg || XC.W}},alignment:{horizontal:'left',vertical:'top',wrapText:true},border:{right:{style:'thin',color:{rgb:'FFD9D9D9'}},bottom:{style:'thin',color:{rgb:'FFD9D9D9'}}}}; }

// rowStyle(i) → [bg, fg] для строки данных i (0-based)
function makeSheet(wb, name, hdr, rows, widths, rowStyle){
  var ws = XLSX.utils.aoa_to_sheet([hdr].concat(rows));
  // Колонки с комментариями — фиксированной ширины, остальные — по содержимому
  var commentCols = hdr.map(function(h, i){ return /comment|комментарий/i.test(h) ? i : -1; }).filter(function(i){ return i >= 0; });
  var compact = commentCols.length > 0;
  if(compact){
    // Ширина по содержимому без переноса, кроме комментариев (фиксированная ширина).
    var measure = document.createElement('canvas').getContext('2d');
    function textWidth(value, bold){
      var text = String(value == null ? '' : value);
      if(measure) measure.font = (bold ? 'bold ' : '') + '10pt Arial';
      return text.split(/\r\n|\r|\n/).reduce(function(max, line){
        return Math.max(max, measure ? measure.measureText(line).width : line.length * 8);
      }, 0);
    }
    widths = widths.map(function(w, c){
      if(commentCols.indexOf(c) !== -1) return w;
      var px = textWidth(hdr[c], true) + 22; // место для стрелки фильтра
      rows.forEach(function(row){ px = Math.max(px, textWidth(row[c], false) + 8); });
      return Math.min(254, Math.max(w, Math.ceil(px / 6)));
    });
  }
  ws['!cols'] = widths.map(function(w){ return {wch:w}; });
  var rng = XLSX.utils.decode_range(ws['!ref']);
  for(var r = 0; r <= rng.e.r; r++){
    var st = r === 0 ? null : (rowStyle ? rowStyle(r - 1) : null);
    for(var c = 0; c <= rng.e.c; c++){
      var a = XLSX.utils.encode_cell({r:r, c:c});
      if(!ws[a]) ws[a] = {t:'s', v:''};
      ws[a].s = r === 0 ? xhdr() : xcs(st ? st[0] : (r % 2 === 0 ? XC.alt : XC.W), st ? st[1] : XC.DT);
      if(compact){
        ws[a].s.alignment.wrapText = false;
        ws[a].s.alignment.vertical = 'center';
      }
    }
  }
  if(compact){
    ws['!rows'] = [hdr].concat(rows).map(function(row, i){ return {hpt:i ? 18 : 23}; });
  }
  ws['!freeze'] = {xSplit:0, ySplit:1};
  ws['!autofilter'] = {ref:XLSX.utils.encode_range({s:{r:0,c:0}, e:{r:0,c:hdr.length - 1}})};
  XLSX.utils.book_append_sheet(wb, ws, name);
}

// Общие строки «Сводки»: откуда список и весь ли он пройден
function summaryHead(){
  return [
    ['Источник', state.source === 'apply' ? 'Фильтр (APPLY)' + (_listPayload && _listPayload.dateFrom ? ', с ' + _listPayload.dateFrom : '') : state.source === 'screen' ? 'Тикеты на экране' : 'Список ID'],
    ['Проверено тикетов', state.done],
    ['Тикетов по фильтру (total)', state.expectedTotal || '—'],
    ['Пройдено страниц', state.source === 'apply' ? state.pagesDone : '—'],
    ['Сбор завершён', state.stopReason ? 'РАНЬШЕ ВРЕМЕНИ: ' + state.stopReason : (state.expectedTotal && state.done < state.expectedTotal ? 'остановлен вручную или не все тикеты загрузились' : 'полностью')]
  ];
}

// Excel: Ошибки (тикет на строку) / Детализация (эпизод на строку) / Сводка
function buildXLSX(){
  var wb = XLSX.utils.book_new();
  var exportedAt = new Date();
  var found = state.found.slice().sort(function(a, b){ return String(a.ticketId).localeCompare(String(b.ticketId)); });
  function cntName(r){ return r.status && Detector.isCnt(r.status) ? r.status : (r.internalStatus || r.status); }

  var hdr = ['Ticket ID','Ticket type','GEO','User ID','Subagent','Agent','Department','Эпизодов',
    'Статус до (Approved / Credited)','Approved / Credited — дата','Approved / Credited — кто','Approved / Credited — Inside comment',
    'Create new Transaction — статус','Create new Transaction — дата','Create new Transaction — кто','Create new Transaction — Inside comment',
    'Текущий статус','Последнее изменение'];
  var widths = [11, 9, 12, 12, 26, 20, 13, 10, 26, 20, 22, 40, 24, 20, 22, 40, 22, 20];
  // В основной лист — последний эпизод (самый свежий CNT после Approved)
  var rows = found.map(function(f){
    var e = f.episodes[f.episodes.length - 1];
    return [f.ticketId, f.ticketType, f.country, f.userId, f.subagent, f.agent, f.department, f.episodes.length,
      e.approved.status, e.approved.date, e.approved.admin, e.approved.comment,
      cntName(e.cnt), e.cnt.date, e.cnt.admin, e.cnt.comment, f.status, f.lastDate];
  });
  // Все строки — светло-красные (это ошибки); 2+ эпизода — насыщеннее
  makeSheet(wb, 'Ошибки', hdr, rows, widths, function(i){
    return found[i].episodes.length > 1 ? [XC.rB, XC.rF] : ['FFFFE4EC', XC.DT];
  });

  var dhdr = ['Ticket ID','№ эпизода','Статус до (Approved / Credited)','Approved / Credited — дата','Approved / Credited — кто','Approved / Credited — Inside comment',
    'Create new Transaction — статус','Create new Transaction — дата','Create new Transaction — кто','Create new Transaction — Inside comment'];
  var drows = [];
  found.forEach(function(f){
    f.episodes.forEach(function(e, i){
      drows.push([f.ticketId, i + 1, e.approved.status, e.approved.date, e.approved.admin, e.approved.comment,
        cntName(e.cnt), e.cnt.date, e.cnt.admin, e.cnt.comment]);
    });
  });
  makeSheet(wb, 'Детализация', dhdr, drows, [11, 10, 26, 20, 22, 40, 24, 20, 22, 40]);

  function countBy(fn){
    var m = {};
    found.forEach(function(f){ f.episodes.forEach(function(e){ var k = fn(f, e) || '—'; m[k] = (m[k] || 0) + 1; }); });
    return Object.keys(m).sort(function(a, b){ return m[b] - m[a] || a.localeCompare(b); }).map(function(k){ return [k, m[k]]; });
  }
  var summary = summaryHead().concat([
    ['Тикетов с ошибкой', found.length],
    ['Эпизодов (Approved / Credited → Create new Transaction)', drows.length],
    ['Пропущено (ошибка загрузки)', state.skipped],
    ['Дата выгрузки', exportedAt.toLocaleString('ru-RU')],
    ['', ''],
    ['Кто ставил Create new Transaction', 'Эпизодов']
  ]).concat(countBy(function(f, e){ return e.cnt.admin; }))
    .concat([['', ''], ['Кто ставил Approved / Credited', 'Эпизодов']]).concat(countBy(function(f, e){ return e.approved.admin; }))
    .concat([['', ''], ['По статусу до Create new Transaction', 'Эпизодов']]).concat(countBy(function(f, e){ return e.approved.status; }))
    .concat([['', ''], ['По Ticket type', 'Эпизодов']]).concat(countBy(function(f){ return f.ticketType; }));
  makeSheet(wb, 'Сводка', ['Показатель', 'Значение'], summary, [44, 30]);

  var fn = 'cnt_after_approved_' + new Date().toISOString().slice(0, 10) + '.xlsx';
  writeFrozenXLSX(wb, fn);
  return fn;
}

// xlsx-js-style 1.2.0 не записывает !freeze. Добавляем pane в готовый XLSX
// через уже включённый в XLSX CFB, без сторонних библиотек и сетевых запросов.
function frozenWorkbookBytes(wb){
  var raw = XLSX.write(wb, {bookType:'xlsx', type:'array', compression:true});
  var zip = XLSX.CFB.read(new Uint8Array(raw), {type:'array'});
  wb.SheetNames.forEach(function(name, i){
    var entry = XLSX.CFB.find(zip, '/xl/worksheets/sheet' + (i + 1) + '.xml');
    if(!entry) throw new Error('Не найден лист XLSX: ' + name);
    // XML sheetViews находится до данных. Работаем с байтами, чтобы не менять UTF-8.
    var bytes = entry.content;
    var prefix = '', limit = Math.min(bytes.length, 8192);
    for(var j = 0; j < limit; j++) prefix += String.fromCharCode(bytes[j]);
    var match = /<sheetView\b([^>]*?)\/>/.exec(prefix);
    if(!match){
      if(/<pane\b[^>]*state="frozen"/.test(prefix)) return;
      throw new Error('Не найден sheetView XLSX: ' + name);
    }
    var pane = '<sheetView' + match[1] + '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
      '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>';
    var patch = Uint8Array.from(pane, function(ch){ return ch.charCodeAt(0); });
    var start = match.index, end = start + match[0].length;
    var out = new Uint8Array(bytes.length + patch.length - match[0].length);
    out.set(bytes.subarray(0, start));
    out.set(patch, start);
    out.set(bytes.subarray(end), start + patch.length);
    entry.content = out;
    entry.size = out.length;
  });
  return XLSX.CFB.write(zip, {type:'array', fileType:'zip', compression:true});
}
function writeFrozenXLSX(wb, name){
  var bytes = frozenWorkbookBytes(wb);
  var url = URL.createObjectURL(new Blob([bytes], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  var link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  try { link.click(); }
  finally { link.remove(); setTimeout(function(){ URL.revokeObjectURL(url); }, 60000); }
}


setTimeout(updateApplyState, 1500);
console.log('%c[CNF ' + VERSION + '] загружен — Alt+C', 'color:#ff7fc4;font-weight:bold');
})();
