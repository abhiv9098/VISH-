/* eslint-disable */
'use client';

import { useCart } from '@/context/CartContext';
import { useOrders } from '@/context/OrderContext';
import { useLanguage } from '@/context/LanguageContext';
import Link from 'next/link';
import Image from 'next/image';
import { Minus, Plus, Trash2, ArrowRight } from 'lucide-react';

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, getCartTotal, getCartCount } = useCart();
  const { deliverySettings } = useOrders();
  const { language, t } = useLanguage();

  const subtotal = getCartTotal();
  const threshold = deliverySettings.threshold || 500;
  const deliveryCharge = subtotal === 0 ? 0 : subtotal >= threshold ? 0 : (deliverySettings.chargeBelow || 50);
  const total = subtotal + deliveryCharge;

  if (cart.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="bg-gray-100 p-8 rounded-full mb-6">
          <Trash2 size={48} className="text-gray-400" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('emptyCartTitle')}</h2>
        <p className="text-gray-500 mb-8">{t('emptyCartDesc')}</p>
        <Link href="/" className="bg-yellow-500 hover:bg-yellow-600 text-green-950 font-bold px-8 py-3 rounded-md transition inline-flex items-center gap-2">
          {t('startShopping')} <ArrowRight size={20} />
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">{t('cartCountTitle', { count: getCartCount() })}</h1>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Cart Items */}
        <div className="w-full lg:w-2/3">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="hidden md:grid grid-cols-6 gap-4 p-4 border-b bg-gray-50 text-sm font-semibold text-gray-600">
              <div className="col-span-3">{t('product')}</div>
              <div className="text-center">{t('price')}</div>
              <div className="text-center">{t('quantity')}</div>
              <div className="text-right">{t('total')}</div>
            </div>

            <div className="divide-y divide-gray-100">
              {cart.map((item) => {
                const displayName = language === 'hi' && item.product.nameHi ? item.product.nameHi : item.product.name;
                return (
                  <div key={item.product.id} className="p-4 flex flex-col md:grid md:grid-cols-6 gap-4 items-center">
                    <div className="col-span-3 flex items-center gap-4 w-full">
                      <div className="relative w-20 h-20 bg-gray-50 rounded flex-shrink-0">
                        <Image src={item.product.image} alt={displayName} fill className="object-cover rounded" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 line-clamp-2">{displayName}</h3>
                        <p className="text-sm text-green-700 font-medium mt-1">{item.product.weight}</p>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-red-500 text-xs font-medium mt-2 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Trash2 size={12} /> {t('remove')}
                        </button>
                      </div>
                    </div>

                    <div className="hidden md:block text-center font-medium text-gray-900">
                      ₹{item.product.price}
                    </div>

                    <div className="flex justify-between md:justify-center w-full md:w-auto">
                      <span className="md:hidden font-medium">{t('quantity')}:</span>
                      <div className="flex items-center border border-gray-300 rounded overflow-hidden h-8 w-24">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-8 h-full flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-600 transition cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <div className="flex-1 h-full flex items-center justify-center font-bold text-sm text-gray-900 border-x border-gray-300">
                          {item.quantity}
                        </div>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-8 h-full flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-600 transition cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between md:block w-full md:w-auto text-right font-bold text-gray-900 text-lg">
                      <span className="md:hidden">{t('total')}:</span>
                      ₹{item.product.price * item.quantity}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="w-full lg:w-1/3">
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm sticky top-24">
            <h2 className="font-bold text-lg mb-6 border-b pb-4">{t('orderSummary')}</h2>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-gray-600">
                <span>{t('subtotal')}</span>
                <span className="font-medium text-gray-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>{t('deliveryCharge')}</span>
                <span className={`font-medium ${deliveryCharge === 0 ? 'text-green-700 font-bold' : 'text-gray-900'}`}>
                  {deliveryCharge === 0 ? t('freeDelivery') : `₹${deliveryCharge}`}
                </span>
              </div>
              {deliveryCharge > 0 && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {language === 'hi'
                    ? `₹${threshold - subtotal} और जोड़ें और मुफ़्त डिलीवरी पाएं!`
                    : `Add ₹${threshold - subtotal} more for FREE delivery!`}
                </p>
              )}
              <div className="flex justify-between text-green-600 font-medium">
                <span>{t('discount')}</span>
                <span>- ₹0</span>
              </div>
            </div>

            <div className="border-t pt-4 mb-8">
              <div className="flex justify-between items-center">
                <span className="font-bold text-lg text-gray-900">{t('grandTotal')}</span>
                <span className="font-bold text-2xl text-green-700">₹{total}</span>
              </div>
              <p className="text-xs text-gray-500 mt-1 text-right">{t('inclusiveTaxes')}</p>
            </div>

            <Link
              href="/checkout"
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold py-3 rounded-lg transition flex justify-center shadow-sm"
            >
              {t('proceedToCheckout')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
