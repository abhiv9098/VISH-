'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Order } from '@/lib/data';
import QRCode from 'qrcode';
import { Printer, X, Copy, Check, Navigation, Download, Sparkles, Scale, Phone, MapPin, CheckCircle2 } from 'lucide-react';

export function calculateOrderWeightKg(order: Order): number {
  if (!order || !order.items || !Array.isArray(order.items)) return 0;
  let total = 0;
  for (const item of order.items) {
    const qty = Number(item.quantity) || 1;
    const wtStr = item.product?.weight || '5 KG';
    const match = wtStr.match(/([\d.]+)\s*(kg|g|kilo|gram)?/i);
    if (match) {
      let val = parseFloat(match[1]) || 0;
      const unit = (match[2] || 'kg').toLowerCase();
      if (unit === 'g' || unit === 'gram') val /= 1000;
      total += val * qty;
    } else {
      total += 5 * qty;
    }
  }
  return Math.round(total * 10) / 10;
}

interface ThermalBillSlipProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  storeName?: string;
  storePhone?: string;
  storeAddress?: string;
}

export default function ThermalBillSlip({
  order,
  isOpen,
  onClose,
  storeName = 'विश्वकर्मा आटा चक्की (Vishwakarma Atta Chakki)',
  storePhone = '+91 98932 49212',
  storeAddress = 'Near Vishwakarma Mandir, Main Market, Sonkach, Dewas, M.P.'
}: ThermalBillSlipProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const slipRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Generate GPS QR Code for Delivery Boy
  useEffect(() => {
    if (!order) return;

    const coords = order.customerInfo?.coordinates;
    const address = order.customerInfo?.address || '';
    
    // Best navigation URL: liveLocationUrl > GPS coordinates > encoded address query
    const mapsNavUrl = order.customerInfo?.liveLocationUrl ||
      (coords && coords.lat && coords.lng
        ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`);

    QRCode.toDataURL(mapsNavUrl, {
      width: 220,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrCodeUrl(url))
      .catch((err) => console.error('Failed to generate GPS QR:', err));
  }, [order]);

  if (!isOpen || !order) return null;

  const totalWeightKg = calculateOrderWeightKg(order);
  const orderDateObj = order.date ? new Date(order.date) : new Date();
  const formattedDate = orderDateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = orderDateObj.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const safeName = order.customerInfo?.name || 'Customer';
  const safePhone = order.customerInfo?.phone || '';
  const safeAddress = order.customerInfo?.address || 'N/A';
  const coords = order.customerInfo?.coordinates;
  const mapsNavUrl = order.customerInfo?.liveLocationUrl ||
    (coords && coords.lat && coords.lng
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeAddress)}`);

  const isPaidOnline = (order.advancePaid ?? 0) >= order.total || order.paymentMethod === 'online';
  const advancePaid = Number(order.advancePaid || 0);
  const balanceDue = Math.max(0, order.total - advancePaid);
  const isExpress = order.deliveryType === 'express' || (typeof order.estimatedDelivery === 'string' && order.estimatedDelivery.toLowerCase().includes('within 2'));

  const handlePrint = () => {
    window.print();
  };

  const handleCopyMapLink = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(mapsNavUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[420px] bg-slate-900 rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col max-h-[96vh]">
        
        {/* Top Control Bar (Hidden when printing via no-print) */}
        <div className="no-print bg-slate-800 text-white px-4 py-3 flex items-center justify-between border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <Printer size={18} className="text-amber-400" />
            <h3 className="font-bold text-sm tracking-tight text-white">
              Thermal Packaging Slip
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
              title="Print on Thermal Receipt Printer or A4"
            >
              <Printer size={14} />
              <span>Print (प्रिंट)</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-700 transition"
              title="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Thermal Receipt Container */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-900/60 flex justify-center">
          
          <div 
            ref={slipRef}
            id="thermal-slip-print-area"
            className="thermal-slip-print-container w-full max-w-[340px] bg-white text-black p-4 font-mono text-[12px] leading-tight rounded-xl shadow-lg border border-slate-200"
            style={{
              fontFamily: '"Courier New", Courier, monospace, system-ui'
            }}
          >
            {/* Header: Store Info */}
            <div className="text-center pb-2 border-b-2 border-dashed border-black">
              <h1 className="font-black text-[15px] uppercase tracking-wide leading-tight text-black">
                विश्वकर्मा आटा चक्की
              </h1>
              <p className="font-bold text-[12px] text-gray-800 tracking-tight">
                VISHWAKARMA ATTA CHAKKI
              </p>
              <p className="text-[10px] text-gray-600 italic">
                100% Pure, Fresh Stone-Milled Chakki Atta
              </p>
              <p className="text-[9.5px] text-gray-700 mt-1 leading-snug">
                {storeAddress}
              </p>
              <p className="text-[10.5px] font-bold text-black mt-0.5">
                📞 {storePhone}
              </p>
            </div>

            {/* Slip Title & Metadata */}
            <div className="py-2 border-b border-dashed border-black space-y-1">
              <div className="flex justify-between items-center text-[10.5px]">
                <span className="font-bold bg-black text-white px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider">
                  CHAKKI PACKING SLIP
                </span>
                <span className="font-bold text-black">
                  {isExpress ? '⚡ EXPRESS 2H' : '🕒 STANDARD'}
                </span>
              </div>
              <div className="flex justify-between text-[11px] pt-1">
                <span>ORDER #:</span>
                <span className="font-black text-black">{order.id}</span>
              </div>
              <div className="flex justify-between text-[10.5px] text-gray-700">
                <span>DATE/TIME:</span>
                <span>{formattedDate}, {formattedTime}</span>
              </div>
            </div>

            {/* Customer Details */}
            <div className="py-2 border-b border-dashed border-black space-y-1">
              <p className="font-black text-[11px] uppercase tracking-wide text-black">
                [DELIVERY TO / ग्राहक विवरण]
              </p>
              <div className="flex justify-between font-bold text-black text-[11.5px]">
                <span>NAME:</span>
                <span className="text-right truncate ml-2">{safeName}</span>
              </div>
              <div className="flex justify-between font-bold text-black text-[11px]">
                <span>PHONE:</span>
                <span className="text-right">{safePhone || 'N/A'}</span>
              </div>
              <div className="text-[10.5px] text-black pt-0.5">
                <span className="font-bold">ADDRESS: </span>
                <span className="leading-snug">{safeAddress}</span>
              </div>
              {order.customerInfo?.city && (
                <div className="flex justify-between text-[10px] text-gray-700">
                  <span>CITY/PIN:</span>
                  <span>{order.customerInfo.city} - {order.customerInfo.pincode || ''}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-2 border-b border-dashed border-black">
              <p className="font-black text-[11px] uppercase tracking-wide text-black mb-1.5">
                [ITEMS TO PACK / पिसाई व पैकिंग]
              </p>
              <div className="grid grid-cols-12 text-[10px] font-bold pb-1 border-b border-gray-400 uppercase">
                <span className="col-span-6">ITEM</span>
                <span className="col-span-2 text-center">WT</span>
                <span className="col-span-2 text-center">QTY</span>
                <span className="col-span-2 text-right">AMT</span>
              </div>
              <div className="divide-y divide-gray-200 py-1 space-y-1">
                {(order.items || []).map((item, index) => {
                  const itemPrice = (item.product?.price || 0) * (item.quantity || 1);
                  return (
                    <div key={index} className="grid grid-cols-12 text-[10.5px] pt-1 items-baseline">
                      <span className="col-span-6 font-bold text-black truncate pr-1">
                        {item.product?.name?.split('(')[0]?.trim() || 'Atta'}
                      </span>
                      <span className="col-span-2 text-center text-[10px] text-gray-800 font-bold">
                        {item.product?.weight || '5 KG'}
                      </span>
                      <span className="col-span-2 text-center font-bold text-black">
                        {item.quantity}x
                      </span>
                      <span className="col-span-2 text-right font-bold text-black">
                        ₹{itemPrice}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PROMINENT TOTAL FLOUR WEIGHT BANNER (FOR CHAKKI OPERATOR) */}
            <div className="my-2.5 p-2 bg-gray-100 border-2 border-black rounded text-center space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-700">
                ⚖️ TOTAL PACKING WEIGHT (कुल आटा वजन)
              </p>
              <p className="text-[17px] font-black text-black tracking-tight">
                ★ {totalWeightKg.toFixed(1)} KG ★
              </p>
              <p className="text-[9px] text-gray-600">
                (तौल कर बैग्स पैक करें / Ensure exact milling weight)
              </p>
            </div>

            {/* Payment Summary */}
            <div className="py-1.5 border-b border-dashed border-black space-y-1 text-[11px]">
              <div className="flex justify-between text-gray-700">
                <span>SUBTOTAL:</span>
                <span>₹{order.subtotal ?? order.total}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>DELIVERY FEE:</span>
                <span>{order.deliveryFee ? `₹${order.deliveryFee}` : 'FREE (₹0)'}</span>
              </div>
              <div className="flex justify-between font-bold text-black pt-1 border-t border-gray-300 text-[12px]">
                <span>ORDER TOTAL:</span>
                <span>₹{order.total}</span>
              </div>
            </div>

            {/* Cash Collection Box (For Delivery Boy) */}
            <div className="my-2 p-2 border-2 border-black text-center space-y-0.5">
              {isPaidOnline ? (
                <div>
                  <p className="text-[11px] font-black bg-black text-white px-1 py-0.5 tracking-wide uppercase">
                    PAID ONLINE - DO NOT COLLECT CASH
                  </p>
                  <p className="text-[9.5px] font-bold text-gray-800 mt-1">
                    (ऑनलाइन भुगतान प्राप्त - ग्राहक से रुपये न लें)
                  </p>
                  <p className="text-[11px] font-black text-black mt-0.5">
                    AMOUNT TO COLLECT: ₹0
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-gray-800">
                    💵 CASH ON DELIVERY (नकद लेना है)
                  </p>
                  <p className="text-[16px] font-black text-black">
                    COLLECT CASH: ₹{balanceDue || order.total}
                  </p>
                  <p className="text-[9.5px] text-gray-700">
                    (डिलीवरी पर ग्राहक से ₹{balanceDue || order.total} नकद प्राप्त करें)
                  </p>
                </div>
              )}
            </div>

            {/* GPS QR Code for Delivery Boy */}
            <div className="py-2 border-b border-dashed border-black text-center space-y-1">
              <p className="font-black text-[10.5px] uppercase tracking-wide text-black">
                📍 DELIVERY BOY GPS NAVIGATION
              </p>
              <div className="inline-block p-1 bg-white border border-black rounded mx-auto">
                {qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Google Maps GPS Navigation QR Code"
                    className="w-32 h-32 mx-auto block object-contain"
                  />
                ) : (
                  <div className="w-32 h-32 flex items-center justify-center text-[10px] text-gray-400">
                    Loading GPS QR...
                  </div>
                )}
              </div>
              <p className="text-[9.5px] font-bold text-black leading-tight">
                Scan with Phone Camera to Open Google Maps
              </p>
              <p className="text-[8.5px] text-gray-600">
                (डिलीवरी लोकेशन के लिए मोबाइल कैमरा से स्कैन करें)
              </p>
            </div>

            {/* Footer Blessing */}
            <div className="pt-2 text-center space-y-0.5 text-[9.5px] text-gray-700">
              <p className="font-bold text-black">
                *** शुद्ध खाएं, स्वस्थ रहें ***
              </p>
              <p>Thank you for choosing Vishwakarma Atta Chakki!</p>
              <p className="text-[8.5px] text-gray-500 font-mono">
                Printed: {new Date().toLocaleDateString('en-IN')} {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

          </div>

        </div>

        {/* Modal Bottom Actions Bar (no-print) */}
        <div className="no-print bg-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 shrink-0">
          <button
            onClick={handleCopyMapLink}
            className="text-xs text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 transition active:scale-95 cursor-pointer"
          >
            {copiedLink ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            <span>{copiedLink ? 'GPS Link Copied!' : 'Copy Google Maps Link'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition active:scale-95 shadow-md cursor-pointer"
            >
              <Printer size={15} />
              <span>Print Thermal Slip (पर्ची प्रिंट करें)</span>
            </button>
            <button
              onClick={onClose}
              className="bg-slate-700 hover:bg-slate-600 text-white font-medium text-xs px-3 py-2 rounded-xl transition"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
