import { symbolIcon, SYMBOLS } from './icons.js';
import { SYMBOL_NAMES } from './content.js';

const $ = (s, root = document) => root.querySelector(s);

export class PuzzleUI {
  constructor() {
    this.root = $('#puzzle-modal');
    this.titleEl = $('#puzzle-title');
    this.kickerEl = $('#puzzle-kicker');
    this.descEl = $('#puzzle-desc');
    this.stage = $('#puzzle-stage');
    this.clueEl = $('#puzzle-clue');
    this.feedback = $('#puzzle-feedback');
    this.active = null;
    this.solved = false;
    this.onSolved = null;
    this.onClose = null;
    this.sfx = { click() {}, success() {}, error() {} };
    this.state = null;
    this.wrong = 0;
    this.locked = false;
  }

  setSfx(sfx) { this.sfx = { ...this.sfx, ...sfx }; }

  open(puzzle, { onSolved, onClose } = {}) {
    this.active = puzzle; this.solved = false; this.wrong = 0; this.locked = false;
    this.onSolved = onSolved; this.onClose = onClose;
    this.titleEl.textContent = puzzle.title;
    this.kickerEl.textContent = puzzle.kicker || 'LOCK';
    this.descEl.textContent = puzzle.desc;
    this.clueEl.textContent = puzzle.clue;
    this.feedback.textContent = 'Input required.';
    this.feedback.className = '';
    this.root.classList.remove('hidden');
    this._render();
  }

  close(fromSolve = false) {
    if (!this.active) return;
    this.root.classList.add('hidden');
    const cb = this.onClose;
    this.active = null; this.onSolved = null; this.onClose = null;
    if (!fromSolve) cb?.();
  }

  _render() {
    const p = this.active;
    this.stage.innerHTML = '';
    this.state = null;
    const type = p.type;
    if (type === 'keypad') this._keypad(p);
    else if (type === 'sequence') this._sequence(p);
    else if (type === 'circuit') this._toggles(p, 'switch-row', 'switch', 'switch-unit', false);
    else if (type === 'fusegrid') this._toggles(p, 'fusegrid', '', 'fuse-unit', true);
    else if (type === 'symbols') this._symbols(p);
    else if (type === 'dials') this._numberDials(p, false);
    else if (type === 'pressure') this._numberDials(p, true);
    else if (type === 'frequency') this._frequency(p);
    else if (type === 'wires') this._wires(p);
    else if (type === 'alignment') this._alignment(p);
    else this.stage.innerHTML = '<div class="tiny">Unsupported lock type.</div>';
  }

  _ok() { this.feedback.textContent = 'Accepted. Mechanism released.'; this.feedback.className = 'ok'; }
  _bad(msg = 'Rejected. Try again.') {
    this.wrong++;
    this.feedback.textContent = msg;
    this.feedback.className = 'bad';
    this.sfx.error?.();
    if (this.wrong >= 2) this._showExtraHint();
    this.root.querySelector('.puzzle-panel')?.animate?.([
      { transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }
    ], { duration: 220 });
  }
  _showExtraHint() {
    const p = this.active; if (!p) return;
    const base = p.clue;
    let extra = '';
    const s = p.solution;
    if (p.type === 'keypad') extra = ` First digit: ${String(s)[0]}.`;
    else if (p.type === 'sequence') extra = ` The first entry is ${s[0]}.`;
    else if (p.type === 'symbols') extra = ` The first sigil is ${SYMBOL_NAMES[s[0]]}.`;
    else if (p.type === 'dials' || p.type === 'pressure') extra = ` The first dial reads ${s[0]}.`;
    else if (p.type === 'circuit' || p.type === 'fusegrid') extra = ` Relay 1 must be ${s[0] ? 'ON' : 'OFF'}.`;
    else if (p.type === 'frequency') extra = ` The signal is near ${s}.`;
    else if (p.type === 'wires') { const k = Object.keys(s)[0]; extra = ` The ${k.toUpperCase()} lead meets the ${s[k].toUpperCase()} terminal.`; }
    else if (p.type === 'alignment') extra = ` Ring 1 points to ${s[0]}°.`;
    this.clueEl.textContent = base + '\n' + extra;
  }

  _solve() {
    if (this.solved) return;
    this.solved = true; this.locked = true;
    this._ok(); this.sfx.success?.();
    const p = this.active; const cb = this.onSolved;
    setTimeout(() => {
      if (this.active !== p) return;
      this.root.classList.add('hidden');
      this.active = null; this.onClose = null; this.onSolved = null;
      cb?.(p);
    }, 850);
  }

  _submitCheck(isCorrect, msg) {
    if (this.solved) return;
    if (isCorrect) this._solve(); else this._bad(msg);
  }

  _submitBtn(label = 'Engage') {
    const wrap = document.createElement('div'); wrap.className = 'puzzle-submit';
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = label;
    wrap.appendChild(b); this.stage.appendChild(wrap);
    return b;
  }

  // ------------------------------------------------------------------ widgets
  _keypad(p) {
    const sol = String(p.solution);
    let input = '';
    const wrap = document.createElement('div'); wrap.className = 'keypad';
    const disp = document.createElement('div'); disp.className = 'keypad-display'; disp.textContent = '—'.repeat(sol.length);
    wrap.appendChild(disp);
    const update = () => { disp.textContent = (input.padEnd(sol.length, '·')).split('').join(''); };
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '↵'];
    for (const k of keys) {
      const b = document.createElement('button');
      b.textContent = k;
      if (k === 'C' || k === '↵') b.classList.add('wide');
      if (k === '↵') b.classList.add('enter');
      b.addEventListener('click', () => {
        if (this.solved) return;
        this.sfx.click?.();
        if (k === 'C') { input = ''; update(); return; }
        if (k === '↵') { this._submitCheck(input === sol, 'Incorrect code.'); if (input !== sol) { setTimeout(() => { input = ''; update(); }, 450); } return; }
        if (input.length < sol.length) { input += k; update(); if (input.length === sol.length) { /* wait for enter */ } }
      });
      wrap.appendChild(b);
    }
    this.stage.appendChild(wrap);
  }

  _sequence(p) {
    const sol = p.solution;
    let seq = [];
    const wrap = document.createElement('div'); wrap.className = 'seq-grid';
    const buttons = [];
    for (const c of p.choices) {
      const b = document.createElement('button'); b.className = 'seq-btn';
      b.innerHTML = `${c}<span>${/^[0-9]+$/.test(c) ? 'TONE' : 'KEY'}</span>`;
      b.addEventListener('click', () => {
        if (this.solved || this.locked) return;
        this.sfx.click?.();
        seq.push(c);
        b.classList.add('lit');
        setTimeout(() => b.classList.remove('lit'), 180);
        const i = seq.length - 1;
        if (seq[i] !== sol[i]) {
          this.locked = true;
          this._bad('The mechanism rejects the sequence.');
          setTimeout(() => { seq = []; this.locked = false; buttons.forEach(x => x.classList.remove('done')); this.feedback.textContent = 'Sequence cleared.'; this.feedback.className = ''; }, 650);
          return;
        }
        b.classList.add('done');
        this.feedback.className = ''; this.feedback.textContent = `Sequence ${seq.length} / ${sol.length} accepted…`;
        if (seq.length === sol.length) this._solve();
      });
      buttons.push(b); wrap.appendChild(b);
    }
    this.stage.appendChild(wrap);
  }

  _toggles(p, cls, btnCls, unitCls, grid) {
    const sol = p.solution; const state = sol.map(() => 0);
    const wrap = document.createElement('div'); wrap.className = cls;
    const btns = [];
    for (let i = 0; i < sol.length; i++) {
      if (grid) {
        const b = document.createElement('button'); b.dataset.i = i;
        b.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); state[i] ^= 1; b.classList.toggle('on', !!state[i]); });
        btns.push(b); wrap.appendChild(b);
      } else {
        const unit = document.createElement('div'); unit.className = unitCls;
        const lab = document.createElement('div'); lab.className = 'sw-label'; lab.textContent = p.labels?.[i] ?? (i + 1);
        const b = document.createElement('button'); b.className = 'switch';
        b.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); state[i] ^= 1; b.classList.toggle('on', !!state[i]); });
        unit.appendChild(lab); unit.appendChild(b); wrap.appendChild(unit); btns.push(b);
      }
    }
    this.stage.appendChild(wrap);
    const sub = this._submitBtn(grid ? 'Restore Power' : 'Engage Relays');
    sub.addEventListener('click', () => {
      const ok = state.every((v, i) => v === sol[i]);
      this._submitCheck(ok, 'Relay configuration rejected.');
    });
  }

  _symbols(p) {
    const sol = p.solution; let chosen = [];
    const wrap = document.createElement('div');
    const grid = document.createElement('div'); grid.className = 'symbol-grid';
    const btns = new Map();
    const refresh = () => {
      for (const [name, b] of btns) {
        const idx = chosen.indexOf(name);
        b.classList.toggle('selected', idx >= 0);
        b.dataset.order = idx >= 0 ? String(idx + 1) : '';
      }
      confirm.disabled = chosen.length !== sol.length;
    };
    for (const name of p.choices) {
      const b = document.createElement('button'); b.className = 'symbol-btn'; b.title = SYMBOL_NAMES[name] || name;
      b.innerHTML = symbolIcon(name) + `<span style="position:absolute;bottom:3px;right:5px;font-size:8px;color:#c3a468">${SYMBOL_NAMES[name] || name}</span>`;
      b.style.position = 'relative';
      b.addEventListener('click', () => {
        if (this.solved) return; this.sfx.click?.();
        const idx = chosen.indexOf(name);
        if (idx >= 0) chosen.splice(idx, 1);
        else if (chosen.length < sol.length) chosen.push(name);
        refresh();
      });
      btns.set(name, b); grid.appendChild(b);
    }
    wrap.appendChild(grid);
    const subWrap = document.createElement('div'); subWrap.className = 'puzzle-submit';
    const confirm = document.createElement('button'); confirm.className = 'btn'; confirm.textContent = 'Confirm Seal'; confirm.disabled = true;
    confirm.addEventListener('click', () => this._submitCheck(chosen.length === sol.length && chosen.every((v, i) => v === sol[i]), 'The seal does not accept that order.'));
    subWrap.appendChild(confirm); wrap.appendChild(subWrap);
    this.stage.appendChild(wrap);
    refresh();
  }

  _numberDials(p, pressure) {
    const sol = p.solution; const max = p.max ?? 9; const step = p.step ?? 1;
    const state = sol.map(() => pressure ? 20 : 0);
    const wrap = document.createElement('div'); wrap.className = 'dials';
    const windows = [];
    for (let i = 0; i < sol.length; i++) {
      const unit = document.createElement('div'); unit.className = 'dial';
      const lab = document.createElement('div'); lab.className = 'dial-label'; lab.textContent = p.labels?.[i] ?? `DIAL ${i + 1}`;
      const win = document.createElement('div'); win.className = 'dial-window';
      const btns = document.createElement('div'); btns.className = 'dial-btns';
      const down = document.createElement('button'); down.textContent = '−';
      const up = document.createElement('button'); up.textContent = '+';
      const refresh = () => { win.textContent = pressure ? state[i] : state[i]; };
      down.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); state[i] = pressure ? Math.max(0, state[i] - step) : (state[i] === 0 ? max : state[i] - 1); refresh(); });
      up.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); state[i] = pressure ? Math.min(max, state[i] + step) : (state[i] === max ? 0 : state[i] + 1); refresh(); });
      btns.appendChild(down); btns.appendChild(up);
      unit.appendChild(lab); unit.appendChild(win); unit.appendChild(btns);
      wrap.appendChild(unit); windows.push(win); refresh();
    }
    this.stage.appendChild(wrap);
    const sub = this._submitBtn(pressure ? 'Hold Starter' : 'Turn Key');
    sub.addEventListener('click', () => this._submitCheck(state.every((v, i) => v === sol[i]), pressure ? 'Accumulators unbalanced. The plant refuses load.' : 'The wheels do not settle there.'));
  }

  _frequency(p) {
    const wrap = document.createElement('div'); wrap.className = 'freq-wrap';
    let val = p.min;
    const disp = document.createElement('div'); disp.className = 'freq-display';
    const slider = document.createElement('input'); slider.type = 'range'; slider.min = p.min; slider.max = p.max; slider.step = p.step; slider.value = p.min;
    const ticks = document.createElement('div'); ticks.className = 'freq-ticks';
    for (let i = 0; i <= 4; i++) { const s = document.createElement('span'); s.textContent = (p.min + (p.max - p.min) * i / 4).toFixed(1); ticks.appendChild(s); }
    const update = () => { val = parseFloat(slider.value); disp.innerHTML = `${val.toFixed(1)}<small>${p.unit || ''}</small>`; };
    slider.addEventListener('input', () => { update(); this.sfx.click?.(); });
    update();
    wrap.appendChild(disp); wrap.appendChild(slider); wrap.appendChild(ticks);
    const hold = document.createElement('div'); hold.className = 'puzzle-submit';
    const lock = document.createElement('button'); lock.className = 'btn'; lock.textContent = 'Lock Signal';
    lock.addEventListener('click', () => {
      const ok = Math.abs(val - p.solution) < (p.step / 2 + 0.001);
      this._submitCheck(ok, 'Static. That is not the carrier.');
    });
    hold.appendChild(lock); wrap.appendChild(hold);
    this.stage.appendChild(wrap);
  }

  _wires(p) {
    const left = p.left, right = p.right, sol = p.solution;
    const link = {}; let selected = null;
    const wrap = document.createElement('div'); wrap.className = 'wire-board';
    const colL = document.createElement('div'); colL.className = 'wire-col';
    const colR = document.createElement('div'); colR.className = 'wire-col';
    const lEls = new Map(), rEls = new Map();
    const refresh = () => {
      for (const [c, el] of lEls) { el.classList.toggle('selected', selected === c); el.classList.toggle('linked', !!link[c]); el.textContent = link[c] ? '●' : c[0].toUpperCase(); }
      for (const [c, el] of rEls) { const used = Object.values(link).includes(c); el.classList.toggle('linked', used); el.textContent = used ? '●' : c[0].toUpperCase(); }
    };
    for (const c of left) {
      const el = document.createElement('div'); el.className = `wire-port ${c}`; el.title = `${c} lead`;
      el.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); selected = (selected === c) ? null : c; refresh(); });
      lEls.set(c, el); colL.appendChild(el);
    }
    for (const c of right) {
      const el = document.createElement('div'); el.className = `wire-port ${c}`; el.title = `${c} terminal`;
      el.addEventListener('click', () => {
        if (this.solved || !selected) return; this.sfx.click?.();
        // remove any other left lead using this terminal
        for (const k of Object.keys(link)) if (link[k] === c) delete link[k];
        link[selected] = c; selected = null; refresh();
      });
      rEls.set(c, el); colR.appendChild(el);
    }
    wrap.appendChild(colL); wrap.appendChild(colR);
    this.stage.appendChild(wrap);
    const sub = this._submitBtn('Test Circuit');
    sub.addEventListener('click', () => {
      const ok = left.every(c => link[c] === sol[c]);
      this._submitCheck(ok, 'The circuit remains open.');
    });
    refresh();
  }

  _alignment(p) {
    const sol = p.solution; const step = p.step ?? 90;
    const state = sol.map(() => 0);
    const wrap = document.createElement('div');
    const rings = document.createElement('div'); rings.className = 'rings';
    const ringEls = [];
    for (let i = 0; i < sol.length; i++) {
      const r = document.createElement('div'); r.className = `ring r${i + 1}`;
      const mark = document.createElement('div'); mark.className = 'ring-mark';
      r.appendChild(mark); rings.appendChild(r); ringEls.push(r);
    }
    const ctl = document.createElement('div'); ctl.className = 'ring-controls';
    for (let i = 0; i < sol.length; i++) {
      const c = document.createElement('div'); c.className = 'ring-ctl';
      const lab = document.createElement('div'); lab.textContent = p.labels?.[i] || `RING ${i + 1}`;
      const b = document.createElement('button'); b.textContent = 'ROTATE +';
      b.addEventListener('click', () => { if (this.solved) return; this.sfx.click?.(); state[i] = (state[i] + step) % 360; ringEls[i].style.transform = `rotate(${state[i]}deg)`; });
      c.appendChild(lab); c.appendChild(b); ctl.appendChild(c);
    }
    rings.appendChild(ctl);
    wrap.appendChild(rings);
    this.stage.appendChild(wrap);
    const sub = this._submitBtn('Lock Alignment');
    sub.addEventListener('click', () => this._submitCheck(state.every((v, i) => v === sol[i]), 'The image refuses to resolve.'));
  }
}
