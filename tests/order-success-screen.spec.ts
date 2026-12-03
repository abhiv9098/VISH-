import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const dataFilePath = path.join(process.cwd(), 'orders_data.json');
const profileFilePath = path.join(process.cwd(), 'customer_profile.json');

test.describe('Order Confirmation Success Screen with Big Check Icon', () => {
  let backupOrders = '';
  let backupProfile = '';

  test.beforeAll(() => {
    if (fs.existsSync(dataFilePath)) {
      backupOrders = fs.readFileSync(dataFilePath, 'utf8');
    }
    if (fs.existsSync(profileFilePath)) {
      backupProfile = fs.readFileSync(profileFilePath, 'utf8');
    }
  });

  test.afterAll(() => {
    if (backupOrders) {
      fs.writeFileSync(dataFilePath, backupOrders, 'utf8');
    }
    if (backupProfile) {
      fs.writeFileSync(profileFilePath, backupProfile, 'utf8');
    }
  });

  test('Shows success screen with big check icon and "Order placed successfully" upon order confirmation', async ({ page }) => {
    // 1. Visit product order page
    await page.goto('http://localhost:4000/order?productId=p1', { waitUntil: 'networkidle' });

    // Step 1: Proceed to Address
    const proceedToAddrBtn = page.locator('button:has-text("Proceed to Address"), button:has-text("पते पर आगे बढ़ें")').first();
    await expect(proceedToAddrBtn).toBeVisible({ timeout: 10000 });
    await proceedToAddrBtn.click();

    // Step 2: Fill address form
    await page.waitForTimeout(500);
    const nameInput = page.locator('input[placeholder*="Rahul Sharma"], form input[type="text"]').first();
    await nameInput.fill('Aman Sharma (Success Screen Test)');

    const phoneInput = page.locator('input[placeholder*="mobile number"], form input[type="tel"]').first();
    await phoneInput.fill('9812345678');

    const addressInput = page.locator('textarea').first();
    await addressInput.fill('Block C, Flat 301, Heritage Park, Sector 14');

    const proceedToPayBtn = page.locator('button:has-text("Proceed to Payment"), button:has-text("भुगतान पर आगे बढ़ें")').first();
    await proceedToPayBtn.click();

    // Step 3: Choose Cash on Delivery
    await page.waitForTimeout(500);
    const codOption = page.locator('input[type="radio"][value="cod"]').first();
    if (await codOption.isVisible()) {
      await codOption.check();
    } else {
      await page.getByText(/Cash on Delivery|कैश ऑन डिलीवरी/i).first().click();
    }

    // Confirm & Place Order
    const confirmPlaceBtn = page.locator('button:has-text("Confirm & Place Order"), button:has-text("ऑर्डर कन्फ़र्म करें")').first();
    await expect(confirmPlaceBtn).toBeVisible({ timeout: 5000 });
    await confirmPlaceBtn.click();

    // 2. VERIFY SUCCESS SCREEN WITH BIG CHECK ICON & TEXT
    // Heading "Order placed successfully" must be visible
    const successHeading = page.locator('h2:has-text("Order placed successfully")');
    await expect(successHeading).toBeVisible({ timeout: 8000 });

    // Big check icon container must be visible
    const checkIconContainer = page.locator('.w-24, .w-28').locator('svg').first();
    await expect(checkIconContainer).toBeVisible();

    // Order ID, total amount, and delivery time should be displayed
    await expect(page.locator('text=Order ID')).toBeVisible();
    await expect(page.locator('text=Total Amount')).toBeVisible();

    // Track Order Status button must be visible
    const trackOrderBtn = page.locator('button:has-text("Track Order Status"), button:has-text("ऑर्डर ट्रैक करें")').first();
    await expect(trackOrderBtn).toBeVisible();

    // Click Track Order Status to navigate to /order?newOrder=...
    await trackOrderBtn.click();
    await page.waitForURL(/\/order\?newOrder=/, { timeout: 10000 });

    // 3. VERIFY SUCCESS BANNER ON MY ORDERS PAGE
    await expect(page.locator('h2:has-text("Order placed successfully")').first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByText('Aman Sharma (Success Screen Test)').first()).toBeVisible({ timeout: 10000 });

    console.log('✓ Successfully verified Success Screen with Big Check Icon and "Order placed successfully" text');
  });
});
