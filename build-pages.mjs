import { mkdir, writeFile } from 'node:fs/promises';

const pages = {
  "home": [
    "Home",
    "01",
    "",
    "<path d='M79 99c0-21 12-37 27-50M79 99c-1-23-12-36-30-43M79 83c3-17 5-32 2-50M82 62c2-12 11-19 24-19-2 12-12 20-24 19ZM77 77c-4-13-13-19-26-18 2 12 14 20 26 18Zm3-25c-8-5-10-14-4-26 10 7 11 17 4 26Z'/>"
  ],
  "about": [
    "About",
    "02",
    "Meet the college",
    "<path d='M50 93h61M55 93V57l25-15 26 15v36M69 93V70h22v23M50 57h61M77 42v-9h20l-5 4 5 5H77M63 63v7m34-7v7'/>"
  ],
  "departments": [
    "Departments",
    "03",
    "Explore our disciplines",
    "<ellipse cx='80' cy='66' rx='33' ry='12'/><ellipse cx='80' cy='66' rx='33' ry='12' transform='rotate(60 80 66)'/><ellipse cx='80' cy='66' rx='33' ry='12' transform='rotate(-60 80 66)'/><circle cx='80' cy='66' r='4' fill='currentColor' stroke='none'/>"
  ],
  "notes": [
    "Notes",
    "04",
    "The study library",
    "<path d='M80 57c-11-10-22-12-34-7v40c13-4 24-2 34 7 10-9 21-11 34-7V50c-12-5-23-3-34 7Zm0 0v40M54 61c7-1 12 0 17 4m-17 7c7-1 12 0 17 4m18-11c6-4 11-5 17-4m-17 15c6-4 11-5 17-4'/>"
  ],
  "gallery": [
    "Gallery",
    "05",
    "Life on campus",
    "<rect x='46' y='48' width='68' height='44' rx='7'/><path d='m47 84 21-20 17 14 11-8 17 14'/><circle cx='93' cy='60' r='4'/>"
  ],
  "faculty": [
    "Faculty",
    "06",
    "Meet our faculty",
    "<path d='m43 61 37-17 37 17-37 17-37-17Zm14 8v17c12 9 34 9 46 0V69m12-7v23'/><circle cx='115' cy='88' r='3'/>"
  ],
  "contact": [
    "Contact",
    "07",
    "Get in touch",
    "<path d='m45 63 70-21-20 57-18-21-13 11-4-20-15-6Zm32 15 38-36M60 69l55-27'/>"
  ]
};

function drawing(id) {
  return '<svg class="page-doodle" viewBox="0 0 160 130" aria-hidden="true" fill="none">' +
  '<path class="doodle-wash" d="M41 36c16-15 55-20 74-4 22 18 22 52 2 70-19 17-59 12-78-4-19-16-18-44 2-62Z"/>' +
  '<ellipse class="doodle-orbit" cx="80" cy="65" rx="62" ry="37" transform="rotate(-24 80 65)"/>' +
  '<g class="doodle-ink">' + pages[id][3] + '</g><g class="doodle-spark"><path d="M130 31v12m-6-6h12M32 87v10m-5-5h10"/><circle cx="120" cy="96" r="2"/><circle cx="43" cy="36" r="2"/></g></svg>';
}
const pageUrl = (id) => id === 'home' ? '/' : '/' + id + '/';
const chunks = /    <section id="([^"]+)"[^>]*>[\s\S]*?    <\/section>/g;

export function renderPage(template, id) {
  if (!Object.hasOwn(pages, id)) throw new Error('Unknown page ' + id);
  const found = [...template.matchAll(chunks)].map(m => m[1]);
  if (found.join(',') !== Object.keys(pages).join(',')) throw new Error('Page sections do not match the site map');
  const [label, number, eyebrow] = pages[id];
  let html = template.replace(chunks, (section, key) => {
    if (key !== id) return '';
    if (id === 'home') return section.replace('<div class="hero-orbit" aria-hidden="true"></div>',
      '<div class="hero-orbit" aria-hidden="true"></div><div class="hero-doodle">' + drawing(id) + '</div>');
    return section.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/, '<h1$1>$2</h1>').replace(/(<section[^>]+>)/, '$1\n      <div class="container chapter"><div class="chapter-inner"><div><span class="chapter-index">' +
      number + ' / CBSH</span><span class="chapter-label">' + eyebrow + '</span></div>' + drawing(id) + '</div></div>');
  });
  html = html.replace('<body>', '<body data-page="' + id + '">')
    .replace(/<title>[^<]+<\/title>/, '<title>' + (id === 'home' ? 'College of Basic Sciences &amp; Humanities' : label + ' | College of Basic Sciences &amp; Humanities') + ' · RPCAU</title>')
    .replace(/href="#(home|about|departments|notes|gallery|faculty|contact)"/g, (_, target) => 'href="' + pageUrl(target) + '"')
    .replace(/<a href="([^"]+)"\s+class="(nav-link|mobile-link)(?: active)?">/g,
      (_, url, cls) => '<a href="' + url + '" class="' + cls + (url === pageUrl(id) ? ' active" aria-current="page"' : '"') + '>')
    .replace(/href="style\.css\?v=[^"]+"/, 'href="/style.css?v=studio-palettes-1"')
    .replace(/(src|srcset)="(campus-hero(?:-small)?\.webp|rpcau-emblem\.webp|script\.js|notes-auth\.js)/g, '$1="/$2')
    .replace(/src="\/script\.js(?:\?[^\"]*)?"/, 'src="/script.js?v=studio-palettes-1"')
    .replace('640w, campus-hero.webp','640w, /campus-hero.webp')
    .replace('<script type="module" src="/notes-auth.js"></script>', id === 'notes' ? '<script type="module" src="/notes-auth.js"></script>' : '');
  return html;
}

export async function buildPages(template) {
  await Promise.all(Object.keys(pages).map(async id => {
    const dir = id === 'home' ? 'dist' : 'dist/' + id;
    await mkdir(dir, { recursive: true });
    await writeFile(dir + '/index.html', renderPage(template, id));
  }));
}
