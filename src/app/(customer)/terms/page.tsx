'use client';

import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useOrders } from '@/context/OrderContext';

export default function TermsPage() {
  const { language } = useLanguage();
  const { storeSettings } = useOrders();

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 hover:text-emerald-700 mb-4"
      >
        <ArrowLeft size={15} />
        <span>{language === 'hi' ? 'होम पर वापस जाएं' : 'Back to Home'}</span>
      </Link>

      <div className="bg-white rounded-2xl border border-[#E8E0D2] p-6 sm:p-8 shadow-2xs space-y-5">
        <div className="flex items-center gap-3 border-b border-[#E8E0D2] pb-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-300 flex items-center justify-center shrink-0">
            <FileText size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              {language === 'hi' ? 'सेवा की शर्तें (Terms of Service)' : 'Terms of Service'}
            </h1>
            <p className="text-xs text-slate-500">{storeSettings.storeName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <p>
            {language === 'hi'
              ? 'सभी आटा उत्पाद ऑर्डर मिलने के बाद ताज़ा पीसे जाते हैं। डिलीवरी का समय स्थान और चक्की बैच के अनुसार बदल सकता है।'
              : 'All flour packs are freshly stone-milled upon order. Estimated delivery times depend on your delivery location and current chakki milling schedule.'}
          </p>
          <p>
            {language === 'hi'
              ? '₹' + storeSettings.freeDeliveryThreshold + ' या उससे अधिक के ऑर्डर पर डिलीवरी निःशुल्क है। ऑनलाइन UPI और कैश ऑन डिलीवरी (COD) दोनों उपलब्ध हैं।'
              : `Orders of ₹${storeSettings.freeDeliveryThreshold} and above qualify for free delivery. Both UPI online payment and Cash on Delivery (COD) are supported where enabled.`}
          </p>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            {language === 'hi' ? 'सहायता के लिए संपर्क करें:' : 'For order assistance:'} {storeSettings.contactPhone} • {storeSettings.operatingHours}
          </p>
        </div>
      </div>
    </div>
  );
}
