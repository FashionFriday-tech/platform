import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WEB_ROOT = path.resolve(import.meta.dirname, '..', '..');

void test('next.config.ts permanently redirects /catalogue and /catalog to /products', () => {
  const nextConfig = fs.readFileSync(path.join(WEB_ROOT, 'next.config.ts'), 'utf8');
  assert.match(
    nextConfig,
    /source:\s*'\/catalogue'[\s\S]*?destination:\s*'\/products'[\s\S]*?permanent:\s*true/,
  );
  assert.match(
    nextConfig,
    /source:\s*'\/catalog'[\s\S]*?destination:\s*'\/products'[\s\S]*?permanent:\s*true/,
  );
  assert.doesNotMatch(nextConfig, /destination:\s*'\/catalogue'/);
});

void test('redundant /catalogue route directory is removed', () => {
  assert.equal(fs.existsSync(path.join(WEB_ROOT, 'src/app/(shop)/catalogue/page.tsx')), false);
});

void test('no internal <Link href="/catalogue"> references remain in apps/web/src', () => {
  const srcRoot = path.join(WEB_ROOT, 'src');
  const stack: string[] = [srcRoot];
  const matches: string[] = [];

  while (stack.length > 0) {
    const dir = stack.pop();
    if (!dir) {
      continue;
    }
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== '__tests__') {
          stack.push(fullPath);
        }
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        if (/href=["']\/catalogue(?:[?"'#]|["'])/.test(content)) {
          matches.push(path.relative(WEB_ROOT, fullPath));
        }
      }
    }
  }

  assert.deepEqual(matches, []);
});

void test('sitemap.ts includes /products and excludes /catalogue', () => {
  const sitemapSource = fs.readFileSync(path.join(WEB_ROOT, 'src/app/sitemap.ts'), 'utf8');
  assert.match(sitemapSource, /path:\s*'\/products'/);
  assert.doesNotMatch(sitemapSource, /path:\s*'\/catalogue'/);
  assert.doesNotMatch(sitemapSource, /path:\s*'\/catalog'/);
});

const baseUrl = process.env.TEST_BASE_URL;

void test(
  'live server redirects /catalogue to /products and serves canonical + sitemap',
  { skip: !baseUrl },
  async () => {
    if (!baseUrl) {
      return;
    }

    const resCatalogue = await fetch(`${baseUrl}/catalogue`, { redirect: 'manual' });
    assert.equal(resCatalogue.status, 308);
    assert.equal(resCatalogue.headers.get('location'), '/products');

    const resCatalogueQuery = await fetch(`${baseUrl}/catalogue?page=2`, { redirect: 'manual' });
    assert.equal(resCatalogueQuery.status, 308);
    assert.equal(resCatalogueQuery.headers.get('location'), '/products?page=2');

    const resCatalog = await fetch(`${baseUrl}/catalog`, { redirect: 'manual' });
    assert.equal(resCatalog.status, 308);
    assert.equal(resCatalog.headers.get('location'), '/products');

    const resProducts = await fetch(`${baseUrl}/products`, { redirect: 'manual' });
    assert.equal(resProducts.status, 200);
    const productsHtml = await resProducts.text();
    assert.match(
      productsHtml,
      /<link[^>]*rel="canonical"[^>]*href="https:\/\/www\.fashionfriday\.in\/products"/,
    );
    assert.match(
      productsHtml,
      /<meta[^>]*property="og:url"[^>]*content="https:\/\/www\.fashionfriday\.in\/products"/,
    );

    const resSitemap = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(resSitemap.status, 200);
    const sitemapXml = await resSitemap.text();
    assert.ok(sitemapXml.includes('<loc>https://www.fashionfriday.in/products</loc>'));
    assert.equal(sitemapXml.includes('/catalogue'), false);
    assert.equal(sitemapXml.includes('/catalog<'), false);
  },
);
