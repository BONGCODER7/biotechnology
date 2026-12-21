import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderPage } from '../build-pages.mjs';
const template = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('each page has its own section, links and a heading', () => {
  for (const id of ['home','about','departments','notes','gallery','faculty','contact']) {
    const html = renderPage(template, id);
    assert.deepEqual([...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]), [id]);
    const href = id === 'home' ? '/' : '/' + id + '/';
    assert.ok(html.includes('href="' + href + '" class="nav-link active" aria-current="page"'));
    assert.match(html, /<h1(?:\s|>)/);
    assert.match(html, /class="page-doodle"/);
    assert.match(html, /href="\/style\.css\?/);
    assert.equal(html.includes('src="/notes-auth.js"'), id === 'notes');
    assert.equal(html.includes('name="notes-access-request"'), id === 'notes');
  }
});
test('legacy links and invitations can reach the Notes page', () => {
  const homepage = renderPage(template, 'home');
  assert.match(homepage, /invite_token=/);
  assert.match(homepage, /location\.replace\('\/notes\/' \+ location\.search \+ location\.hash\)/);
  assert.match(homepage, /href="\/notes\/"/);
});
