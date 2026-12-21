import * as THREE from 'three';
import { clamp, rand } from './util.js';

const AUDIO_NAMES = [
  'amb_forest','amb_rain','amb_town','amb_facility','amb_lower',
  'music_menu','music_tension','music_chase','music_ending',
  'heartbeat','stinger','whisper','door_open','door_close','door_locked',
  'pickup','click','success','error','ui_hover','flashlight','locker',
  'radio_static','generator','alarm','elevator','drip','breath','damage',
  'save','tape','thunder','presence','gust',
  'step_gravel_1','step_gravel_2','step_wood_1','step_wood_2',
  'step_concrete_1','step_concrete_2','step_metal_1','step_metal_2'
];

export class AudioSystem {
  constructor(base = 'assets/audio/') {
    this.base = base;
    this.ctx = null;
    this.buffers = new Map();
    this.ready = false;
    this.volumes = { master: 0.85, sfx: 0.9, music: 0.55, ambience: 0.8, voice: 0.9 };
    this.ambience = null;
    this.music = null;
    this.ambienceName = null;
    this.musicName = null;
    this._ambGain = null;
    this._musicGain = null;
    this.listenerPos = { x: 0, y: 1.7, z: 0 };
    this.listenerYaw = 0;
    this.enabled = false;
    this._loading = new Map();
    this._speechVoice = null;
    this.resumeBlocked = false;
    this.resumeError = null;
  }

  async init(onProgress) {
    if (this.ready) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new Ctx({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.master);
      this.uiBus = this.ctx.createGain();
      this.uiBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.ambienceBus = this.ctx.createGain();
      this.ambienceBus.connect(this.master);
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.connect(this.master);
      this.applyVolumes();
      this.enabled = true;
      this.ready = true;
      this._setupSpeech();
      for (const name of ['amb_rain', 'music_menu', 'click']) this._loadBuffer(name);
      return true;
    } catch (e) {
      console.warn('Audio init failed', e);
      return false;
    }
  }

  async _loadBuffer(name) {
    if (!this.ctx || !AUDIO_NAMES.includes(name)) return null;
    if (this.buffers.has(name)) return this.buffers.get(name);
    if (this._loading.has(name)) return this._loading.get(name);
    const task = (async () => {
      let lastError = null;
      for (const ext of ['ogg', 'mp3']) {
        try {
          const res = await fetch(this.base + name + '.' + ext);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const bytes = await res.arrayBuffer();
          const buffer = await this.ctx.decodeAudioData(bytes);
          this.buffers.set(name, buffer);
          return buffer;
        } catch (e) { lastError = e; }
      }
      console.warn('audio unavailable', name, lastError?.message || 'decode failed');
      return null;
    })();
    this._loading.set(name, task);
    try { return await task; }
    finally { this._loading.delete(name); }
  }

  _setupSpeech() {
    if (!('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = speechSynthesis.getVoices();
      if (!voices.length) return;
      const prefer = voices.find(v => /en-(GB|US)/i.test(v.lang) && /male|daniel|george|david/i.test(v.name));
      this._speechVoice = prefer || voices.find(v => /en-(GB|US)/i.test(v.lang)) || voices[0];
    };
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }

  async resume() {
    if (!this.ctx) {
      this.resumeBlocked = true;
      this.resumeError = new Error('AudioContext is unavailable');
      console.warn('Audio resume unavailable', this.resumeError);
      return false;
    }
    try {
      if (this.ctx.state !== 'running') await this.ctx.resume();
      if (this.ctx.state === 'running') {
        this.resumeBlocked = false;
        this.resumeError = null;
        return true;
      }
      this.resumeBlocked = true;
      this.resumeError = new Error(`AudioContext remained ${this.ctx.state} after resume`);
      console.warn('Audio resume blocked', this.resumeError);
      return false;
    } catch (error) {
      this.resumeBlocked = true;
      this.resumeError = error instanceof Error ? error : new Error(String(error));
      console.warn('Audio resume failed', this.resumeError);
      return false;
    }
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.volumes.master;
    this.sfxBus.gain.value = this.volumes.sfx;
    this.uiBus.gain.value = this.volumes.sfx;
    this.musicBus.gain.value = this.volumes.music;
    this.ambienceBus.gain.value = this.volumes.ambience;
    this.voiceBus.gain.value = this.volumes.voice;
  }

  setVolumes(v) {
    Object.assign(this.volumes, v);
    this.applyVolumes();
  }

  updateListener(camera) {
    if (!this.ctx) return;
    const l = this.ctx.listener;
    const p = camera.position;
    this.listenerPos = { x: p.x, y: p.y, z: p.z };
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    const up = camera.up;
    if (l.positionX) {
      const t = this.ctx.currentTime;
      l.positionX.setTargetAtTime(p.x, t, 0.02);
      l.positionY.setTargetAtTime(p.y, t, 0.02);
      l.positionZ.setTargetAtTime(p.z, t, 0.02);
      l.forwardX.setTargetAtTime(dir.x, t, 0.02);
      l.forwardY.setTargetAtTime(dir.y, t, 0.02);
      l.forwardZ.setTargetAtTime(dir.z, t, 0.02);
      l.upX.setTargetAtTime(up.x, t, 0.02);
      l.upY.setTargetAtTime(up.y, t, 0.02);
      l.upZ.setTargetAtTime(up.z, t, 0.02);
    } else {
      l.setPosition(p.x, p.y, p.z);
      l.setOrientation(dir.x, dir.y, dir.z, up.x, up.y, up.z);
    }
  }

  _buffer(name) { return this.buffers.get(name) || null; }

  play2D(name, opts = {}) {
    if (!this.ctx || !this.ready) return null;
    const buf = this._buffer(name);
    if (!buf) {
      this._loadBuffer(name).then(loaded => { if (loaded && this.ready) this._play2DNow(name, opts, loaded); });
      return null;
    }
    return this._play2DNow(name, opts, buf);
  }

  _play2DNow(name, opts, buf) {
    if (!this.ctx || !this.ready || !buf) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = !!opts.loop;
    src.playbackRate.value = opts.rate ?? 1;
    const gain = this.ctx.createGain();
    gain.gain.value = opts.volume ?? 1;
    if (opts.fadeIn) {
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(opts.volume ?? 1, this.ctx.currentTime + opts.fadeIn);
    }
    src.connect(gain);
    let dest = this.sfxBus;
    if (opts.bus === 'music') dest = this.musicBus;
    else if (opts.bus === 'ui') dest = this.uiBus;
    else if (opts.bus === 'ambience') dest = this.ambienceBus;
    else if (opts.bus === 'voice') dest = this.voiceBus;
    gain.connect(dest);
    try { src.start(this.ctx.currentTime + (opts.delay || 0)); } catch { return null; }
    const handle = {
      src, gain,
      stop: (fade = 0.05) => {
        try {
          const t = this.ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(gain.gain.value, t);
          gain.gain.linearRampToValueAtTime(0.0001, t + fade);
          src.stop(t + fade + 0.02);
        } catch {}
      },
      setVolume: (v) => { try { gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); } catch {} },
      setRate: (v) => { try { src.playbackRate.setTargetAtTime(v, this.ctx.currentTime, 0.05); } catch {} }
    };
    src.onended = () => { try { gain.disconnect(); } catch {} };
    return handle;
  }

  play3D(name, position, opts = {}) {
    if (!this.ctx || !this.ready) return null;
    const buf = this._buffer(name);
    if (!buf) {
      const pos = { x: position.x, y: position.y, z: position.z };
      this._loadBuffer(name).then(loaded => { if (loaded && this.ready) this._play3DNow(name, pos, opts, loaded); });
      return null;
    }
    return this._play3DNow(name, position, opts, buf);
  }

  _play3DNow(name, position, opts, buf) {
    if (!this.ctx || !this.ready || !buf) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = !!opts.loop; src.playbackRate.value = opts.rate ?? 1;
    const gain = this.ctx.createGain(); gain.gain.value = opts.volume ?? 1;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = opts.refDistance ?? 2.5;
    panner.maxDistance = opts.maxDistance ?? 45;
    panner.rolloffFactor = opts.rolloff ?? 1.4;
    panner.positionX.value = position.x; panner.positionY.value = position.y; panner.positionZ.value = position.z;
    src.connect(gain); gain.connect(panner); panner.connect(this.sfxBus);
    try { src.start(); } catch { return null; }
    const handle = {
      src, gain, panner,
      stop: (fade = 0.08) => {
        try {
          const t = this.ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(gain.gain.value, t);
          gain.gain.linearRampToValueAtTime(0.0001, t + fade);
          src.stop(t + fade + 0.02);
        } catch {}
      },
      setPosition: (p) => {
        try {
          const t = this.ctx.currentTime;
          panner.positionX.setTargetAtTime(p.x, t, 0.03);
          panner.positionY.setTargetAtTime(p.y, t, 0.03);
          panner.positionZ.setTargetAtTime(p.z, t, 0.03);
        } catch { panner.positionX.value = p.x; panner.positionY.value = p.y; panner.positionZ.value = p.z; }
      },
      setVolume: (v) => { try { gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.08); } catch {} }
    };
    src.onended = () => { try { panner.disconnect(); gain.disconnect(); } catch {} };
    return handle;
  }

  setAmbience(name, fade = 2.5) {
    if (!this.ready) return;
    if (this.ambienceName === name && (this.ambience || !name)) return;
    this.ambienceName = name;
    if (this.ambience) { this.ambience.stop(fade); this.ambience = null; }
    if (!name) return;
    const start = (buf) => {
      if (buf && this.ambienceName === name && !this.ambience) this.ambience = this._play2DNow(name, { loop: true, volume: 0.75, bus: 'ambience', fadeIn: fade }, buf);
    };
    start(this._buffer(name));
    if (!this.ambience) this._loadBuffer(name).then(start);
  }

  setMusic(name, fade = 3) {
    if (!this.ready) return;
    if (this.musicName === name && (this.music || !name)) return;
    this.musicName = name;
    if (this.music) { this.music.stop(fade); this.music = null; }
    if (!name) return;
    const start = (buf) => {
      if (buf && this.musicName === name && !this.music) this.music = this._play2DNow(name, { loop: true, volume: 0.65, bus: 'music', fadeIn: fade }, buf);
    };
    start(this._buffer(name));
    if (!this.music) this._loadBuffer(name).then(start);
  }

  sfx(name, opts = {}) { return this.play2D(name, { ...opts, bus: opts.bus || 'sfx' }); }
  ui(name, opts = {}) { return this.play2D(name, { volume: opts.volume ?? 0.55, ...opts, bus: 'ui' }); }

  footstep(surface = 'concrete') {
    const s = ['gravel','wood','concrete','metal'].includes(surface) ? surface : 'concrete';
    const n = Math.random() < 0.5 ? 1 : 2;
    return this.play2D(`step_${s}_${n}`, { volume: 0.4 + Math.random() * 0.12, rate: 0.92 + Math.random() * 0.16, bus: 'sfx' });
  }

  speak(text, opts = {}) {
    if (!('speechSynthesis' in window)) return;
    if (opts.cancel !== false) speechSynthesis.cancel();
    if (this.volumes.voice <= 0.01) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this._speechVoice || null;
    u.volume = clamp(this.volumes.voice, 0, 1);
    u.rate = opts.rate ?? 0.88;
    u.pitch = opts.pitch ?? 0.78;
    u.lang = 'en-GB';
    try { speechSynthesis.speak(u); } catch {}
    return u;
  }
  stopSpeech() { try { speechSynthesis.cancel(); } catch {} }
}
