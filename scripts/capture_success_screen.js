const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const dataFilePath = path.join(process.cwd(), 'orders_data.json');
const profileFilePath = path.join(process.cwd(), 'customer_profile.json');

(async () => {
  let backupOrders = '';
  let backupProfile = '';
  if (fs.existsSync(dataFilePath)) backupOrders = fs.readFileSync(dataFilePath, 'utf8');
  if (fs.existsSync(profileFilePath)) backupProfile = fs.readFileSync(profileFilePath, 'utf8');

  try {
    const browser = await chromium.launch();
    
    // Ensure screenshots dir exists
    const dir = path.join(process.cwd(), 'screenshots');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    // Mobile screenshot
    const contextMobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageMobile = await contextMobile.newPage();
    await pageMobile.goto('http://localhost:4000/order?productId=p1', { waitUntil: 'networkidle' });
    const btn1 = pageMobile.locator('button:has-text("Proceed to Address")').first();
    await btn1.click();
    await pageMobile.waitForTimeout(500);
    await pageMobile.locator('input[placeholder*="Rahul Sharma"], form input[type="text"]').first().fill('Pooja Verma');
    await pageMobile.locator('input[placeholder*="mobile number"], form input[type="tel"]').first().fill('9893249212');
    await pageMobile.locator('textarea').first().fill('Flat 402, Green Park Avenue, Sector 14');
    await pageMobile.locator('button:has-text("Proceed to Payment")').first().click();
    await pageMobile.waitForTimeout(500);

    const cod = pageMobile.locator('input[type="radio"][value="cod"]').first();
    if (await cod.isVisible()) await cod.check();
    else await pageMobile.getByText(/Cash on Delivery/i).first().click();

    await pageMobile.locator('button:has-text("Confirm")').first().click();
    await pageMobile.waitForSelector('h2:has-text("Order placed successfully")', { timeout: 8000 });
    await pageMobile.screenshot({ path: path.join(dir, 'order_success_mobile.png') });
    console.log('Mobile screenshot saved to screenshots/order_success_mobile.png');

    // Desktop screenshot
    const contextDesktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageDesktop = await contextDesktop.newPage();
    await pageDesktop.goto('http://localhost:4000/order?productId=p1', { waitUntil: 'networkidle' });
    const btn2 = pageDesktop.locator('button:has-text("Proceed to Address")').first();
    await btn2.click();
    await pageDesktop.waitForTimeout(500);
    await pageDesktop.locator('input[placeholder*="Rahul Sharma"], form input[type="text"]').first().fill('Abhishek Verma');
    await pageDesktop.locator('input[placeholder*="mobile number"], form input[type="tel"]').first().fill('9893249212');
    await pageDesktop.locator('textarea').first().fill('Flat 101, Vishwakarma Enclave');
    await pageDesktop.locator('button:has-text("Proceed to Payment")').first().click();
    await pageDesktop.waitForTimeout(500);

    const codD = pageDesktop.locator('input[type="radio"][value="cod"]').first();
    if (await codD.isVisible()) await codD.check();
    else await pageDesktop.getByText(/Cash on Delivery/i).first().click();

    await pageDesktop.locator('button:has-text("Confirm")').first().click();
    await pageDesktop.waitForSelector('h2:has-text("Order placed successfully")', { timeout: 8000 });
    await pageDesktop.screenshot({ path: path.join(dir, 'order_success_desktop.png') });
    console.log('Desktop screenshot saved to screenshots/order_success_desktop.png');

    await browser.close();
  } finally {
    // Restore backup
    if (backupOrders) fs.writeFileSync(dataFilePath, backupOrders, 'utf8');
    if (backupProfile) fs.writeFileSync(profileFilePath, backupProfile, 'utf8');
  }
})();
