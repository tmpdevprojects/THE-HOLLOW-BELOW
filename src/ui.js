import {
  ITEMS, ITEM_CATEGORIES, DOCUMENTS, RECORDINGS, OBJECTIVES, OBJECTIVE_MAP, ENDINGS, AREA_NAMES, SYMBOL_NAMES
} from './content.js';
import { itemIcon, symbolIcon } from './icons.js';
import { clamp, formatTime, formatPlaytime, formatDate } from './util.js';

export const SETTINGS_KEY = 'hb_settings_v1';
const DEFAULT_MOBILE_CONTROLS = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
export const DEFAULT_SETTINGS = {
  master: 0.85, sfx: 0.9, music: 0.55, ambience: 0.8, voice: 0.9,
  sensitivity: 1.0, invertY: false, fov: 68, headBob: true,
  brightness: 1.15, renderScale: 1.0, shadows: true, grain: true,
  subtitles: true, difficulty: 'normal', mobileControls: DEFAULT_MOBILE_CONTROLS
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    if (settings.brightness === 1.05) settings.brightness = 1.15;
    return settings;
  } catch { return { ...DEFAULT_SETTINGS }; }
}
export function saveSettings(s) {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch {}
}

const CONTROLS = [
  ['Move', ['W', 'A', 'S', 'D']], ['Look', ['MOUSE']], ['Sprint', ['SHIFT']], ['Crouch', ['C']],
  ['Jump', ['SPACE']], ['Interact', ['E']], ['Flashlight', ['F']], ['Inventory', ['TAB']],
  ['Journal', ['J']], ['Pause', ['ESC', 'P']], ['Skip cinematic', ['SPACE']]
];

export class UI {
  constructor() {
    this.settings = loadSettings();
    this.game = null;
    this.open = new Set();
    this.selectedInv = null;
    this.invTab = 'items';
    this.pendingCombine = null;
    this.journalTab = 'objectives';
    this.slotMode = 'load';
    this.tape = null;
    this._subTimer = null;
    this._toastTimer = null;
    this._areaTimer = null;
    this._compassBuilt = false;
    this._lastPrompt = undefined;
    this._hintTimer = 0;
  }

  init(game) {
    this.game = game;
    this.el = {};
    for (const id of [
      'title-screen', 'hud', 'loading', 'load-bar', 'load-text', 'fade', 'modal-root', 'modal-content',
      'inventory-modal', 'inv-grid', 'inv-count', 'inv-weight', 'inv-icon', 'inv-name', 'inv-type', 'inv-desc',
      'inv-use', 'inv-inspect', 'inv-combine', 'inv-combine-hint', 'journal-modal', 'journal-content',
      'journal-progress', 'obj-badge', 'ev-badge', 'rec-badge', 'journal-date', 'journal-time', 'reader-modal',
      'reader-type', 'reader-title', 'reader-meta', 'reader-body', 'reader-foot', 'settings-modal', 'settings-content',
      'slots-modal', 'slots-kicker', 'slots-title', 'slots-list', 'slots-note', 'pause-modal', 'pause-stats',
      'death-screen', 'death-line', 'ending-screen', 'ending-kicker', 'ending-title', 'ending-text',
      'ending-epilogue', 'ending-stats', 'confirm-modal', 'confirm-title', 'confirm-text', 'confirm-yes', 'confirm-no',
      'subtitles', 'subtitle-speaker', 'subtitle-text', 'cinematic-title', 'toast', 'notifications', 'area-title',
      'objective-text', 'health-fill', 'health-num', 'stamina-fill', 'stamina-num', 'flashlight-status',
      'battery-status', 'stance-status', 'interaction-prompt', 'interaction-text', 'crosshair', 'hover-reticle',
      'detection', 'detection-text', 'compass-track', 'fx-damage', 'fx-grain', 'btn-continue', 'fx-glitch',
      'cinematic-bars', 'subtitle-cinematic', 'cinematic-bars', 'letterbox'
    ]) this.el[id] = document.getElementById(id);
    this._bind();
    this.applySettingsToDom();
    this.el['btn-continue'].disabled = !game.hasAnySave();
  }

  // ------------------------------------------------------------------ binding
  _bind() {
    const e = this.el, g = this.game;
    // title menu
    $$('#menu-main .menu-btn').forEach(b => b.addEventListener('click', () => {
      g.audio.ui('click');
      const a = b.dataset.action;
      if (a === 'new') g.newGame();
      else if (a === 'continue') g.continueGame();
      else if (a === 'load') this.openSlots('load');
      else if (a === 'settings') this.openSettings();
      else if (a === 'credits') this.openCredits();
      else if (a === 'quit') this.confirm('Quit the game?', 'Your progress is saved automatically at checkpoints. Manual saves remain available.', () => { window.close(); this.toast('You can now close this window.'); });
    }));
    $$('[data-close]').forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.close;
      g.audio.ui('click');
      if (t === 'puzzle') g.puzzleUI.close();
      else if (t === 'settings') this.closeOverlay('settings-modal');
      else if (t === 'slots') this.closeOverlay('slots-modal');
      else if (t === 'reader') this.closeReader();
      else if (t === 'inventory') this.closeOverlay('inventory-modal');
      else if (t === 'journal') this.closeOverlay('journal-modal');
      else if (t === 'modal') this.closeOverlay('modal-root');
    }));
    // modal backdrops
    for (const [id, fn] of [['modal-root', 'modal-root'], ['settings-modal', 'settings-modal']]) {
      const el = document.getElementById(id);
      el?.querySelector('.modal-backdrop')?.addEventListener('click', () => this.closeOverlay(fn));
    }
    // inventory
    $$('.tab-btn').forEach(b => b.addEventListener('click', () => { this.invTab = b.dataset.invtab; this.selectedInv = null; this.pendingCombine = null; this.renderInventory(); }));
    e['inv-use'].addEventListener('click', () => { if (this.selectedInv) { g.useItem(this.selectedInv); this.renderInventory(); } });
    e['inv-inspect'].addEventListener('click', () => { if (this.selectedInv) this.inspectItem(this.selectedInv); });
    e['inv-combine'].addEventListener('click', () => { this._beginCombine(); });
    // journal tabs
    $$('.jtab').forEach(b => b.addEventListener('click', () => { this.journalTab = b.dataset.jtab; g.audio.ui('click'); this.renderJournal(); }));
    // reader close on backdrop
    e['reader-modal'].addEventListener('mousedown', ev => { if (ev.target === e['reader-modal']) this.closeReader(); });
    // settings tabs
    $$('.stab').forEach(b => b.addEventListener('click', () => { this.renderSettings(b.dataset.stab); }));
    $('#settings-reset').addEventListener('click', () => {
      this.settings = { ...DEFAULT_SETTINGS };
      saveSettings(this.settings); g.applySettings(); this.renderSettings(this._settingsTab || 'graphics'); this.toast('Settings restored to defaults.');
    });
    // pause
    $$('[data-pause]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.pause; g.audio.ui('click');
      if (a === 'resume') g.resume();
      else if (a === 'save') this.openSlots('save');
      else if (a === 'load') this.openSlots('load');
      else if (a === 'settings') this.openSettings();
      else if (a === 'controls') this.openSettings('controls');
      else if (a === 'menu') this.confirm('Abandon this session?', 'Unsaved progress since the last checkpoint will be lost.', () => g.abandonToMenu());
    }));
    // death
    $$('[data-death]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.death; g.audio.ui('click');
      if (a === 'retry') g.retryCheckpoint();
      else if (a === 'load') { this.closeOverlay('death-screen'); this.openSlots('load'); }
      else if (a === 'menu') g.abandonToMenu(true);
    }));
    // ending
    $$('[data-ending]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.ending; g.audio.ui('click');
      if (a === 'menu') { this.closeOverlay('ending-screen'); g.abandonToMenu(true); }
      else if (a === 'credits') this.openCredits();
    }));
    // confirm
    e['confirm-no'].addEventListener('click', () => { this.closeOverlay('confirm-modal'); this._confirmCb = null; });
    e['confirm-yes'].addEventListener('click', () => {
      const cb = this._confirmCb; this._confirmCb = null; this.closeOverlay('confirm-modal'); cb?.();
    });
  }

  applySettingsToDom() {
    const s = this.settings;
    if (this.el['fx-grain']) this.el['fx-grain'].style.display = s.grain ? '' : 'none';
    document.documentElement.style.setProperty('--brightness', s.brightness);
  }
  updateSetting(key, value) {
    this.settings[key] = value;
    saveSettings(this.settings);
    this.applySettingsToDom();
    this.game?.applySettings();
  }

  // ------------------------------------------------------------------ overlays
  showOverlay(id) { const el = document.getElementById(id); if (!el) return; el.classList.remove('hidden'); this.open.add(id); }
  closeOverlay(id) {
    const el = document.getElementById(id); if (!el) return;
    el.classList.add('hidden'); this.open.delete(id);
    if (id === 'journal-modal') this.stopTape();
    if (id === 'inventory-modal') { this.pendingCombine = null; }
  }
  closeAllOverlays() {
    for (const id of [...this.open]) this.closeOverlay(id);
    this.open.clear();
    this.el['death-screen']?.classList.add('hidden');
    this.el['ending-screen']?.classList.add('hidden');
    this.el['title-screen']?.classList.remove('off');
    this.el?.hud?.classList.add('hidden');
    this.el?.hud?.classList.remove('hidden');
  }
  anyOpen() { return this.open.size > 0; }

  // ------------------------------------------------------------------ title / loading
  setLoading(p, text) {
    if (this.el['load-bar']) this.el['load-bar'].style.width = Math.round(clamp(p, 0, 1) * 100) + '%';
    if (text && this.el['load-text']) this.el['load-text'].textContent = text;
  }
  hideLoading() { this.el.loading?.classList.add('off'); }
  showTitle() { this.el['title-screen'].classList.remove('off'); this.el.hud.classList.add('hidden'); this.el['btn-continue'].disabled = !this.game.hasAnySave(); }
  hideTitle() { this.el['title-screen'].classList.add('off'); }
  toast(text, dur = 3.2) {
    const t = this.el.toast; if (!t) return;
    t.textContent = text; t.classList.remove('hidden', 'fade');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { t.classList.add('fade'); setTimeout(() => t.classList.add('hidden'), 520); }, dur * 1000);
  }
  notify(title, sub = '', opts = {}) {
    const box = this.el.notifications; if (!box) return;
    const n = document.createElement('div');
    n.className = 'notification' + (opts.warn ? ' warn' : '');
    n.innerHTML = `<div class="n-title"></div><div class="n-sub"></div>`;
    n.querySelector('.n-title').textContent = title;
    n.querySelector('.n-sub').textContent = sub;
    box.appendChild(n);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => { n.classList.add('fade'); setTimeout(() => n.remove(), 550); }, (opts.dur ?? 4.4) * 1000);
  }

  // ------------------------------------------------------------------ HUD
  setHudVisible(v) { this.el.hud.classList.toggle('hidden', !v); }
  setObjective(title, desc) {
    if (!this.el['objective-text']) return;
    this.el['objective-text'].textContent = desc || title || '—';
  }
  updateVitals(health, stamina, battery, flashlightUnlocked, flashlightOn, crouching, lowPower) {
    const e = this.el;
    const h = Math.round(health), s = Math.round(stamina), b = Math.round(battery);
    e['health-fill'].style.width = h + '%'; e['health-num'].textContent = h;
    e['stamina-fill'].style.width = s + '%'; e['stamina-num'].textContent = s;
    e['health-fill'].style.background = h < 30 ? 'linear-gradient(90deg,#5c0f0b,#c23b2e)' : '';
    e['flashlight-status'].innerHTML = flashlightUnlocked ? `FLASHLIGHT <b>${flashlightOn ? 'ON' : 'OFF'}</b>` : `FLASHLIGHT <b>—</b>`;
    e['battery-status'].innerHTML = `CELL <b>${flashlightUnlocked ? b + '%' : '—'}</b>`;
    e['battery-status'].style.color = lowPower ? '#c77a70' : '';
    e['stance-status'].textContent = crouching ? 'CROUCHED' : 'STANDING';
  }
  setPrompt(text) {
    if (text === this._lastPrompt) return;
    this._lastPrompt = text;
    const p = this.el['interaction-prompt'];
    if (text) { p.classList.remove('hidden'); this.el['interaction-text'].textContent = text; this.el.crosshair.classList.add('active'); this.el['hover-reticle'].classList.add('active'); }
    else { p.classList.add('hidden'); this.el.crosshair.classList.remove('active'); this.el['hover-reticle'].classList.remove('active'); }
  }
  setDetection(on, text = 'IT SEES YOU') {
    this.el.detection.classList.toggle('on', !!on);
    const sp = this.el.detection.querySelector('span'); if (sp) sp.textContent = text;
  }
  areaTitle(kicker, name) {
    const el = this.el['area-title'];
    el.querySelector('.area-kicker').textContent = kicker || '';
    el.querySelector('.area-name').textContent = name || '';
    el.classList.add('on');
    clearTimeout(this._areaTimer);
    this._areaTimer = setTimeout(() => el.classList.remove('on'), 3600);
  }
  subtitle(speaker, text, dur = 4) {
    if (!this.settings.subtitles) return;
    const box = this.el.subtitles;
    this.el['subtitle-speaker'].textContent = speaker || '';
    this.el['subtitle-text'].textContent = text || '';
    box.classList.remove('hidden');
    clearTimeout(this._subTimer);
    this._subTimer = setTimeout(() => box.classList.add('hidden'), dur * 1000);
  }
  clearSubtitle() { clearTimeout(this._subTimer); this.el.subtitles?.classList.add('hidden'); }
  flashDamage() {
    const d = this.el['fx-damage']; if (!d) return;
    d.style.opacity = '0.85'; setTimeout(() => { d.style.opacity = '0'; }, 260);
  }
  setHurtPulse(v) { if (this.el['fx-damage']) this.el['fx-damage'].style.opacity = v; }
  glitch(ms = 600) {
    const g = this.el['fx-glitch']; if (!g) return;
    g.classList.add('active'); clearTimeout(this._glitchTimer);
    this._glitchTimer = setTimeout(() => g.classList.remove('active'), ms);
  }
  fadeOut(ms = 700) {
    return new Promise(res => {
      const f = this.el.fade;
      f.style.transitionDuration = ms + 'ms'; f.classList.add('on');
      setTimeout(res, ms + 30);
    });
  }
  fadeIn(ms = 700) {
    return new Promise(res => {
      const f = this.el.fade;
      f.style.transitionDuration = ms + 'ms'; f.classList.remove('on');
      setTimeout(res, ms + 30);
    });
  }
  blackNow() { const f = this.el.fade; f.style.transitionDuration = '0ms'; f.classList.add('on'); }

  // ------------------------------------------------------------------ compass
  _buildCompass() {
    if (this._compassBuilt) return;
    this._compassBuilt = true;
    const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    let html = '';
    for (let copy = 0; copy < 2; copy++) {
      for (let deg = 0; deg < 360; deg += 15) {
        const card = names[deg] ? ' card' : '';
        html += `<span class="compass-pt${card}">${names[deg] || deg}</span>`;
      }
    }
    this.el['compass-track'].innerHTML = html;
    this.el['compass-track'].style.width = (48 * 45) + 'px';
  }
  updateCompass(yaw) {
    if (!this.el['compass-track']) return;
    this._buildCompass();
    const heading = ((((-yaw) * 180 / Math.PI) % 360) + 360) % 360;
    const cell = 45, off = (24 + heading / 15) * cell;
    this.el['compass-track'].style.transform = `translateX(${(165 - off).toFixed(1)}px)`;
  }

  // ------------------------------------------------------------------ reader / docs
  openReader(doc, foot) {
    this.el['reader-type'].textContent = doc.type || 'DOCUMENT';
    this.el['reader-title'].textContent = doc.title || '';
    this.el['reader-meta'].textContent = doc.meta || '';
    this.el['reader-body'].textContent = doc.body || '';
    this.el['reader-foot'].textContent = foot || 'Recovered document — press ESC to close';
    this.showOverlay('reader-modal');
  }
  closeReader() { this.closeOverlay('reader-modal'); }
  openDoc(id) {
    const d = DOCUMENTS[id]; if (!d) return;
    const total = Object.keys(DOCUMENTS).length;
    const found = this.game.state ? Object.keys(this.game.state.docs).length : 0;
    this.openReader(d, `Recovered document ${found} / ${total} — stored in your journal`);
  }

  // ------------------------------------------------------------------ inventory
  openInventory() {
    this.invTab = 'items'; this.selectedInv = null; this.pendingCombine = null;
    $$('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.invtab === 'items'));
    this.renderInventory();
    this.showOverlay('inventory-modal');
  }
  _invEntries() {
    const st = this.game.state;
    if (this.invTab === 'items') return Object.entries(st.inv.items).filter(([, c]) => c > 0).map(([id, count]) => ({ id, count, item: ITEMS[id] }));
    const bag = this.invTab === 'keys' ? st.inv.keys : st.inv.evidence;
    return Object.keys(bag).filter(id => bag[id]).map(id => ({ id, count: 1, item: ITEMS[id] }));
  }
  renderInventory() {
    const st = this.game.state, e = this.el;
    const entries = this._invEntries();
    const slotCount = this.invTab === 'items' ? 12 : Math.max(6, Math.ceil(entries.length / 6) * 6);
    const grid = e['inv-grid']; grid.innerHTML = '';
    const cap = this.game.inventoryStats();
    e['inv-count'].textContent = `${cap.slots} / ${cap.cap}`;
    e['inv-weight'].textContent = cap.weight.toFixed(1);
    const iconFor = (it) => it.icon === 'core' ? itemIcon('core') : it.type === 'evidence' ? (it.icon === 'photo' ? itemIcon('photo') : it.icon === 'locket' ? itemIcon('locket') : it.icon === 'notebook' ? itemIcon('notebook') : itemIcon('tape')) : itemIcon(it.icon || (it.type === 'keycard' ? 'keycard' : 'key'));
    for (let i = 0; i < slotCount; i++) {
      const cell = document.createElement('div');
      const entry = entries[i];
      if (!entry) { cell.className = 'inv-cell empty'; grid.appendChild(cell); continue; }
      const { id, count, item } = entry;
      cell.className = 'inv-cell' + (this.selectedInv === id ? ' selected' : '');
      cell.innerHTML = `<div class="icon">${iconFor(item)}</div><div class="count">×${count}</div><div class="cell-name"></div>${this.invTab === 'items' && item.keyItem ? '<div class="key-tag">KEY ITEM</div>' : ''}`;
      cell.querySelector('.cell-name').textContent = item.name;
      cell.addEventListener('click', () => {
        if (this.pendingCombine && this.invTab === 'items' && this.pendingCombine !== id) {
          const res = this.game.combineItems(this.pendingCombine, id);
          this.pendingCombine = null; this.selectedInv = res ? res : id;
          this.renderInventory(); return;
        }
        this.selectedInv = id; this.pendingCombine = null; this.game.audio.ui('click'); this.renderInventory();
      });
      grid.appendChild(cell);
    }
    // detail
    const sel = this.selectedInv && ITEMS[this.selectedInv] && entries.some(x => x.id === this.selectedInv) ? this.selectedInv : null;
    if (!sel) {
      this.selectedInv = null;
      e['inv-icon'].innerHTML = '';
      e['inv-name'].textContent = 'Select an item';
      e['inv-type'].textContent = '—';
      e['inv-desc'].textContent = 'Objects you carry determine what you can do. Keys, access cards and evidence are kept in separate pouches and do not count against your pack limit.';
      e['inv-use'].disabled = true; e['inv-inspect'].disabled = true; e['inv-combine'].disabled = true;
    } else {
      const it = ITEMS[sel];
      e['inv-icon'].innerHTML = iconFor(it);
      e['inv-name'].textContent = it.name;
      e['inv-type'].textContent = ITEM_CATEGORIES[it.type] || it.type;
      e['inv-desc'].textContent = it.desc;
      e['inv-use'].disabled = !(it.usable && this.invTab === 'items');
      e['inv-inspect'].disabled = false;
      e['inv-combine'].disabled = !(this.invTab === 'items' && it.type === 'puzzle');
      e['inv-combine'].textContent = this.pendingCombine === sel ? 'Cancel Combine' : 'Combine';
    }
    e['inv-combine-hint'].textContent = this.pendingCombine
      ? `Select the second object to combine with ${ITEMS[this.pendingCombine]?.name || 'item'}.`
      : 'Some objects can be combined: select one, press Combine, then choose the other.';
  }
  _beginCombine() {
    if (!this.selectedInv) return;
    if (this.pendingCombine === this.selectedInv) { this.pendingCombine = null; }
    else { this.pendingCombine = this.selectedInv; this.game.audio.ui('click'); }
    this.renderInventory();
  }
  inspectItem(id) {
    const it = ITEMS[id]; if (!it) return;
    const html = `<div class="panel-kicker">INSPECTION</div><h2 style="font-family:var(--serif);font-weight:400;font-size:32px;margin:6px 0 4px">${esc(it.name)}</h2>
      <div style="font-size:8px;letter-spacing:.24em;color:var(--amber-dim);text-transform:uppercase;margin-bottom:24px">${esc(ITEM_CATEGORIES[it.type] || it.type)} · ${it.weight.toFixed(2)} KG</div>
      <div style="display:flex;gap:26px;align-items:center"><div style="width:120px;height:120px;flex:0 0 auto;border:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--bone-dim);background:radial-gradient(circle at 50% 40%,rgba(195,164,104,.1),transparent 70%)"><div style="width:60%;height:60%">${itemIcon(it.icon)}</div></div>
      <div style="font-size:11px;line-height:1.8;color:#999689">${esc(it.desc)}</div></div>
      <div style="margin-top:22px;font-family:var(--serif);font-style:italic;font-size:13px;color:#7d7a6f">Daniel turns the object over in his hands. It is real. It is not much, but it is real.</div>`;
    this.openInfo(html);
  }

  // ------------------------------------------------------------------ journal
  openJournal(tab) {
    if (tab) this.journalTab = tab;
    this.renderJournal();
    this.showOverlay('journal-modal');
  }
  renderJournal() {
    const g = this.game, st = g.state, e = this.el;
    $$('.jtab').forEach(b => b.classList.toggle('active', b.dataset.jtab === this.journalTab));
    const done = OBJECTIVES.filter(o => st.objectives[o.id]).length;
    e['obj-badge'].textContent = done; e['ev-badge'].textContent = Object.keys(st.docs).length; e['rec-badge'].textContent = Object.keys(st.recs).length;
    e['journal-progress'].textContent = `${done} / ${OBJECTIVES.length} objectives · ${Object.keys(st.puzzles).length} / 44 locks solved`;
    e['journal-date'].textContent = 'OCTOBER 17, 2026'; e['journal-time'].textContent = formatPlaytime(st.playtime);
    const c = e['journal-content']; c.innerHTML = '';
    if (this.journalTab === 'objectives') this._renderObjectives(c);
    else if (this.journalTab === 'evidence') this._renderEvidence(c);
    else if (this.journalTab === 'recordings') this._renderRecordings(c);
    else this._renderMap(c);
  }
  _renderObjectives(c) {
    const g = this.game, st = g.state;
    const active = g.activeObjectives();
    const allMain = OBJECTIVES.filter(o => o.type === 'main');
    const sec = (title) => { const h = document.createElement('div'); h.className = 'journal-section-title'; h.textContent = title; c.appendChild(h); };
    const item = (o) => {
      const isDone = !!st.objectives[o.id];
      const div = document.createElement('div');
      div.className = 'obj-item' + (isDone ? ' done' : '');
      div.innerHTML = `<div class="obj-check"></div><div><div class="obj-title"></div><div class="obj-desc"></div></div><div class="obj-tag${o.type === 'optional' ? ' opt' : ''}"></div>`;
      div.querySelector('.obj-title').textContent = `${o.id} — ${o.title}`;
      div.querySelector('.obj-desc').textContent = o.desc;
      div.querySelector('.obj-tag').textContent = isDone ? 'DONE' : (o.type === 'optional' ? 'OPTIONAL' : 'ACTIVE');
      c.appendChild(div);
    };
    sec('MAIN STORY — ACTIVE');
    let any = false;
    for (const id of active.main) { item(OBJECTIVE_MAP[id]); any = true; }
    if (!any) { const d = document.createElement('div'); d.className = 'journal-empty'; d.textContent = 'No active lead. Explore the valley.'; c.appendChild(d); }
    sec('MAIN STORY — COMPLETED');
    const doneMain = allMain.filter(o => st.objectives[o.id]);
    if (!doneMain.length) { const d = document.createElement('div'); d.className = 'tiny'; d.style.padding = '4px 0 12px'; d.textContent = 'Nothing completed yet.'; c.appendChild(d); }
    doneMain.forEach(item);
    sec('INVESTIGATIONS & OPTIONAL LEADS');
    active.optional.forEach(item);
    const doneOpt = OBJECTIVES.filter(o => o.type === 'optional' && st.objectives[o.id]);
    if (doneOpt.length) {
      const sub = document.createElement('div'); sub.className = 'journal-section-title'; sub.style.marginTop = '22px'; sub.textContent = 'COMPLETED INVESTIGATIONS'; c.appendChild(sub);
      doneOpt.forEach(item);
    }
  }
  _renderEvidence(c) {
    const st = this.game.state;
    const docs = Object.values(DOCUMENTS).filter(d => st.docs[d.id]);
    const sec = (t) => { const h = document.createElement('div'); h.className = 'journal-section-title'; h.textContent = t; c.appendChild(h); };
    sec(`RECOVERED DOCUMENTS — ${docs.length} / ${Object.keys(DOCUMENTS).length}`);
    if (!docs.length) { const d = document.createElement('div'); d.className = 'journal-empty'; d.textContent = 'No documents recovered.'; c.appendChild(d); }
    for (const d of docs) {
      const div = document.createElement('div'); div.className = 'evidence-item';
      div.innerHTML = `<div><div class="ev-title"></div><div class="ev-type"></div></div><div class="ev-read">Read again</div>`;
      div.querySelector('.ev-title').textContent = d.title;
      div.querySelector('.ev-type').textContent = `${d.type} · ${AREA_NAMES[d.area] || d.area}`;
      div.addEventListener('click', () => { this.game.audio.ui('click'); this.openDoc(d.id); });
      c.appendChild(div);
    }
    const ev = Object.keys(st.inv.evidence).filter(id => st.inv.evidence[id] && ITEMS[id] && ITEMS[id].type === 'evidence');
    if (ev.length) {
      sec('PHYSICAL EVIDENCE');
      for (const id of ev) {
        const it = ITEMS[id];
        const div = document.createElement('div'); div.className = 'evidence-item';
        div.innerHTML = `<div><div class="ev-title"></div><div class="ev-type"></div></div><div class="ev-read">Inspect</div>`;
        div.querySelector('.ev-title').textContent = it.name;
        div.querySelector('.ev-type').textContent = `PHYSICAL EVIDENCE · ${it.weight.toFixed(2)} KG`;
        div.addEventListener('click', () => this.inspectItem(id));
        c.appendChild(div);
      }
    }
  }
  _renderRecordings(c) {
    const st = this.game.state;
    const recs = Object.values(RECORDINGS).filter(r => st.recs[r.id]);
    const h = document.createElement('div'); h.className = 'journal-section-title'; h.textContent = `VOICE RECORDINGS — ${recs.length} / ${Object.keys(RECORDINGS).length}`; c.appendChild(h);
    if (!recs.length) { const d = document.createElement('div'); d.className = 'journal-empty'; d.textContent = 'No recordings recovered.'; c.appendChild(d); }
    const list = document.createElement('div'); list.id = 'rec-list'; c.appendChild(list);
    for (const r of recs) {
      const div = document.createElement('div'); div.className = 'rec-item'; div.dataset.id = r.id;
      div.innerHTML = `<button class="rec-play">▶</button><div class="rec-info"><div class="rec-title"></div><div class="rec-meta"></div></div><div class="rec-dur"></div>`;
      div.querySelector('.rec-title').textContent = r.title;
      div.querySelector('.rec-meta').textContent = `${r.speaker} · ${AREA_NAMES[r.area] || r.area}`;
      div.querySelector('.rec-dur').textContent = r.duration;
      div.querySelector('.rec-play').addEventListener('click', () => this.toggleTape(r.id));
      list.appendChild(div);
    }
    const player = document.createElement('div'); player.id = 'tape-player'; player.className = 'tape-player';
    player.innerHTML = `<div class="tape-head"><span class="tape-label">TAPE DECK</span><span class="tape-title">No tape loaded</span><button class="tape-stop btn tiny" disabled>Stop</button></div><div class="tape-bar"><span></span></div><div class="tape-line"></div>`;
    player.querySelector('.tape-stop').addEventListener('click', () => this.stopTape());
    c.appendChild(player);
    if (this.tape) this._paintTape();
  }
  _renderMap(c) {
    const g = this.game, w = g.world;
    c.innerHTML = `<div class="journal-section-title">LOCAL MAP — ${esc(AREA_NAMES[g.state.area] || '')}</div>
      <canvas id="map-canvas" width="880" height="520"></canvas>
      <div class="map-legend"><span>● YOU</span><span>◆ CURRENT LEAD</span><span>░ STRUCTURES &amp; PASSAGES</span><span>Map drawn from survey notes</span></div>`;
    const cv = c.querySelector('#map-canvas'); if (!cv || !w) return;
    const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    ctx.fillStyle = '#0a0c0b'; ctx.fillRect(0, 0, W, H);
    const info = w.mapInfo;
    let b = info.bounds;
    if (!b) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const s of info.shapes) { minX = Math.min(minX, s.x - s.w / 2); maxX = Math.max(maxX, s.x + s.w / 2); minZ = Math.min(minZ, s.z - s.d / 2); maxZ = Math.max(maxZ, s.z + s.d / 2); }
      if (!isFinite(minX)) { minX = -20; maxX = 20; minZ = -20; maxZ = 20; }
      b = { minX: minX - 4, maxX: maxX + 4, minZ: minZ - 4, maxZ: maxZ + 4 };
    }
    const pad = 28, sc = Math.min((W - pad * 2) / (b.maxX - b.minX), (H - pad * 2) / (b.maxZ - b.minZ));
    const ox = (W - (b.maxX - b.minX) * sc) / 2 - b.minX * sc, oz = (H - (b.maxZ - b.minZ) * sc) / 2 - b.minZ * sc;
    const tx = (x) => ox + x * sc, tz = (z) => oz + z * sc;
    // grid
    ctx.strokeStyle = 'rgba(217,211,195,0.035)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (const s of info.shapes) {
      ctx.fillStyle = s.color || '#2c3230'; ctx.strokeStyle = 'rgba(217,211,195,0.16)'; ctx.lineWidth = 1;
      ctx.fillRect(tx(s.x - s.w / 2), tz(s.z - s.d / 2), s.w * sc, s.d * sc);
      ctx.strokeRect(tx(s.x - s.w / 2), tz(s.z - s.d / 2), s.w * sc, s.d * sc);
    }
    ctx.font = '8px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(200,194,174,0.62)';
    for (const l of info.labels) ctx.fillText(l.text, tx(l.x), tz(l.z) + 3);
    // player
    const p = g.player;
    if (p) {
      const px = tx(p.pos.x), pz = tz(p.pos.z);
      const yaw = p.yaw;
      // heading vector: forward = (-sin(yaw), -cos(yaw)) in world x,z
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      ctx.fillStyle = 'rgba(195,164,104,0.18)'; ctx.beginPath(); ctx.moveTo(px, pz); ctx.arc(px, pz, 26, Math.atan2(fz, fx) - 0.55, Math.atan2(fz, fx) + 0.55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d6b06a'; ctx.beginPath(); ctx.arc(px, pz, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d6b06a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(px, pz); ctx.lineTo(px + fx * 13, pz + fz * 13); ctx.stroke();
    }
  }
  // ---------------------------- tape player
  toggleTape(id) {
    if (this.tape && this.tape.id === id) { this.stopTape(); return; }
    this.playTape(id);
  }
  playTape(id) {
    const r = RECORDINGS[id]; if (!r) return;
    this.stopTape();
    const words = r.transcript.split(/\s+/).length;
    const dur = Math.max(14, words / 2.35);
    const sentences = r.transcript.match(/[^.!?]+[.!?]+["'”]?/g)?.map(s => s.trim()) || [r.transcript];
    const totalW = sentences.reduce((s, x) => s + x.split(/\s+/).length, 0);
    let acc = 0; const timeline = sentences.map(s => { const w = s.split(/\s+/).length; const start = (acc / totalW) * dur; acc += w; return { start, end: (acc / totalW) * dur, text: s }; });
    this.tape = { id, t: 0, dur, timeline, handle: null, spoken: -1, r };
    try { this.tape.handle = this.game.audio.play2D('tape', { volume: 0.5, bus: 'voice', loop: true, rate: 0.85 }); } catch {}
    this.game.emitEvent('recording:' + id);
    this._paintTape(true);
  }
  stopTape() {
    if (!this.tape) return;
    this.tape.handle?.stop(0.1);
    this.game.audio.stopSpeech();
    this.tape = null;
    if (this.journalTab === 'recordings' && !this.el['journal-modal'].classList.contains('hidden')) this.renderJournal();
    else this._paintTape();
  }
  _currentLine() {
    if (!this.tape) return null;
    return this.tape.timeline.find(l => this.tape.t >= l.start && this.tape.t < l.end) || null;
  }
  _paintTape(force) {
    const pl = document.getElementById('tape-player'); if (!pl) return;
    const tp = this.tape;
    pl.querySelector('.tape-label').textContent = tp ? 'NOW PLAYING' : 'TAPE DECK';
    pl.querySelector('.tape-title').textContent = tp ? `${tp.r.title} — ${tp.r.speaker}` : 'No tape loaded';
    const stop = pl.querySelector('.tape-stop'); stop.disabled = !tp;
    pl.querySelector('.tape-bar span').style.width = tp ? ((tp.t / tp.dur) * 100).toFixed(1) + '%' : '0%';
    const line = tp ? (this._currentLine()?.text || '…') : 'Select a recovered recording to play it. Transcripts appear here as the tape runs.';
    pl.querySelector('.tape-line').textContent = line;
    document.querySelectorAll('#rec-list .rec-item').forEach(el => {
      const on = tp && el.dataset.id === tp.r.id;
      el.querySelector('.rec-play').textContent = on ? '■' : '▶';
      el.classList.toggle('playing', !!on);
    });
    if (tp && force) this._speakLine(this._currentLine());
  }
  _speakLine(line) {
    if (!line || !this.settings.subtitles) return;
    const speaker = this.tape?.r.speaker || '';
    this.subtitle(speaker, line.text, Math.max(2.5, (line.end - line.start) + 1));
  }
  updateTape(dt) {
    if (!this.tape) return;
    this.tape.t += dt;
    const line = this._currentLine();
    if (line && this.tape.spoken !== this.tape.timeline.indexOf(line)) {
      this.tape.spoken = this.tape.timeline.indexOf(line);
      this._speakLine(line);
    }
    if (this.tape.t >= this.tape.dur) { const id = this.tape.id; this.stopTape(); this.game.emitEvent('recording_done:' + id); return; }
    this._paintTape();
  }

  // ------------------------------------------------------------------ settings
  openSettings(tab = 'graphics') {
    this.renderSettings(tab);
    this.showOverlay('settings-modal');
  }
  renderSettings(tab = 'graphics') {
    this._settingsTab = tab;
    $$('.stab').forEach(b => b.classList.toggle('active', b.dataset.stab === tab));
    const c = this.el['settings-content']; c.innerHTML = '';
    const s = this.settings;
    const group = (title) => { const d = document.createElement('div'); d.className = 'set-group'; d.innerHTML = `<div class="set-group-title">${title}</div>`; c.appendChild(d); return d; };
    const row = (parent, label, sub, controlEl) => {
      const r = document.createElement('div'); r.className = 'set-row';
      r.innerHTML = `<div><div class="set-label">${label}</div>${sub ? `<div class="set-sub">${sub}</div>` : ''}</div>`;
      const ctl = document.createElement('div'); ctl.className = 'set-control'; ctl.appendChild(controlEl); r.appendChild(ctl); parent.appendChild(r); return r;
    };
    const slider = (key, min, max, step, fmt, scale = 1) => {
      const wrap = document.createElement('div'); wrap.style.display = 'flex'; wrap.style.alignItems = 'center'; wrap.style.gap = '10px';
      const inp = document.createElement('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = s[key];
      const val = document.createElement('span'); val.className = 'set-val'; val.textContent = fmt(s[key]);
      inp.addEventListener('input', () => { const v = parseFloat(inp.value); val.textContent = fmt(v); this.updateSetting(key, v); });
      wrap.appendChild(inp); wrap.appendChild(val); return wrap;
    };
    const toggle = (key) => {
      const b = document.createElement('button'); b.className = 'toggle' + (s[key] ? ' on' : ''); b.addEventListener('click', () => { const v = !this.settings[key]; this.updateSetting(key, v); b.classList.toggle('on', v); });
      return b;
    };
    const select = (key, options) => {
      const sel = document.createElement('select'); sel.className = 'select';
      for (const [v, lab] of options) { const o = document.createElement('option'); o.value = v; o.textContent = lab; if (String(s[key]) === String(v)) o.selected = true; sel.appendChild(o); }
      sel.addEventListener('change', () => this.updateSetting(key, sel.value));
      return sel;
    };
    if (tab === 'graphics') {
      const g1 = group('DISPLAY');
      row(g1, 'Brightness', 'Tone-mapping exposure for the whole scene.', slider('brightness', 0.6, 1.6, 0.05, v => v.toFixed(2)));
      row(g1, 'Render Scale', 'Lower for performance; higher for sharper edges.', slider('renderScale', 0.5, 1.5, 0.1, v => v.toFixed(1) + '×'));
      row(g1, 'Field of View', 'Vertical camera angle.', slider('fov', 55, 95, 1, v => Math.round(v) + '°'));
      const g2 = group('EFFECTS');
      row(g2, 'Dynamic Shadows', 'Moonlight and flashlight shadow maps.', toggle('shadows'));
      row(g2, 'Film Grain', 'Subtle overlay texture above the 3D render.', toggle('grain'));
    } else if (tab === 'audio') {
      const g = group('MIX');
      row(g, 'Master Volume', '', slider('master', 0, 1, 0.05, v => Math.round(v * 100) + '%'));
      row(g, 'Music', 'Menu, tension and chase score.', slider('music', 0, 1, 0.05, v => Math.round(v * 100) + '%'));
      row(g, 'Sound Effects', 'Doors, footsteps, machinery, stings.', slider('sfx', 0, 1, 0.05, v => Math.round(v * 100) + '%'));
      row(g, 'Ambience', 'Wind, rain and facility room tone.', slider('ambience', 0, 1, 0.05, v => Math.round(v * 100) + '%'));
      row(g, 'Voice & Tapes', 'Recorded voices, intercom and dialogue.', slider('voice', 0, 1, 0.05, v => Math.round(v * 100) + '%'));
    } else if (tab === 'controls') {
      const g = group('MOUSE & CAMERA');
      row(g, 'Mobile Controls', 'Show an on-screen stick and action buttons for touch devices.', toggle('mobileControls'));
      row(g, 'Look Sensitivity', '', slider('sensitivity', 0.3, 2.5, 0.05, v => v.toFixed(2)));
      row(g, 'Invert Vertical Look', '', toggle('invertY'));
      row(g, 'Head Bob', 'Camera sway while walking.', toggle('headBob'));
      const gc = group('KEY BINDINGS');
      const list = document.createElement('div'); list.className = 'controls-list';
      for (const [label, keys] of CONTROLS) {
        const r = document.createElement('div'); r.className = 'control-row';
        r.innerHTML = `<span>${label}</span><span>${keys.map(k => `<span class="key">${k}</span>`).join('')}</span>`;
        list.appendChild(r);
      }
      gc.appendChild(list);
    } else {
      const g = group('DIFFICULTY');
      row(g, 'Presence Behaviour', 'Story is gentler; Nightmare is faster and more perceptive.', select('difficulty', [['story', 'Story'], ['normal', 'Normal'], ['nightmare', 'Nightmare']]));
      const g2 = group('ACCESSIBILITY');
      row(g2, 'Subtitles', 'Cinematic, dialogue and tape captions.', toggle('subtitles'));
    }
  }

  // ------------------------------------------------------------------ slots
  openSlots(mode = 'load') {
    this.slotMode = mode;
    const g = this.game;
    this.el['slots-kicker'].textContent = mode === 'save' ? 'SAVE GAME' : 'LOAD GAME';
    this.el['slots-title'].textContent = mode === 'save' ? 'Choose a Slot' : 'Choose a Save';
    this.el['slots-note'].textContent = mode === 'save' ? 'Click a slot to overwrite it.' : 'Autosaves are created at checkpoints.';
    const list = this.el['slots-list']; list.innerHTML = '';
    const ids = mode === 'load' ? ['auto', 'slot1', 'slot2', 'slot3'] : ['slot1', 'slot2', 'slot3'];
    for (const id of ids) {
      const meta = g.getSlot(id);
      const div = document.createElement('div');
      div.className = 'slot' + ((mode === 'load' && !meta) ? ' disabled' : '');
      const num = id === 'auto' ? 'A' : id.replace('slot', '');
      div.innerHTML = `<div class="slot-num">${num}</div><div><div class="slot-title"></div><div class="slot-meta"></div></div><div class="slot-right"></div>`;
      div.querySelector('.slot-title').textContent = meta ? meta.areaName : (id === 'auto' ? 'Autosave — empty' : 'Empty slot');
      div.querySelector('.slot-meta').textContent = meta ? `${meta.objective} · ${formatPlaytime(meta.playtime)} · ${meta.objectivesDone}/${OBJECTIVES.length} objectives` : (id === 'auto' ? 'No autosave recorded yet.' : 'No data');
      const right = div.querySelector('.slot-right');
      right.innerHTML = meta ? `<b>${id === 'auto' ? 'AUTO' : 'MANUAL'}</b>${formatDate(meta.savedAt)}${(mode === 'load' || meta) ? '<div class="delete-slot">Delete</div>' : ''}` : `<b>${id === 'auto' ? 'AUTO' : 'EMPTY'}</b>—`;
      const del = right.querySelector('.delete-slot');
      del?.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.confirm('Delete this save?', 'This cannot be undone.', () => { g.deleteSlot(id); this.openSlots(mode); });
      });
      div.addEventListener('click', () => {
        if (mode === 'load') { if (!meta) return; this.closeOverlay('slots-modal'); g.loadFromSlot(id); }
        else {
          const doSave = () => { g.saveToSlot(id); this.closeOverlay('slots-modal'); this.openSlots('save'); };
          if (meta) this.confirm('Overwrite this slot?', `${meta.areaName} — ${meta.objective}`, doSave); else doSave();
        }
      });
      list.appendChild(div);
    }
    this.showOverlay('slots-modal');
  }

  // ------------------------------------------------------------------ pause / death / ending / confirm
  showPause(statsHtml) {
    this.el['pause-stats'].innerHTML = statsHtml;
    this.showOverlay('pause-modal');
  }
  showDeath(line) {
    this.el['death-line'].textContent = line || 'The Presence found you before you found the truth.';
    this.el['death-screen'].classList.remove('hidden');
    this.open.delete('death-screen');
    this.el['hud'].classList.add('hidden');
  }
  showEnding(key) {
    const e = ENDINGS[key]; if (!e) return;
    const g = this.game, st = g.state;
    const withRay = !!st.flags.ray_saved;
    this.el['ending-kicker'].textContent = e.kicker;
    this.el['ending-title'].textContent = e.title;
    this.el['ending-text'].textContent = e.text;
    this.el['ending-epilogue'].textContent = e.epilogue + '\n\n' + (withRay ? e.withRay : e.withoutRay);
    const done = OBJECTIVES.filter(o => st.objectives[o.id]).length;
    const mins = Math.round(st.playtime / 60);
    this.el['ending-stats'].innerHTML = `Play time ${formatPlaytime(st.playtime)} · ${done} / ${OBJECTIVES.length} objectives · ${Object.keys(st.puzzles).length} / 44 locks<br>Documents ${Object.keys(st.docs).length} / ${Object.keys(DOCUMENTS).length} · Recordings ${Object.keys(st.recs).length} / ${Object.keys(RECORDINGS).length} · ${st.flags.ray_saved ? 'Ray Okonkwo saved' : 'Ray Okonkwo left behind'} · Deaths ${st.stats.deaths}`;
    this.el['ending-screen'].classList.remove('hidden');
    this.el['hud'].classList.add('hidden');
  }
  confirm(title, text, cb, opts = {}) {
    this.el['confirm-title'].textContent = title; this.el['confirm-text'].textContent = text;
    this.el['confirm-yes'].textContent = opts.yes || 'Confirm';
    this.el['confirm-no'].textContent = opts.no || 'Cancel';
    this._confirmCb = cb; this.showOverlay('confirm-modal');
  }
  openInfo(html) {
    this.el['modal-content'].innerHTML = html;
    this.showOverlay('modal-root');
  }
  openCredits() {
    const g = this.game;
    const done = g?.state ? OBJECTIVES.filter(o => g.state.objectives[o.id]).length : 0;
    this.openInfo(`<div class="panel-kicker">CREDITS</div>
      <h2 style="font-family:var(--serif);font-weight:400;font-size:40px;margin:8px 0 2px">THE HOLLOW BELOW</h2>
      <div style="font-family:var(--serif);font-style:italic;color:#8f8b7f;font-size:15px;margin-bottom:20px">An original psychological horror story.</div>
      <div style="font-size:10px;line-height:1.95;color:#97948a">
      <b style="color:var(--amber);font-weight:400;letter-spacing:.18em;font-size:8px">STORY & DESIGN</b><br>Daniel Mercer · Emily Mercer · Ray Okonkwo · Mara Kessler · Elias Voss<br><br>
      <b style="color:var(--amber);font-weight:400;letter-spacing:.18em;font-size:8px">ENGINE & TECHNOLOGY</b><br>Three.js r169 · WebGL 2 · Electron desktop shell<br>Procedural canvas PBR textures, procedural audio synthesis (Python/NumPy), CSS cinematic UI<br>Typography: Cormorant Garamond, Inter (SIL Open Font License)<br><br>
      <b style="color:var(--amber);font-weight:400;letter-spacing:.18em;font-size:8px">A NOTE ON THE ADAPTATION</b><br>
      This release is a complete playable adaptation built with web technologies rather than Unreal Engine 5. The valley, its people and the thing beneath it are original. All models, textures, audio and music are generated procedurally. ${done ? `Progress this session: ${done} objectives resolved.` : ''}
      </div>
      <div style="margin-top:22px;font-family:var(--serif);font-style:italic;font-size:14px;color:#a69f8f">“If you do come looking, look for the room with the blue door.”</div>`);
  }

  // ------------------------------------------------------------------ per-frame
  update(dt) {
    this.updateTape(dt);
  }
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
