import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const dataFilePath = path.join(process.cwd(), 'orders_data.json');

test.describe('Admin Chakki Tools: Thermal Bill Slip & CSV Sales Export', () => {
  test.describe.configure({ mode: 'serial' });
  let originalOrders = '[]';

  const sampleOrders = [
    {
      id: 'ORD-9988776655',
      date: new Date().toISOString(),
      status: 'Order Placed',
      total: 560,
      subtotal: 560,
      deliveryFee: 0,
      advancePaid: 0,
      remainingAmount: 560,
      deliveryType: 'express',
      estimatedDelivery: 'Within 2 hours',
      paymentMethod: 'cod',
      items: [
        {
          product: {
            id: 'p1',
            name: 'Gehu ka Atta (Whole Wheat Flour)',
            weight: '5 KG',
            price: 280
          },
          quantity: 2
        }
      ],
      customerInfo: {
        name: 'Ramesh Sharma (Chakki Buyer)',
        phone: '9893012345',
        address: 'House 12, Shivaji Nagar, Sonkach, Dewas, 455118',
        city: 'Sonkach',
        district: 'Dewas',
        state: 'Madhya Pradesh',
        pincode: '455118',
        coordinates: { lat: 22.9745, lng: 76.3595 },
        liveLocationUrl: 'https://www.google.com/maps?q=22.9745,76.3595'
      }
    },
    {
      id: 'ORD-5544332211',
      date: new Date().toISOString(),
      status: 'Order Confirmed',
      total: 520,
      subtotal: 520,
      deliveryFee: 0,
      advancePaid: 520,
      remainingAmount: 0,
      deliveryType: 'standard',
      estimatedDelivery: 'Tomorrow Morning',
      paymentMethod: 'online',
      items: [
        {
          product: {
            id: 'p4',
            name: 'Multigrain Atta (7 Grains)',
            weight: '5 KG',
            price: 340
          },
          quantity: 1
        },
        {
          product: {
            id: 'p3',
            name: 'Chana Sattu (Roasted Gram Flour)',
            weight: '1 KG',
            price: 180
          },
          quantity: 1
        }
      ],
      customerInfo: {
        name: 'Pooja Verma (Online Buyer)',
        phone: '9826054321',
        address: 'Station Road, Near Bus Stand, Dewas, 455001',
        city: 'Dewas',
        pincode: '455001'
      }
    }
  ];

  const resetOrders = () => {
    fs.writeFileSync(dataFilePath, JSON.stringify(sampleOrders, null, 2), 'utf8');
  };

  test.beforeAll(() => {
    if (fs.existsSync(dataFilePath)) {
      originalOrders = fs.readFileSync(dataFilePath, 'utf8');
    }
  });

  test.beforeEach(async ({ context }) => {
    resetOrders();
    await context.addInitScript(() => {
      localStorage.setItem('vishwakarma_admin_session', JSON.stringify({
        token: 'test-session',
        expiresAt: Date.now() + 86400000 * 30
      }));
    });
  });

  test.afterAll(() => {
    if (originalOrders) {
      fs.writeFileSync(dataFilePath, originalOrders, 'utf8');
      console.log('✓ Restored customer orders backup safely');
    }
  });

  test('1. Verify CSV Sales Export button downloads orders report with correct data', async ({ page }) => {
    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // Find Export CSV button
    const exportBtn = page.locator('button:has-text("Export CSV")').first();
    await expect(exportBtn).toBeVisible({ timeout: 10000 });

    // Listen for download event
    const downloadPromise = page.waitForEvent('download');
    await exportBtn.click();
    const download = await downloadPromise;

    // Verify downloaded filename pattern
    expect(download.suggestedFilename()).toMatch(/Vishwakarma_Orders_Report_.*\.csv/);

    // Save and check content
    const downloadPath = await download.path();
    if (downloadPath) {
      const csvContent = fs.readFileSync(downloadPath, 'utf8');
      expect(csvContent).toContain('Order ID');
      expect(csvContent).toContain('Total Flour Weight (KG)');
      expect(csvContent).toContain('ORD-9988776655');
      expect(csvContent).toContain('Ramesh Sharma');
      expect(csvContent).toContain('ORD-5544332211');
      expect(csvContent).toContain('Pooja Verma');
      expect(csvContent).toContain('TOTALS');
    }
  });

  test('2. 1-Click Thermal Bill Slip: Opens packaging slip with items, weight, COD amount & GPS QR code', async ({ page }) => {
    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // Click "Slip" button on order ORD-9988776655 (2x 5KG = 10KG, COD ₹560)
    const orderCard = page.locator('div.bg-white.rounded-xl', { hasText: 'ORD-9988776655' }).first();
    await expect(orderCard).toBeVisible({ timeout: 10000 });
    const slipBtn = orderCard.locator('button:has-text("Slip")');
    await expect(slipBtn).toBeVisible();
    await slipBtn.click();

    // Verify Thermal Packaging Slip Modal is visible
    const thermalModal = page.locator('#thermal-slip-print-area');
    await expect(thermalModal).toBeVisible({ timeout: 5000 });

    // 1. Verify Chakki Branding Header
    await expect(thermalModal.locator('text=विश्वकर्मा आटा चक्की')).toBeVisible();
    await expect(thermalModal.getByText('VISHWAKARMA ATTA CHAKKI', { exact: true })).toBeVisible();

    // 2. Verify Order Number & Metadata
    await expect(thermalModal.locator('text=ORD-9988776655')).toBeVisible();
    await expect(thermalModal.locator('text=CHAKKI PACKING SLIP')).toBeVisible();

    // 3. Verify Customer Info
    await expect(thermalModal.locator('text=Ramesh Sharma (Chakki Buyer)')).toBeVisible();
    await expect(thermalModal.locator('text=9893012345')).toBeVisible();

    // 4. Verify Prominent Total Weight (2x 5 KG = 10.0 KG)
    await expect(thermalModal.locator('text=10.0 KG')).toBeVisible();

    // 5. Verify COD Cash Collection Amount
    await expect(thermalModal.getByText(/COLLECT CASH: ₹560|CASH ON DELIVERY/i).first()).toBeVisible();

    // 6. Verify Delivery Boy GPS Navigation QR Code
    const qrImage = thermalModal.locator('img[alt="Google Maps GPS Navigation QR Code"]');
    await expect(qrImage).toBeVisible({ timeout: 5000 });
    const qrSrc = await qrImage.getAttribute('src');
    expect(qrSrc).toBeTruthy();
    expect(qrSrc?.startsWith('data:image/png;base64,')).toBeTruthy();

    // 7. Verify Print button is present
    const printBtn = page.locator('button:has-text("Print (प्रिंट)")').first();
    await expect(printBtn).toBeVisible();

    // 8. Close Modal using Close button
    const closeBtn = page.locator('button:has-text("Close")').last();
    await closeBtn.click();
    await expect(thermalModal).not.toBeVisible();
  });

  test('3. Thermal Bill Slip: Online Paid order shows ₹0 collection warning & 6.0 KG weight', async ({ page }) => {
    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // Click "Slip" button on second order (ORD-5544332211, 1x 5KG + 1x 1KG = 6.0 KG, Online Paid ₹520)
    const orderCard = page.locator('div.bg-white.rounded-xl', { hasText: 'ORD-5544332211' }).first();
    await expect(orderCard).toBeVisible({ timeout: 10000 });
    const slipBtn = orderCard.locator('button:has-text("Slip")');
    await slipBtn.click();

    const thermalModal = page.locator('#thermal-slip-print-area');
    await expect(thermalModal).toBeVisible({ timeout: 5000 });

    // Verify Order ID & Customer
    await expect(thermalModal.locator('text=ORD-5544332211')).toBeVisible();
    await expect(thermalModal.locator('text=Pooja Verma (Online Buyer)')).toBeVisible();

    // Verify Total Weight: 5 KG + 1 KG = 6.0 KG
    await expect(thermalModal.locator('text=6.0 KG')).toBeVisible();

    // Verify PAID ONLINE banner (Warning: DO NOT COLLECT CASH)
    await expect(thermalModal.locator('text=PAID ONLINE - DO NOT COLLECT CASH')).toBeVisible();
    await expect(thermalModal.locator('text=AMOUNT TO COLLECT: ₹0')).toBeVisible();

    // Close via Escape key
    await page.keyboard.press('Escape');
    await expect(thermalModal).not.toBeVisible();
  });

  test('4. Order Details Modal: Can open Thermal Bill Slip from inside View Full Details modal', async ({ page }) => {
    await page.goto('/admin/orders');
    await page.waitForLoadState('networkidle');

    // Open first order's full details modal
    const orderCard = page.locator('div.bg-white.rounded-xl', { hasText: 'ORD-9988776655' }).first();
    await expect(orderCard).toBeVisible({ timeout: 10000 });
    const viewBtn = orderCard.locator('button[title="View Full Details"]');
    await viewBtn.click();

    // Details modal should open with "Print Thermal Slip" button
    const detailsModal = page.locator('h3:has-text("ORD-9988776655")');
    await expect(detailsModal).toBeVisible({ timeout: 5000 });

    const printSlipBtn = page.locator('button:has-text("Print Thermal Slip (पर्ची प्रिंट करें)")');
    await expect(printSlipBtn).toBeVisible();
    await printSlipBtn.click();

    // Thermal Slip should now be open
    const thermalModal = page.locator('#thermal-slip-print-area');
    await expect(thermalModal).toBeVisible({ timeout: 5000 });
    await expect(thermalModal.locator('text=ORD-9988776655')).toBeVisible();
  });
});
