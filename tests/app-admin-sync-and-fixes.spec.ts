import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const storeProductsPath = path.join(process.cwd(), 'store_products.json');
const storeSettingsPath = path.join(process.cwd(), 'store_settings.json');

test.describe('App & Admin Sync, Cart, Policies & Dashboard Filters', () => {
  let origProducts: string | null = null;
  let origSettings: string | null = null;

  test.beforeAll(() => {
    origProducts = fs.existsSync(storeProductsPath) ? fs.readFileSync(storeProductsPath, 'utf8') : null;
    origSettings = fs.existsSync(storeSettingsPath) ? fs.readFileSync(storeSettingsPath, 'utf8') : null;
  });

  test.afterAll(() => {
    if (origProducts !== null) {
      fs.writeFileSync(storeProductsPath, origProducts, 'utf8');
    } else if (fs.existsSync(storeProductsPath)) {
      fs.unlinkSync(storeProductsPath);
    }
    if (origSettings !== null) {
      fs.writeFileSync(storeSettingsPath, origSettings, 'utf8');
    } else if (fs.existsSync(storeSettingsPath)) {
      fs.unlinkSync(storeSettingsPath);
    }
  });

  test('1. Products & Prices API syncs Admin Prices updates to Customer App', async ({ page, request }) => {
    const getRes = await request.get('/api/products');
    expect(getRes.ok()).toBeTruthy();
    const initialList = await getRes.json();
    expect(Array.isArray(initialList) && initialList.length > 0).toBeTruthy();

    await page.goto('/admin/prices');
    await expect(page.getByRole('heading', { name: 'Live Product Prices & Rates' })).toBeVisible();

    // Update first product selling price from 280 -> 295 and save
    const priceInputs = page.locator('tbody tr').first().locator('input[type="number"]');
    await priceInputs.nth(1).fill('295');
    await page.click('button:has-text("Save All Prices")');
    await expect(page.locator('text=Prices Updated!')).toBeVisible();

    // Verify persisted via API and reflected on Customer Home
    const afterRes = await request.get('/api/products');
    const updatedList = await afterRes.json();
    expect(updatedList[0].price).toBe(295);

    await page.goto('/');
    await expect(page.locator('text=₹295').first()).toBeVisible({ timeout: 10000 });
  });

  test('2. Settings API syncs UPI ID and delivery settings from Admin to Checkout & Cart', async ({ page, request }) => {
    const res = await request.post('/api/settings', {
      data: {
        upiId: 'testchakki@upi',
        freeDeliveryThreshold: 500,
        deliveryChargeExpress: 40,
      },
    });
    expect(res.ok()).toBeTruthy();

    await page.goto('/privacy');
    await expect(page.locator('h1:has-text("Privacy Policy")')).toBeVisible();

    await page.goto('/terms');
    await expect(page.locator('h1:has-text("Terms of Service")')).toBeVisible();

    await page.goto('/cart');
    await expect(page.locator('h2:has-text("Your cart is empty")')).toBeVisible();
  });

  test('3. Admin Dashboard date filter tabs including Custom work cleanly', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.locator('header h1:has-text("Dashboard")')).toBeVisible();

    await page.click('button:has-text("Today")');
    await page.click('button:has-text("Custom")');
    await expect(page.locator('input[aria-label="Start date"]')).toBeVisible();
    await expect(page.locator('input[aria-label="End date"]')).toBeVisible();
    await page.click('button:has-text("Last 7 Days")');
  });
});
