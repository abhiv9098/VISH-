'use client';

import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useOrders } from '@/context/OrderContext';

export default function PrivacyPolicyPage() {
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
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              {language === 'hi' ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy'}
            </h1>
            <p className="text-xs text-slate-500">{storeSettings.storeName}</p>
          </div>
        </div>

        <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
          <p>
            {language === 'hi'
              ? 'हम केवल आपका नाम, मोबाइल नंबर, डिलीवरी पता और लोकेशन (यदि आप अनुमति दें) आपका ऑर्डर तैयार करने और समय पर आटा पहुँचाने के लिए उपयोग करते हैं।'
              : 'We collect only the customer details needed to mill and deliver your order accurately: your name, mobile number, delivery address, and optional GPS location.'}
          </p>
          <p>
            {language === 'hi'
              ? 'आपकी जानकारी किसी भी तीसरे पक्ष को बेची या साझा नहीं की जाती है। ऑर्डर से जुड़े अपडेट के लिए हम कॉल या WhatsApp के माध्यम से संपर्क कर सकते हैं।'
              : 'Your personal information is never sold or shared with third-party marketers. We may contact you via phone or WhatsApp strictly for order confirmation and delivery coordination.'}
          </p>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            {language === 'hi' ? 'संपर्क:' : 'Contact:'} {storeSettings.contactPhone} • {storeSettings.address}
          </p>
        </div>
      </div>
    </div>
  );
}
