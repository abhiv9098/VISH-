import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { StoreSettings, defaultStoreSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

const settingsFilePath = path.join(process.cwd(), 'store_settings.json');

function readSettings(): StoreSettings {
  try {
    if (fs.existsSync(settingsFilePath)) {
      const raw = fs.readFileSync(settingsFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...defaultStoreSettings, ...parsed };
      }
    }
  } catch (err) {
    console.error('Error reading store_settings.json:', err);
  }

  try {
    fs.writeFileSync(settingsFilePath, JSON.stringify(defaultStoreSettings, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing default store_settings.json:', err);
  }
  return defaultStoreSettings;
}

export async function GET() {
  try {
    const settings = readSettings();
    return NextResponse.json(settings, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
      },
    });
  } catch (error) {
    console.error('GET /api/settings error:', error);
    return NextResponse.json(defaultStoreSettings);
  }
}

export async function POST(request: Request) {
  try {
    const incoming = await request.json();
    const current = readSettings();
    const merged: StoreSettings = {
      ...current,
      ...incoming,
      deliveryChargeStandard: Number(incoming.deliveryChargeStandard ?? current.deliveryChargeStandard) || 0,
      deliveryChargeExpress: Number(incoming.deliveryChargeExpress ?? current.deliveryChargeExpress) || 0,
      freeDeliveryThreshold: Number(incoming.freeDeliveryThreshold ?? current.freeDeliveryThreshold) || 0,
    };
    fs.writeFileSync(settingsFilePath, JSON.stringify(merged, null, 2), 'utf8');
    return NextResponse.json({ success: true, settings: merged });
  } catch (error) {
    console.error('POST /api/settings error:', error);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
