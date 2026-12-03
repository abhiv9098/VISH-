import { Order, getCanonicalStatus } from './data';
import { calculateOrderWeightKg } from '@/components/ThermalBillSlip';

/**
 * Escapes a cell value for CSV format.
 * Wraps values in quotes and escapes internal double-quotes.
 */
function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Generates and triggers download of a CSV sales report for the given orders.
 * Includes UTF-8 BOM so Hindi/Devanagari text and special characters open properly in Microsoft Excel and Google Sheets.
 */
export function exportOrdersToCsv(orders: Order[], filenamePrefix = 'Vishwakarma_Orders_Report'): { success: boolean; count: number } {
  if (!orders || orders.length === 0) {
    return { success: false, count: 0 };
  }

  const headers = [
    'Order ID',
    'Date',
    'Time',
    'Customer Name',
    'Mobile Phone',
    'Delivery Address',
    'City',
    'Pincode',
    'GPS Coordinates Available',
    'Google Maps Navigation URL',
    'Items Summary',
    'Total Items Qty',
    'Total Flour Weight (KG)',
    'Subtotal (INR)',
    'Delivery Fee (INR)',
    'Total Amount (INR)',
    'Advance Paid (INR)',
    'Balance Due (INR)',
    'Payment Method',
    'Payment Status',
    'Delivery Speed',
    'Estimated Delivery ETA',
    'Canonical Status'
  ];

  const rows = orders.map((order) => {
    const orderDate = order.date ? new Date(order.date) : new Date();
    const dateStr = orderDate.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const timeStr = orderDate.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const safeName = order.customerInfo?.name || 'Customer';
    const safePhone = order.customerInfo?.phone || '';
    // Format phone with '="phone"' so Excel preserves leading 0 and doesn't convert to scientific notation
    const excelPhone = safePhone ? `="${safePhone}"` : '""';

    const coords = order.customerInfo?.coordinates;
    const hasGps = Boolean(coords && coords.lat && coords.lng);
    const mapsUrl = order.customerInfo?.liveLocationUrl ||
      (coords ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.customerInfo?.address || '')}`);

    const itemsSummary = (order.items || [])
      .map((it) => `${it.quantity}x ${it.product?.name || 'Atta'} (${it.product?.weight || '5 KG'})`)
      .join('; ');

    const totalQty = (order.items || []).reduce((acc, it) => acc + (it.quantity || 1), 0);
    const totalWeightKg = calculateOrderWeightKg(order);

    const advancePaid = Number(order.advancePaid || 0);
    const total = Number(order.total || 0);
    const balanceDue = Math.max(0, total - advancePaid);

    let paymentStatus = 'Pending (COD)';
    if (advancePaid >= total) {
      paymentStatus = 'Paid Full (Online)';
    } else if (advancePaid > 0) {
      paymentStatus = `Partially Paid (Paid ₹${advancePaid})`;
    } else if (order.paymentMethod === 'online') {
      paymentStatus = 'Online UPI (Verified)';
    }

    const canonicalStatus = getCanonicalStatus(order.status);

    return [
      escapeCsv(order.id),
      escapeCsv(dateStr),
      escapeCsv(timeStr),
      escapeCsv(safeName),
      excelPhone,
      escapeCsv(order.customerInfo?.address || 'N/A'),
      escapeCsv(order.customerInfo?.city || ''),
      escapeCsv(order.customerInfo?.pincode || ''),
      escapeCsv(hasGps ? 'Yes' : 'No'),
      escapeCsv(mapsUrl),
      escapeCsv(itemsSummary),
      totalQty,
      totalWeightKg,
      order.subtotal ?? total,
      order.deliveryFee ?? 0,
      total,
      advancePaid,
      balanceDue,
      escapeCsv(order.paymentMethod === 'online' ? 'Online UPI' : 'Cash on Delivery (COD)'),
      escapeCsv(paymentStatus),
      escapeCsv(order.deliveryType === 'express' ? 'Express (2 Hours)' : 'Standard Delivery'),
      escapeCsv(order.estimatedDelivery || ''),
      escapeCsv(canonicalStatus)
    ].join(',');
  });

  // Calculate Chakki summary metrics for footer
  const totalAmount = orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const totalFlourKg = orders.reduce((sum, o) => sum + calculateOrderWeightKg(o), 0);
  const totalOrdersCount = orders.length;

  const summaryRow = [
    escapeCsv('TOTALS'),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(`Total Orders: ${totalOrdersCount}`),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    Math.round(totalFlourKg * 10) / 10,
    escapeCsv(''),
    escapeCsv(''),
    totalAmount,
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv(''),
    escapeCsv('')
  ].join(',');

  // UTF-8 BOM: \uFEFF ensures proper decoding in Microsoft Excel and Windows apps
  const csvContent = '\uFEFF' + [headers.join(','), ...rows, summaryRow].join('\r\n');

  try {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const todayStr = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `${filenamePrefix}_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return { success: true, count: orders.length };
  } catch (err) {
    console.error('Error exporting CSV:', err);
    return { success: false, count: 0 };
  }
}
