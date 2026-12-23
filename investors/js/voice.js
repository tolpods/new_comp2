/* Tolpods investor voiceover: one shared player + on/off toggle for the portal pages and the presentation.
   Tracks live in /assets/voice/ (details, nda, portal, slide-01 … slide-20). The choice (on/off) is remembered in this browser. */
const KEY = 'tp_voice', CKEY = 'tp_captions';
const BASE = new URL('../../assets/voice/', import.meta.url).href;
const get = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

const getC = () => { try { return localStorage.getItem(CKEY) !== 'off'; } catch { return true; } };
let caps = getC(), segs = [], bar = null, hideT = 0;
let on = get(), want = null, audio = null, blocked = false, ended = true, endedAt = 0, retryArmed = false;
const ICON_ON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const ICON_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

/* Captions: each track has a WebVTT file with the same name (assets/voice/<id>.vtt). We show the cue that is active at the audio's
   current time, so the text follows the voice exactly. */
const cueCache = {};
function parseVtt(txt) {
  const T = s => { const p = s.trim().replace(',', '.').split(':').map(parseFloat); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
  return txt.replace(/\r/g, '').split(/\n\n+/).map(blk => {
    const L = blk.split('\n'), i = L.findIndex(l => l.includes('-->')); if (i < 0) return null;
    const [s, e] = L[i].split('-->'); return { t0: T(s), t1: T(e.trim().split(/\s/)[0]), text: L.slice(i + 1).join(' ').replace(/<[^>]+>/g, '').trim() };
  }).filter(c => c && c.text);
}
function loadCues(id) {
  if (cueCache[id]) { segs = cueCache[id]; return; }
  segs = [];
  fetch(BASE + id + '.vtt').then(r => r.ok ? r.text() : '').then(t => { cueCache[id] = parseVtt(t); if (want === id) { segs = cueCache[id]; paintCap(); } }).catch(() => { });
}
function ensureBar() { if (bar) return bar; bar = document.createElement('div'); bar.className = 'cap-bar'; bar.setAttribute('aria-live', 'off'); document.body.append(bar); return bar; }
function paintCap() {
  const b = ensureBar(), a = audio, show = caps && on && a && !a.paused && !a.ended && segs.length;
  document.body.classList.toggle('caps-on', !!caps);
  if (!show) { b.classList.remove('has'); return; }
  const t = a.currentTime, s = segs.find(x => t >= x.t0 && t < x.t1);
  if (!s) { b.classList.remove('has'); return; }
  if (b.textContent !== s.text) b.textContent = s.text; b.classList.add('has');
}

function el() {
  if (audio) return audio;
  audio = new Audio(); audio.preload = 'auto';
  audio.addEventListener('ended', () => { ended = true; endedAt = Date.now(); sync(); paintCap(); });
  audio.addEventListener('timeupdate', paintCap);
  audio.addEventListener('play', () => { ended = false; blocked = false; sync(); });
  audio.addEventListener('pause', () => { sync(); paintCap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); });
  return audio;
}
function sync() { paintCap(); document.dispatchEvent(new CustomEvent('tp-voice', { detail: { on, playing: playing(), blocked } })); }
const playing = () => !!audio && !audio.paused && !audio.ended;

function start() {
  if (!on || !want) return;
  const a = el(), url = BASE + want + '.mp3';
  if (!a.src.endsWith('/' + want + '.mp3')) a.src = url;
  loadCues(want);
  a.currentTime = 0; ended = false;
  const p = a.play();
  if (p && p.catch) p.catch(() => {                       // the browser wants a click first: try again on the next tap or key press
    blocked = true; sync();
    if (retryArmed) return; retryArmed = true;
    const go = () => { retryArmed = false; removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); if (on && want && blocked) { const q = el().play(); q && q.catch && q.catch(() => { }); } };
    addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
  });
}

export const voice = {
  enabled: () => on,
  playing,
  /** Seconds into the current track while it is playing, else null. */
  time: () => (playing() ? audio.currentTime : null),
  finished: () => ended,
  endedAt: () => endedAt,
  /** Play the track with this id ("details", "nda", "portal", "slide-07"), or null to stop. Starting the same track again restarts it. */
  play(id) { want = id || null; if (!want) { audio && audio.pause(); ended = true; sync(); return; } if (on) start(); else sync(); },
  stop() { want = null; audio && audio.pause(); ended = true; sync(); },
  setOn(v) { on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { } if (!on) audio && audio.pause(); else start(); sync(); },
  toggle() { voice.setOn(!on); },
  captionsOn: () => caps,
  setCaptions(v) { caps = !!v; try { localStorage.setItem(CKEY, caps ? 'on' : 'off'); } catch { } sync(); document.dispatchEvent(new CustomEvent('tp-captions', { detail: { on: caps } })); },
  /** A round speaker button for a toolbar (class "ib") that stays in step with the toggle. */
  button(cls = 'ib') {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls + ' vo-btn';
    const paint = () => { b.innerHTML = on ? ICON_ON : ICON_OFF; b.setAttribute('aria-pressed', String(on)); b.title = `Voiceover: ${on ? 'on' : 'off'}`; b.setAttribute('aria-label', b.title); b.classList.toggle('on', on); b.classList.toggle('wait', on && blocked); };
    paint(); b.addEventListener('click', () => voice.toggle()); document.addEventListener('tp-voice', paint); return b;
  },
  /** The "CC" captions button for a toolbar. */
  ccButton(cls = 'ib') {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls + ' vo-btn cc'; b.textContent = 'CC';
    const paint = () => { b.setAttribute('aria-pressed', String(caps)); b.title = `Voiceover captions: ${caps ? 'on' : 'off'}`; b.setAttribute('aria-label', b.title); b.classList.toggle('on', caps); };
    paint(); b.addEventListener('click', () => voice.setCaptions(!caps)); document.addEventListener('tp-captions', paint); return b;
  },
  /** The labelled "Voiceover captions" switch. */
  captionSwitch(id = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cap-tg vo-sw'; if (id) b.id = id;
    const paint = () => { b.setAttribute('aria-pressed', String(caps)); b.innerHTML = `<i></i><span>Voiceover captions: <b>${caps ? 'On' : 'Off'}</b></span>`; b.title = 'Show or hide captions for the voiceover'; };
    paint(); b.addEventListener('click', () => voice.setCaptions(!caps)); document.addEventListener('tp-captions', paint); return b;
  },
  /** A labelled switch ("Voiceover: On"). */
  switch(id = '') {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cap-tg vo-sw'; if (id) b.id = id;
    const paint = () => { b.setAttribute('aria-pressed', String(on)); b.innerHTML = `<i></i><span>Voiceover: <b>${on ? 'On' : 'Off'}</b></span>`; b.title = 'Turn the voiceover on or off'; };
    paint(); b.addEventListener('click', () => voice.toggle()); document.addEventListener('tp-voice', paint); return b;
  },
  /** Floating on/off button for the pages outside the presentation. */
  float(show) {
    let f = document.getElementById('vo-float');
    if (!show) { if (f) f.hidden = true; return; }
    if (!f) { f = document.createElement('div'); f.id = 'vo-float'; f.append(voice.switch(), voice.captionSwitch()); document.body.append(f); }
    f.hidden = false;
  },
};
