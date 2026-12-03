const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  await page.goto('http://localhost:4000/admin');
  await page.waitForLoadState('networkidle');
  console.log('Current URL:', page.url());
  const link = page.locator('aside nav a[href="/admin/products"]').first();
  console.log('Link visible:', await link.isVisible());
  console.log('Link innerText:', await link.innerText());
  console.log('Link HTML:', await link.evaluate(el => el.outerHTML));
  await link.click();
  await page.waitForTimeout(2000);
  console.log('After click URL:', page.url());
  await browser.close();
})();
