import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { products as defaultProducts, Product } from '@/lib/data';

export const dynamic = 'force-dynamic';

const productsFilePath = path.join(process.cwd(), 'store_products.json');

function ensureProductsFile(): Product[] {
  try {
    if (fs.existsSync(productsFilePath)) {
      const raw = fs.readFileSync(productsFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading store_products.json:', err);
  }

  try {
    fs.writeFileSync(productsFilePath, JSON.stringify(defaultProducts, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing default store_products.json:', err);
  }
  return defaultProducts;
}

export async function GET() {
  try {
    const items = ensureProductsFile();
    return NextResponse.json(items, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
      },
    });
  } catch (error) {
    console.error('GET /api/products error:', error);
    return NextResponse.json(defaultProducts);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const list = Array.isArray(body) ? body : body?.products;

    if (!Array.isArray(list)) {
      return NextResponse.json({ error: 'Invalid products payload: expected an array.' }, { status: 400 });
    }

    fs.writeFileSync(productsFilePath, JSON.stringify(list, null, 2), 'utf8');
    return NextResponse.json({ success: true, products: list });
  } catch (error) {
    console.error('PUT /api/products error:', error);
    return NextResponse.json({ error: 'Failed to save products' }, { status: 500 });
  }
}
