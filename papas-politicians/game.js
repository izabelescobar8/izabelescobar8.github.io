/* ===== Papa's Politicians: Build-a-Politician — game logic ===== */
(() => {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rand = a => a[Math.floor(Math.random() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
};

const HEADLINES = window.HEADLINES;
const SPIN_EVENTS = window.SPIN_EVENTS;
const TAGS = window.TAG_LABELS;
const HL = id => HEADLINES.find(h => h.id === id);

/* ================= SOUND (WebAudio synth, no files) ================= */
const SFX = {
  ctx: null, muted: store.get('pp-muted', false),
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
  tone(freq, dur, type = 'square', vol = .07, slide = 0, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, vol = .15, freq = 1000, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay, n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination); src.start(t);
  },
  click() { this.tone(700, .05, 'square', .04); },
  pop() { this.tone(420, .12, 'sine', .14, 500); },
  boing() { this.tone(220, .25, 'sine', .14, 380); },
  ding() { this.tone(988, .14, 'triangle', .1); this.tone(1319, .3, 'triangle', .09, 0, .1); },
  tick() { this.tone(1500, .02, 'square', .025); },
  stamp() { this.noise(.12, .3, 500); this.tone(110, .18, 'sine', .25, -50); },
  whoosh() { this.noise(.28, .12, 1800); },
  lever() { this.tone(300, .08, 'square', .06, -150); this.tone(160, .12, 'square', .05, 0, .08); },
  slot() { for (let i = 0; i < 10; i++) this.tone(500 + i * 60, .04, 'square', .03, 0, i * .07); },
  error() { this.tone(180, .18, 'sawtooth', .07); this.tone(140, .22, 'sawtooth', .07, 0, .12); },
  door() { this.tone(1046, .25, 'triangle', .08); this.tone(784, .4, 'triangle', .08, 0, .22); },
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, i === 3 ? .5 : .16, 'square', .06, 0, i * .14)); },
  cheer() { this.noise(1.4, .18, 1200); this.noise(1.1, .12, 2500, .15); this.fanfare(); },
  sad() { [392, 370, 349, 294].forEach((f, i) => this.tone(f, i === 3 ? .7 : .3, 'sawtooth', .06, i === 3 ? -40 : 0, i * .32)); },
  blendHum: null,
  blendStart() {
    if (this.muted || !this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 85; lfo.frequency.value = 18; lg.gain.value = 25;
    lfo.connect(lg).connect(o.frequency); g.gain.value = .05;
    o.connect(g).connect(this.ctx.destination); o.start(); lfo.start();
    this.blendHum = { o, lfo, g };
  },
  blendRamp(p) { if (this.blendHum) this.blendHum.o.frequency.value = 85 + p * 1.6; },
  blendStop() { if (this.blendHum) { try { this.blendHum.o.stop(); this.blendHum.lfo.stop(); } catch (e) {} this.blendHum = null; } }
};
function syncMute() { $$('.mute-btn').forEach(b => b.textContent = SFX.muted ? '🔇' : '🔊'); }

/* ================= CHARACTER ART ================= */
const HAIR = [
  { id: 'swoop', label: 'Power Swoop' }, { id: 'bob', label: 'Senate Bob' }, { id: 'big', label: 'Big Rally Hair' },
  { id: 'buzz', label: 'Buzz Cut' }, { id: 'knot', label: 'Top Knot' }, { id: 'bald', label: 'Chrome Dome' }];
const HAIR_COLORS = [
  { id: '#2b1d14', label: 'Espresso' }, { id: '#f2c94c', label: 'Golden' }, { id: '#c9c9d3', label: 'Silver Fox' },
  { id: '#b5472b', label: 'Ginger' }, { id: '#141414', label: 'Jet Black' }, { id: '#8e44ad', label: 'Bold Purple' }];
const SKINS = [
  { id: '#ffdbb4', label: 'Tone 1' }, { id: '#f1c27d', label: 'Tone 2' }, { id: '#d39b6a', label: 'Tone 3' },
  { id: '#a96c43', label: 'Tone 4' }, { id: '#6b4226', label: 'Tone 5' }];
const EYES = [
  { id: 'round', label: 'Big & Honest' }, { id: 'narrow', label: 'Suspicious Squint' }, { id: 'lashes', label: 'Camera-Ready Lashes' }, { id: 'tired', label: 'Up Since 4 a.m.' }];
const OUTFITS = [
  { id: 'suit', label: 'Classic Suit', jacket: '#2c3e72', kind: 'tie' },
  { id: 'charcoal', label: 'Charcoal Power Suit', jacket: '#4a4c55', kind: 'tie' },
  { id: 'red', label: 'Red Pantsuit', jacket: '#d63031', kind: 'blouse' },
  { id: 'flannel', label: 'Town Hall Flannel', jacket: 'url(#plaid)', kind: 'flannel' },
  { id: 'turtle', label: 'Tech-Bro Turtleneck', jacket: '#232323', kind: 'turtle' },
  { id: 'pastel', label: 'Pastel Blazer', jacket: '#f8a5c2', kind: 'blouse' }];
const ACCESSORIES = [
  { id: 'none', label: 'None' }, { id: 'pin', label: 'Flag Pin' }, { id: 'aviators', label: 'Aviators' }, { id: 'glasses', label: 'Wonk Glasses' },
  { id: 'cowboy', label: 'Cowboy Hat' }, { id: 'hardhat', label: 'Photo-Op Hard Hat' }, { id: 'headset', label: 'Cable News Headset' }];
const PARTIES = [
  { id: 'Democrat', color: '#2f6fde', letter: 'D' }, { id: 'Republican', color: '#e03131', letter: 'R' },
  { id: 'Independent', color: '#8e44ad', letter: 'I' }, { id: 'Bull Moose Revival', color: '#2f9e44', letter: 'B' }];
const PERSONALITIES = [
  { id: 'tv', label: 'TV Darling', icon: '📺', phrase: 'loves television interviews', fx: { media: 10 } },
  { id: 'folksy', label: 'Folksy Straight-Shooter', icon: '🤠', phrase: 'talks like your uncle at the county fair', fx: { cred: 5, pop: 5 } },
  { id: 'wonk', label: 'Policy Wonk', icon: '🤓', phrase: 'has a 40-page plan for everything', fx: { cred: 10, pop: -5 } },
  { id: 'firebrand', label: 'Fiery Firebrand', icon: '🔥', phrase: 'yells into every microphone', fx: { pop: 5, media: 5, cred: -5 } },
  { id: 'dodger', label: 'Professional Dodger', icon: '🫥', phrase: 'avoids difficult questions', fx: { cred: -10, media: 5 } }];
const SLOGANS = [
  'Promises Made, Promises… Pending', 'A Chicken in Every Group Chat', 'Make Lunch Breaks Longer Again',
  'Vote for Me, I Have a Podium', 'Cornhuskers for Common Sense', 'Less Talk, More Yard Signs'];
const FIRST = ['Chet', 'Barb', 'Dusty', 'Lorraine', 'Duke', 'Tammy', 'Rex', 'Gloria', 'Buck', 'Marla', 'Skip', 'Deb'];
const LAST = ['McBallot', 'Filibuster', 'Pollsworth', 'Gerrymander', 'Stumpwell', 'Caucusberg', 'Votesalot', 'Recountz', 'Podiumski'];

const K = '#1b1b2f';
const ST = `stroke="${K}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

function personSVG(p, expr = 'neutral') {
  const outfit = OUTFITS.find(o => o.id === p.outfit) || OUTFITS[0];
  const party = PARTIES.find(x => x.id === p.party);
  const tie = party ? party.color : '#e1b12c';
  const hc = p.hairColor, sk = p.skin;
  let s = `<svg class="person" viewBox="-10 -10 220 265" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs><pattern id="plaid" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#c0392b"/><rect width="20" height="6" y="7" fill="#7b1e14" opacity=".7"/><rect width="6" height="20" x="7" fill="#7b1e14" opacity=".7"/><rect width="20" height="1.5" y="3" fill="#f5d6a0" opacity=".6"/></pattern></defs>`;
  // back hair
  if (p.hair === 'big') s += `<g fill="${hc}" ${ST}><circle cx="56" cy="72" r="27"/><circle cx="144" cy="72" r="27"/><circle cx="80" cy="44" r="29"/><circle cx="120" cy="44" r="29"/><circle cx="46" cy="108" r="21"/><circle cx="154" cy="108" r="21"/></g>`;
  if (p.hair === 'bob') s += `<path d="M48 92 Q42 152 62 152 L138 152 Q158 152 152 92 Z" fill="${hc}" ${ST}/>`;
  // neck + body
  s += `<rect x="86" y="132" width="28" height="40" fill="${sk}" ${ST}/>`;
  s += `<path d="M26 252 Q30 182 70 166 L130 166 Q170 182 174 252 Z" fill="${outfit.jacket}" ${ST}/>`;
  if (outfit.kind === 'tie') {
    s += `<path d="M82 166 L100 210 L118 166 Z" fill="#fff" ${ST}/>`;
    s += `<path d="M95 173 L105 173 L109 214 L100 226 L91 214 Z" fill="${tie}" ${ST}/>`;
    s += `<path d="M70 166 L94 216 L84 170 Z M130 166 L106 216 L116 170 Z" fill="rgba(0,0,0,.28)" ${ST}/>`;
  } else if (outfit.kind === 'blouse') {
    s += `<path d="M78 166 Q100 204 122 166 Z" fill="#fff" ${ST}/>`;
    s += `<path d="M70 166 L92 214 L82 170 Z M130 166 L108 214 L118 170 Z" fill="rgba(0,0,0,.22)" ${ST}/>`;
    s += `<g fill="#fff" stroke="${K}" stroke-width="2"><circle cx="88" cy="176" r="3.5"/><circle cx="94" cy="182" r="3.5"/><circle cx="100" cy="184" r="3.5"/><circle cx="106" cy="182" r="3.5"/><circle cx="112" cy="176" r="3.5"/></g>`;
  } else if (outfit.kind === 'flannel') {
    s += `<path d="M84 166 L100 196 L116 166 Z" fill="#f5e6c8" ${ST}/><path d="M78 163 L96 186 L100 168 Z M122 163 L104 186 L100 168 Z" fill="#a93226" ${ST}/>`;
    s += `<g fill="#f5e6c8" stroke="${K}" stroke-width="2"><circle cx="100" cy="206" r="3"/><circle cx="100" cy="226" r="3"/></g>`;
  } else if (outfit.kind === 'turtle') {
    s += `<path d="M76 170 Q100 184 124 170 L121 146 Q100 156 79 146 Z" fill="#2f2f2f" ${ST}/>`;
  }
  // party badge
  if (party) s += `<circle cx="142" cy="204" r="13" fill="${party.color}" ${ST}/><text x="142" y="210" font-family="Luckiest Guy, sans-serif" font-size="16" text-anchor="middle" fill="#fff">${party.letter}</text>`;
  if (p.acc === 'pin') s += `<g transform="translate(60 192)"><rect width="18" height="12" fill="#fff" stroke="${K}" stroke-width="2"/><rect y="3" width="18" height="2.5" fill="#e03131"/><rect y="8" width="18" height="2.5" fill="#e03131"/><rect width="8" height="6" fill="#2f6fde" stroke="${K}" stroke-width="1"/></g>`;
  // ears + head
  s += `<ellipse cx="52" cy="100" rx="10" ry="14" fill="${sk}" ${ST}/><ellipse cx="148" cy="100" rx="10" ry="14" fill="${sk}" ${ST}/>`;
  s += `<ellipse cx="100" cy="95" rx="48" ry="55" fill="${sk}" ${ST}/>`;
  if (expr === 'angry') s += `<ellipse cx="100" cy="95" rx="46" ry="53" fill="#ff2a2a" opacity=".18"/>`;
  // front hair
  const H = {
    swoop: `<path d="M52 92 Q44 36 100 34 Q158 32 152 84 Q146 62 116 58 Q84 58 72 82 Q62 74 52 92 Z" fill="${hc}" ${ST}/>`,
    bob: `<path d="M52 104 Q44 38 100 37 Q156 38 148 104 Q142 70 122 60 Q102 78 72 66 Q58 78 52 104 Z" fill="${hc}" ${ST}/>`,
    big: `<path d="M56 80 Q70 48 100 50 Q130 48 144 80 Q122 64 100 70 Q78 64 56 80 Z" fill="${hc}" ${ST}/>`,
    buzz: `<path d="M54 78 Q56 39 100 39 Q144 39 146 78 Q126 57 100 57 Q74 57 54 78 Z" fill="${hc}" ${ST}/>`,
    knot: `<circle cx="100" cy="28" r="15" fill="${hc}" ${ST}/><path d="M54 80 Q56 39 100 39 Q144 39 146 80 Q126 57 100 57 Q74 57 54 80 Z" fill="${hc}" ${ST}/>`,
    bald: `<path d="M78 54 Q92 44 108 46" stroke="#fff" stroke-width="6" fill="none" opacity=".6" stroke-linecap="round"/>`
  };
  s += H[p.hair] || '';
  // blush
  if (expr === 'happy') s += `<circle cx="70" cy="118" r="8" fill="#ff6b81" opacity=".35"/><circle cx="130" cy="118" r="8" fill="#ff6b81" opacity=".35"/>`;
  // eyes
  const ey = p.eyes || 'round';
  const big = expr === 'shock';
  if (ey === 'narrow') {
    s += `<g class="eyes"><path d="M72 96 Q82 90 92 96 Q82 101 72 96 Z M108 96 Q118 90 128 96 Q118 101 108 96 Z" fill="#fff" ${ST} stroke-width="3"/><circle cx="83" cy="96" r="3.5" fill="${K}"/><circle cx="119" cy="96" r="3.5" fill="${K}"/></g>`;
  } else {
    const ry = big ? 14 : 11, rx = big ? 11 : 9;
    s += `<g class="eyes"><ellipse cx="82" cy="95" rx="${rx}" ry="${ry}" fill="#fff" ${ST} stroke-width="3"/><ellipse cx="118" cy="95" rx="${rx}" ry="${ry}" fill="#fff" ${ST} stroke-width="3"/><circle cx="83" cy="97" r="${big ? 3.5 : 5}" fill="${K}"/><circle cx="119" cy="97" r="${big ? 3.5 : 5}" fill="${K}"/><circle cx="85" cy="94" r="1.6" fill="#fff"/><circle cx="121" cy="94" r="1.6" fill="#fff"/></g>`;
    if (ey === 'lashes') s += `<path d="M72 86 L68 81 M78 84 L76 78 M128 86 L132 81 M122 84 L124 78" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`;
    if (ey === 'tired') s += `<path d="M73 107 Q82 112 91 107 M109 107 Q118 112 127 107" stroke="#7a5c8a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M72 90 Q82 86 92 90 M108 90 Q118 86 128 90" stroke="${K}" stroke-width="3" fill="${sk}"/>`;
  }
  // brows
  const BR = {
    neutral: 'M71 79 L93 79 M107 79 L129 79',
    happy: 'M71 80 Q82 71 93 79 M107 79 Q118 71 129 80',
    angry: 'M71 74 L93 84 M107 84 L129 74',
    shock: 'M71 72 Q82 64 93 72 M107 72 Q118 64 129 72',
    smug: 'M71 80 L93 78 M107 74 Q118 70 129 76'
  };
  s += `<path d="${BR[expr] || BR.neutral}" stroke="${K}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  // nose
  s += `<path d="M100 100 Q108 112 98 116" stroke="${K}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  // mouth
  const M = {
    happy: `<path d="M77 122 Q100 152 123 122 Z" fill="#fff" ${ST}/><path d="M86 136 Q100 146 114 136" fill="#ff8787" stroke="none"/>`,
    neutral: `<path d="M86 129 Q100 134 114 129" fill="none" ${ST}/>`,
    angry: `<path d="M84 136 Q100 122 116 136" fill="none" ${ST}/>`,
    shock: `<ellipse cx="100" cy="132" rx="9" ry="12" fill="#5a1a1a" ${ST}/>`,
    smug: `<path d="M84 128 Q104 138 120 122" fill="none" ${ST}/>`
  };
  s += M[expr] || M.neutral;
  // accessories over face/head
  if (p.acc === 'aviators') s += `<g ${ST} stroke-width="3"><path d="M68 87 h28 v7 q0 15 -14 15 q-14 0 -14 -15 z" fill="#222"/><path d="M104 87 h28 v7 q0 15 -14 15 q-14 0 -14 -15 z" fill="#222"/><path d="M96 90 h8" fill="none"/></g><path d="M74 92 l6 -3 M110 92 l6 -3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
  if (p.acc === 'glasses') s += `<g fill="rgba(200,230,255,.25)" ${ST} stroke-width="3.5"><rect x="67" y="83" width="30" height="24" rx="6"/><rect x="103" y="83" width="30" height="24" rx="6"/><path d="M97 93 h6" fill="none"/></g>`;
  if (p.acc === 'cowboy') s += `<ellipse cx="100" cy="52" rx="80" ry="13" fill="#8d5524" ${ST}/><path d="M62 52 Q58 6 100 8 Q142 6 138 52 Z" fill="#a0652e" ${ST}/><path d="M63 42 Q100 50 137 42" fill="none" stroke="#5a3311" stroke-width="7"/>`;
  if (p.acc === 'hardhat') s += `<path d="M50 62 Q48 12 100 12 Q152 12 150 62 Z" fill="#fcc419" ${ST}/><rect x="38" y="56" width="124" height="11" rx="5" fill="#fcc419" ${ST}/><path d="M100 14 V56" fill="none" ${ST}/>`;
  if (p.acc === 'headset') s += `<path d="M47 98 Q44 28 100 28 Q156 28 153 98" fill="none" stroke="${K}" stroke-width="7"/><rect x="38" y="86" width="16" height="28" rx="6" fill="#444" ${ST}/><rect x="146" y="86" width="16" height="28" rx="6" fill="#444" ${ST}/><path d="M48 112 Q54 138 84 136" fill="none" stroke="${K}" stroke-width="4"/><circle cx="87" cy="136" r="5" fill="#444" ${ST} stroke-width="3"/>`;
  s += `</svg>`;
  return s;
}

/* ================= CUSTOMERS & ORDERS ================= */
const CUSTOMERS = [
  { name: 'Marge Pemberton', role: 'Grizzled Campaign Manager', look: { hair: 'bob', hairColor: '#c9c9d3', skin: '#ffdbb4', outfit: 'charcoal', acc: 'glasses', eyes: 'tired' }, style: 'straight', tagBias: ['congress', 'election'], hello: 'Thirty-one campaigns, kid. Don\'t waste my time.', wow: 'Finally, someone who reads the memo!' },
  { name: 'Dale Kuchera', role: 'Corn Farmer from Ogallala, Neb.', look: { hair: 'buzz', hairColor: '#8a6d3b', skin: '#f1c27d', outfit: 'flannel', acc: 'cowboy', eyes: 'round' }, style: 'populist', tagBias: ['nebraska'], hello: 'Howdy. Election\'s over, but out here the next one starts at sunrise.', wow: 'Well, butter my sweet corn!' },
  { name: 'Skye Nakamura', role: 'UNL Student Organizer', look: { hair: 'knot', hairColor: '#141414', skin: '#f1c27d', outfit: 'turtle', acc: 'glasses', eyes: 'lashes' }, style: 'straight', tagBias: ['socialmedia', 'election'], hello: 'Hi! I have a group project due and also democracy to save.', wow: 'Okay, this absolutely slaps.' },
  { name: 'Hank Broadmoor', role: 'Old-School Party Boss', look: { hair: 'bald', hairColor: '#000', skin: '#d39b6a', outfit: 'suit', acc: 'aviators', eyes: 'narrow' }, style: 'populist', tagBias: ['whitehouse', 'congress'], hello: 'Kid, I\'ve made more candidates than you\'ve had hot dinners.', wow: 'Now THAT\'S a ticket!' },
  { name: 'Brenda Okafor', role: 'Suburban Swing Voter', look: { hair: 'big', hairColor: '#2b1d14', skin: '#6b4226', outfit: 'pastel', acc: 'none', eyes: 'lashes' }, style: 'straight', tagBias: ['immigration', 'election'], hello: 'I\'ve got 15 minutes before soccer pickup. Let\'s do this.', wow: 'I would actually vote for that!' },
  { name: 'Chip Lansing', role: 'Cable News Booker', look: { hair: 'swoop', hairColor: '#f2c94c', skin: '#ffdbb4', outfit: 'suit', acc: 'headset', eyes: 'round' }, style: 'showboat', tagBias: ['tv', 'whitehouse'], hello: 'We go live in ten. I need a guest who pops on camera.', wow: 'Ratings GOLD, baby!' }
];

const INGREDIENTS = [
  { id: 'lowprice', name: 'Lower Prices Pledge', em: '🛒', cat: 'economy', color: '#69db7c', fx: { pop: 8 } },
  { id: 'rebate', name: 'Rebate Check Promise', em: '💵', cat: 'economy', color: '#38d9a9', fx: { pop: 10, cred: -4 } },
  { id: 'crackdown', name: 'Border Crackdown', em: '🧱', cat: 'immigration', color: '#e8590c', fx: { pop: 4, media: 6, cred: -2 } },
  { id: 'workvisa', name: 'Work Visa Deal', em: '🛂', cat: 'immigration', color: '#4dabf7', fx: { cred: 5, pop: 3 } },
  { id: 'hospital', name: 'Hospital Rescue Plan', em: '🏥', cat: 'healthcare', color: '#ff8787', fx: { pop: 7, cred: 4 } },
  { id: 'latenight', name: '3 A.M. Posting Spree', em: '📱', cat: 'social', color: '#845ef7', fx: { media: 12, cred: -8 } },
  { id: 'deleted', name: 'Deleted Posts Archive', em: '🗑️', cat: 'social', color: '#5c3d99', fx: { media: 8, cred: -6 } },
  { id: 'superpac', name: 'Billionaire Super PAC', em: '💰', cat: 'donations', color: '#fab005', fx: { media: 4, pop: -6, cred: -2 } },
  { id: 'smalldollar', name: 'Small-Dollar Swarm', em: '🪙', cat: 'donations', color: '#ffe066', fx: { pop: 6 } },
  { id: 'union', name: 'Union Endorsement', em: '🦺', cat: 'endorse', color: '#fd7e14', fx: { pop: 6, cred: 3 } },
  { id: 'celebrity', name: 'Celebrity Endorsement', em: '🌟', cat: 'endorse', color: '#f783ac', fx: { media: 10 } },
  { id: 'catchphrase', name: 'Catchphrase Concentrate', em: '📣', cat: 'soundbite', color: '#ff6b6b', fx: { media: 10, pop: 3, cred: -2 } },
  { id: 'zinger', name: 'Debate Zinger Syrup', em: '⚡', cat: 'debate', color: '#ffd43b', fx: { media: 6, pop: 4 } },
  { id: 'apology', name: 'Apology Tour', em: '🙇', cat: 'pr', color: '#a5d8ff', fx: { cred: 6, media: -2 } },
  { id: 'noapology', name: 'Never-Apologize Glaze', em: '😎', cat: 'pr', color: '#343a40', fx: { media: 8, cred: -6 } }
];
const ING = id => INGREDIENTS.find(i => i.id === id);
const CATS = {
  economy: { label: 'Economic promise', want: 'promises lower prices', avoid: 'makes zero money promises', adj: 'Kitchen-Table' },
  immigration: { label: 'Immigration policy', want: 'has a firm take on immigration', avoid: 'stays out of the immigration fight', adj: 'Border-Line' },
  healthcare: { label: 'Healthcare promise', want: 'makes big healthcare promises', avoid: 'skips the healthcare promises', adj: 'Bedside' },
  social: { label: 'Social media controversy', want: 'has a controversial social media history', avoid: 'has a squeaky-clean social media history', adj: 'Doomscroll' },
  donations: { label: 'Campaign donations', want: 'rakes in campaign cash', avoid: 'doesn\'t touch campaign cash', adj: 'Fat-Wallet' },
  endorse: { label: 'Endorsement', want: 'racks up endorsements', avoid: 'wins without any endorsements', adj: 'Star-Studded' },
  soundbite: { label: 'Viral sound bite', want: 'has a viral sound bite', avoid: 'never goes viral', adj: 'Viral' },
  debate: { label: 'Debate performance', want: 'crushes debates', avoid: 'skips every debate', adj: 'Zinger' },
  pr: { label: 'PR strategy', want: 'has a slick PR strategy', avoid: 'has no PR team at all', adj: 'Spin-Cycle' }
};
const STYLES = {
  straight: { label: 'Straight shooter', phrase: 'answer reporters like a straight shooter', meter: 'cred' },
  populist: { label: 'Crowd-pleaser', phrase: 'play to the crowd when reporters come knocking', meter: 'pop' },
  showboat: { label: 'Spotlight hog', phrase: 'hog the spotlight (without making stuff up)', meter: 'media' }
};

function newOrder(day) {
  const c = CUSTOMERS[(day - 1) % CUSTOMERS.length];
  const party = rand(['Democrat', 'Republican', 'Independent', 'Independent', 'any']);
  const personality = rand(PERSONALITIES).id;
  const t1 = rand(c.tagBias);
  const t2 = rand(Object.keys(TAGS).filter(t => t !== t1 && HEADLINES.some(h => h.tags.includes(t))));
  const catKeys = shuffle(Object.keys(CATS));
  const need = catKeys.slice(0, 2), avoid = catKeys[2];
  return { customer: c, party, personality, tags: [t1, t2], need, avoid, style: c.style };
}
function orderText(o) {
  const pers = PERSONALITIES.find(p => p.id === o.personality);
  const partyTxt = o.party === 'any' ? 'whatever party you like' : o.party === 'Independent' ? 'an Independent' : `a ${o.party}`;
  return `Make me a politician who ${pers.phrase}, ${CATS[o.need[0]].want} and ${CATS[o.need[1]].want}, but ${CATS[o.avoid].avoid}. Run 'em as ${partyTxt}. Stuff the campaign with headlines about ${TAGS[o.tags[0]].label} and ${TAGS[o.tags[1]].label}, and make sure they ${STYLES[o.style].phrase}.`;
}

/* ================= STATE ================= */
const STATIONS = [
  { id: 'order', label: 'Order', ic: '🎫' }, { id: 'build', label: 'Build', ic: '🧑‍💼' }, { id: 'headlines', label: 'Headlines', ic: '📰' },
  { id: 'blend', label: 'Blend', ic: '🥤' }, { id: 'spin', label: 'Spin', ic: '🎤' }, { id: 'serve', label: 'Serve', ic: '🏛️' }];
let S;
function freshState(day) {
  return {
    day, order: newOrder(day), cur: 0, maxReached: 0, orderTaken: false, served: false,
    pol: { name: `${rand(FIRST)} ${rand(LAST)}`, hair: 'swoop', hairColor: '#2b1d14', skin: '#ffdbb4', eyes: 'round', outfit: 'suit', acc: 'none', party: null, personality: null, slogan: null },
    headlines: [], hlIndex: 0,
    blender: [], blended: false, blendPct: 0, blendQuality: null,
    spinEvent: null, spinAnswer: null,
    startTime: 0, elapsed: 0
  };
}

function computeStats() {
  const s = { cred: 50, pop: 50, media: 50 };
  const add = e => { if (e) for (const k in e) s[k] += e[k]; };
  const pers = PERSONALITIES.find(p => p.id === S.pol.personality);
  if (pers) add(pers.fx);
  S.headlines.forEach(id => add(HL(id).effects));
  S.blender.forEach(id => add(ING(id).fx));
  if (S.blendQuality === 'perfect') add({ pop: 5, cred: 3 });
  if (S.blendQuality === 'chunky' || S.blendQuality === 'mush') add({ cred: -5 });
  if (S.spinAnswer) add(S.spinAnswer.fx);
  for (const k in s) s[k] = clamp(s[k], 0, 100);
  return s;
}
const approvalOf = s => clamp(Math.round(.4 * s.cred + .45 * s.pop + .15 * s.media), 3, 97);
let lastStats = { cred: 50, pop: 50, media: 50 };
function updateMeters() {
  const s = computeStats();
  $$('.meter').forEach(m => {
    const k = m.dataset.k;
    m.querySelector('.meter-fill').style.width = s[k] + '%';
    m.querySelector('b').textContent = s[k];
    if (s[k] !== lastStats[k]) { m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
  });
  lastStats = s;
}

/* ================= UI HELPERS ================= */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }
function modal(html) { $('.modal-body').innerHTML = html; $('#modal').classList.remove('hidden'); $('.modal-close').focus(); }
function closeModal() { $('#modal').classList.add('hidden'); }
function fxBadges(fx) {
  const names = { cred: 'Cred', pop: 'Pop', media: 'Buzz' };
  return Object.entries(fx || {}).filter(([, v]) => v).map(([k, v]) => `<span class="fxbadge ${v > 0 ? 'up' : 'down'}">${v > 0 ? '+' : ''}${v} ${names[k]}</span>`).join('');
}
function tagChips(tags) { return tags.map(t => `<span class="chip">${TAGS[t].icon} ${TAGS[t].label}</span>`).join(''); }
const fmtTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/* ================= TICKET ================= */
function renderTicket() {
  const o = S.order, pers = PERSONALITIES.find(p => p.id === o.personality);
  $('#ticket').innerHTML = `
    <button class="btn btn-small btn-icon t-close" aria-label="Hide ticket">✕</button>
    <h3>Order #${String(S.day).padStart(3, '0')}</h3>
    <div class="t-row"><b>Customer:</b> ${esc(o.customer.name)}</div>
    <div class="t-row"><b>Party:</b> ${o.party === 'any' ? 'Any party' : o.party}</div>
    <div class="t-row"><b>Personality:</b> ${pers.icon} ${pers.label}</div>
    <div class="t-row"><b>Headlines:</b><br>${tagChips(o.tags)}</div>
    <div class="t-row"><b>Blend in:</b><br>${o.need.map(c => `<span class="chip">${CATS[c].label}</span>`).join('')}<span class="chip no">${CATS[o.avoid].label}</span></div>
    <div class="t-row"><b>Press style:</b> ${STYLES[o.style].label}</div>`;
  $('.t-close', $('#ticket')).onclick = () => $('#ticket').classList.remove('show');
}

/* ================= STATION NAV ================= */
function renderBar() {
  $('#station-bar').innerHTML = STATIONS.map((st, i) => {
    const cls = ['st-tab', i === S.cur ? 'active' : '', i < S.maxReached ? 'done' : '', i <= S.maxReached ? 'open' : ''].join(' ');
    const dis = i > S.maxReached || (S.served && i !== 5);
    return `<button class="${cls}" data-i="${i}" ${dis ? 'disabled' : ''}><span class="ic">${st.ic}</span>${st.label}</button>`;
  }).join('');
  $$('.st-tab').forEach(b => b.onclick = () => { SFX.click(); goStation(+b.dataset.i); });
}
let spinTimer = null;
function goStation(i) {
  if (i > S.maxReached) return;
  if (S.served && i !== 5) return;
  clearInterval(spinTimer);
  S.cur = i;
  $$('.station').forEach(s => s.classList.remove('active'));
  const el = $('#st-' + STATIONS[i].id);
  el.classList.add('active');
  ({ order: renderOrder, build: renderBuild, headlines: renderHeadlines, blend: renderBlend, spin: renderSpin, serve: renderServe })[STATIONS[i].id](el);
  renderBar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function advance(from) {
  SFX.whoosh();
  S.maxReached = Math.max(S.maxReached, from + 1);
  goStation(from + 1);
}
function stationHead(title, hint) { return `<div class="station-title"><h2>${title}</h2>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`; }

/* ================= 0. ORDER ================= */
let typeT;
function renderOrder(el) {
  const o = S.order, c = o.customer;
  el.innerHTML = `${stationHead('Campaign Order Counter', S.orderTaken ? 'Order on the ticket. Get building!' : 'A customer is coming in…')}
  <div class="order-scene">
    <div class="hq-posters"><div class="poster">VOTE!</div><div class="poster">HQ</div><div class="poster">★ ★ ★</div></div>
    <div class="door"><div class="door-sign">CAMPAIGN<br>FACTORY</div></div>
    <div class="speech" id="speech"><div class="speech-name">${esc(c.name)}</div><div class="speech-role">${esc(c.role)}</div><p id="speech-text"></p></div>
    <div class="customer-wrap" id="cust">${personSVG(c.look, 'neutral')}</div>
    <div class="counter"><div class="counter-sign">CAMPAIGN ORDERS</div></div>
    <div class="order-actions"><button class="btn btn-big btn-go hidden" id="take-order">Take Order ✍️</button></div>
  </div>`;
  const cust = $('#cust'), speech = $('#speech'), txt = $('#speech-text'), btn = $('#take-order');
  const full = `${c.hello} ${orderText(o)}`;
  const finish = () => {
    clearInterval(typeT); txt.textContent = full;
    btn.classList.remove('hidden');
    btn.textContent = S.orderTaken ? 'Back to Building ▶' : 'Take Order ✍️';
  };
  if (S.orderTaken) {
    cust.classList.add('in'); cust.innerHTML = personSVG(c.look, 'happy');
    speech.classList.add('show'); finish();
  } else {
    SFX.door();
    cust.classList.add('walking');
    requestAnimationFrame(() => requestAnimationFrame(() => cust.classList.add('in')));
    setTimeout(() => {
      cust.classList.remove('walking'); cust.innerHTML = personSVG(c.look, 'happy'); SFX.boing();
      speech.classList.add('show');
      let i = 0;
      typeT = setInterval(() => {
        i += 2; txt.textContent = full.slice(0, i);
        if (i % 6 === 0) SFX.tick();
        if (i >= full.length) finish();
      }, 22);
    }, 1450);
  }
  speech.onclick = finish;
  btn.onclick = () => {
    if (!S.orderTaken) {
      S.orderTaken = true; S.startTime = Date.now();
      SFX.ding(); renderTicket(); $('#ticket').classList.add('show');
      setTimeout(() => $('#ticket').classList.remove('show'), 2600);
    }
    advance(0);
  };
}

/* ================= 1. BUILD ================= */
function renderBuild(el) {
  const p = S.pol;
  const rows = [
    ['hair', 'Hair', HAIR], ['hairColor', 'Hair Color', HAIR_COLORS], ['eyes', 'Eyes', EYES],
    ['skin', 'Skin Tone', SKINS], ['outfit', 'Outfit', OUTFITS], ['acc', 'Accessory', ACCESSORIES]];
  el.innerHTML = `${stationHead('Station 1: Pick Your Politician', 'Customize every inch. Check the ticket for party and personality!')}
  <div class="build-grid">
    <div class="mirror"><div class="bulbs">${Array.from({ length: 10 }, (_, i) => {
      const a = Math.PI * (i / 9); return `<span class="bulb" style="left:${50 - 46 * Math.cos(a)}%;top:${i === 0 || i === 9 ? 40 : 30 - 26 * Math.sin(a)}%"></span>`;
    }).join('')}</div>
      <div id="build-pol"></div>
      <div class="nameplate" id="nameplate"></div>
      <div class="slogan-plate" id="sloganplate"></div>
    </div>
    <div class="panel opts">
      ${rows.map(([k, label, list]) => `<div class="opt-row" data-k="${k}"><span class="lbl">${label}</span><button class="btn btn-small" data-d="-1" aria-label="Previous ${label}">◀</button><div class="val"></div><button class="btn btn-small" data-d="1" aria-label="Next ${label}">▶</button></div>`).join('')}
      <div class="opt-group"><span class="lbl">Party</span><div class="choices" id="party-picks">${PARTIES.map(x => `<button class="pick" data-v="${x.id}"><span class="sw" style="background:${x.color}"></span>${x.id}</button>`).join('')}</div></div>
      <div class="opt-group"><span class="lbl">Personality</span><div class="choices" id="pers-picks">${PERSONALITIES.map(x => `<button class="pick" data-v="${x.id}">${x.icon} ${x.label}</button>`).join('')}</div></div>
      <div class="opt-group"><span class="lbl">Campaign Slogan</span><div class="choices" id="slogan-picks">${SLOGANS.map(x => `<button class="pick" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <input class="slogan-custom" id="slogan-custom" maxlength="48" placeholder="…or write your own slogan"></div>
      <div class="opt-group"><span class="lbl">Name</span><div class="name-row"><input id="pol-name" maxlength="28" value="${esc(p.name)}" aria-label="Politician name"><button class="btn btn-small" id="name-dice" aria-label="Random name">🎲</button></div></div>
    </div>
  </div>
  <div class="station-foot"><button class="btn btn-big btn-go" id="build-next">To the Headline Machine ▶</button></div>`;

  const lists = Object.fromEntries(rows.map(r => [r[0], r[2]]));
  let exprT;
  const draw = (bounce) => {
    const box = $('#build-pol');
    box.innerHTML = personSVG(p, bounce ? 'happy' : 'neutral');
    if (bounce) {
      const svg = box.firstChild; svg.classList.add('boing');
      clearTimeout(exprT); exprT = setTimeout(() => { if ($('#build-pol')) $('#build-pol').innerHTML = personSVG(p, 'smug'); }, 900);
    }
    $('#nameplate').textContent = p.name || '???';
    $('#sloganplate').textContent = p.slogan ? `"${p.slogan}"` : 'No slogan yet';
    $$('.opt-row').forEach(r => { const k = r.dataset.k; const it = lists[k].find(x => x.id === p[k]); $('.val', r).textContent = it ? it.label : ''; });
    $$('#party-picks .pick').forEach(b => b.classList.toggle('sel', b.dataset.v === p.party));
    $$('#pers-picks .pick').forEach(b => b.classList.toggle('sel', b.dataset.v === p.personality));
    $$('#slogan-picks .pick').forEach(b => b.classList.toggle('sel', b.dataset.v === p.slogan));
    updateMeters();
  };
  $$('.opt-row').forEach(r => $$('button', r).forEach(b => b.onclick = () => {
    const k = r.dataset.k, list = lists[k], idx = list.findIndex(x => x.id === p[k]);
    p[k] = list[(idx + +b.dataset.d + list.length) % list.length].id;
    SFX.pop(); draw(true);
  }));
  $$('#party-picks .pick').forEach(b => b.onclick = () => { p.party = b.dataset.v; SFX.pop(); draw(true); });
  $$('#pers-picks .pick').forEach(b => b.onclick = () => { p.personality = b.dataset.v; SFX.pop(); draw(true); });
  $$('#slogan-picks .pick').forEach(b => b.onclick = () => { p.slogan = b.dataset.v; $('#slogan-custom').value = ''; SFX.pop(); draw(true); });
  const sc = $('#slogan-custom');
  if (p.slogan && !SLOGANS.includes(p.slogan)) sc.value = p.slogan;
  sc.oninput = () => { p.slogan = sc.value.trim() || null; draw(false); };
  $('#pol-name').oninput = e => { p.name = e.target.value; $('#nameplate').textContent = p.name || '???'; };
  $('#name-dice').onclick = () => { p.name = `${rand(FIRST)} ${rand(LAST)}`; $('#pol-name').value = p.name; SFX.boing(); draw(true); };
  $('#build-next').onclick = () => {
    if (!p.name.trim()) return nope('Your politician needs a name!');
    if (!p.party) return nope('Pick a party (or go Independent)!');
    if (!p.personality) return nope('Pick a personality!');
    if (!p.slogan) return nope('Every campaign needs a slogan!');
    advance(1);
  };
  draw(false);
}
function nope(msg) { SFX.error(); toast(msg); }

/* ================= 2. HEADLINE MACHINE ================= */
function hlCard(h) {
  const picked = S.headlines.includes(h.id);
  return `<article class="hl-card ${picked ? 'picked' : ''}">
    <div class="hl-meta"><span class="hl-outlet">${esc(h.outlet)}</span><span>${esc(h.date)}</span></div>
    <h3 class="hl-title">${esc(h.headline)}</h3>
    <p><b>Who:</b> ${esc(h.politicians)}</p>
    <p><b>What happened:</b> ${esc(h.summary)}</p>
    <div class="hl-fx">🎭 <b>Fictional campaign consequence:</b> ${esc(h.consequence)}</div>
    <div class="hl-foot"><span>${tagChips(h.tags)}</span><a href="${esc(h.url)}" target="_blank" rel="noopener">Read the source ↗</a></div>
    <div style="margin-top:6px">${fxBadges(h.effects)}</div>
  </article>`;
}
function renderHeadlines(el) {
  const o = S.order;
  el.innerHTML = `${stationHead('Station 2: The Headline Machine', 'Pull the lever or browse. Stamp up to 3 real headlines into the campaign.')}
  <div class="hl-grid">
    <div class="machine">
      <div class="machine-marquee"><div class="lights"><i></i><i></i><i></i></div><div class="name">HEADLINE-O-MATIC 3000</div><div class="lights"><i></i><i></i><i></i></div></div>
      <div class="machine-screen" id="hl-screen"></div>
      <div class="machine-controls">
        <button class="btn" id="hl-prev" aria-label="Previous headline">◀</button>
        <button class="btn btn-go" id="hl-stamp">STAMP INTO CAMPAIGN</button>
        <button class="btn" id="hl-next" aria-label="Next headline">▶</button>
      </div>
      <div class="stamp-overlay" id="stamp">APPROVED</div>
      <div class="lever" id="lever" title="Pull for a random headline"><span class="lever-label">PULL!</span><div class="lever-base"></div><div class="lever-arm"></div></div>
    </div>
    <div class="panel tray">
      <h3>Campaign Clipboard</h3>
      <div class="tray-slots" id="tray"></div>
      <div class="wants"><b>Ticket wants headlines about:</b><br>${tagChips(o.tags)}</div>
      <div class="hl-dots" id="hl-dots"></div>
      <p style="font-size:12px;margin:10px 0 0;font-weight:700">All ${HEADLINES.length} headlines are real stories from Nov. 4–11, 2026. Only the 🎭 consequences are made up.</p>
    </div>
  </div>
  <div class="station-foot"><button class="btn btn-big btn-go" id="hl-done">To the Campaign Blender ▶</button></div>`;

  const screen = $('#hl-screen');
  const show = () => {
    const h = HEADLINES[S.hlIndex];
    screen.innerHTML = hlCard(h);
    const inIt = S.headlines.includes(h.id);
    $('#hl-stamp').textContent = inIt ? 'REMOVE FROM CAMPAIGN' : 'STAMP INTO CAMPAIGN';
    $('#hl-stamp').className = 'btn ' + (inIt ? 'btn-red' : 'btn-go');
    $('#tray').innerHTML = [0, 1, 2].map(i => {
      const id = S.headlines[i];
      if (!id) return `<div class="slot">Empty slot ${i + 1}</div>`;
      const hh = HL(id);
      return `<div class="slot full"><span>${hh.tags.map(t => TAGS[t].icon).join('')}</span><span>${esc(hh.headline)}</span><button class="btn btn-small btn-icon x" data-id="${id}" aria-label="Remove">✕</button></div>`;
    }).join('');
    $$('#tray .x').forEach(b => b.onclick = () => { S.headlines = S.headlines.filter(x => x !== b.dataset.id); SFX.click(); updateMeters(); show(); });
    $('#hl-dots').innerHTML = HEADLINES.map((hh, i) => `<button class="hl-dot ${i === S.hlIndex ? 'cur' : ''} ${S.headlines.includes(hh.id) ? 'in' : ''}" data-i="${i}" title="${esc(hh.headline)}">${i + 1}</button>`).join('');
    $$('.hl-dot').forEach(b => b.onclick = () => { S.hlIndex = +b.dataset.i; SFX.click(); show(); });
  };
  const step = d => { S.hlIndex = (S.hlIndex + d + HEADLINES.length) % HEADLINES.length; SFX.click(); show(); };
  $('#hl-prev').onclick = () => step(-1);
  $('#hl-next').onclick = () => step(1);
  $('#hl-stamp').onclick = () => {
    const id = HEADLINES[S.hlIndex].id, st = $('#stamp');
    if (S.headlines.includes(id)) {
      S.headlines = S.headlines.filter(x => x !== id);
      st.textContent = 'SPIKED'; st.classList.add('out');
    } else {
      if (S.headlines.length >= 3) return nope('Clipboard full! Remove a headline first.');
      S.headlines.push(id); st.textContent = 'APPROVED'; st.classList.remove('out');
    }
    SFX.stamp(); st.classList.remove('go'); void st.offsetWidth; st.classList.add('go');
    updateMeters(); show();
  };
  let rolling = false;
  $('#lever').onclick = () => {
    if (rolling) return;
    rolling = true; SFX.lever(); SFX.slot();
    $('#lever').classList.add('pulled'); screen.classList.add('rolling');
    let n = 0;
    const iv = setInterval(() => {
      S.hlIndex = Math.floor(Math.random() * HEADLINES.length); screen.innerHTML = hlCard(HEADLINES[S.hlIndex]);
      if (++n > 9) { clearInterval(iv); screen.classList.remove('rolling'); $('#lever').classList.remove('pulled'); SFX.ding(); rolling = false; show(); }
    }, 75);
  };
  $('#hl-done').onclick = () => { if (!S.headlines.length) return nope('Stamp at least one headline into the campaign!'); advance(2); };
  show();
}

/* ================= 3. BLENDER ================= */
function mixColor(ids) {
  if (!ids.length) return 'transparent';
  let r = 0, g = 0, b = 0;
  ids.forEach(id => { const c = ING(id).color; r += parseInt(c.slice(1, 3), 16); g += parseInt(c.slice(3, 5), 16); b += parseInt(c.slice(5, 7), 16); });
  const n = ids.length; return `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
}
function blendName() {
  const cats = S.blender.map(id => ING(id).cat);
  const adj = cats.length ? CATS[cats[0]].adj : 'Mystery';
  const adj2 = cats[1] && cats[1] !== cats[0] ? CATS[cats[1]].adj + ' ' : '';
  const noun = { perfect: 'Landslide Smoothie', good: 'Campaign Shake', chunky: 'Chunky Mess', mush: 'Watered-Down Slush' }[S.blendQuality] || 'Shake';
  return `The ${adj} ${adj2}${noun}`;
}
function renderBlend(el) {
  const o = S.order;
  el.innerHTML = `${stationHead('Station 3: The Campaign Blender', 'Drag up to 4 ingredients into the blender (or tap them). Then HOLD to blend and let go in the green zone!')}
  <div class="blend-grid">
    <div>
      <div class="shelf" id="shelf">${INGREDIENTS.map(i => `<div class="jar" data-id="${i.id}" style="--jar:${i.color}" role="button" tabindex="0" aria-label="Add ${esc(i.name)}"><span class="em">${i.em}</span><span class="nm">${esc(i.name)}</span><span class="cat">${CATS[i.cat].label}</span></div>`).join('')}</div>
      <div class="panel blend-side" style="margin-top:12px">
        <span class="lbl">Ticket says blend in:</span> ${o.need.map(c => `<span class="chip">${CATS[c].label}</span>`).join('')}<span class="chip no">${CATS[o.avoid].label}</span>
        <div id="in-blender" style="margin-top:8px;font-size:14px"></div>
      </div>
    </div>
    <div class="blender-zone">
      <div class="blender" id="blender">
        <div class="lid"></div>
        <div class="glass"><div class="liquid" id="liquid"></div><div class="chunks" id="chunks"></div></div>
        <div class="base"><div class="dial"></div></div>
      </div>
      <div class="blend-meter">
        <div class="blend-track"><div class="blend-zone-good"></div><div class="blend-zone-perfect"></div><div class="blend-fill" id="blend-fill"></div></div>
        <div class="blend-legend"><span>Chunky</span><span>Good</span><span>Perfect</span><span>Mush</span></div>
      </div>
      <button class="btn btn-big btn-red blend-btn" id="blend-btn">HOLD TO BLEND</button>
      <button class="btn btn-small" id="blend-reset" style="margin-top:10px">🗑️ Dump & Start Over</button>
      <div class="blend-result" id="blend-result"></div>
    </div>
  </div>
  <div class="station-foot"><button class="btn btn-big btn-go" id="blend-done">To the Spin Doctor ▶</button></div>`;

  const blender = $('#blender');
  const draw = () => {
    $('#liquid').style.height = (S.blender.length * 22 + (S.blended ? 8 : 0)) + '%';
    $('#liquid').style.background = mixColor(S.blender);
    $('#chunks').innerHTML = S.blended ? '' : S.blender.map((id, i) => `<span class="chunk" style="left:${16 + (i % 2) * 44}%;bottom:${8 + Math.floor(i / 2) * 34}%">${ING(id).em}</span>`).join('');
    $$('.jar').forEach(j => j.classList.toggle('used', S.blender.includes(j.dataset.id) || S.blended));
    $('#in-blender').innerHTML = S.blender.length ? '<b>In the blender:</b> ' + S.blender.map(id => `${ING(id).em} ${esc(ING(id).name)}`).join(', ') + '<br>' + fxBadges(S.blender.reduce((a, id) => { for (const k in ING(id).fx) a[k] = (a[k] || 0) + ING(id).fx[k]; return a; }, {})) : '<i>Blender is empty.</i>';
    $('#blend-fill').style.width = S.blendPct + '%';
    $('#blend-btn').disabled = S.blended;
    $('#blend-result').innerHTML = S.blended ? `<div class="bname">${esc(blendName())}</div><div>${{ perfect: '🎯 Perfect blend! Smooth, on-message, poll-tested.', good: '👍 Solid blend. A few lumps, nobody will notice.', chunky: '🧱 Under-blended. Voters are chewing on your platform.', mush: '💧 Over-blended. Your message is now a beige puddle.' }[S.blendQuality]}</div>` : '';
    updateMeters();
  };
  const add = id => {
    if (S.blended) return nope('Already blended! Dump it to start over.');
    if (S.blender.includes(id)) return;
    if (S.blender.length >= 4) return nope('Blender is full (4 max)!');
    S.blender.push(id); SFX.pop(); draw();
    blender.classList.remove('boing'); void blender.offsetWidth; blender.classList.add('boing');
  };
  // drag (pointer) + tap
  $$('.jar').forEach(j => {
    j.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(j.dataset.id); } };
    j.onpointerdown = e => {
      if (j.classList.contains('used')) return;
      e.preventDefault(); SFX.init();
      const sx = e.clientX, sy = e.clientY; let ghost = null, moved = false;
      try { j.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
      const overBlender = (x, y) => { const r = blender.getBoundingClientRect(); return x > r.left - 20 && x < r.right + 20 && y > r.top - 20 && y < r.bottom; };
      const move = ev => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
          moved = true; ghost = j.cloneNode(true); ghost.classList.add('drag-ghost'); document.body.appendChild(ghost);
        }
        if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; blender.classList.toggle('over', overBlender(ev.clientX, ev.clientY)); }
      };
      const up = ev => {
        j.removeEventListener('pointermove', move); j.removeEventListener('pointerup', up); j.removeEventListener('pointercancel', up);
        blender.classList.remove('over');
        if (ghost) ghost.remove();
        if (!moved || overBlender(ev.clientX, ev.clientY)) add(j.dataset.id);
      };
      j.addEventListener('pointermove', move); j.addEventListener('pointerup', up); j.addEventListener('pointercancel', up);
    };
  });
  // hold-to-blend
  let raf = null, last = 0, holding = false;
  const loop = t => {
    if (!holding) return;
    const dt = last ? (t - last) / 1000 : 0; last = t;
    S.blendPct = Math.min(100, S.blendPct + dt * 38);
    $('#blend-fill').style.width = S.blendPct + '%';
    SFX.blendRamp(S.blendPct);
    if (S.blendPct >= 100) return stop();
    raf = requestAnimationFrame(loop);
  };
  const start = e => {
    if (e) e.preventDefault();
    if (S.blended || holding) return;
    if (!S.blender.length) { blender.classList.add('shake'); setTimeout(() => blender.classList.remove('shake'), 400); return nope('Add some ingredients first!'); }
    SFX.init(); holding = true; last = 0; S.blendPct = 0;
    blender.classList.add('blending'); $('#blend-btn').classList.add('pressed'); SFX.blendStart();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    if (!holding) return;
    holding = false; cancelAnimationFrame(raf); SFX.blendStop();
    blender.classList.remove('blending'); $('#blend-btn').classList.remove('pressed');
    const p = S.blendPct;
    S.blendQuality = p >= 68 && p <= 86 ? 'perfect' : p >= 50 && p <= 95 ? 'good' : p < 50 ? 'chunky' : 'mush';
    S.blended = true;
    S.blendQuality === 'perfect' ? SFX.fanfare() : S.blendQuality === 'good' ? SFX.ding() : SFX.error();
    draw();
  };
  const bb = $('#blend-btn');
  bb.addEventListener('pointerdown', start);
  bb.addEventListener('pointerup', stop);
  bb.addEventListener('pointerleave', stop);
  bb.addEventListener('pointercancel', stop);
  bb.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  bb.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') stop(); });
  bb.addEventListener('contextmenu', e => e.preventDefault());
  $('#blend-reset').onclick = () => { S.blender = []; S.blended = false; S.blendPct = 0; S.blendQuality = null; SFX.whoosh(); draw(); };
  $('#blend-done').onclick = () => { if (!S.blended) return nope(S.blender.length ? 'Hold the BLEND button first!' : 'Add ingredients, then blend!'); advance(3); };
  draw();
}

/* ================= 4. SPIN DOCTOR ================= */
function spinScore() {
  const a = S.spinAnswer; if (!a) return 0;
  const n = x => clamp((x + 30) / 50, 0, 1);
  const pref = STYLES[S.order.style].meter;
  return Math.round(20 * (.6 * n(a.fx.cred || 0) + .4 * n(a.fx[pref] || 0)));
}
const REPORTER_LOOKS = [
  { hair: 'bob', hairColor: '#b5472b', skin: '#f1c27d', outfit: 'charcoal', acc: 'glasses', eyes: 'round' },
  { hair: 'buzz', hairColor: '#141414', skin: '#6b4226', outfit: 'suit', acc: 'none', eyes: 'narrow' },
  { hair: 'big', hairColor: '#f2c94c', skin: '#ffdbb4', outfit: 'red', acc: 'none', eyes: 'lashes' },
  { hair: 'swoop', hairColor: '#2b1d14', skin: '#d39b6a', outfit: 'flannel', acc: 'headset', eyes: 'tired' }];
function renderSpin(el) {
  if (!S.spinEvent) {
    const tied = SPIN_EVENTS.filter(e => S.headlines.includes(e.ref));
    const ev = rand(tied.length ? tied : SPIN_EVENTS);
    S.spinEvent = { ...ev, answers: shuffle(ev.answers) };
  }
  const ev = S.spinEvent, src = HL(ev.ref), done = !!S.spinAnswer;
  el.innerHTML = `${stationHead('Station 4: Spin Doctor', 'Breaking news! Pick your politician\'s answer before the clock runs out.')}
  <div class="spin-grid">
    <div class="press-room ${done ? '' : 'frenzy'}" id="press-room">
      <div class="press-backdrop"></div>
      <div class="press-seal">CAMPAIGN<br>★ HQ ★</div>
      ${[[8, 30], [70, 20], [40, 60], [85, 55], [20, 70]].map(([x, y], i) => `<span class="flash" style="left:${x}%;top:${y}%;animation-delay:${i * .37}s"></span>`).join('')}
      <div class="press-pol" id="press-pol">${personSVG(S.pol, done ? exprFor(S.spinAnswer.kind) : 'neutral')}</div>
      <div class="podium"><span>${esc(S.pol.name)}</span></div>
      <div class="reporters">${REPORTER_LOOKS.map(l => `<div class="rep">${personSVG(l, done ? (S.spinAnswer.kind === 'honest' ? 'happy' : 'shock') : 'neutral')}</div>`).join('')}</div>
    </div>
    <div>
      <div class="question-bubble">
        <div class="q-reporter">🎙️ Reporter, <i>The Fictional Daily Gazette</i></div>
        <div class="q-text">"${esc(ev.question)}"</div>
        <div class="q-source">📰 Real event: <a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.headline)}</a> (${esc(src.outlet)}, ${esc(src.date)})</div>
      </div>
      <div class="spin-timer ${done ? 'hidden' : ''}" id="spin-timer"><div class="bar"></div><span id="spin-secs">20</span></div>
      <div class="answers ${done ? 'locked' : ''}" id="answers" style="${done ? 'margin-top:12px' : ''}">
        ${ev.answers.map((a, i) => `<button class="btn answer ${done && S.spinAnswer.text === a.text ? 'chosen' : ''}" data-i="${i}" ${done ? 'disabled' : ''}>${done ? `<span class="tag">${esc(a.label)}</span>` : ''}${esc(a.text)}</button>`).join('')}
      </div>
      <div class="spin-result ${done ? '' : 'hidden'}" id="spin-result">${done ? spinResultHTML() : ''}</div>
    </div>
  </div>
  <div class="station-foot"><button class="btn btn-big btn-go" id="spin-done">Serve Your Politician ▶</button></div>`;

  $('#spin-done').onclick = () => { if (!S.spinAnswer) return nope('Answer the reporter first!'); advance(4); };
  if (done) return;
  let secs = 20;
  const bar = $('#spin-timer .bar');
  requestAnimationFrame(() => { bar.style.transform = 'scaleX(1)'; });
  const choose = a => {
    clearInterval(spinTimer);
    S.spinAnswer = a;
    a.kind === 'honest' ? SFX.ding() : a.kind === 'false' ? SFX.error() : SFX.boing();
    updateMeters();
    renderSpin(el);
  };
  spinTimer = setInterval(() => {
    secs--;
    const t = $('#spin-secs'); if (!t) return clearInterval(spinTimer);
    t.textContent = secs; bar.style.transform = `scaleX(${secs / 20})`;
    $('#spin-timer').classList.toggle('low', secs <= 5);
    if (secs <= 5) SFX.tick();
    if (secs <= 0) choose({ kind: 'dodge', label: 'Stunned Silence', text: '…(your politician freezes like a deer in headlights)', fx: { cred: -8, pop: -5, media: 5 }, react: 'Time ran out. The clip of your candidate blinking silently has 4 million views.' });
  }, 1000);
  $$('#answers .answer').forEach(b => b.onclick = () => choose(ev.answers[+b.dataset.i]));
}
function exprFor(kind) { return { honest: 'happy', dodge: 'smug', false: 'shock', circus: 'happy' }[kind] || 'neutral'; }
function spinResultHTML() {
  const a = S.spinAnswer;
  const note = a.kind === 'honest' ? '✅ Accurate and responsible. Credibility is the strongest currency in politics.' : a.kind === 'false' ? '❌ That claim is false. The game docks credibility hard for making stuff up.' : a.kind === 'circus' ? '🎪 Big buzz, but you didn\'t really answer the question.' : '🫥 Dodging keeps you out of trouble, but voters notice.';
  return `<b>${esc(a.label)}:</b> ${esc(a.react)}<br>${fxBadges(a.fx)}<div style="margin-top:6px;font-size:13px">${note}</div>`;
}

/* ================= 5. SERVE ================= */
function computeScore() {
  const o = S.order, p = S.pol, notes = [];
  let build = 0;
  if (o.party === 'any' || p.party === o.party) build += 8; else notes.push(`Wanted ${o.party}, got ${p.party}.`);
  if (p.personality === o.personality) build += 8; else notes.push(`Wanted a ${PERSONALITIES.find(x => x.id === o.personality).label}.`);
  if (p.slogan && p.name.trim()) build += 4;
  const hls = S.headlines.map(HL);
  let headlines = 0;
  o.tags.forEach(t => { if (hls.some(h => h.tags.includes(t))) headlines += 10; else notes.push(`No headline about ${TAGS[t].label}.`); });
  if (hls.length === 3) headlines += 5; else if (hls.length === 2) headlines += 3; else notes.push('Only one headline on the clipboard.');
  const cats = S.blender.map(id => ING(id).cat);
  let blend = 0;
  o.need.forEach(c => { if (cats.includes(c)) blend += 7; else notes.push(`Forgot the ${CATS[c].label.toLowerCase()}.`); });
  if (!cats.includes(o.avoid)) blend += 5; else notes.push(`Oops: added a ${CATS[o.avoid].label.toLowerCase()}.`);
  blend += { perfect: 6, good: 3 }[S.blendQuality] || 0;
  if (S.blendQuality === 'chunky' || S.blendQuality === 'mush') notes.push(`The blend came out ${S.blendQuality}.`);
  const spin = spinScore();
  if (S.spinAnswer && S.spinAnswer.kind === 'false') notes.push('Made stuff up at the press conference.');
  const sec = S.elapsed;
  const time = sec <= 150 ? 10 : Math.max(0, Math.round(10 * (1 - (sec - 150) / 270)));
  if (time < 10) notes.push(`Took ${fmtTime(sec)}. Faster service earns more points.`);
  return { rows: [['Build', build, 20], ['Headlines', headlines, 25], ['Blend', blend, 25], ['Spin', spin, 20], ['Speed', time, 10]], total: build + headlines + blend + spin + time, notes };
}
function rankFor(t) {
  return t >= 90 ? 'LANDSLIDE!' : t >= 75 ? 'Comfortable Win' : t >= 60 ? 'Recount Territory' : t >= 40 ? 'Concession Speech' : 'Total Wipeout';
}
function renderServe(el) {
  if (!S.served) { S.served = true; S.elapsed = Math.round((Date.now() - S.startTime) / 1000); }
  const sc = S.scoreCache || (S.scoreCache = computeScore());
  const stats = computeStats(), appr = approvalOf(stats), c = S.order.customer, p = S.pol;
  const pers = PERSONALITIES.find(x => x.id === p.personality);
  const party = PARTIES.find(x => x.id === p.party);
  const t = sc.total;
  const cexpr = t >= 75 ? 'happy' : t >= 55 ? 'smug' : t >= 40 ? 'shock' : 'angry';
  const line = t >= 90 ? `${c.wow} This is exactly the politician I ordered. Putting them on a commemorative mug.` :
    t >= 75 ? `${c.wow.split('!')[0]}! Pretty close. A few rough edges, but they'll survive a news cycle.` :
    t >= 60 ? 'Hmm. It\'s… a politician. Technically. Let\'s call it recount territory.' :
    t >= 40 ? 'This is not what I ordered. My focus group is weeping.' :
    'I ordered a candidate and you served me a scandal in a necktie.';
  const best = store.get('pp-best', 0);
  if (t > best) store.set('pp-best', t);
  const crowdColors = ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff', '#ffadad', '#caffbf', '#9bf6ff', '#ffd6a5'];
  el.innerHTML = `${stationHead('Station 5: Serve Your Politician', `${esc(c.name)} is watching from the front row…`)}
  <div class="stage" id="stage">
    <div class="spot l"></div><div class="spot r"></div>
    <div class="stage-floor"></div>
    <div class="stage-banner"><div class="n">${esc(p.name)}</div><div class="s">"${esc(p.slogan)}"</div></div>
    <div class="stage-pol"><div class="idle">${personSVG(p, t >= 60 ? 'happy' : t >= 40 ? 'smug' : 'shock')}</div></div>
    <div class="stage-podium" style="color:${party.color}">${esc(p.party)}<br>${pers.icon}</div>
    <div class="crowd ${t < 50 ? 'quiet' : ''}">${crowdColors.map(col => `<div class="head" style="background:${col}"></div>`).join('')}</div>
    <div class="curtain l"></div><div class="curtain r"></div>
    <canvas id="confetti"></canvas>
  </div>
  <div class="serve-grid">
    <div class="panel campaign-card">
      <h3>${esc(p.name)} for Office</h3>
      <div class="cc-row"><b>Look</b>${esc(HAIR.find(x => x.id === p.hair).label)}, ${esc(OUTFITS.find(x => x.id === p.outfit).label)}${p.acc !== 'none' ? ', ' + esc(ACCESSORIES.find(x => x.id === p.acc).label) : ''}</div>
      <div class="cc-row"><b>Party & personality</b>${esc(p.party)} · ${pers.icon} ${pers.label}</div>
      <div class="cc-row"><b>Platform (${esc(blendName())})</b>${S.blender.map(id => `${ING(id).em} ${esc(ING(id).name)}`).join(' · ')}</div>
      <div class="cc-row"><b>Headlines incorporated</b><ul>${S.headlines.map(id => { const h = HL(id); return `<li><a href="${esc(h.url)}" target="_blank" rel="noopener">${esc(h.headline)}</a> <span style="color:#666">(${esc(h.outlet)}, ${esc(h.date)})</span></li>`; }).join('')}</ul></div>
      <div class="cc-row"><b>Campaign strategy</b>Press style: ${esc(S.spinAnswer.label)}. ${S.blendQuality === 'perfect' ? 'Perfectly blended message.' : S.blendQuality === 'good' ? 'Mostly smooth message.' : 'A lumpy message.'}</div>
      <div class="gauge-wrap">
        <svg class="gauge" viewBox="0 0 150 92" aria-hidden="true">
          <path d="M10 80 A65 65 0 0 1 140 80" fill="none" stroke="#e9ecef" stroke-width="18"/>
          <path d="M10 80 A65 65 0 0 1 53 19" fill="none" stroke="#ff6b6b" stroke-width="18"/>
          <path d="M53 19 A65 65 0 0 1 97 19" fill="none" stroke="#ffd43b" stroke-width="18"/>
          <path d="M97 19 A65 65 0 0 1 140 80" fill="none" stroke="#51cf66" stroke-width="18"/>
          <path d="M10 80 A65 65 0 0 1 140 80" fill="none" stroke="${K}" stroke-width="3"/>
          <g class="needle" id="needle" style="transform:rotate(-90deg)"><path d="M75 80 L72 26 L78 26 Z" fill="${K}"/></g>
          <circle cx="75" cy="80" r="8" fill="${K}"/>
        </svg>
        <div><div style="font-size:12px;text-transform:uppercase">Final approval rating</div><div class="gauge-num" id="appr">0%</div>
        <div style="font-size:12px">Cred ${stats.cred} · Pop ${stats.pop} · Buzz ${stats.media}</div></div>
      </div>
    </div>
    <div class="panel verdict">
      <h3>The Verdict</h3>
      <div class="verdict-top"><div class="verdict-cust">${personSVG(c.look, cexpr)}</div><div class="verdict-bubble"><b>${esc(c.name)}:</b> "${esc(line)}"</div></div>
      <div class="score-rows">${sc.rows.map(([n, v, m]) => `<div class="score-row"><span>${n}</span><div class="score-bar"><i data-w="${(v / m) * 100}"></i></div><b>${v}/${m}</b></div>`).join('')}</div>
      ${sc.notes.length ? `<ul class="notes">${sc.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="notes" style="padding:0">Flawless order. Not a single note.</p>'}
      <div class="total"><div><div style="font-size:12px;text-transform:uppercase">Order score</div><span class="big" id="total">0</span><span style="font-size:22px">/100</span></div><div class="rank">${rankFor(t)}</div></div>
      <div class="station-foot"><button class="btn" id="to-title">🏠 Title</button><button class="btn btn-big btn-go" id="next-day">Next Customer ▶</button></div>
    </div>
  </div>`;
  $('#hud-clock').textContent = fmtTime(S.elapsed);
  const stage = $('#stage');
  SFX.whoosh();
  setTimeout(() => {
    stage.classList.add('open');
    setTimeout(() => {
      $$('.score-bar i').forEach(i => i.style.width = i.dataset.w + '%');
      $('#needle').style.transform = `rotate(${-90 + appr * 1.8}deg)`;
      countUp($('#appr'), appr, '%'); countUp($('#total'), t, '');
      if (t >= 60) { SFX.cheer(); confetti($('#confetti')); } else SFX.sad();
    }, 900);
  }, 250);
  $('#next-day').onclick = () => { SFX.click(); startDay(S.day + 1); };
  $('#to-title').onclick = () => { SFX.click(); showTitle(); };
}
function countUp(node, to, suffix) {
  const t0 = performance.now(), dur = 1400;
  const f = t => { const k = Math.min(1, (t - t0) / dur); node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function confetti(cv) {
  const ctx = cv.getContext('2d'), W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight;
  const cols = ['#e63946', '#2f6fde', '#ffd23f', '#3ccf6e', '#fff', '#8e44ad'];
  const ps = Array.from({ length: 160 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .45, vx: (Math.random() - .5) * 12, vy: -Math.random() * 13 - 4, r: Math.random() * 6 + 4, c: rand(cols), a: Math.random() * 6, va: (Math.random() - .5) * .4 }));
  const t0 = performance.now();
  const f = t => {
    ctx.clearRect(0, 0, W, H);
    ps.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
    if (t - t0 < 3800) requestAnimationFrame(f); else ctx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(f);
}

/* ================= GAME FLOW ================= */
let clockT;
function startDay(day) {
  store.set('pp-day', day);
  S = freshState(day);
  lastStats = { cred: 50, pop: 50, media: 50 };
  $('#hud-day').textContent = day;
  $('#hud-clock').textContent = '0:00';
  renderTicket(); $('#ticket').classList.remove('show');
  updateMeters();
  clearInterval(clockT);
  clockT = setInterval(() => { if (S.orderTaken && !S.served) $('#hud-clock').textContent = fmtTime(Math.round((Date.now() - S.startTime) / 1000)); }, 500);
  goStation(0);
}
function showTitle() {
  clearInterval(clockT); clearInterval(spinTimer);
  $('#ticket').classList.remove('show');
  $('#play-screen').classList.remove('active');
  $('#title-screen').classList.add('active');
  const crew = [
    { hair: 'swoop', hairColor: '#f2c94c', skin: '#ffdbb4', outfit: 'suit', acc: 'pin', party: 'Republican', eyes: 'round' },
    { hair: 'big', hairColor: '#8e44ad', skin: '#a96c43', outfit: 'red', acc: 'headset', party: 'Independent', eyes: 'lashes' },
    { hair: 'buzz', hairColor: '#2b1d14', skin: '#f1c27d', outfit: 'flannel', acc: 'cowboy', party: 'Democrat', eyes: 'round' }];
  $('#title-crew').innerHTML = crew.map((p, i) => personSVG(p, ['smug', 'happy', 'shock'][i])).join('');
  const best = store.get('pp-best', 0);
  $('#title-best').textContent = best ? `🏆 Best order score: ${best}/100` : '';
}
function play() {
  SFX.init(); SFX.fanfare();
  $('#title-screen').classList.remove('active');
  $('#play-screen').classList.add('active');
  startDay(store.get('pp-day', 0) + 1);
}

/* ================= WIRING ================= */
$('#play-btn').onclick = play;
$('#howto-btn').onclick = () => { SFX.init(); SFX.click(); modal(`<h2>How to Play</h2>
  <p>You run a campaign factory. Customers walk in with an order for the politician they want. Build it fast and build it right.</p>
  <ol>
    <li><b>🎫 Order:</b> Read the customer's request. It's pinned to your ticket (🎫 button, top right).</li>
    <li><b>🧑‍💼 Build:</b> Style your politician, then pick the party, personality and slogan the ticket asks for.</li>
    <li><b>📰 Headline Machine:</b> Browse or pull the lever. Stamp up to 3 <i>real</i> headlines that match the ticket's topics.</li>
    <li><b>🥤 Blender:</b> Drag in the ingredients the ticket wants and skip the one it bans. HOLD the button and release in the green zone.</li>
    <li><b>🎤 Spin Doctor:</b> Answer a reporter about a real news event. Accurate answers earn the most credibility. Made-up claims tank it.</li>
    <li><b>🏛️ Serve:</b> The curtain rises and you get a score out of 100.</li>
  </ol>
  <p>Watch the Credibility, Popularity and Media Buzz meters. They set your politician's final approval rating.</p>`); };
$('#sources-btn').onclick = () => { SFX.init(); SFX.click(); modal(`<h2>Headline Sources</h2>
  <p>Every headline in the machine is a real news story from Nov. 4–11, 2026. Summaries stick to the facts in each story. The 🎭 "campaign consequences" and every character are fictional. Headlines live in <code>headlines.js</code>.</p>
  ${HEADLINES.map(h => `<div class="src-item"><b>${esc(h.headline)}</b>${esc(h.outlet)} · ${esc(h.date)} · <a href="${esc(h.url)}" target="_blank" rel="noopener">source ↗</a></div>`).join('')}`); };
$('.modal-close').onclick = () => { SFX.click(); closeModal(); };
$('#modal').onclick = e => { if (e.target.id === 'modal') closeModal(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('#ticket').classList.remove('show'); } });
$('#ticket-btn').onclick = () => { SFX.click(); $('#ticket').classList.toggle('show'); };
$$('.mute-btn').forEach(b => b.onclick = () => { SFX.muted = !SFX.muted; store.set('pp-muted', SFX.muted); SFX.init(); syncMute(); if (!SFX.muted) SFX.ding(); });
syncMute();
showTitle();
})();
