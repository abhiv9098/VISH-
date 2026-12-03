export type StoreSettings = {
  storeName: string;
  tagline: string;
  contactPhone: string;
  whatsappPhone: string;
  address: string;
  operatingHours: string;
  deliveryChargeStandard: number;
  deliveryChargeExpress: number;
  freeDeliveryThreshold: number;
  codEnabled: boolean;
  upiEnabled: boolean;
  upiId: string;
  soundAlertsEnabled: boolean;
  requirePinOnEntry: boolean;
};

export const defaultStoreSettings: StoreSettings = {
  storeName: 'Vishwakarma Atta Chakki & Fresh Flour Store',
  tagline: '100% Pure, Stone Milled Fresh Chakki Atta',
  contactPhone: '+91 98932 49212',
  whatsappPhone: '+91 98932 49212',
  address: 'Near Vishwakarma Mandir, Main Market, Sonkach, Dewas, Madhya Pradesh, 455118',
  operatingHours: '08:00 AM - 08:00 PM (Everyday)',
  deliveryChargeStandard: 30,
  deliveryChargeExpress: 50,
  freeDeliveryThreshold: 500,
  codEnabled: true,
  upiEnabled: true,
  upiId: '9893249212@upi',
  soundAlertsEnabled: true,
  requirePinOnEntry: false,
};
