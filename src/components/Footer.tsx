'use client';

import Link from 'next/link';
import { Wheat, Clock, Phone, MapPin } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useOrders } from '@/context/OrderContext';

export default function Footer() {
  const { t } = useLanguage();
  const { storeSettings } = useOrders();

  const phoneClean = (storeSettings.contactPhone || '+91 98932 49212').replace(/[^0-9+]/g, '');

  return (
    <footer className="bg-green-950 text-gray-300 pt-8 md:pt-12 pb-4 md:pb-6">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mb-6 md:mb-8">
          <div>
            <Link href="/" className="flex items-center gap-2 mb-3 md:mb-4 text-white">
              <Wheat size={28} className="text-yellow-400 md:w-8 md:h-8" />
              <div>
                <h2 className="text-lg md:text-xl font-bold tracking-wide leading-tight">VISHWAKARMA</h2>
                <p className="text-[10px] md:text-xs text-yellow-400 tracking-wider font-semibold uppercase">Chakki</p>
              </div>
            </Link>
            <p className="text-xs md:text-sm text-gray-400 mb-3 md:mb-4">
              {t('footerDesc')}
            </p>
            <p className="text-xs text-emerald-300/90 font-medium">
              {storeSettings.tagline}
            </p>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-2 md:mb-4 text-base md:text-lg">{t('categories')}</h3>
            <ul className="space-y-1.5 md:space-y-2 text-xs md:text-sm">
              <li><Link href="/?category=Gehu%20Atta" className="hover:text-yellow-400 transition">{t('cat_Gehu Atta')}</Link></li>
              <li><Link href="/?category=Multigrain%20Atta" className="hover:text-yellow-400 transition">{t('cat_Multigrain Atta')}</Link></li>
              <li><Link href="/?category=Makka%20Atta" className="hover:text-yellow-400 transition">{t('cat_Makka Atta')}</Link></li>
              <li><Link href="/?category=Besan" className="hover:text-yellow-400 transition">{t('cat_Besan')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-2 md:mb-4 text-base md:text-lg">{t('contactUs')}</h3>
            <ul className="space-y-2.5 md:space-y-4 text-xs md:text-sm">
              <li className="flex items-start gap-2 md:gap-3">
                <MapPin size={16} className="text-yellow-400 shrink-0 mt-0.5 md:w-[18px] md:h-[18px]" />
                <span>{storeSettings.address}</span>
              </li>
              <li className="flex items-center gap-2 md:gap-3">
                <Phone size={16} className="text-yellow-400 shrink-0 md:w-[18px] md:h-[18px]" />
                <a href={`tel:${phoneClean}`} className="hover:text-yellow-400 transition">
                  {storeSettings.contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-2 md:gap-3">
                <Clock size={16} className="text-yellow-400 shrink-0 md:w-[18px] md:h-[18px]" />
                <span>{storeSettings.operatingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-green-900 pt-4 md:pt-6 mt-4 md:mt-6 flex flex-col md:flex-row justify-between items-center gap-3 md:gap-4 text-xs md:text-sm text-gray-500">
          <p>{t('copyright')}</p>
          <div className="flex items-center space-x-3 md:space-x-4">
            <Link href="/privacy" className="hover:text-gray-300">{t('privacyPolicy')}</Link>
            <Link href="/terms" className="hover:text-gray-300">{t('termsOfService')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
