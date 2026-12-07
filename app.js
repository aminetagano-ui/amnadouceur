/* Amna Douceur — prototype interactif (mobile + desktop) */
(function () {
'use strict';

/* ---------- utilitaires ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const money = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' F CFA';
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const waLink = (txt) => `https://wa.me/${CONTACT.wa}` + (txt ? `?text=${encodeURIComponent(txt)}` : '');
const KEY = 'amna-douceur-demo-v2';

const DEFAULT = {
  user: null, account: null, cart: {}, favs: [], diag: {}, cheap: false,
  deliv: {}, pay: 'cod', orders: [], lastOrder: null,
  rem: { on: false, channel: 'WhatsApp', freq: 'Chaque jour', time: '07:00' },
  reviews: {}, filters: { q: '', seg: 'all', need: 'all', budget: 'all', tex: 'all' },
};
let S = load();
function load() {
  try { const r = localStorage.getItem(KEY); if (r) return Object.assign(JSON.parse(JSON.stringify(DEFAULT)), JSON.parse(r)); } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT));
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
let chat = [];          // conversation de l'assistante (non conservée)
let timers = [];
let otpErrorShown = false;

/* ---------- icônes et visuels ---------- */
const ICON = {
  back:'<path d="M15 5l-7 7 7 7" />', heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.600-7 10-7 10z"/>',
  bag:'<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8a3 3 0 016 0"/>', search:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
  chev:'<path d="M9 6l6 6-6 6"/>', check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>', close:'<path d="M6 6l12 12M18 6L6 18"/>',
  shop:'<path d="M4 9l1.500-4h13L20 9"/><path d="M5 9v10h14V9"/><path d="M9 19v-5h6v5"/>',
  diag:'<path d="M12 3c3 3 5 5.500 5 9a5 5 0 01-10 0c0-3.500 2-6 5-9z"/>',
  journal:'<path d="M5 5h10a3 3 0 013 3v11H8a3 3 0 01-3-3V5z"/><path d="M9 9h5M9 13h5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>',
  send:'<path d="M4 12l16-8-6 16-3-7-7-1z"/>', wa:'<path d="M4 20l1.300-4.200A8 8 0 118 19l-4 1z"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
const star = on => `<svg class="star ${on ? 'on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.800L12 16.800 6.800 19.600l1-5.800L3.500 9.700l5.900-.8L12 3.500z"/></svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} sur 5">${[1,2,3,4,5].map(i => star(i <= Math.round(n))).join('')}</span>`;

const FLOWER = `<svg class="flower" viewBox="0 0 40 40" aria-hidden="true"><g fill="#D81B60"><ellipse cx="20" cy="12" rx="5.500" ry="9"/><ellipse cx="20" cy="12" rx="5.500" ry="9" transform="rotate(60 20 22)"/><ellipse cx="20" cy="12" rx="5.500" ry="9" transform="rotate(-60 20 22)"/></g><circle cx="20" cy="22" r="4" fill="#FFB3CC"/><path d="M20 26c0 6-2 9-7 11" stroke="#8C2D5B" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const logo = (size = 'md') => `<span class="logo logo-${size}"><img src="assets/img/logo.png" alt="Amna Douceur" width="1741" height="824"></span>`;

function art(p, cls = '', decorative = false) {
  return `<div class="art ${cls}"><img src="assets/img/${p.id}.jpg" alt="${decorative ? '' : esc(p.name)}" loading="lazy" decoding="async"></div>`;
}
function heroArt() {
  return `<div class="hero-art" aria-hidden="true"><div class="ha-bg"></div>
    <div class="ha ha1">${art(BY_ID.karite)}</div><div class="ha ha2">${art(BY_ID.serum)}</div><div class="ha ha3">${art(BY_ID.baobab)}</div></div>`;
}

/* ---------- état dérivé ---------- */
const firstName = () => (S.user && S.user.name ? S.user.name.trim().split(/\s+/)[0] : '');
const cartCount = () => Object.values(S.cart).reduce((a, b) => a + b, 0);
const cartSub = () => Object.entries(S.cart).reduce((a, [id, q]) => a + BY_ID[id].price * q, 0);
const isFav = id => S.favs.includes(id);
function reviewsOf(id) {
  const own = S.reviews[id] || [];
  return (id === 'karite' ? SEED_REVIEWS : []).concat(own);
}
function avg(list) { return list.length ? list.reduce((a, r) => a + r.stars, 0) / list.length : 0; }
const fr1 = n => n.toFixed(1).replace('.', ',');

/* ---------- toasts, modales ---------- */
function toast(msg) {
  let box = $('#toasts'); if (!box) return;
  box.innerHTML = '';
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2400); setTimeout(() => t.remove(), 2900);
}
function modal(html, onClose) {
  const m = $('#modal'); m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false;
  m._close = onClose; const f = $('button, a, input', m); if (f) f.focus();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; if (m._close) { const c = m._close; m._close = null; c(); } }

/* ---------- navigation ---------- */
function go(r) { if (location.hash.slice(1) === r) render(); else location.hash = r; }
function parseRoute() { const h = location.hash.slice(1) || 'splash'; const i = h.indexOf('-'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 1)]; }

const NAV = [['shop', 'Boutique', 'shop'], ['diag', 'Diagnostic gratuit', 'diag'], ['journal', 'Journal & Conseils', 'journal'], ['account', 'Mon compte', 'user']];
const NAVMAP = { home:'shop', shop:'shop', product:'shop', review:'shop', favorites:'fav', cart:'cart', delivery:'cart', payment:'cart',
  diag:'diag', diagwho:'diag', diagtexture:'diag', diagneed:'diag', diagbudget:'diag', diagrhythm:'diag', result:'diag', routine:'diag',
  journal:'journal', article:'journal', account:'account', orders:'account', tracking:'account', confirmed:'account', reminders:'account', help:'account', assistant:'account' };
const NAVGO = { shop:'home', diag:'diag', journal:'journal', account:'account' };
const BARE = ['splash', 'intro', 'promise', 'login', 'signup', 'code'];
const BACK = { product:'shop', review:'product', favorites:'home', cart:'home', delivery:'cart', payment:'delivery', diag:'home', diagwho:'diag', diagtexture:'diagwho', diagneed:'diagtexture',
  diagbudget:'diagneed', diagrhythm:'diagbudget', result:'diagrhythm', routine:'result', article:'journal', orders:'account', tracking:'orders', reminders:'account', help:'account', assistant:'home', shop:'home' };
const TITLE = { shop:'Tous nos soins', favorites:'Mes favoris', cart:'Mon panier', delivery:'Livraison', payment:'Paiement', diag:'Introduction', diagwho:'Votre diagnostic', diagtexture:'Votre diagnostic', diagneed:'Votre diagnostic',
  diagbudget:'Votre diagnostic', diagrhythm:'Votre diagnostic', result:'Votre résultat', routine:'Votre routine', journal:'Journal & Conseils', article:'Cheveux secs', account:'Mon compte', orders:'Mes commandes',
  tracking:'Suivi de commande', reminders:'Mes rappels', help:'Aide et contact', assistant:'Assistante Amna', review:'Donner mon avis', confirmed:'Commande confirmée', product:'' };

/* ---------- briques HTML ---------- */
const btn = (label, attrs = '', cls = '') => `<button class="btn ${cls}" ${attrs}>${label}</button>`;
const field = (id, label, value = '', extra = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" value="${esc(value)}" ${extra}><p class="err" id="${id}-err" role="alert"></p></div>`;
function favBtn(id) { return `<button class="fav ${isFav(id) ? 'on' : ''}" data-act="fav" data-id="${id}" aria-label="${isFav(id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}" aria-pressed="${isFav(id)}">${icon('heart')}</button>`; }
function card(p) {
  return `<article class="pcard"><a class="pc-link" href="#product-${p.id}">${art(p, '', true)}
    <h3>${esc(p.name)}</h3><p class="pc-sub">${esc(p.sub)}${p.sub.includes('ml') ? '' : ' · ' + p.size}</p></a>
    <div class="pc-foot"><strong>${money(p.price)}</strong><button class="mini" data-act="add" data-id="${p.id}" aria-label="Ajouter ${esc(p.name)} au panier">${icon('plus')}</button></div>${favBtn(p.id)}</article>`;
}
function filterProducts() {
  const f = S.filters, q = norm(f.q.trim());
  return PRODUCTS.filter(p => {
    if (f.seg !== 'all' && p.who !== f.seg) return false;
    if (f.need !== 'all' && !p.needs.includes(f.need)) return false;
    if (f.tex !== 'all' && !p.tex.includes(f.tex)) return false;
    if (f.budget === 'b25' && p.price > 2500) return false;
    if (f.budget === 'b30' && p.price !== 3000) return false;
    if (f.budget === 'b35' && p.price < 3500) return false;
    if (q && !norm([p.name, p.sub, p.tag, p.desc, p.ingr, p.benefits.join(' ')].join(' ')).includes(q)) return false;
    return true;
  });
}
function shopList() {
  const list = filterProducts(), c = SEG_COPY[S.filters.seg], seg = S.filters.seg;
  const active = S.filters.q || S.filters.need !== 'all' || S.filters.tex !== 'all' || S.filters.budget !== 'all';
  const img = seg !== 'all' ? `<img src="assets/img/seg-${seg}.jpg" alt="" decoding="async">` : '';
  const head = active ? `<h2 class="count">${list.length} résultat${list.length > 1 ? 's' : ''}</h2>` : `<div class="segbox ${seg !== 'all' ? 'has-img' : ''}"><div><h2 class="count">${c.count(list.length)}</h2><p class="muted">${c.text}</p></div>${img}</div>`;
  if (!list.length) return `${head}<div class="empty"><p><strong>Aucun soin ne correspond.</strong></p><p class="muted">Essayez un autre mot ou retirez un filtre.</p>${btn('Effacer la recherche et les filtres', 'data-act="clearfilters"', 'ghost')}</div>`;
  return `${head}<div class="grid">${list.map(card).join('')}</div>`;
}
const select = (key, opts, cur) => `<select class="pill-select ${cur !== 'all' ? 'set' : ''}" data-filter="${key}" aria-label="${{ need:'Besoin', budget:'Budget', tex:'Texture' }[key]}">${opts.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

function split(visual, body, cls = '') { return `<div class="split ${cls}"><div class="split-visual" aria-hidden="true">${visual}</div><div class="split-body">${body}</div></div>`; }
const dots = n => `<div class="dots" aria-hidden="true">${[0, 1].map(i => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</div>`;

/* ---------- vues ---------- */
const V = {};

V.splash = () => `<div class="splash"><div class="sp-bg" style="background-image:url(assets/img/seg-femme.jpg)"></div><div class="sp-veil"></div>
  <div class="sp-desk-art"><img class="sp-prod" src="assets/img/serum.jpg" alt="Sérum naturel Amna Douceur" decoding="async"></div>
  <div class="sp-content"><div class="sp-logo">${logo('xl')}</div><h1 class="sp-tag">La caresse végétale qui sublime vos cheveux</h1><p class="kicker">SOINS NATURELS · DAKAR</p></div>
  <div class="sp-cta">${btn('Entrer dans la douceur', 'data-go="intro"', 'primary lg')}</div></div>`;

V.intro = () => split(`<img class="intro-img" src="assets/img/seg-femme.jpg" alt="" decoding="async">`, `<div class="stack"><p class="kicker">01 / UNE ROUTINE QUI VOUS RESSEMBLE</p><h1>Vos cheveux.<br>Votre routine.</h1>
  <p class="lead">En 2 minutes, découvrez les gestes et soins adaptés à vos cheveux. Pour elle, pour lui, pour les petits.</p><p class="badge-line">Gratuit · 0 F CFA</p>${dots(0)}
  <div class="push actions">${btn('Découvrir les soins naturels', 'data-go="promise"', 'primary lg')}${btn('Passer et explorer', 'data-go="home"', 'ghost lg')}</div></div>`);

V.promise = () => split(`<div class="trio">${['karite', 'baobab', 'nere'].map(i => `<img src="assets/img/${i}.jpg" alt="" decoding="async">`).join('')}</div>`, `<div class="stack"><p class="kicker">02 / LE MEILLEUR DE LA NATURE</p><h1>Des racines d’ici.<br>De la douceur pour tous.</h1>
  <p class="lead">Karité nourrissant, néré délicat, baobab précieux. Des essentiels naturels à prix doux.</p>
  <div class="note-card"><strong>Wave · Orange Money · À la livraison</strong><span>Livraison à Dakar et environs</span></div>${dots(1)}
  <div class="push actions">${btn('Créer mon compte', 'data-go="signup"', 'primary lg')}${btn('J’ai déjà un compte', 'data-go="login"', 'ghost lg')}</div></div>`);

const authVisual = `<img class="auth-img" src="assets/img/seg-femme.jpg" alt="" decoding="async">`;
const authTop = back => `<div class="auth-top"><a class="icbtn" href="#${back}" aria-label="Retour">${icon('back')}</a>${logo('sm')}</div>`;
const routineNote = `<div class="note-card"><strong>Votre routine, toujours avec vous</strong><span>Diagnostic enregistré, suivi des commandes et favoris réunis au même endroit.</span></div>`;
V.login = () => split(authVisual, `<form class="stack" id="f-login" novalidate>${authTop('promise')}<p class="kicker">HEUREUSE DE VOUS RETROUVER</p><h1>Votre douceur<br>commence ici.</h1>
  <p class="lead">Connectez-vous pour retrouver votre routine et vos commandes.</p>
  ${field('phone', 'Téléphone', S.account ? S.account.phone : '+221 77 123 45 67', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="+221 77 123 45 67"')}
  <p class="hint">Nous vous envoyons un code à 6 chiffres par SMS ou WhatsApp. Pas de mot de passe à retenir.</p>
  ${routineNote}<p class="demo-note">Mode présentation · informations préremplies</p>
  <div class="push actions">${btn('Recevoir mon code', 'type="submit"', 'primary lg')}${btn('Créer un compte', 'type="button" data-go="signup"', 'ghost lg')}</div></form>`, 'auth');

V.signup = () => split(authVisual, `<form class="stack" id="f-signup" novalidate>${authTop('promise')}<p class="kicker">BIENVENUE CHEZ AMNA DOUCEUR</p><h1>Faisons connaissance.</h1><p class="lead">Une routine naturelle, pensée pour vous.</p>
  ${field('name', 'Prénom et nom', S.account ? S.account.name : 'Aïssatou Ndiaye', 'autocomplete="name" placeholder="Aïssatou Ndiaye"')}
  ${field('phone', 'Téléphone', S.account ? S.account.phone : '+221 77 123 45 67', 'type="tel" inputmode="tel" autocomplete="tel"')}
  <p class="hint">Nous vous envoyons un code à 6 chiffres par SMS ou WhatsApp. Pas de mot de passe à retenir.</p>
  <div class="note-card consent"><label class="check"><input type="checkbox" id="consent" checked><span>Je souhaite créer mon compte.</span></label><p class="err" id="consent-err" role="alert"></p>
  <span>Mes données servent à mon compte et à ma commande. Aucun diagnostic médical.</span></div><p class="demo-note">Mode présentation · informations fictives</p>
  <div class="push actions">${btn('Recevoir mon code', 'type="submit"', 'primary lg')}${btn('J’ai déjà un compte', 'type="button" data-go="login"', 'ghost lg')}</div></form>`, 'auth');

V.code = () => {
  const ph = (S.pending && S.pending.phone) || '+221 77 123 45 67';
  return split(authVisual, `<form class="stack" id="f-code" novalidate>${authTop(S.pending && S.pending.from === 'signup' ? 'signup' : 'login')}<p class="kicker">VÉRIFICATION</p><h1>Entrez votre code</h1><p class="lead">Code envoyé au ${esc(ph)}</p>
  <div class="otp" role="group" aria-label="Code à 6 chiffres">${[0, 1, 2, 3, 4, 5].map(i => `<input class="otp-i" inputmode="numeric" maxlength="1" autocomplete="${i ? 'off' : 'one-time-code'}" aria-label="Chiffre ${i + 1}">`).join('')}</div>
  <p class="err" id="otp-err" role="alert"></p><p class="hint" id="resend">Renvoyer le code dans 00:30</p><p class="demo-note">Mode présentation · code fictif 472 000</p>
  <div class="push actions">${btn('Valider mon code', 'type="submit"', 'primary lg')}${btn('Modifier mon numéro', `type="button" data-go="${S.pending && S.pending.from === 'signup' ? 'signup' : 'login'}"`, 'ghost lg')}</div></form>`, 'auth');
};

V.home = () => {
  const hi = firstName(), fav = S.favs.length ? ` (${S.favs.length})` : '';
  const tile = k => [['femme', 'Femme'], ['homme', 'Homme'], ['enfant', 'Enfant']].map(([k, l]) => `<button class="tile" data-act="seg" data-seg="${k}"><img src="assets/img/tile-${k}.jpg" alt="" loading="lazy" decoding="async"><span class="tile-t"><strong>${l}</strong><em>Voir les soins</em></span></button>`).join('');
  return `<div class="home"><section class="hero"><div class="hero-text"><p class="kicker">LA DOUCEUR, AU NATUREL</p>
    <h1>Bonjour${hi ? ' ' + esc(hi) : ''},<br>prenez soin de vos racines.</h1></div>
    <div class="hero-img"><img class="hero-m" src="assets/img/seg-femme.jpg" alt="" decoding="async"><img class="hero-d" src="assets/img/brume.jpg" alt="Collection Amna Douceur" decoding="async"></div>
    <div class="cta-card"><h2>Et si on parlait de vos cheveux ?</h2><p>2 minutes pour une routine adaptée.<br>Diagnostic gratuit · 0 F CFA</p>${btn('Faire mon diagnostic', 'data-go="diag"', 'primary')}</div></section>
    <section><h2 class="sec">Pour toute la famille</h2><div class="tiles">${tile()}</div></section>
    <div class="essrow"><section class="es1"><div class="sec-row"><h2 class="sec">Vos essentiels</h2><a class="link" href="#shop">Tout voir →</a></div><div class="grid">${['karite', 'baobab', 'nere', 'serum'].map((i, n) => card(BY_ID[i]).replace('class="pcard"', n > 1 ? 'class="pcard d-only"' : 'class="pcard"')).join('')}</div></section>
    <section class="es2"><h2 class="sec">À découvrir aussi</h2><div class="grid">${HOME_DISCOVER.map(i => card(BY_ID[i])).join('')}</div></section></div>
    <a class="wide-link" href="#favorites">${icon('heart')}<span>Retrouver mes favoris${fav}</span>${icon('chev')}</a>
    <p class="trust">Dakar &amp; environs · Paiements locaux sécurisés</p></div>`;
};

V.shop = () => {
  const f = S.filters;
  return `<div class="shop"><p class="kicker">VOTRE BOUTIQUE NATURELLE</p><h1>Le meilleur des plantes, à prix doux.</h1>
  <div class="search">${icon('search')}<input id="q" type="search" value="${esc(f.q)}" placeholder="Rechercher un soin, un ingrédient…" aria-label="Rechercher un soin, un ingrédient" autocomplete="off"></div>
  <div class="seg" role="tablist">${[['all', 'Tous'], ['femme', 'Femme'], ['homme', 'Homme'], ['enfant', 'Enfant']].map(([k, l]) => `<button role="tab" aria-selected="${f.seg === k}" class="${f.seg === k ? 'on' : ''}" data-act="segset" data-seg="${k}">${l}</button>`).join('')}</div>
  <div class="filters">${select('need', NEEDS, f.need)}${select('budget', BUDGETS, f.budget)}${select('tex', TEXTURES, f.tex)}</div>
  <div id="list" aria-live="polite">${shopList()}</div>
  <a class="wide-link" href="#favorites">${icon('heart')}<span>Voir mes favoris</span>${icon('chev')}</a><p class="trust">Des soins de 2 000 à 4 000 F CFA</p></div>`;
};

V.product = id => {
  const p = BY_ID[id]; if (!p) return '<p>Produit introuvable.</p>';
  const rv = reviewsOf(id), a = avg(rv);
  return `<div class="product" data-qty="1"><div class="pd-visual">${art(p, 'big')}</div>
  <div class="pd-body"><div class="tags"><span class="tagp">${esc(p.tag)}</span><span class="tagp dark">${esc(p.who.charAt(0).toUpperCase() + p.who.slice(1))}</span></div><h1>${esc(p.name)}</h1><div class="pd-meta"><span class="muted">${p.size} · Tous types de cheveux</span><strong class="price">${money(p.price)}</strong></div>
  <div class="qty-row"><span>Quantité</span><div class="stepper"><button data-act="pqty" data-d="-1" aria-label="Moins">${icon('minus')}</button><output id="pq" aria-live="polite">1</output><button data-act="pqty" data-d="1" aria-label="Plus">${icon('plus')}</button></div></div>
  <p class="lead">${p.desc}</p>
  <div class="note-card"><strong>Amna Douceur · ${esc(p.name)} · ${p.size}</strong><span>« La caresse végétale qui sublime vos cheveux »</span></div>
  <div class="info"><h2>Les bienfaits</h2><ul class="ticks">${p.benefits.map(b => `<li>${b}</li>`).join('')}</ul></div>
  <div class="info"><h2>Le geste douceur</h2><p>${p.gesture}</p></div>
  <div class="info"><h2>Ingrédients</h2><p>${p.ingr} Liste indicative, à confirmer avec la fiche finale du produit.</p></div>
  <div class="info"><h2>Avis des clientes</h2>${rv.length ? `<p class="rating">${stars(a)} <strong>${fr1(a)} / 5</strong> · ${rv.length} avis</p>${rv.map(r => `<blockquote class="review">${stars(r.stars)}<strong>${esc(r.name)}${r.city ? ' · ' + esc(r.city) : ''}</strong><p>${esc(r.text)}</p>${r.demo ? '<small>Avis d’exemple · démonstration</small>' : ''}</blockquote>`).join('')}` : '<p class="muted">Pas encore d’avis. Soyez la première à partager votre expérience.</p>'}
  <a class="btn ghost" href="#review-${id}">Donner mon avis</a></div>
  <div class="pd-actions"><button class="btn ghost" data-act="fav" data-id="${id}" aria-pressed="${isFav(id)}">${icon('heart')} ${isFav(id) ? 'Dans mes favoris' : 'Retrouver dans mes favoris'}</button>
  ${btn(`Ajouter au panier · <span id="ptot">${money(p.price)}</span>`, `data-act="addqty" data-id="${id}"`, 'primary lg')}</div></div></div>`;
};

V.review = id => {
  const p = BY_ID[id]; if (!p) return '';
  return `<form class="narrow stack" id="f-review" data-id="${id}" novalidate><p class="kicker">${esc(p.name.toUpperCase())}</p><h1>Votre avis compte</h1><p class="lead">Quelques mots suffisent pour aider d'autres personnes à choisir leur soin.</p>
  <fieldset class="rate"><legend>Votre note</legend><div class="rate-row" role="radiogroup" aria-label="Votre note">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="false" data-act="rate" data-v="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}">${star(false)}</button>`).join('')}</div><p class="err" id="rate-err" role="alert"></p></fieldset>
  ${field('rname', 'Votre prénom', firstName(), 'placeholder="Ex. Fatou" autocomplete="given-name"')}
  <div class="field"><label for="rtext">Votre avis</label><textarea id="rtext" rows="4" placeholder="Racontez votre expérience avec ce soin…"></textarea><p class="err" id="rtext-err" role="alert"></p></div>
  <p class="hint">Votre avis sera relu avant publication.</p>${btn('Envoyer mon avis', 'type="submit"', 'primary lg')}</form>`;
};

V.favorites = () => {
  const list = S.favs.map(i => BY_ID[i]).filter(Boolean);
  return `<div class="narrow-wide"><p class="kicker">VOS COUPS DE CŒUR</p><h1>Un peu de douceur, mis de côté.</h1><p class="lead">Retrouvez vos essentiels pour votre prochaine routine.</p>
  ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<div class="empty"><p><strong>Aucun favori pour l'instant.</strong></p><p class="muted">Touchez le cœur d'un soin pour le retrouver ici.</p></div>`}
  <div class="tip"><h2>Le duo des longueurs souples</h2><p>Une noisette de karité, puis quelques gouttes de baobab pour sceller l’hydratation.</p></div>
  ${btn('Continuer mes découvertes', 'data-go="shop"', 'primary lg')}</div>`;
};

function cartLines() {
  return Object.entries(S.cart).map(([id, q]) => { const p = BY_ID[id]; return `<div class="line">${art(p, 'thumb')}<div class="ln-info"><strong>${esc(p.name)}</strong><span class="muted">${p.size} · Quantité : ${q}</span><div class="ln-act"><div class="stepper sm"><button data-act="qty" data-id="${id}" data-d="-1" aria-label="Moins ${esc(p.name)}">${icon('minus')}</button><output>${q}</output><button data-act="qty" data-id="${id}" data-d="1" aria-label="Plus ${esc(p.name)}">${icon('plus')}</button></div><button class="link sm" data-act="remove" data-id="${id}">Retirer</button></div></div>
    <div class="ln-side"><strong>${money(p.price * q)}</strong></div></div>`; }).join('');
}
function summary(withFee) {
  const sub = cartSub(), fee = sub ? DELIVERY_FEE : 0;
  return `<div class="sum"><div><span>Sous-total</span><strong>${money(sub)}</strong></div><div><span>Livraison · Dakar</span><strong>${sub ? money(fee) : '—'}</strong></div><div class="tot"><span>Total à régler</span><strong>${money(sub + fee)}</strong></div></div>`;
}
V.cart = () => {
  const n = cartCount();
  if (!n) return `<div class="narrow-wide"><p class="kicker">VOTRE SÉLECTION</p><h1>Votre panier est vide.</h1><p class="lead">Ajoutez un soin ou laissez-vous guider par le diagnostic gratuit.</p><div class="row">${btn('Voir les soins', 'data-go="shop"', 'primary')}${btn('Faire mon diagnostic', 'data-go="diag"', 'ghost')}</div></div>`;
  return `<div class="cart"><div><p class="kicker">VOTRE SÉLECTION</p><h1>Votre routine,<br>prête à commander.</h1><div class="lines">${cartLines()}</div></div>
  <aside class="aside"><h2>Récapitulatif</h2>${summary()}<p class="hint">Tarif de démonstration · Dakar et environs</p>${btn(`Passer commande · ${money(cartSub() + DELIVERY_FEE)}`, 'data-go="delivery"', 'primary lg')}<button class="link" data-go="shop">Continuer mes achats</button></aside></div>`;
};

V.delivery = () => {
  if (!cartCount()) return V.cart();
  const d = S.deliv; const u = S.user || {};
  const hoods = ['Dakar · Plateau', 'Dakar · Médina', 'Dakar · Sacré-Cœur 3', 'Dakar · Ouakam', 'Dakar · Yoff', 'Dakar · Parcelles Assainies', 'Guédiawaye', 'Pikine', 'Thiaroye', 'Keur Massar', 'Rufisque'];
  return `<form class="narrow stack" id="f-deliv" novalidate><p class="kicker">COMMANDE · 1 / 2</p><h1>Où vous livrer ?</h1><p class="lead">Dakar et environs, au plus près de vous.</p>
  ${field('dname', 'Destinataire', d.name || u.name || '', 'autocomplete="name"')}${field('dphone', 'Téléphone', d.phone || u.phone || '', 'type="tel" inputmode="tel" autocomplete="tel"')}
  <div class="field"><label for="dhood">Ville / Quartier</label><input id="dhood" list="hoods" value="${esc(d.hood || '')}" placeholder="Ex. Dakar · Sacré-Cœur 3"><datalist id="hoods">${hoods.map(h => `<option value="${h}">`).join('')}</datalist><p class="err" id="dhood-err" role="alert"></p></div>
  ${field('daddr', 'Adresse et repère', d.addr || '', 'placeholder="Ex. Villa 24, près de la pharmacie"')}
  <div class="sum compact"><div><span>Frais de livraison</span><strong>${money(DELIVERY_FEE)}</strong></div></div>
  <p class="demo-note">Adresse fictive et tarif de démonstration. Livraison estimée sous 24 à 48 h après confirmation.</p>
  ${btn('Continuer vers le paiement', 'type="submit"', 'primary lg')}</form>`;
};

const PAYS = [['cod', 'Paiement à la livraison'], ['wave', 'Wave'], ['om', 'Orange Money']];
V.payment = () => {
  if (!cartCount()) return V.cart();
  const sub = cartSub(), tot = sub + DELIVERY_FEE;
  return `<div class="narrow stack"><p class="kicker">COMMANDE · 2 / 2</p><h1>À votre façon.</h1><p class="lead">Choisissez votre moyen de paiement.</p>
  <div class="opts" role="radiogroup" aria-label="Moyen de paiement">${PAYS.map(([k, l]) => `<button class="opt ${S.pay === k ? 'on' : ''}" role="radio" aria-checked="${S.pay === k}" data-act="pay" data-v="${k}"><i></i><span>${l}</span></button>`).join('')}</div>
  <div class="sum"><div><span>Panier · ${cartCount()} article${cartCount() > 1 ? 's' : ''}</span><strong>${money(sub)}</strong></div><div><span>Livraison · Dakar</span><strong>${money(DELIVERY_FEE)}</strong></div><div class="tot"><span>Total à régler</span><strong>${money(tot)}</strong></div></div>
  <p class="demo-note">Présentation interactive : aucun débit ni commande réelle. Wave et Orange Money sont simulés.</p>
  ${btn(`Confirmer · ${money(tot)}`, 'data-act="confirmpay"', 'primary lg')}</div>`;
};

V.confirmed = () => {
  const o = S.lastOrder; if (!o) return `<div class="narrow stack"><h1>Aucune commande en cours.</h1>${btn('Voir les soins', 'data-go="shop"', 'primary')}</div>`;
  return `<div class="narrow stack center"><div class="okc">${icon('check')}</div><h1>Merci ${esc(firstName() || o.deliv.name.split(' ')[0])} !</h1><p class="lead">Votre commande a bien été reçue. La douceur arrive bientôt chez vous.</p>
  <div class="recap"><p class="kicker">COMMANDE N° ${o.id}</p><div><span>Total</span><strong>${money(o.total)}</strong></div><div><span>Paiement</span><strong>${esc(payLabel(o.pay))}</strong></div><div><span>Livraison</span><strong>${esc(o.deliv.hood)}<br>${esc(o.deliv.addr)}</strong></div></div>
  <p class="lead sm">Nous préparons votre dose de douceur. Vous retrouverez chaque étape dans le suivi de votre commande.</p>
  ${btn('Activer mes rappels', 'data-go="reminders"', 'ghost')}${btn('Suivre ma commande', 'data-go="tracking"', 'primary lg')}<button class="link" data-go="home">Retour à la boutique</button><p class="demo-note">Commande de démonstration · aucun paiement effectué</p></div>`;
};
const payLabel = k => (PAYS.find(p => p[0] === k) || [0, k])[1];

V.orders = () => {
  if (!S.orders.length) return `<div class="narrow-wide"><p class="kicker">VOS ACHATS, EN TOUTE SÉRÉNITÉ</p><h1>Mes commandes</h1><div class="empty"><p><strong>Aucune commande pour l'instant.</strong></p><p class="muted">Vos commandes apparaîtront ici avec leur suivi.</p></div>${btn('Voir les soins', 'data-go="shop"', 'primary lg')}</div>`;
  return `<div class="narrow-wide"><p class="kicker">VOS ACHATS, EN TOUTE SÉRÉNITÉ</p><h1>Mes commandes</h1><p class="lead">Une nouvelle dose de douceur est en route vers votre quotidien.</p>
  ${S.orders.slice().reverse().map(o => `<div class="order"><span class="pill">${STEPS[o.status][0]}</span><strong>${o.id}</strong><p>${o.items.length} soin${o.items.length > 1 ? 's' : ''} · ${o.items.reduce((a, i) => a + i.qty, 0)} article${o.items.reduce((a, i) => a + i.qty, 0) > 1 ? 's' : ''}</p><p class="price">${money(o.total)}</p><p class="muted">Livraison incluse · ${esc(o.deliv.hood)}</p><button class="link" data-act="track" data-id="${o.id}">Voir le suivi →</button></div>`).join('')}
  <div class="tip"><h2>Et maintenant ?</h2><p>Suivez la réception, la préparation et la livraison de votre commande depuis cet espace.</p></div>${btn('Continuer mes achats', 'data-go="shop"', 'ghost')}</div>`;
};
const STEPS = [['Commande reçue', 'Votre sélection a bien été enregistrée.'], ['Préparation', 'Vos soins seront emballés avec attention.'], ['En livraison', 'Un livreur vous contactera avant son arrivée.'], ['Livrée', 'À vous les petits rituels douceur.']];
V.tracking = () => {
  const o = S.orders.find(x => x.id === S.trackId) || S.orders[S.orders.length - 1];
  if (!o) return V.orders();
  return `<div class="narrow stack"><p class="kicker">COMMANDE ${o.id}</p><h1>On prépare votre douceur.</h1><div class="recap"><div><span>Adresse</span><strong>${esc(o.deliv.hood)}<br>${esc(o.deliv.addr)}</strong></div><div><span>Estimation</span><strong>24 à 48 h après confirmation</strong></div></div>
  <ol class="steps">${STEPS.map((s, i) => `<li class="${i < o.status ? 'done' : i === o.status ? 'cur' : ''}"><i>${i < o.status ? icon('check') : '0' + (i + 1)}</i><div><strong>${s[0]}</strong><span>${s[1]}</span></div></li>`).join('')}</ol>
  <p class="demo-note">Suivi de démonstration · statut initial « Reçue »</p>
  ${o.status < 3 ? btn('Avancer le statut (démo)', `data-act="advance" data-id="${o.id}"`, 'ghost') : ''}${btn('Retour à la boutique', 'data-go="home"', 'primary lg')}</div>`;
};

/* diagnostic */
V.diag = () => `<div class="narrow stack"><div class="art diag-img"><img src="assets/img/seg-femme.jpg" alt="" loading="lazy"></div><p class="kicker">LE PREMIER GESTE, C’EST VOUS ÉCOUTER</p><h1>Apprenons à connaître vos cheveux.</h1><p class="lead">Un diagnostic gratuit pour une routine simple et adaptée à votre quotidien.</p>
  <ol class="nums"><li><b>01</b>5 questions, environ 2 minutes</li><li><b>02</b>Pour femmes, hommes et enfants</li><li><b>03</b>Une routine sans obligation d’achat</li></ol>
  <p class="hint">Ce guide cosmétique ne remplace pas un avis médical. En cas d’irritation persistante, consultez un professionnel.</p>${btn('Commencer · Gratuit · 0 F CFA', 'data-go="diagwho"', 'primary lg')}</div>`;
function diagStep(key) {
  const d = DIAG[key], cur = S.diag[key];
  return `<div class="narrow stack" data-diag="${key}"><p class="kicker">VOTRE DIAGNOSTIC · ${d.step} / 5</p><div class="progress" role="progressbar" aria-label="Progression du diagnostic" aria-valuemin="1" aria-valuemax="5" aria-valuenow="${d.step}"><i style="width:${d.step * 20}%"></i></div>
  <h1>${d.title}</h1><p class="lead">${d.sub}</p><div class="opts" role="radiogroup" aria-label="${esc(d.title)}">${d.opts.map(([v, l]) => `<button class="opt ${cur === v ? 'on' : ''}" role="radio" aria-checked="${cur === v}" data-act="dpick" data-key="${key}" data-v="${v}"><i></i><span>${l}</span></button>`).join('')}</div>
  <p class="hint">${d.note}</p><p class="err" id="dg-err" role="alert"></p><div class="row">${btn('Retour', `data-go="${BACK['diag' + key]}"`, 'ghost')}${btn(d.step === 5 ? 'Découvrir mon résultat' : 'Continuer', `data-act="dnext" data-key="${key}"`, 'primary grow')}</div></div>`;
}
V.diagwho = () => diagStep('who'); V.diagtexture = () => diagStep('texture'); V.diagneed = () => diagStep('need'); V.diagbudget = () => diagStep('budget'); V.diagrhythm = () => diagStep('rhythm');
const NEXT = { who:'diagtexture', texture:'diagneed', need:'diagbudget', budget:'diagrhythm', rhythm:'result' };
const diagDone = () => ['who', 'texture', 'need', 'budget', 'rhythm'].every(k => S.diag[k]);
V.result = () => {
  if (!diagDone()) return `<div class="narrow stack"><h1>Il manque quelques réponses.</h1><p class="lead">Terminez le diagnostic pour obtenir votre résultat.</p>${btn('Reprendre mon diagnostic', 'data-go="diag"', 'primary')}</div>`;
  const d = S.diag;
  return `<div class="narrow stack"><span class="tagp fit">Bilan illustratif</span><h1>Votre rituel douceur prend forme.</h1><p class="lead">Un exemple de routine pour découvrir les soins Amna Douceur.</p>
  <div class="recap"><h2>Exemple · profil capillaire</h2><div><span>Routine pour</span><strong>${LABELS.who[d.who]}</strong></div><div><span>Votre texture</span><strong>${LABELS.texture[d.texture]}</strong></div><div><span>Votre priorité</span><strong>${LABELS.need[d.need]}</strong></div><div><span>Votre rythme</span><strong>${LABELS.rhythm[d.rhythm]}</strong></div></div>
  <div class="tip"><h2>3 gestes pour commencer</h2><p>Nettoyer délicatement, nourrir les longueurs, puis préserver l’hydratation. Ajustez les quantités à votre texture.</p></div>
  <p class="hint">Conseil cosmétique indicatif, sans diagnostic médical.</p><div class="row">${btn('Reprendre mon diagnostic', 'data-act="restart"', 'ghost')}${btn('Découvrir ma routine', 'data-go="routine"', 'primary grow')}</div></div>`;
};
V.routine = () => {
  if (!diagDone()) return V.result();
  const r = buildRoutine(S.diag, S.cheap), total = r.reduce((a, x) => a + BY_ID[x.id].price, 0), cap = BUDGET_CAP[S.diag.budget], over = r.some(x => BY_ID[x.id].price > cap);
  return `<div class="routine"><div><p class="kicker">VOTRE ROUTINE</p><h1>Trois gestes.<br>Une nouvelle douceur.</h1><p class="lead">Votre sélection naturelle, à adopter à votre rythme et selon vos besoins.</p>
  ${r.map(x => { const p = BY_ID[x.id]; return `<a class="rstep" href="#product-${p.id}">${art(p, 'thumb')}<div><p class="kicker">${x.role}</p><strong>${esc(p.name)}</strong><span class="muted">${money(p.price)} · ${p.size}</span><p>${p.rtip}</p></div></a>`; }).join('')}</div>
  <aside class="aside"><h2>Votre routine complète</h2><div class="sum"><div><span>Total · 3 soins</span><strong>${money(total)}</strong></div><div><span>Fréquence</span><strong>${FREQ[S.diag.rhythm]}</strong></div><div><span>Votre budget</span><strong>${BUDGET_TEXT[S.diag.budget]}</strong></div></div>
  ${over ? '<p class="hint">Certains soins dépassent un peu votre budget : touchez « Voir des soins moins chers ».</p>' : ''}
  ${S.cheap ? btn('Revenir à la sélection recommandée', 'data-act="cheap"', 'ghost') : btn('Voir des soins moins chers', 'data-act="cheap"', 'ghost')}
  <p class="hint">Pour les enfants : application par un adulte. Testez chaque soin sur une petite zone avant utilisation.</p>${btn('Ajouter ma routine au panier', 'data-act="addroutine"', 'primary lg')}</aside></div>`;
};

/* journal */
V.journal = () => `<div class="narrow-wide"><p class="kicker">LE JOURNAL AMNA</p><h1>Les bons gestes, tout naturellement.</h1><p class="lead">Des conseils simples pour aimer vos cheveux au quotidien.</p>
  <a class="feature" href="#article"><div class="ft-art"><img src="assets/img/seg-femme.jpg" alt="" loading="lazy"></div><div class="ft-body"><p class="kicker">À LA UNE · 4 MIN DE LECTURE</p><h2>Cheveux secs : 3 gestes qui changent tout</h2><p>Une routine simple, de l’eau aux pointes.</p><span class="link">Lire le conseil →</span></div></a>
  <h2 class="sec">Les petits gestes douceur</h2><div class="two"><button class="tip btnlike" data-act="seg" data-seg="enfant"><h3>Pour les petits</h3><p>Démêlez par sections, en commençant par les pointes.</p></button><button class="tip btnlike" data-act="seg" data-seg="homme"><h3>Pour lui</h3><p>Massez doucement le cuir chevelu du bout des doigts.</p></button></div>
  ${btn('Trouver ma routine', 'data-go="diag"', 'primary lg')}</div>`;
V.article = () => `<article class="narrow stack"><p class="kicker">${ARTICLE.kicker}</p><h1>${ARTICLE.title}</h1><p class="muted">${ARTICLE.by}</p><p class="lead">${ARTICLE.lead}</p>
  ${ARTICLE.steps.map(s => `<section class="info"><h2>${s[0]}</h2><p>${s[1]}</p></section>`).join('')}<div class="tip"><h2>${ARTICLE.warn[0]}</h2><p>${ARTICLE.warn[1]}</p></div>${btn('Découvrir le baume de karité', 'data-go="product-karite"', 'primary lg')}</article>`;

/* compte */
V.account = () => {
  const u = S.user; const row = (r, t, s) => `<button class="menu-row" data-go="${r}"><span><strong>${t}</strong><em>${s}</em></span>${icon('chev')}</button>`;
  return `<div class="narrow stack"><p class="kicker">VOTRE ESPACE DOUCEUR</p><div class="greet"><h1>Bonjour${u ? ' ' + esc(firstName()) : ''}.</h1>${u ? `<p class="muted">${esc(u.phone)}${S.deliv.hood ? ' · ' + esc(S.deliv.hood) : ''}</p>` : '<p class="lead">Connectez-vous pour retrouver vos commandes et votre routine.</p>'}
  <p class="lead">Votre routine naturelle vous attend.</p></div><div class="menu">${row('orders', 'Mes commandes →', 'Retrouver et suivre mes achats')}${row(diagDone() ? 'result' : 'diag', 'Mon diagnostic →', 'Retrouver mes réponses et mon bilan')}${row(diagDone() ? 'routine' : 'diag', 'Ma routine →', 'Les gestes à adopter au quotidien')}${row('favorites', 'Mes favoris →', 'Mes soins mis de côté')}${row('reminders', 'Mes rappels', 'Activer ou modifier mes messages')}${row('help', 'Aide et contact', 'WhatsApp, téléphone, adresse')}</div>
  ${u ? btn('Se déconnecter', 'data-act="logout"', 'ghost') : btn('Me connecter', 'data-go="login"', 'primary')}<p class="demo-note">Compte de présentation · données fictives</p><button class="link sm" data-act="reset">Recommencer la démonstration à zéro</button></div>`;
};
const TIMES = ['07:00', '12:00', '18:00', '19:00', '20:00', '21:00'];
V.reminders = () => {
  const r = S.rem; const chips = (key, list) => `<div class="chips ${r.on ? '' : 'off'}" role="radiogroup">${list.map(v => `<button class="chip ${r[key] === v ? 'on' : ''}" role="radio" aria-checked="${r[key] === v}" data-act="remset" data-key="${key}" data-v="${v}" ${r.on ? '' : 'disabled'}>${v}</button>`).join('')}</div>`;
  return `<div class="narrow stack"><p class="kicker">VOS RAPPELS</p><h1>Gardez votre routine, sans y penser.</h1><p class="lead">Un petit message vous rappelle votre soin. Vous pouvez arrêter à tout moment.</p>
  <div class="switch-row"><div><strong>Activer les rappels</strong><span>Messages courts, jamais de publicité</span></div><button class="switch ${r.on ? 'on' : ''}" role="switch" aria-checked="${r.on}" data-act="remtoggle" aria-label="Activer les rappels"><i></i></button></div>
  <h2 class="sec sm">Où les recevoir ?</h2>${chips('channel', ['WhatsApp', 'SMS'])}<h2 class="sec sm">À quelle fréquence ?</h2>${chips('freq', ['Chaque jour', '3 fois par semaine', 'Chaque semaine'])}<h2 class="sec sm">À quelle heure ?</h2>${chips('time', TIMES)}
  <p class="demo-note">Mode présentation · aucun message réel envoyé</p>${btn('Enregistrer mes rappels', 'data-act="remsave"', 'primary lg')}</div>`;
};
V.help = () => `<div class="narrow stack"><p class="kicker">BESOIN D'AIDE ?</p><h1>Aide et contact</h1>
  <a class="contact" href="${waLink('Bonjour Amna Douceur, j’ai une question.')}" target="_blank" rel="noopener"><span class="ci">${icon('wa')}</span><span><strong>WhatsApp</strong><em>${CONTACT.waText} · questions, conseils et commandes</em></span>${icon('chev')}</a>
  <a class="contact" href="mailto:${CONTACT.email}"><span class="ci">${icon('send')}</span><span><strong>E-mail</strong><em>${CONTACT.email}</em></span>${icon('chev')}</a>
  <div class="contact"><span class="ci">${icon('shop')}</span><span><strong>Adresse</strong><em>${CONTACT.addr}</em></span></div>
  <div class="contact"><span class="ci">${icon('bag')}</span><span><strong>Paiement</strong><em>Wave, Orange Money ou à la livraison</em></span></div>
  <button class="contact" data-act="legal"><span class="ci">${icon('journal')}</span><span><strong>Informations</strong><em>Mentions légales · confidentialité</em></span>${icon('chev')}</button>
  <p class="hint">Amna Douceur · conseil cosmétique, pas un avis médical.</p>${btn('Discuter avec l’assistante', 'data-go="assistant"', 'primary lg')}</div>`;

/* assistante */
const QUICK = ['Mes cheveux sont secs, que faire ?', 'Mes cheveux cassent', 'Quels soins pour mon enfant ?', 'Livraison et paiement'];
function bubble(m) {
  if (m.typing) return '<div class="msg bot"><div class="av">A</div><div class="bub typing" aria-label="Amna écrit"><i></i><i></i><i></i></div></div>';
  return `<div class="msg ${m.from}">${m.from === 'bot' ? '<div class="av">A</div>' : ''}<div class="bub">${esc(m.text)}${m.acts ? `<div class="acts">${m.acts.map(a => a.url ? `<a class="chip" href="${a.url}" target="_blank" rel="noopener">${a.l}</a>` : `<button class="chip" data-go="${a.go}">${a.l}</button>`).join('')}</div>` : ''}</div></div>`;
}
V.assistant = () => {
  if (!chat.length) chat = [{ from: 'bot', text: 'Bonjour ! Je suis Amna. Posez-moi une question simple sur l’hydratation, la casse ou votre routine.' }];
  return `<div class="chat"><h1 class="sr">Assistante Amna</h1><div class="chat-head"><div class="av lg">A</div><div><strong>Amna · assistante cheveux</strong><span>Réponses simples, en quelques secondes</span></div></div>
  <div class="msgs" id="msgs" aria-live="polite">${chat.map(bubble).join('')}</div>
  <div class="quick" id="quick">${QUICK.map(q => `<button class="chip" data-act="ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  <form class="composer" id="f-chat" autocomplete="off"><input id="cin" placeholder="Écrire votre question…" aria-label="Votre question" maxlength="300"><button class="send" aria-label="Envoyer">${icon('send')}</button></form>
  <p class="hint c">Conseil cosmétique, pas un avis médical. Pour un souci de cuir chevelu persistant, consultez un professionnel.</p><a class="link center" href="${waLink('Bonjour Amna Douceur, j’aimerais un conseil.')}" target="_blank" rel="noopener">Continuer sur WhatsApp</a></div>`;
};
const ACTS = { diag: { l: 'Faire le diagnostic', go: 'diag' }, shop: { l: 'Voir les soins', go: 'shop' }, routine: { l: 'Ma routine', go: 'routine' }, wa: { l: 'Continuer sur WhatsApp', url: waLink('Bonjour Amna Douceur, j’aimerais un conseil.') }, ship: { l: 'Aide et contact', go: 'help' } };
function answer(t) {
  const s = norm(t), m = re => re.test(s);
  if (m(/bonjour|salut|coucou|bonsoir|hello/)) return ['Bonjour ! Dites-moi ce qui vous préoccupe : sécheresse, casse, démêlage, routine… Je vous réponds simplement.', ['diag', 'shop']];
  if (m(/merci/)) return ['Avec plaisir ! Prenez soin de vos cheveux, tout en douceur.', ['shop']];
  if (m(/enfant|bebe|petit|fille|fils/)) return ['Pour les enfants, choisissez des gestes très doux : le shampooing doux enfant, le lait capillaire câlin et le démêlant sans rinçage. L’application se fait par un adulte, et on teste d’abord sur une petite zone.', ['shop', 'diag']];
  if (m(/demangeaison|irrit|pellicule|plaie|rougeur|chute|tombent|boutons|allerg/)) return ['Pour une irritation, des démangeaisons ou une chute importante, arrêtez le produit et demandez l’avis d’un professionnel de santé. Je ne peux pas poser de diagnostic. Pour le confort au quotidien, des gestes doux (lavage délicat, massage léger) aident.', ['ship', 'wa']];
  if (m(/casse|cassent|fragile|fourche|pointes/)) return ['Pour limiter la casse : démêlez doucement des pointes vers les racines, hydratez régulièrement et protégez vos longueurs la nuit (foulard ou taie en satin). Le baume de karité puis quelques gouttes d’huile de baobab sont un bon duo.', ['diag', 'shop']];
  if (m(/sec|seche|secheresse|hydrat|ternes|rugueu/)) return ['Hydratez d’abord avec un soin léger, puis scellez avec un corps gras comme le karité. Faites-le après chaque lavage. Le diagnostic gratuit vous donne une routine adaptée.', ['diag', 'shop', 'routine']];
  if (m(/demel|noeud|emmel/)) return ['Démêlez sur cheveux humides, par sections, avec les doigts ou un peigne large, en commençant par les pointes. Le soin quotidien ou la brume douceur peuvent faciliter le geste.', ['shop', 'diag']];
  if (m(/prix|combien|cout|budget|cher|tarif/)) return ['Nos soins coûtent de 2 000 à 4 000 F CFA. Le diagnostic vous propose une routine selon votre budget, sans obligation d’achat.', ['diag', 'shop']];
  if (m(/livraison|livrer|delai|expedi/)) return [`Nous livrons à Dakar et environs sous 24 à 48 h après confirmation. Frais de livraison (démo) : ${money(DELIVERY_FEE)}.`, ['ship', 'shop']];
  if (m(/paiement|payer|wave|orange|money|cash|livraison/)) return ['Vous pouvez payer avec Wave, Orange Money ou à la livraison.', ['ship', 'shop']];
  if (m(/routine|diagnostic|conseil|quoi utiliser|par ou commencer/)) return ['Le plus simple : faites le diagnostic gratuit (2 minutes). Vous obtenez une routine en 3 gestes adaptée à votre texture, votre priorité et votre budget.', ['diag', 'routine']];
  if (m(/karite|baobab|nere|serum|brume|soin|produit/)) return ['Voici tous nos soins naturels : karité, baobab, néré, sérums, brumes… Filtrez par besoin, budget ou texture pour trouver le bon.', ['shop', 'diag']];
  return ['Je n’ai pas bien compris. Essayez avec un mot simple : sécheresse, casse, démêlage, prix, livraison… Ou continuez la conversation sur WhatsApp.', ['diag', 'wa']];
}
function ask(text) {
  text = text.trim(); if (!text) return;
  chat.push({ from: 'me', text }); chat.push({ typing: true }); refreshChat();
  const q = $('#quick'); if (q) q.hidden = true;
  const [reply, acts] = answer(text);
  setTimeout(() => { chat = chat.filter(m => !m.typing); chat.push({ from: 'bot', text: reply, acts: acts.map(k => ACTS[k]) }); refreshChat(); }, 650);
}
function refreshChat() { const b = $('#msgs'); if (!b) return; b.innerHTML = chat.map(bubble).join(''); b.scrollTop = b.scrollHeight; }

/* ---------- gabarit général ---------- */
function chrome(route, param, body) {
  const nav = NAVMAP[route] || '', n = cartCount();
  const back = BACK[route] ? (route === 'review' ? `product-${param}` : BACK[route]) : '';
  const title = route === 'product' ? (BY_ID[param] ? BY_ID[param].name : '') : (TITLE[route] || '');
  const links = NAV.map(([k, l]) => `<a href="#${NAVGO[k]}" class="${nav === k ? 'on' : ''}" ${nav === k ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  const tabs = NAV.map(([k, l, ic]) => `<a href="#${NAVGO[k]}" class="${nav === k ? 'on' : ''}" ${nav === k ? 'aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('');
  return `<a class="skip" href="#main">Aller au contenu</a>
  <div class="banner" role="region" aria-label="Informations de livraison">Livraison à Dakar et environs · Diagnostic gratuit · Wave, Orange Money et paiement à la livraison</div>
  <header class="top"><div class="top-d"><a class="brand" href="#home" aria-label="Amna Douceur, accueil">${logo('sm')}</a><nav class="nav" aria-label="Navigation principale">${links}</nav>
    <div class="nav-r"><a href="#favorites" class="${nav === 'fav' ? 'on' : ''}">Favoris${S.favs.length ? ` (${S.favs.length})` : ''}</a><a href="#cart" class="${nav === 'cart' ? 'on' : ''}">Panier (<span class="cart-count">${n}</span>)</a></div></div>
    <div class="top-m">${back ? `<a class="icbtn" href="#${back}" aria-label="Retour">${icon('back')}</a>` : '<a class="brand" href="#home" aria-label="Accueil">' + logo('xs') + '</a>'}<strong class="tt">${esc(title)}</strong>
    <div class="top-m-r"><a class="icbtn rel ${nav === 'fav' ? 'on' : ''}" href="#favorites" aria-label="Mes favoris">${icon('heart')}</a><a class="icbtn rel ${nav === 'cart' ? 'on' : ''}" href="#cart" aria-label="Mon panier, ${n} article${n > 1 ? 's' : ''}">${icon('bag')}<b class="cart-count badge-n" ${n ? '' : 'hidden'}>${n}</b></a></div></div></header>
  <main id="main" tabindex="-1" class="main r-${route}">${body}</main>
  ${route !== 'assistant' && !BARE.includes(route) ? `<aside aria-label="Assistante Amna"><a class="mascot${['product','review','cart','delivery','payment','confirmed','tracking','result','routine','help','reminders','diag','diagwho','diagtexture','diagneed','diagbudget','diagrhythm'].includes(route) ? ' no-m' : ''}" href="#assistant" aria-label="Discuter avec l’assistante Amna"><span class="m-bub">Une question ?</span><span class="m-face">${FLOWER}</span></a></aside>` : ''}
  <nav class="tabs" aria-label="Navigation">${tabs}</nav>
  <footer class="foot"><div class="foot-g"><div><div class="foot-logo">${logo('sm')}</div><p>La caresse végétale qui sublime vos cheveux.</p><p class="dim">Soins naturels pour cheveux crépus, bouclés et ondulés.</p></div>
    <div><h2 class="h4">Contact</h2><p><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp : ${CONTACT.waText}</a></p><p>E-mail : <a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p><p>Adresse : ${CONTACT.addr}</p></div>
    <div><h2 class="h4">Liens utiles</h2><p><a href="#shop">Boutique</a></p><p><a href="#diag">Diagnostic gratuit</a></p><p><a href="#journal">Journal &amp; Conseils</a></p><p><a href="#account">Mon compte</a></p></div>
    <div><h2 class="h4">Paiement et livraison</h2><p>Wave</p><p>Orange Money</p><p>Paiement à la livraison</p><p>Livraison à Dakar et environs</p></div></div>
    <div class="foot-b"><span>© 2026 Amna Douceur · Projet de démonstration</span><button class="link light" data-act="legal">Mentions légales · Politique de confidentialité</button></div></footer>`;
}

/* ---------- rendu ---------- */
function render() {
  timers.forEach(clearInterval); timers = [];
  const [route, param] = parseRoute();
  const fn = V[route] || V.home, r = V[route] ? route : 'home';
  const body = fn(param);
  const app = $('#app');
  document.body.dataset.route = r;
  document.body.dataset.bare = BARE.includes(r) ? '1' : '';
  app.innerHTML = chrome(r, param, body);
  window.scrollTo(0, 0);
  const t = { splash: 'Amna Douceur', product: BY_ID[param] ? BY_ID[param].name : 'Soin' }[r] || TITLE[r] || 'Amna Douceur';
  document.title = (r === 'splash' ? '' : t + ' · ') + 'Amna Douceur';
  after(r, param);
}
function after(r, param) {
  if (r === 'assistant') { const b = $('#msgs'); if (b) b.scrollTop = b.scrollHeight; }
  if (r === 'code') {
    let s = 30; const el = $('#resend'); const i = setInterval(() => { s--; if (!el || !document.body.contains(el)) return clearInterval(i);
      if (s <= 0) { clearInterval(i); el.innerHTML = '<button type="button" class="link sm" data-act="resend">Renvoyer le code</button>'; } else el.textContent = 'Renvoyer le code dans 00:' + String(s).padStart(2, '0'); }, 1000); timers.push(i);
    const f = $('.otp-i'); if (f) f.focus();
  }
  if (r === 'product' && !BY_ID[param]) go('shop');
}
function refreshCounts() { const n = cartCount(); $$('.cart-count').forEach(e => { e.textContent = n; if (e.classList.contains('badge-n')) e.hidden = !n; }); }
function updateFavUI() { $$('[data-act="fav"]').forEach(b => { const on = isFav(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (b.classList.contains('btn')) b.innerHTML = `${icon('heart')} ${on ? 'Dans mes favoris' : 'Retrouver dans mes favoris'}`; else b.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris'); }); }

/* ---------- validation ---------- */
function phoneOk(v) { const d = v.replace(/[\s.\-()]/g, '').replace(/^\+?221/, ''); return /^7[05678]\d{7}$/.test(d); }
function setErr(id, msg) { const e = $('#' + id + '-err'); if (e) e.textContent = msg || ''; const i = $('#' + id); if (i) i.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; }

/* ---------- actions ---------- */
function addToCart(id, q = 1) { S.cart[id] = (S.cart[id] || 0) + q; save(); refreshCounts(); }
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); return go(g.dataset.go); }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  switch (act) {
    case 'fav': e.preventDefault(); S.favs = isFav(id) ? S.favs.filter(x => x !== id) : S.favs.concat(id); save(); updateFavUI(); toast(isFav(id) ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
      if (parseRoute()[0] === 'favorites') render(); break;
    case 'add': addToCart(id); toast(BY_ID[id].name + ' ajouté au panier'); break;
    case 'pqty': { const root = $('.product'); const q = Math.min(9, Math.max(1, +root.dataset.qty + +a.dataset.d)); root.dataset.qty = q; $('#pq').textContent = q; $('#ptot').textContent = money(BY_ID[parseRoute()[1]].price * q); break; }
    case 'addqty': { const q = +$('.product').dataset.qty; addToCart(id, q); toast(`${BY_ID[id].name} ajouté au panier${q > 1 ? ' (×' + q + ')' : ''}`); break; }
    case 'qty': { const q = (S.cart[id] || 0) + +a.dataset.d; if (q <= 0) delete S.cart[id]; else S.cart[id] = Math.min(9, q); save(); const y = scrollY; render(); scrollTo(0, y); break; }
    case 'remove': delete S.cart[id]; save(); { const y = scrollY; render(); scrollTo(0, y); } toast('Soin retiré du panier'); break;
    case 'seg': S.filters = Object.assign({}, DEFAULT.filters, { seg: a.dataset.seg }); save(); go('shop'); break;
    case 'segset': S.filters.seg = a.dataset.seg; save(); $$('.seg button').forEach(b => { const on = b === a; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); $('#list').innerHTML = shopList(); break;
    case 'clearfilters': S.filters = Object.assign({}, DEFAULT.filters, { seg: S.filters.seg }); save(); render(); break;
    case 'rate': { const v = +a.dataset.v; $$('.rate-row button').forEach((b, i) => { b.setAttribute('aria-checked', i + 1 === v); b.querySelector('.star').classList.toggle('on', i < v); }); $('.rate-row').dataset.v = v; $('#rate-err').textContent = ''; break; }
    case 'pay': S.pay = a.dataset.v; save(); $$('.opt').forEach(o => { const on = o === a; o.classList.toggle('on', on); o.setAttribute('aria-checked', on); }); break;
    case 'confirmpay': payNow(); break;
    case 'dpick': { S.diag[a.dataset.key] = a.dataset.v; save(); $$('.opt').forEach(o => { const on = o === a; o.classList.toggle('on', on); o.setAttribute('aria-checked', on); }); const er = $('#dg-err'); if (er) er.textContent = ''; break; }
    case 'dnext': { const k = a.dataset.key; if (!S.diag[k]) { $('#dg-err').textContent = 'Choisissez une réponse pour continuer.'; break; } if (k === 'budget') S.cheap = false; go(NEXT[k]); break; }
    case 'restart': S.diag = {}; S.cheap = false; save(); go('diagwho'); break;
    case 'cheap': S.cheap = !S.cheap; save(); render(); break;
    case 'addroutine': { buildRoutine(S.diag, S.cheap).forEach(x => addToCart(x.id)); toast('Routine ajoutée au panier'); go('cart'); break; }
    case 'track': S.trackId = id; save(); go('tracking'); break;
    case 'advance': { const o = S.orders.find(x => x.id === id); if (o && o.status < 3) { o.status++; save(); render(); toast('Statut : ' + STEPS[o.status][0]); } break; }
    case 'remtoggle': S.rem.on = !S.rem.on; save(); { const y = scrollY; render(); scrollTo(0, y); } break;
    case 'remset': S.rem[a.dataset.key] = a.dataset.v; save(); $$(`[data-act="remset"][data-key="${a.dataset.key}"]`).forEach(b => { const on = b === a; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); break;
    case 'remsave': save(); toast(S.rem.on ? `Rappels enregistrés · ${S.rem.channel} · ${S.rem.freq} · ${S.rem.time}` : 'Rappels désactivés'); break;
    case 'logout': S.user = null; save(); toast('Vous êtes déconnectée'); go('splash'); break;
    case 'reset': S = JSON.parse(JSON.stringify(DEFAULT)); chat = []; save(); toast('Démonstration remise à zéro'); go('splash'); break;
    case 'ask': ask(a.dataset.q); break;
    case 'resend': toast('Nouveau code envoyé (fictif : 472 000)'); render(); break;
    case 'legal': modal(`<h2>Mentions légales et confidentialité</h2><p>Amna Douceur est un projet de démonstration. Les mentions légales complètes et la politique de confidentialité seront publiées avec le site final.</p><p>Dans cette démonstration, vos saisies restent dans votre navigateur et ne sont envoyées nulle part.</p><button class="btn primary" data-act="closemodal">Fermer</button>`); break;
    case 'closemodal': closeModal(); break;
    case 'modalpay': closeModal(); finishOrder(); break;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { S.filters.q = t.value; save(); $('#list').innerHTML = shopList(); }
  if (t.classList.contains('otp-i')) {
    t.value = t.value.replace(/\D/g, '').slice(-1); const all = $$('.otp-i'), i = all.indexOf(t);
    if (t.value && all[i + 1]) all[i + 1].focus();
    if (t.value && i === 5) { const f = $('#f-code'); if (f) f.requestSubmit(); }
  }
});
document.addEventListener('keydown', e => {
  if (e.target.classList && e.target.classList.contains('otp-i') && e.key === 'Backspace' && !e.target.value) { const all = $$('.otp-i'), i = all.indexOf(e.target); if (all[i - 1]) { all[i - 1].focus(); all[i - 1].value = ''; } }
});
document.addEventListener('paste', e => {
  if (e.target.classList && e.target.classList.contains('otp-i')) { e.preventDefault(); const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6); $$('.otp-i').forEach((x, i) => x.value = d[i] || ''); const all = $$('.otp-i'); (all[Math.min(d.length, 5)] || all[5]).focus(); if (d.length === 6) $('#f-code').requestSubmit(); }
});
document.addEventListener('change', e => {
  const f = e.target.dataset && e.target.dataset.filter; if (!f) return;
  S.filters[f] = e.target.value; save(); e.target.classList.toggle('set', e.target.value !== 'all'); $('#list').innerHTML = shopList();
});

document.addEventListener('submit', e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'f-login') {
    const v = $('#phone').value; if (!setErr('phone', phoneOk(v) ? '' : 'Entrez un numéro sénégalais valide, par exemple +221 77 123 45 67.')) return;
    S.pending = { phone: v.trim(), from: 'login' }; save(); go('code');
  }
  if (id === 'f-signup') {
    const n = $('#name').value.trim(), v = $('#phone').value; let ok = true;
    ok = setErr('name', n.length >= 2 ? '' : 'Entrez votre prénom et votre nom.') && ok; ok = setErr('phone', phoneOk(v) ? '' : 'Entrez un numéro sénégalais valide, par exemple +221 77 123 45 67.') && ok;
    const c = $('#consent').checked; $('#consent-err').textContent = c ? '' : 'Cochez la case pour créer votre compte.'; if (!ok || !c) return;
    S.account = { name: n, phone: v.trim() }; S.pending = { phone: v.trim(), from: 'signup', name: n }; save(); go('code');
  }
  if (id === 'f-code') {
    const code = $$('.otp-i').map(i => i.value).join(''), er = $('#otp-err');
    if (code.length < 6) { er.textContent = 'Entrez les 6 chiffres du code.'; return; }
    if (code !== DEMO_CODE) { er.textContent = 'Code incorrect. En mode présentation, le code est 472 000.'; $$('.otp-i').forEach(i => i.value = ''); $('.otp-i').focus(); return; }
    const p = S.pending || {}; S.user = { name: p.name || (S.account && S.account.name) || 'Aïssatou Ndiaye', phone: p.phone || '+221 77 123 45 67' }; save(); toast('Bienvenue ' + firstName() + ' !'); go('home');
  }
  if (id === 'f-review') {
    const v = +($('.rate-row').dataset.v || 0), n = $('#rname').value.trim(), t = $('#rtext').value.trim(); let ok = true;
    $('#rate-err').textContent = v ? '' : 'Touchez une étoile pour donner votre note.'; ok = !!v;
    ok = setErr('rname', n ? '' : 'Entrez votre prénom.') && ok; $('#rtext-err').textContent = t.length >= 5 ? '' : 'Écrivez quelques mots (5 caractères minimum).'; ok = ok && t.length >= 5; if (!ok) return;
    const pid = e.target.dataset.id; (S.reviews[pid] = S.reviews[pid] || []).push({ name: n, stars: v, text: t }); save(); toast('Merci pour votre avis !'); go('product-' + pid);
  }
  if (id === 'f-deliv') {
    const n = $('#dname').value.trim(), p = $('#dphone').value, h = $('#dhood').value.trim(), a = $('#daddr').value.trim(); let ok = true;
    ok = setErr('dname', n.length >= 2 ? '' : 'Entrez le nom du destinataire.') && ok; ok = setErr('dphone', phoneOk(p) ? '' : 'Entrez un numéro sénégalais valide.') && ok;
    ok = setErr('dhood', h ? '' : 'Choisissez ou saisissez votre quartier.') && ok; ok = setErr('daddr', a.length >= 3 ? '' : 'Ajoutez une adresse ou un repère.') && ok; if (!ok) return;
    S.deliv = { name: n, phone: p.trim(), hood: h, addr: a }; save(); go('payment');
  }
  if (id === 'f-chat') { const i = $('#cin'); const v = i.value; i.value = ''; ask(v); }
});

function payNow() {
  if (!S.deliv.name) return go('delivery');
  const tot = cartSub() + DELIVERY_FEE;
  if (S.pay === 'cod') return finishOrder();
  const nm = S.pay === 'wave' ? 'Wave' : 'Orange Money';
  modal(`<h2>Simulation ${nm}</h2><p>Dans la vraie application, vous valideriez le paiement de <strong>${money(tot)}</strong> dans ${nm}. Ici, rien n’est débité.</p><div class="row">${btn('Annuler', 'data-act="closemodal"', 'ghost')}${btn("J’ai validé le paiement", 'data-act="modalpay"', 'primary grow')}</div>`);
}
function finishOrder() {
  const n = S.orders.length + 1, items = Object.entries(S.cart).map(([id, qty]) => ({ id, qty })), sub = cartSub();
  const o = { id: 'AD-2026-' + String(n).padStart(3, '0'), items, sub, fee: DELIVERY_FEE, total: sub + DELIVERY_FEE, pay: S.pay, deliv: Object.assign({}, S.deliv), status: 0 };
  S.orders.push(o); S.lastOrder = o; S.trackId = o.id; S.cart = {}; save(); go('confirmed');
}

window.addEventListener('hashchange', render);
document.addEventListener('DOMContentLoaded', render);
if (document.readyState !== 'loading') render();
})();
