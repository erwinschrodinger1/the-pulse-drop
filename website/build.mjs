// Builds the static website into website/dist: home, legal pages (rendered from the app's own
// lib/legal.ts, so the site never drifts from the app), account deletion and a 404 that also
// catches shared request/event links. Run with `npm run website:build`; host dist/ anywhere.
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(here, 'dist');

const SITE_URL = (
  process.env.EXPO_PUBLIC_SHARE_URL ?? 'https://thepulsedrop.nirjalbhurtel.com.np'
).replace(/\/$/, '');

// Not on Google Play yet (medical apps need an organisation account), so the APK is
// attached to each GitHub release under this fixed name; /latest/ always points at the newest.
const RELEASES = 'https://github.com/erwinschrodinger1/the-pulse-drop/releases';
const APK_URL = `${RELEASES}/latest/download/the-pulse-drop.apk`;

// lib/legal.ts is TypeScript with one app import; compile it and hand it the site URL.
function loadLegal() {
  const source = readFileSync(join(root, 'lib/legal.ts'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const module = { exports: {} };
  const nodeRequire = createRequire(import.meta.url);
  const require = (id) =>
    id === '@/lib/share' ? { SHARE_URL: SITE_URL } : nodeRequire(id);
  new Function('require', 'module', 'exports', outputText)(
    require,
    module,
    module.exports,
  );
  return module.exports;
}

const { legalDoc, CONTACT_EMAIL } = loadLegal();

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );

const icons = {
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  shield:
    '<path d="M12 3l7 3v5c0 5-3.4 8.6-7 10-3.6-1.4-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  drop: '<path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z"/>',
  calendar:
    '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  heart:
    '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
};
const icon = (name, tone = '') =>
  `<div class="icon ${tone}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></div>`;

function page({ path, title, description, body, script = '' }) {
  const url = `${SITE_URL}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE_URL}/assets/logo-with-text.png">
<meta name="theme-color" content="#F6F8FC">
<link rel="icon" type="image/png" href="/assets/heart-drop.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Mukta:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/"><img src="/assets/logo-main.png" alt="">the pulse drop</a>
    <nav class="site-nav" aria-label="Main">
      <a href="/#how">How it works</a>
      <a href="/#privacy">Privacy</a>
      <a href="/#faq">FAQ</a>
      <a href="/#download">Download</a>
    </nav>
  </div>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <span>© ${new Date().getFullYear()} the pulse drop · free and non-profit</span>
    <nav aria-label="Footer">
      <a href="/privacy/">Privacy</a>
      <a href="/terms/">Terms</a>
      <a href="/credits/">How credits work</a>
      <a href="/delete-account/">Delete account</a>
      <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>
    </nav>
  </div>
</footer>
${script}
</body>
</html>
`;
}

const home = page({
  path: '/',
  title: 'the pulse drop: find blood donors nearby',
  description:
    'A free, non-profit app that connects families who need blood with verified, willing donors nearby in Nepal. Phone numbers stay private until a donor chooses to help.',
  body: `
<section class="hero">
  <div class="wrap">
    <div>
      <p class="tagline">a drop of blood, a pulse of life</p>
      <h1>When someone nearby needs blood, you'll know first.</h1>
      <p class="lead">the pulse drop connects families who need blood with willing donors close by. Every request is verified, and your phone number stays private until you choose to help.</p>
      <div class="actions">
        <a class="button" href="${APK_URL}">Download for Android</a>
        <a class="button secondary" href="#download">How to install</a>
      </div>
    </div>
    <div class="hero-art"><img src="/assets/logo-with-text.png" alt="the pulse drop logo: a heart with a drop of blood"></div>
  </div>
</section>

<section class="band" id="why">
  <div class="wrap">
    <div class="section-head">
      <span class="eyebrow">Why we're building this</span>
      <h2>Finding blood shouldn't depend on who you know.</h2>
      <p class="lead">When a patient needs blood, families often spend hours calling relatives and posting on social media. Requests can't be checked, phone numbers spread everywhere, and the right donor living ten minutes away may never hear about it.</p>
    </div>
    <div class="grid three">
      <div class="card">${icon('pin')}<h3>Reach the right donors, fast</h3><p>Only donors with a compatible blood group who are eligible to give are alerted, nearest first. The search widens step by step, from 5 km up to 30 km, until enough people say yes.</p></div>
      <div class="card">${icon('shield', 'ok')}<h3>Trust every request</h3><p>Requests come from identity-verified people with a doctor's requisition, and our team reviews each one before any donor is alerted.</p></div>
      <div class="card">${icon('lock')}<h3>Keep people safe</h3><p>Phone numbers are shared only between a family and the donors who accept. A donor's home location is never shown, only an approximate distance.</p></div>
    </div>
  </div>
</section>

<section id="how">
  <div class="wrap">
    <div class="section-head">
      <span class="eyebrow">How it works</span>
      <h2>From request to donation in four steps.</h2>
    </div>
    <ol class="steps">
      <li><h3>A family asks</h3><p>A verified person posts the patient's blood group, units, hospital and the doctor's requisition. Our team checks it.</p></li>
      <li><h3>Donors nearby hear</h3><p>Compatible, eligible donors close to the hospital get a notification on their phone.</p></li>
      <li><h3>A donor says yes</h3><p>Once a donor accepts, both sides see each other's name and phone number to arrange the visit.</p></li>
      <li><h3>Life saved, thanks given</h3><p>The family confirms the donation. The donor earns credits and sees when they can safely give again.</p></li>
    </ol>
  </div>
</section>

<section class="band">
  <div class="wrap grid two">
    <div class="card">${icon('calendar')}<h3>Blood drives</h3><p>Verified organisers can host blood donation drives. Donors nearby hear about new drives, mark that they're going and get a reminder the day before. At the drive, scanning a donor's ID card logs the donation.</p></div>
    <div class="card">${icon('heart', 'coral')}<h3>Credits, never money</h3><p>Credits are a thank-you for giving blood and helping others give. They have no cash value and can't be bought or sold. Partner organisations may offer rewards as part of their social responsibility. <a href="/credits/">How credits work</a></p></div>
  </div>
</section>

<section id="privacy">
  <div class="wrap">
    <div class="section-head">
      <span class="eyebrow">Our privacy promise</span>
      <h2>Built to protect donors and families.</h2>
    </div>
    <div class="grid three">
      <div class="card"><h3>Your number stays yours</h3><p>No one sees your phone number until you accept a request, and then only that family does.</p></div>
      <div class="card"><h3>Your home stays hidden</h3><p>Others only ever see how far away you are, in kilometres. We never track your location in the background.</p></div>
      <div class="card"><h3>No ads, no selling</h3><p>We never sell your data or use it for advertising. You can delete your account and everything in it at any time.</p></div>
    </div>
    <p style="margin-top:24px"><a href="/privacy/">Read the full privacy policy</a></p>
  </div>
</section>

<section class="band" id="faq">
  <div class="wrap">
    <div class="section-head"><span class="eyebrow">Questions</span><h2>Good to know</h2></div>
    <div class="grid two">
      <div class="card"><h3>Is it free?</h3><p>Yes, for everyone. the pulse drop is non-profit. Blood donation through the app is always voluntary and unpaid. Nobody may ask for or offer money for blood.</p></div>
      <div class="card"><h3>Who can donate?</h3><p>As general guidance: aged 18 to 60, weighing at least 45 kg, and at least three months since your last donation. The hospital or blood bank always screens donors and makes the final decision.</p></div>
      <div class="card"><h3>Is it a medical service?</h3><p>No. We help people find each other. In an emergency, also contact the hospital and its blood bank directly.</p></div>
      <div class="card"><h3>Which languages?</h3><p>The app works in English and Nepali, and starts in Nepal. More languages and places can follow.</p></div>
    </div>
  </div>
</section>

<section id="download">
  <div class="wrap">
    <div class="section-head">
      <span class="eyebrow">Download</span>
      <h2>Get the app for Android.</h2>
      <p class="lead">the pulse drop isn't on Google Play yet, so you install it straight from us. It's free and takes a minute.</p>
    </div>
    <ol class="steps">
      <li><h3>Download</h3><p>On your Android phone, tap <a href="${APK_URL}">Download the app</a> to get <strong>the-pulse-drop.apk</strong>.</p></li>
      <li><h3>Allow the install</h3><p>Open the file. If Android asks, allow your browser or Files app to install apps, just for this once.</p></li>
      <li><h3>Install and open</h3><p>Tap Install, then open the pulse drop and create your account.</p></li>
      <li><h3>Stay updated</h3><p>New versions appear on our <a href="${RELEASES}">releases page</a>. Download and install over the old one; your account and data stay.</p></li>
    </ol>
    <p style="margin-top:24px">Only download the app from this website or our <a href="${RELEASES}">GitHub releases</a>. When the app arrives on Google Play, you'll need to uninstall this version and install it from Play once. Your account is kept, so you simply sign in again.</p>
  </div>
</section>

<section>
  <div class="wrap note">
    <h3>Get in touch</h3>
    <p style="margin:0">Hospitals, blood banks, organisers and partners: we'd love to hear from you at <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>
  </div>
</section>`,
});

// English and Nepali side by side; the visitor's language (or last choice) is shown.
const langScript = `<script>
(function () {
  var buttons = document.querySelectorAll('.lang-switch button');
  function show(lang) {
    document.querySelectorAll('[data-lang]').forEach(function (el) { el.hidden = el.dataset.lang !== lang; });
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.set === lang)); });
    document.documentElement.lang = lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  var saved; try { saved = localStorage.getItem('lang'); } catch (e) {}
  show(saved || ((navigator.language || '').indexOf('ne') === 0 ? 'ne' : 'en'));
  buttons.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.set); }); });
})();
</script>`;

const renderDoc = (
  doc,
  lang,
) => `<div data-lang="${lang}"${lang === 'en' ? '' : ' hidden'}>
<h1>${esc(doc.title)}</h1>
<p class="meta">${lang === 'ne' ? 'अद्यावधिक' : 'Last updated'}: ${esc(doc.updated)}</p>
<p class="lead">${esc(doc.intro)}</p>
${doc.sections
  .map(
    (s) => `<h2>${esc(s.heading)}</h2>
${(s.paragraphs ?? []).map((p) => `<p>${esc(p)}</p>`).join('\n')}
${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`,
  )
  .join('\n')}
</div>`;

const langSwitch = `<div class="lang-switch" role="group" aria-label="Language">
  <button type="button" data-set="en" aria-pressed="true">English</button>
  <button type="button" data-set="ne" aria-pressed="false">नेपाली</button>
</div>`;

const legalPage = (kind, description) => {
  const en = legalDoc(kind, 'en');
  return page({
    path: `/${kind}/`,
    title: `${en.title} · the pulse drop`,
    description,
    body: `<div class="wrap doc">${langSwitch}${renderDoc(en, 'en')}${renderDoc(legalDoc(kind, 'ne'), 'ne')}</div>`,
    script: langScript,
  });
};

const deleteAccount = page({
  path: '/delete-account/',
  title: 'Delete your account · the pulse drop',
  description:
    'How to delete your the pulse drop account and the data that is removed with it.',
  body: `<div class="wrap doc">
<h1>Delete your account</h1>
<p class="lead">You can delete your the pulse drop account and its data at any time, from the app or by email.</p>

<h2>In the app</h2>
<ol>
  <li>Open the pulse drop and sign in.</li>
  <li>Go to <strong>Profile</strong>, then <strong>Edit profile</strong>.</li>
  <li>Tap <strong>Delete account</strong> at the bottom, then <strong>Delete my account</strong> to confirm.</li>
</ol>
<p>Your account is deleted straight away and you are signed out.</p>

<h2>By email</h2>
<p>If you can't use the app, email <a href="mailto:${CONTACT_EMAIL}?subject=Delete%20my%20account">${CONTACT_EMAIL}</a> from the address you signed up with, with the subject "Delete my account". We act on requests within 30 days and reply when it's done.</p>

<h2>What is deleted</h2>
<ul>
  <li>Your account, sign-in details and profile (name, phone number, blood group, date of birth, weight, home location and photo).</li>
  <li>Your identity documents and selfie.</li>
  <li>Your donation history, credits, levels and rewards.</li>
  <li>Requests and blood drives you posted, including requisition photos and banners.</li>
  <li>Your notification settings and the push tokens of your phones.</li>
</ul>

<h2>What is kept</h2>
<p>Nothing from your account is kept after deletion, except where the law requires us to keep a record. Reports you sent about others stay anonymous and are no longer linked to you.</p>

<h2>Questions</h2>
<p>Write to <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>. See also our <a href="/privacy/">privacy policy</a>.</p>
</div>`,
});

// Static hosts serve 404.html for unknown paths. Shared request/event links land here when
// the app isn't installed (or the link opens in a browser), so explain that instead.
const notFound = page({
  path: '/404.html',
  title: 'the pulse drop',
  description: 'Page not found.',
  body: `<div class="wrap doc" id="nf">
<h1>Page not found</h1>
<p class="lead">This page doesn't exist. <a href="/">Go to the home page</a>.</p>
</div>`,
  script: `<script>
(function () {
  var p = location.pathname;
  var kind = p.indexOf('/request/') === 0 ? 'blood request' : p.indexOf('/event/') === 0 ? 'blood drive' : null;
  if (!kind) return;
  document.getElementById('nf').innerHTML =
    '<h1>Open this ' + kind + ' in the app</h1>' +
    '<p class="lead">Someone shared a ' + kind + ' from the pulse drop. Open this link on an Android phone with the app installed to see it and help.</p>' +
    '<p><a class="button" href="${APK_URL}">Download the app for Android</a></p>' +
    '<p><a href="/">What is the pulse drop?</a></p>';
})();
</script>`,
});

rmSync(out, { recursive: true, force: true });
const write = (path, content) => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), content);
};
write('index.html', home);
write(
  'privacy/index.html',
  legalPage('privacy', 'How the pulse drop collects, uses and protects your data.'),
);
write('terms/index.html', legalPage('terms', 'The terms for using the pulse drop.'));
write('credits/index.html', legalPage('credits', 'How credits work in the pulse drop.'));
write('delete-account/index.html', deleteAccount);
write('404.html', notFound);
write('styles.css', readFileSync(join(here, 'styles.css'), 'utf8'));
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[
    '/',
    '/privacy/',
    '/terms/',
    '/credits/',
    '/delete-account/',
  ]
    .map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
mkdirSync(join(out, 'assets'), { recursive: true });
for (const [from, to] of [
  ['assets/logo-main.png', 'logo-main.png'],
  ['assets/logo-with-text.png', 'logo-with-text.png'],
  ['assets/images/heart-drop-red.png', 'heart-drop.png'],
]) {
  copyFileSync(join(root, from), join(out, 'assets', to));
}
console.log(`website built for ${SITE_URL} → website/dist`);
