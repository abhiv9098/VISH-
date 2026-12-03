/* eslint-disable */
'use client';

import { useCart } from '@/context/CartContext';
import { useOrders } from '@/context/OrderContext';
import { useGeolocation } from '@/lib/useGeolocation';
import { useLanguage } from '@/context/LanguageContext';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Zap,
  Clock,
  CheckCircle,
  CheckCircle2, 
  Truck, 
  CreditCard, 
  Banknote, 
  QrCode, 
  ArrowLeft, 
  ArrowRight, 
  ShieldCheck, 
  MapPin, 
  ShoppingBag, 
  Navigation, 
  Compass, 
  AlertTriangle, 
  Loader2, 
  Check, 
  Smartphone,
  ChevronRight
} from 'lucide-react';
import Image from 'next/image';
import QRCode from 'qrcode';
import { checkDeliveryFeasibility } from '@/lib/delivery';

type Step = 1 | 2 | 3 | 4;

interface CheckoutFlowProps {
  title?: string;
}

export default function CheckoutFlow({ title = 'Order Checkout' }: CheckoutFlowProps) {
  const { cart, getCartTotal, clearCart, updateQuantity, addToCart } = useCart();
  const { addOrder, customerProfile, updateCustomerProfile, deliverySettings, products, storeSettings } = useOrders();
  const { language, t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams?.get('productId');
  const qtyParam = parseInt(searchParams?.get('qty') || '1') || 1;

  const { loading: isLocating, error: locationError, successMessage: locationSuccess, detectLocation } = useGeolocation();

  // Auto-populate cart if accessed directly with productId
  useEffect(() => {
    if (cart.length === 0 && productId) {
      const prod = products.find(p => p.id === productId) || products[0];
      if (prod) {
        addToCart(prod, qtyParam);
      }
    }
  }, [cart.length, productId, qtyParam, addToCart]);

  // 3-Step Checkout Progress: 1: Details, 2: Address, 3: Payment, 4: Success
  const [step, setStep] = useState<Step>(1);
  const [deliverySpeed, setDeliverySpeed] = useState<'express' | 'standard'>('standard');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    total: number;
    deliveryEta: string;
    address: string;
    name: string;
    paymentMethod: 'online' | 'cod';
    advancePaid: number;
    remainingAmount: number;
  } | null>(null);

  // Auto-redirect to order tracking after showing success screen
  useEffect(() => {
    if (step === 4 && confirmedOrder) {
      const timer = setTimeout(() => {
        router.push(`/order?newOrder=${confirmedOrder.id}`);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [step, confirmedOrder, router]);

  // Smooth scroll to top on step transition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  const [customerInfo, setCustomerInfo] = useState({
    name: customerProfile?.name || '',
    phone: customerProfile?.phone || '',
    email: customerProfile?.email || '',
    country: customerProfile?.country || 'India',
    state: customerProfile?.state || '',
    district: customerProfile?.district || '',
    city: customerProfile?.city || 'Gurugram',
    locality: customerProfile?.locality || '',
    pincode: customerProfile?.pincode || '122001',
    address: customerProfile?.address || '',
    lat: customerProfile?.coordinates?.lat || undefined as number | undefined,
    lng: customerProfile?.coordinates?.lng || undefined as number | undefined
  });

  const [paymentChoice, setPaymentChoice] = useState<'online' | 'cod'>('online');
  const [paymentSplit, setPaymentSplit] = useState<'full' | 'half'>('full');
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    if (!storeSettings.upiEnabled && storeSettings.codEnabled && paymentChoice === 'online') {
      setPaymentChoice('cod');
    } else if (!storeSettings.codEnabled && storeSettings.upiEnabled && paymentChoice === 'cod') {
      setPaymentChoice('online');
    }
  }, [storeSettings.upiEnabled, storeSettings.codEnabled, paymentChoice]);

  // Delivery charge calculation
  const defaultFeasibility = {
    isExpressAvailable: false,
    expressReason: '',
    estimatedDeliveryTime: 'Today within 2 hrs',
    standardDeliveryTime: 'Today in 3-4 hrs'
  };
  const feasibility = typeof checkDeliveryFeasibility === 'function'
    ? checkDeliveryFeasibility(cart, customerInfo.city, customerInfo.pincode)
    : defaultFeasibility;

  useEffect(() => {
    if (feasibility.isExpressAvailable) {
      setDeliverySpeed('express');
    } else {
      setDeliverySpeed('standard');
    }
  }, [feasibility.isExpressAvailable]);

  const subtotal = getCartTotal();
  const deliveryCharge = subtotal >= (deliverySettings.threshold || 500) ? 0 : (deliverySettings.chargeBelow || 50);
  const total = subtotal + deliveryCharge;

  // Split amounts (Full vs Half Advance)
  const halfAmount = Math.round(total / 2);
  const payableAmount = paymentSplit === 'half' ? halfAmount : total;
  const remainingOnDelivery = total - payableAmount;

  const upiId = (storeSettings.upiId || '9893249212@upi').trim();
  const payeeName = storeSettings.storeName || 'Vishwakarma Atta Chakki';
  const upiPayUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(payeeName)}&am=${payableAmount}&cu=INR&tn=${encodeURIComponent(`Vishwakarma Atta Order Rs.${payableAmount}`)}`;

  useEffect(() => {
    if (payableAmount > 0) {
      QRCode.toDataURL(upiPayUrl, {
        width: 320,
        margin: 2,
        color: {
          dark: '#062e1e',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      })
        .then((url) => setQrCodeUrl(url))
        .catch((err) => console.error('Failed to generate UPI QR:', err));
    }
  }, [payableAmount, upiPayUrl]);

  // Sync with customerProfile when loaded
  useEffect(() => {
    if (customerProfile && customerProfile.name) {
      setCustomerInfo({
        name: customerProfile.name || '',
        phone: customerProfile.phone || '',
        email: customerProfile.email || '',
        country: customerProfile.country || 'India',
        state: customerProfile.state || '',
        district: customerProfile.district || '',
        city: customerProfile.city || 'Gurugram',
        locality: customerProfile.locality || '',
        pincode: customerProfile.pincode || '122001',
        address: customerProfile.address || '',
        lat: customerProfile.coordinates?.lat,
        lng: customerProfile.coordinates?.lng
      });
    }
  }, [customerProfile]);

  // Use My Current Location Handler in Checkout
  const handleUseCurrentLocation = async () => {
    const geo = await detectLocation();
    if (geo) {
      setCustomerInfo(prev => ({
        ...prev,
        country: geo.country || prev.country || 'India',
        state: geo.state || prev.state,
        district: geo.district || prev.district,
        city: geo.city || prev.city,
        locality: geo.locality || prev.locality,
        pincode: geo.pincode || prev.pincode,
        address: geo.fullAddress || prev.address,
        lat: geo.lat,
        lng: geo.lng
      }));
    }
  };

  if (cart.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-md">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShoppingBag size={32} />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">{t('emptyCartTitle')}</h2>
        <p className="text-xs text-slate-500 mb-6">{t('emptyCartDesc')}</p>
        <button 
          onClick={() => router.push('/')} 
          className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-black px-6 py-2.5 rounded-xl transition text-xs shadow-md cursor-pointer"
        >
          {t('exploreFreshAtta')}
        </button>
      </div>
    );
  }

  const handleNext = () => setStep((prev) => Math.min(3, prev + 1) as Step);
  const handleBack = () => setStep((prev) => Math.max(1, prev - 1) as Step);

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const coordinates = (customerInfo.lat !== undefined && customerInfo.lng !== undefined)
      ? { lat: Number(customerInfo.lat), lng: Number(customerInfo.lng) }
      : undefined;

    updateCustomerProfile({
      name: customerInfo.name,
      phone: customerInfo.phone,
      email: customerInfo.email,
      country: customerInfo.country,
      state: customerInfo.state,
      district: customerInfo.district,
      city: customerInfo.city,
      locality: customerInfo.locality,
      pincode: customerInfo.pincode,
      address: customerInfo.address,
      coordinates,
      isVerified: true
    });
    setStep(3);
  };

  const placeOrder = async () => {
    if (isSubmittingRef.current || isSubmitting) return;


    isSubmittingRef.current = true;
    setIsSubmitting(true);
    const timestampPart = Date.now().toString().slice(-6);
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const newOrderId = `ORD-${timestampPart}${randomPart}`;
    
    // Construct complete address string
    const addressParts = [
      customerInfo.address,
      customerInfo.locality,
      customerInfo.city,
      customerInfo.district,
      customerInfo.state,
      customerInfo.pincode,
      customerInfo.country
    ].filter(Boolean);
    const fullAddr = addressParts.join(', ');

    const coordinates = (customerInfo.lat !== undefined && customerInfo.lng !== undefined && !isNaN(customerInfo.lat) && !isNaN(customerInfo.lng))
      ? { lat: Number(customerInfo.lat), lng: Number(customerInfo.lng) }
      : undefined;

    const liveMapUrl = coordinates
      ? `https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}`;

    try {
      const chosenSpeed = (feasibility.isExpressAvailable && deliverySpeed === 'express') ? 'express' : 'standard';
      const chosenEta = chosenSpeed === 'express' ? feasibility.estimatedDeliveryTime : feasibility.standardDeliveryTime;

      const actualPaid = paymentChoice === 'online' ? payableAmount : 0;
      const actualRemaining = paymentChoice === 'online' ? remainingOnDelivery : total;

      await addOrder({
        id: newOrderId,
        date: new Date().toISOString(),
        status: 'Order Placed',
        total: total,
        advancePaid: actualPaid,
        remainingAmount: actualRemaining,
        deliveryType: chosenSpeed,
        estimatedDelivery: chosenEta,
        paymentMethod: paymentChoice,
        transactionId: undefined,
        items: cart,
        customerInfo: {
          name: customerInfo.name,
          phone: customerInfo.phone,
          email: customerInfo.email,
          address: fullAddr,
          locality: customerInfo.locality,
          city: customerInfo.city,
          district: customerInfo.district,
          state: customerInfo.state,
          pincode: customerInfo.pincode,
          country: customerInfo.country,
          coordinates,
          liveLocationUrl: liveMapUrl
        }
      });

      // Update customer profile with the latest verified address
      updateCustomerProfile({
        name: customerInfo.name,
        phone: customerInfo.phone,
        email: customerInfo.email,
        country: customerInfo.country,
        state: customerInfo.state,
        district: customerInfo.district,
        city: customerInfo.city,
        locality: customerInfo.locality,
        pincode: customerInfo.pincode,
        address: customerInfo.address,
        coordinates,
        isVerified: true
      });

      if (typeof window !== 'undefined') {
        localStorage.setItem('vishwakarma_customer_phone', customerInfo.phone);
        try {
          const placed = JSON.parse(localStorage.getItem('vishwakarma_customer_order_ids') || '[]');
          if (Array.isArray(placed)) {
            if (!placed.includes(newOrderId)) placed.push(newOrderId);
            localStorage.setItem('vishwakarma_customer_order_ids', JSON.stringify(placed));
          }
        } catch (e) {}
      }

      clearCart();
      setIsSubmitting(false);

      // Show success screen with big check icon and order details
      setConfirmedOrder({
        id: newOrderId,
        total: total,
        deliveryEta: chosenEta,
        address: fullAddr,
        name: customerInfo.name,
        paymentMethod: paymentChoice,
        advancePaid: actualPaid,
        remainingAmount: actualRemaining
      });
      setStep(4);
    } catch (err) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      alert("Error placing order. Please try again.");
    }
  };

  const displayTitle = language === 'hi' 
    ? (title === 'Place Order' ? 'ऑर्डर दें' : 'ऑर्डर चेकआउट')
    : title;

  return (
    <div className="min-h-[85vh] bg-[#fdfbf7] pt-4 sm:pt-6 pb-32 sm:pb-16 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      
      {/* Page Title */}
      {step !== 4 && (
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{displayTitle}</h1>
            <p className="text-xs text-slate-500">
              {language === 'hi' ? 'शुद्ध चक्की ताज़ा आटा सीधी डिलीवरी' : 'Pure Stone-Milled Chakki Fresh Flour Direct Delivery'}
            </p>
          </div>
          <button 
            onClick={() => router.push('/')} 
            className="text-xs font-bold text-slate-500 hover:text-red-600 bg-white px-3 py-1.5 rounded-full border border-slate-200 transition cursor-pointer"
          >
            {language === 'hi' ? 'बाहर जाएं' : 'Exit'}
          </button>
        </div>
      )}

      <div className="bg-white shadow-md rounded-2xl overflow-hidden border border-amber-900/10">
        
        {/* STEP 1: ORDER DETAILS & QUANTITY ADJUSTMENT */}
        {step === 1 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-lg font-black text-slate-900">
                {language === 'hi' ? 'आपके चुने हुए आटा उत्पाद' : 'Your Selected Flour Items'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'hi' ? 'प्रत्येक पैक में ताज़ा चक्की का पिसा आटा है' : 'Each pack contains fresh stone-ground flour'}
              </p>
            </div>

            {/* Cart Items List with + / - Quantity Controls */}
            <div className="space-y-3">
              {cart.map((item) => {
                const prodName = language === 'hi' && item.product.nameHi ? item.product.nameHi : item.product.name;
                const prodWeight = language === 'hi' ? item.product.weight.replace('KG', 'किलो') : item.product.weight;
                return (
                  <div key={item.product.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="relative w-16 h-16 bg-white rounded-xl overflow-hidden border border-slate-200 shrink-0">
                        <Image src={item.product.image || '/images/wheat_flour.jpg'} alt={prodName} fill className="object-cover" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-sm leading-snug">{prodName}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full text-[10px] font-black">
                            {prodWeight || '5 KG'} {t('pack')}
                          </span>
                          <span className="text-xs font-bold text-slate-500">₹{item.product.price}</span>
                        </div>
                      </div>
                    </div>

                    {/* Editable Quantity Controls */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t sm:border-t-0 pt-2 sm:pt-0">
                      <div className="flex items-center border-2 border-slate-300 rounded-xl bg-white shadow-sm overflow-hidden h-9">
                        <button 
                          type="button" 
                          onClick={() => updateQuantity(item.product.id, Math.max(1, item.quantity - 1))} 
                          className="w-8 h-full flex items-center justify-center text-slate-700 hover:bg-slate-100 font-black text-base cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-8 text-center font-black text-xs text-slate-900">{item.quantity}</span>
                        <button 
                          type="button" 
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)} 
                          className="w-8 h-full flex items-center justify-center text-slate-700 hover:bg-slate-100 font-black text-base cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div className="font-black text-slate-900 text-base min-w-[70px] text-right">
                        ₹{item.product.price * item.quantity}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Estimated Delivery & Express Option */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Truck size={15} className="text-emerald-800" />
                  {language === 'hi' ? 'डिलीवरी का समय और विकल्प' : 'Delivery Speed & Schedule'}
                </span>
                {feasibility.isExpressAvailable ? (
                  <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Zap size={10} className="fill-amber-600 text-amber-600" /> 2-Hour Express Feasible
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Standard Chakki Delivery
                  </span>
                )}
              </div>

              {feasibility.isExpressAvailable ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2 ${deliverySpeed === 'express' ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/30' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                    <input 
                      type="radio" 
                      name="deliverySpeed" 
                      value="express" 
                      checked={deliverySpeed === 'express'} 
                      onChange={() => setDeliverySpeed('express')}
                      className="mt-0.5 text-amber-500"
                    />
                    <div>
                      <p className="font-black text-slate-900 text-xs flex items-center gap-1">
                        ⚡ {language === 'hi' ? '2 घंटे में एक्सप्रेस डिलीवरी' : 'Express Delivery (2 Hours)'}
                      </p>
                      <p className="text-[11px] text-emerald-800 font-bold mt-0.5">
                        {feasibility.estimatedDeliveryTime}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {language === 'hi' ? 'प्राथमिकता चक्की पिसाई' : 'Priority fresh chakki milling'}
                      </p>
                    </div>
                  </label>

                  <label className={`p-3 rounded-xl border cursor-pointer transition flex items-start gap-2 ${deliverySpeed === 'standard' ? 'border-emerald-700 bg-emerald-50/40 ring-2 ring-emerald-700/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                    <input 
                      type="radio" 
                      name="deliverySpeed" 
                      value="standard" 
                      checked={deliverySpeed === 'standard'} 
                      onChange={() => setDeliverySpeed('standard')}
                      className="mt-0.5 text-emerald-700"
                    />
                    <div>
                      <p className="font-black text-slate-900 text-xs flex items-center gap-1">
                        📦 {language === 'hi' ? 'मानक ताज़ा डिलीवरी' : 'Standard Fresh Delivery'}
                      </p>
                      <p className="text-[11px] text-slate-700 font-bold mt-0.5">
                        {feasibility.standardDeliveryTime}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {language === 'hi' ? 'नियमित बैच पिसाई' : 'Standard batch milling'}
                      </p>
                    </div>
                  </label>
                </div>
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs flex items-start gap-2">
                  <Clock size={15} className="text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-800">
                      {language === 'hi' ? 'अनुमानित डिलीवरी:' : 'Estimated Delivery:'} <span className="text-emerald-900 font-black">{feasibility.standardDeliveryTime}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {feasibility.expressReason ? `⚡ 2-Hour Express: ${feasibility.expressReason}` : 'Standard chakki stone milling batch'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="bg-amber-50/40 p-4 rounded-xl border border-amber-900/10 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{t('subtotal')}:</span>
                <span className="font-bold text-slate-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{t('deliveryCharge')}:</span>
                <span className="font-bold text-emerald-800">{deliveryCharge === 0 ? t('freeDelivery') : `+₹${deliveryCharge}`}</span>
              </div>
              <div className="flex justify-between border-t border-amber-900/10 pt-2 font-black text-slate-900 text-sm">
                <span>{t('grandTotal')}:</span>
                <span className="text-emerald-950 font-black text-lg">₹{total}</span>
              </div>
            </div>

            <button 
              onClick={() => setStep(2)}
              className="w-full bg-amber-500 hover:bg-amber-600 text-emerald-950 font-black text-sm py-3.5 rounded-xl transition flex justify-center items-center gap-2 cursor-pointer shadow-md active:scale-95"
            >
              {language === 'hi' ? 'पते पर आगे बढ़ें' : 'Proceed to Address'} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* STEP 2: ADDRESS WITH GPS LOCATION DETECTION */}
        {step === 2 && (
          <div className="p-5 sm:p-8 space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <button onClick={handleBack} className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer">
                <ArrowLeft size={16} />
              </button>
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {language === 'hi' ? 'डिलीवरी पता' : 'Delivery Address'}
                </h2>
                <p className="text-xs text-slate-500">
                  {language === 'hi' ? 'हम आपका चक्की का आटा कहां पहुंचाएं?' : 'Where should we deliver your chakki flour?'}
                </p>
              </div>
            </div>

            {/* GPS Location Highlight Banner */}
            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                    <Compass size={15} className="text-amber-700" />
                    {t('autoGpsNotice')}
                  </p>
                  <p className="text-[11px] text-amber-900/80 mt-0.5">
                    {t('autoGpsDesc')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isLocating}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm ${
                    isLocating
                      ? 'bg-amber-200 text-amber-800 cursor-not-allowed'
                      : 'bg-emerald-950 hover:bg-emerald-900 text-amber-300 active:scale-95'
                  }`}
                >
                  {isLocating ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> {t('detectingGps')}
                    </>
                  ) : (
                    <>
                      <Navigation size={14} /> {t('useCurrentLocation')}
                    </>
                  )}
                </button>
              </div>

              {/* Error Alert */}
              {locationError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700">
                  <AlertTriangle size={16} className="text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">GPS Notice:</p>
                    <p className="text-[11px] leading-relaxed text-red-600">{locationError}</p>
                  </div>
                </div>
              )}

              {/* Success Alert */}
              {locationSuccess && (
                <div className="p-3 bg-emerald-100/80 border border-emerald-300 rounded-xl flex items-start gap-2 text-xs text-emerald-950">
                  <CheckCircle size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{locationSuccess}</p>
                    {customerInfo.lat && customerInfo.lng && (
                      <p className="text-[10px] text-emerald-800 font-medium mt-0.5">
                        Latitude: {customerInfo.lat.toFixed(5)}, Longitude: {customerInfo.lng.toFixed(5)}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Address Form */}
            <form onSubmit={handleAddressSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('fullName')}</label>
                  <input 
                    required 
                    type="text" 
                    value={customerInfo.name} 
                    onChange={e => setCustomerInfo({...customerInfo, name: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder={language === 'hi' ? 'उदा. राहुल शर्मा' : 'e.g. Rahul Sharma'} 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('mobileNumber')}</label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 text-slate-600 font-bold text-xs">
                      +91
                    </span>
                    <input 
                      required 
                      type="tel" 
                      pattern="[0-9]{10}" 
                      value={customerInfo.phone} 
                      onChange={e => setCustomerInfo({...customerInfo, phone: e.target.value})} 
                      className="flex-1 border border-slate-200 rounded-r-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                      placeholder={language === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'} 
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{t('completeDeliveryAddress')}</label>
                <textarea 
                  required 
                  rows={2} 
                  value={customerInfo.address} 
                  onChange={e => setCustomerInfo({...customerInfo, address: e.target.value})} 
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                  placeholder={language === 'hi' ? 'मकान / फ्लैट नं., सोसायटी, सड़क, इलाका' : 'House / Flat No, Street, Landmark, Area'}
                ></textarea>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('localityLandmark')}</label>
                  <input 
                    type="text" 
                    value={customerInfo.locality} 
                    onChange={e => setCustomerInfo({...customerInfo, locality: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="Sector 14 / Near Metro" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('city')}</label>
                  <input 
                    required 
                    type="text" 
                    value={customerInfo.city} 
                    onChange={e => setCustomerInfo({...customerInfo, city: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="Gurugram" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('district')}</label>
                  <input 
                    type="text" 
                    value={customerInfo.district} 
                    onChange={e => setCustomerInfo({...customerInfo, district: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="Gurugram" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('state')}</label>
                  <input 
                    type="text" 
                    value={customerInfo.state} 
                    onChange={e => setCustomerInfo({...customerInfo, state: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="Haryana" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('pincode')}</label>
                  <input 
                    required 
                    type="text" 
                    value={customerInfo.pincode} 
                    onChange={e => setCustomerInfo({...customerInfo, pincode: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="122001" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">{t('country')}</label>
                  <input 
                    required 
                    type="text" 
                    value={customerInfo.country} 
                    onChange={e => setCustomerInfo({...customerInfo, country: e.target.value})} 
                    className="w-full border border-slate-200 rounded-xl p-3 text-xs outline-none focus:ring-2 focus:ring-emerald-700 font-semibold" 
                    placeholder="India" 
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full mt-4 bg-amber-500 hover:bg-amber-600 text-emerald-950 font-black text-sm py-3.5 rounded-xl transition flex justify-center items-center gap-2 cursor-pointer shadow-md active:scale-95"
              >
                {language === 'hi' ? 'भुगतान पर आगे बढ़ें' : 'Proceed to Payment'} <ArrowRight size={16} />
              </button>
            </form>
          </div>
        )}

        {/* STEP 3: PAYMENT */}
        {step === 3 && (
          <div className="p-4 sm:p-8 space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <button 
                onClick={handleBack} 
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                title="Go back"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">{t('selectPaymentMode')}</h2>
                <p className="text-xs text-slate-500">
                  {language === 'hi' ? 'ऑनलाइन भुगतान करें या कैश ऑन डिलीवरी चुनें' : 'Pay securely online or choose Cash on Delivery'}
                </p>
              </div>
            </div>

            {/* Payment Method Option Cards (Matching Screenshot 2026-10-30 211057.png) */}
            <div className="space-y-3">
              {/* Option 1: UPI / Online Payment */}
              {storeSettings.upiEnabled && (
              <div 
                onClick={() => setPaymentChoice('online')}
                className={`p-3.5 sm:p-4 rounded-2xl cursor-pointer transition flex items-center justify-between border-2 select-none ${
                  paymentChoice === 'online' 
                    ? 'border-[#0f6848] bg-[#f0f9f4] shadow-xs' 
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${paymentChoice === 'online' ? 'bg-[#0f6848]/10 text-[#0f6848]' : 'bg-slate-100 text-slate-600'}`}>
                    <QrCode size={22} />
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-xs sm:text-sm">{t('upiOnline')}</p>
                    <p className="text-[11px] text-slate-500">
                      {language === 'hi' ? '(आधा / पूरा भुगतान)' : '(Half / Full Payment)'}
                    </p>
                  </div>
                </div>
                <ChevronRight size={18} className={paymentChoice === 'online' ? 'text-[#0f6848]' : 'text-slate-400'} />
              </div>
              )}

              {/* Option 2: Cash on Delivery */}
              {storeSettings.codEnabled && (
              <div 
                onClick={() => setPaymentChoice('cod')}
                className={`p-3.5 sm:p-4 rounded-2xl cursor-pointer transition flex items-center justify-between border-2 select-none ${
                  paymentChoice === 'cod' 
                    ? 'border-[#0f6848] bg-[#f0f9f4] shadow-xs' 
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${paymentChoice === 'cod' ? 'bg-[#0f6848]/10 text-[#0f6848]' : 'bg-slate-100 text-slate-600'}`}>
                    <Banknote size={22} />
                  </div>
                  <div>
                    <p className="font-black text-slate-900 text-xs sm:text-sm">{t('cod')}</p>
                    <p className="text-[11px] text-slate-500">
                      {language === 'hi' ? `(डिलीवरी के समय ₹${total} नकद भुगतान)` : '(Available after payment)'}
                    </p>
                  </div>
                </div>
                {paymentChoice === 'cod' ? (
                  <div className="w-5 h-5 rounded-full bg-[#0f6848] text-white flex items-center justify-center shadow-2xs">
                    <Check size={12} strokeWidth={3} />
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full border border-slate-300" />
                )}
              </div>
              )}
            </div>

            {paymentChoice === 'online' && (
              <div className="bg-gradient-to-b from-slate-50 to-white p-4 sm:p-5 rounded-2xl border-2 border-emerald-800/20 text-center space-y-3.5 shadow-2xs animate-in fade-in">
                
                {/* Header Badge */}
                <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-950 px-3 py-1 rounded-full text-xs font-black">
                  <QrCode size={14} className="text-emerald-800" />
                  <span>{language === 'hi' ? 'UPI क्यूआर कोड स्कैन करके भुगतान करें' : 'Scan QR Code with Any UPI App'}</span>
                </div>

                {/* Half / Full Payment Selection Toggle */}
                <div className="bg-white p-3 rounded-xl border border-emerald-800/15 text-left space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    {language === 'hi' ? 'भुगतान का विकल्प चुनें:' : 'Select Payment Option:'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentSplit('full')}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        paymentSplit === 'full'
                          ? 'border-[#0f6848] bg-[#f0f9f4] ring-2 ring-[#0f6848]/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{language === 'hi' ? 'पूरा भुगतान' : 'Full Payment'}</p>
                      <p className="text-base font-black text-[#0f6848]">₹{total}</p>
                      <p className="text-[10px] text-slate-500">{language === 'hi' ? '100% ऑनलाइन' : '100% Online'}</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentSplit('half')}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        paymentSplit === 'half'
                          ? 'border-[#0f6848] bg-[#f0f9f4] ring-2 ring-[#0f6848]/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-bold text-slate-900">{language === 'hi' ? 'आधा एडवांस (50%)' : 'Half Advance (50%)'}</p>
                      <p className="text-base font-black text-[#0f6848]">₹{halfAmount}</p>
                      <p className="text-[10px] text-slate-500">
                        {language === 'hi' ? `बाकी ₹${total - halfAmount} डिलीवरी पर` : `Bal. ₹${total - halfAmount} on Delivery`}
                      </p>
                    </button>
                  </div>
                </div>

                {/* Amount to Pay */}
                <div>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                    {language === 'hi' ? 'भुगतान राशि' : 'Amount to Pay'}
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-950 tracking-tight">
                    ₹{payableAmount}
                  </p>
                </div>

                {/* Scannable Real QR Code */}
                <div className="relative inline-block mx-auto bg-white p-3 rounded-2xl border-2 border-emerald-700/20 shadow-md">
                  {qrCodeUrl ? (
                    <img 
                      src={qrCodeUrl} 
                      alt={`UPI QR Code to Pay ₹${payableAmount} to ${upiId}`}
                      className="w-48 h-48 sm:w-56 sm:h-56 mx-auto rounded-xl object-contain block"
                    />
                  ) : (
                    <div className="w-48 h-48 sm:w-56 sm:h-56 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 size={28} className="animate-spin text-emerald-700" />
                      <span className="text-xs font-bold">Generating QR Code...</span>
                    </div>
                  )}

                  {/* Centered Small Brand Badge */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg border border-emerald-700/30 shadow-xs pointer-events-none">
                    <span className="text-[10px] font-black text-emerald-950">🌾 VISHWAKARMA</span>
                  </div>
                </div>

                {/* Direct Tap-to-Pay button on Mobile Phone */}
                <div>
                  <a
                    href={upiPayUrl}
                    className="inline-flex items-center justify-center gap-2 bg-emerald-900 hover:bg-emerald-950 active:scale-95 text-amber-300 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition touch-manipulation w-full sm:w-auto"
                  >
                    <Smartphone size={16} />
                    <span>{language === 'hi' ? 'सीधे UPI ऐप से भुगतान करें' : 'Pay Directly via UPI App'}</span>
                  </a>
                  <p className="text-[10.5px] text-slate-500 mt-1">
                    {language === 'hi' ? 'Google Pay, PhonePe, Paytm या BHIM से स्कैन या पे करें' : 'Compatible with GPay, PhonePe, Paytm, BHIM & all UPI apps'}
                  </p>
                </div>


              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
              <div>
                <span className="text-xs text-slate-500">{t('grandTotal')}:</span>
                <p className="text-xl font-black text-emerald-950">₹{total}</p>
                {paymentChoice === 'online' && paymentSplit === 'half' && (
                  <p className="text-[11px] text-[#0f6848] font-bold">
                    (₹{payableAmount} Now + ₹{remainingOnDelivery} COD)
                  </p>
                )}
              </div>

              <button 
                onClick={placeOrder}
                disabled={isSubmitting}
                className={`w-full sm:w-auto px-8 py-3.5 rounded-xl font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-md ${
                  isSubmitting 
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed pointer-events-none' 
                    : 'bg-emerald-950 hover:bg-emerald-900 text-amber-400 cursor-pointer active:scale-95'
                }`}
              >
                {isSubmitting 
                  ? (language === 'hi' ? 'ऑर्डर दिया जा रहा है...' : 'Placing Order...') 
                  : (language === 'hi' ? 'ऑर्डर कन्फ़र्म करें' : 'Confirm & Place Order')} <CheckCircle size={16} />
              </button>
            </div>

          </div>
        )}

        {/* STEP 4: ORDER PLACED SUCCESS SCREEN */}
        {step === 4 && confirmedOrder && (
          <div className="p-6 sm:p-12 text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
            {/* Big Check Icon */}
            <div className="relative inline-flex items-center justify-center my-2">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 ring-8 ring-emerald-50 shadow-md">
                <CheckCircle2 size={64} className="text-emerald-600 stroke-[2.5]" />
              </div>
            </div>

            {/* Success Heading & Subtitle */}
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Order placed successfully
              </h2>
              <p className="text-sm sm:text-base font-bold text-emerald-700">
                {language === 'hi' ? 'ऑर्डर सफलतापूर्वक दर्ज हो गया!' : 'Your fresh flour order has been confirmed!'}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                {language === 'hi' 
                  ? 'विश्वकर्मा आटा चक्की से शुद्ध ताज़ा आटा पीसकर आपकी ओर भेजा जाएगा।' 
                  : 'Freshly milled 100% pure stone-ground flour is being prepared for your delivery.'}
              </p>
            </div>

            {/* Order Details Card */}
            <div className="bg-[#FFF8ED] border border-[#E8E0D2] rounded-2xl p-4 sm:p-5 max-w-md mx-auto text-left space-y-3 shadow-2xs">
              <div className="flex items-center justify-between border-b border-amber-900/10 pb-2.5">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  {language === 'hi' ? 'ऑर्डर आईडी' : 'Order ID'}
                </span>
                <span className="font-mono font-black text-xs sm:text-sm text-emerald-950 bg-emerald-100/90 px-2.5 py-0.5 rounded-lg border border-emerald-300">
                  {confirmedOrder.id}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-600 font-medium">
                  {language === 'hi' ? 'कुल राशि' : 'Total Amount'}
                </span>
                <span className="font-black text-slate-900 text-base">₹{confirmedOrder.total}</span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-600 font-medium">
                  {language === 'hi' ? 'भुगतान माध्यम' : 'Payment Mode'}
                </span>
                <span className="font-bold text-xs uppercase px-2 py-0.5 rounded-md bg-white border border-[#E8E0D2] text-slate-700">
                  {confirmedOrder.paymentMethod === 'online' ? 'Online UPI' : 'Cash on Delivery (COD)'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-600 font-medium">
                  {language === 'hi' ? 'डिलीवरी का समय' : 'Estimated Delivery'}
                </span>
                <span className="font-bold text-emerald-800">{confirmedOrder.deliveryEta}</span>
              </div>

              {confirmedOrder.address && (
                <div className="text-xs border-t border-amber-900/10 pt-2 text-slate-600">
                  <span className="font-bold block text-slate-700 mb-0.5">
                    {language === 'hi' ? 'डिलीवरी का पता:' : 'Delivering to:'}
                  </span>
                  <p className="line-clamp-2 text-slate-600 leading-relaxed font-normal">{confirmedOrder.address}</p>
                </div>
              )}
            </div>

            {/* Action Buttons & Navigation */}
            <div className="space-y-3 pt-2 max-w-md mx-auto">
              <button
                onClick={() => router.push(`/order?newOrder=${confirmedOrder.id}`)}
                className="w-full bg-emerald-900 hover:bg-emerald-950 active:scale-98 text-amber-300 py-3.5 px-6 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
              >
                <span>{language === 'hi' ? 'ऑर्डर ट्रैक करें' : 'Track Order Status'}</span>
                <ArrowRight size={18} />
              </button>

              <button
                onClick={() => router.push('/')}
                className="w-full bg-white hover:bg-slate-50 active:scale-98 text-slate-700 py-2.5 px-4 rounded-xl font-bold text-xs border border-slate-200 transition cursor-pointer"
              >
                {language === 'hi' ? 'होम पेज पर जाएं' : 'Continue Shopping'}
              </button>

              <p className="text-[11px] text-slate-400">
                {language === 'hi' 
                  ? 'कुछ पलों में आपको ऑर्डर ट्रैकिंग पेज पर भेजा जा रहा है...' 
                  : 'Redirecting to your order tracking page in 3 seconds...'}
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
