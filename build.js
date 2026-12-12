// Builds one HTML file per page from index.html so each page has its own
// address (/about, /services, /reviews, /book) that Google can index.
// Edit index.html as usual; Vercel runs this automatically on every publish.
const fs = require('fs');
const path = require('path');

const SITE = 'https://www.theladyandthevoice.com';
const OUT = path.join(__dirname, 'dist');

const PAGES = [
  {
    id: 'home', file: 'index.html', url: '/',
    title: 'The Lady & The Voice | Relational Awareness Coaches',
    description: 'Eileen & Armand, The Lady and The Voice, are Bay Area Relational Awareness Coaches. Coaching for individuals, couples, families and groups through L.U.V. Logically Speaking®. Book a free discovery call.'
  },
  {
    id: 'about', file: 'about.html', url: '/about',
    title: 'About Eileen & Armand | The Lady & The Voice',
    description: 'Meet Eileen, "The Lady," and Armand, "The Voice": Bay Area Relational Awareness Coaches, founders of L.U.V. Logically Speaking®, Jefferson Award recipients and nonprofit leaders.'
  },
  {
    id: 'services', file: 'services.html', url: '/services',
    title: 'Coaching & Workshops | The Lady & The Voice',
    description: 'Individual and couples coaching, group workshops, the L.U.V. Logically Speaking® Experience, speaking engagements and community programs with Eileen & Armand.'
  },
  {
    id: 'reviews', file: 'reviews.html', url: '/reviews',
    title: 'Reviews | The Lady & The Voice',
    description: 'Read five-star Google reviews from families, couples, students and organizations who have worked with Eileen & Armand, The Lady and The Voice.'
  },
  {
    id: 'booking', file: 'book.html', url: '/book',
    title: 'Book a Free Discovery Call | The Lady & The Voice',
    description: 'Request a free 20-minute discovery call, or book individual coaching, couples coaching, a workshop or the L.U.V. Logically Speaking® Experience with Eileen & Armand.'
  }
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function setAttr(html, re, value, label) {
  if (!re.test(html)) throw new Error('build.js: could not find ' + label + ' in index.html');
  return html.replace(re, (m, a, b) => a + value + b);
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name), d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

const source = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const page of PAGES) {
  let html = source;
  const fullUrl = SITE + page.url;

  html = setAttr(html, /(<title>)[^<]*(<\/title>)/, esc(page.title).replace(/&quot;/g, '"'), 'title');
  html = setAttr(html, /(<meta name="description" content=")[^"]*(")/, esc(page.description), 'meta description');
  html = setAttr(html, /(<link rel="canonical" href=")[^"]*(")/, fullUrl, 'canonical');
  html = setAttr(html, /(<meta property="og:url" content=")[^"]*(")/, fullUrl, 'og:url');
  html = setAttr(html, /(<meta property="og:title" content=")[^"]*(")/, esc(page.title), 'og:title');
  html = setAttr(html, /(<meta property="og:description" content=")[^"]*(")/, esc(page.description), 'og:description');
  html = setAttr(html, /(<meta name="twitter:title" content=")[^"]*(")/, esc(page.title), 'twitter:title');
  html = setAttr(html, /(<meta name="twitter:description" content=")[^"]*(")/, esc(page.description), 'twitter:description');

  // Show this page's section in the HTML itself, so it is there before any script runs.
  html = html.replace(/<div class="page active" id="page-home">/, '<div class="page" id="page-home">');
  const marker = '<div class="page" id="page-' + page.id + '">';
  if (!html.includes(marker)) throw new Error('build.js: section page-' + page.id + ' not found');
  html = html.replace(marker, '<div class="page active" id="page-' + page.id + '">');

  fs.writeFileSync(path.join(OUT, page.file), html);
}

// Static files
copyDir(path.join(__dirname, 'assets'), path.join(OUT, 'assets'));
for (const f of ['favicon.ico', 'robots.txt']) {
  if (fs.existsSync(path.join(__dirname, f))) fs.copyFileSync(path.join(__dirname, f), path.join(OUT, f));
}

// Sitemap with every page
const today = new Date().toISOString().slice(0, 10);
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  PAGES.map(p => '  <url><loc>' + SITE + p.url + '</loc><lastmod>' + today + '</lastmod></url>').join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);

console.log('Built ' + PAGES.length + ' pages into dist/');
