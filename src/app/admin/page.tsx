'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp, 
  Users, 
  Package, 
  ShoppingBag,
  Search,
  Phone,
  Navigation,
  Eye,
  Trash2,
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  CreditCard,
  Bell,
  ArrowRight,
  Zap,
  MessageCircle,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { useOrders } from '@/context/OrderContext';
import { Order, getCanonicalStatus } from '@/lib/data';
import Link from 'next/link';

const ETA_PRESETS = [
  { value: 'within 30 mins', label: '⚡ 30 Mins (30 मिनट)' },
  { value: 'within 45 mins', label: '⚡ 45 Mins (45 मिनट)' },
  { value: 'within 1 hour', label: '⚡ 1 Hour (1 घंटा)' },
  { value: 'within 1.5 hours', label: '⚡ 1.5 Hours (1.5 घंटा)' },
  { value: 'within 2 hours', label: '⚡ 2 Hours (2 घंटे)' },
  { value: 'today in 3-4 hours', label: '🕒 3-4 Hours (3-4 घंटे)' },
  { value: 'today by 5:00 PM', label: '🕒 Today by 5:00 PM' },
  { value: 'today by 7:00 PM', label: '🕒 Today by 7:00 PM' },
  { value: 'today by 9:00 PM', label: '🕒 Today by 9:00 PM' },
  { value: 'tomorrow morning', label: '🕒 Tomorrow Morning (कल सुबह)' },
  { value: 'tomorrow evening', label: '🕒 Tomorrow Evening (कल शाम)' },
];

export default function AdminDashboard() {
  const { orders, products, updateOrderStatus, updateOrderEstimatedDelivery, deleteOrder, fetchOrders } = useOrders();
  
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dateFilter, setDateFilter] = useState<'Today' | 'Last 7 Days' | 'Last 30 Days' | 'Custom'>('Last 7 Days');
  const [customStartDate, setCustomStartDate] = useState(() => new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]);
  const [customEndDate, setCustomEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [customEtaModalOrder, setCustomEtaModalOrder] = useState<Order | null>(null);
  const [customEtaInput, setCustomEtaInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    fetchOrders();
  }, [fetchOrders]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleEtaSelect = async (orderId: string, val: string) => {
    if (val === '__custom__') {
      const target = uniqueOrders.find(o => o.id === orderId);
      if (target) {
        setCustomEtaModalOrder(target);
        setCustomEtaInput(target.estimatedDelivery || '');
      }
      return;
    }
    const success = await updateOrderEstimatedDelivery(orderId, val);
    if (success) {
      showToast(`⏱️ Delivery time updated to "${val}" & synced to Customer App!`);
    }
  };

  const getStatusDropdownValue = (order: Order) => {
    const canonical = getCanonicalStatus(order.status);
    if (canonical === 'Confirmed') return 'Order Confirmed';
    if (canonical === 'Pending') return 'Preparing Your Order';
    if (canonical === 'Out for Delivery') return 'Out for Delivery';
    if (canonical === 'Delivered') return 'Delivered';
    if (canonical === 'Cancelled') return 'Cancelled';
    return 'Order Placed';
  };

  const handleStatusChangeWithTime = async (orderId: string, rawVal: string) => {
    let targetStatus: Order['status'] = rawVal as Order['status'];
    let targetEta: string | undefined = undefined;

    if (rawVal.includes('|')) {
      const [statusPart, etaPart] = rawVal.split('|');
      if (etaPart === '__custom__') {
        const target = uniqueOrders.find(o => o.id === orderId);
        if (target) {
          setCustomEtaModalOrder(target);
          setCustomEtaInput(target.estimatedDelivery || 'within 30 mins');
        }
        return;
      }
      targetStatus = statusPart as Order['status'];
      targetEta = etaPart;
    } else if (rawVal === 'Order Confirmed' || rawVal === 'Confirmed') {
      targetStatus = 'Order Confirmed';
      targetEta = '2 hours';
    } else if (rawVal === 'Preparing Your Order' || rawVal === 'Preparing') {
      targetStatus = 'Preparing Your Order';
      targetEta = '1 hour';
    } else if (rawVal === 'Out for Delivery') {
      targetStatus = 'Out for Delivery';
      targetEta = '30 minutes';
    } else if (rawVal === 'Delivered') {
      targetStatus = 'Delivered';
      targetEta = 'Delivered Successfully.';
    }

    const success = await updateOrderStatus(orderId, targetStatus, targetEta);
    if (success) {
      if (targetEta) {
        showToast(`Order status updated to "${targetStatus}" (${targetEta}) & synced to Customer App!`);
      } else {
        showToast(`Order status updated to "${targetStatus}"!`);
      }
    }
  };

  const handleCustomEtaSubmit = async () => {
    if (!customEtaModalOrder || !customEtaInput.trim()) return;
    const val = customEtaInput.trim();
    const success = await updateOrderStatus(customEtaModalOrder.id, 'Out for Delivery', val);
    if (success) {
      showToast(`🛵 Order ${customEtaModalOrder.id}: Out for Delivery with time "${val}" & synced to App!`);
    }
    setCustomEtaModalOrder(null);
    setCustomEtaInput('');
  };

  // Deduplicate orders by ID to guarantee single display per order
  const uniqueOrders = useMemo(() => {
    const seen = new Set<string>();
    return orders.filter(o => {
      if (!o || !o.id || seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
  }, [orders]);

  const activeOrders = uniqueOrders.filter(o => !o.isHiddenFromAdmin);

  const dateFilteredOrders = useMemo(() => {
    const now = new Date();
    const todayKey = now.toISOString().split('T')[0];

    return activeOrders.filter(o => {
      if (!o.date) return true;
      const orderDate = new Date(o.date);
      if (Number.isNaN(orderDate.getTime())) return true;

      if (dateFilter === 'Today') {
        return o.date.startsWith(todayKey);
      }
      if (dateFilter === 'Last 7 Days') {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - 6);
        return orderDate >= start;
      }
      if (dateFilter === 'Last 30 Days') {
        const start = new Date(now);
        start.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - 29);
        return orderDate >= start;
      }
      if (dateFilter === 'Custom') {
        const start = customStartDate ? new Date(`${customStartDate}T00:00:00`) : null;
        const end = customEndDate ? new Date(`${customEndDate}T23:59:59.999`) : null;
        if (start && orderDate < start) return false;
        if (end && orderDate > end) return false;
        return true;
      }
      return true;
    });
  }, [activeOrders, dateFilter, customStartDate, customEndDate]);

  const totalRevenue = dateFilteredOrders.reduce((sum, order) => sum + (order.total || 0), 0);
  const totalOrders = dateFilteredOrders.length;
  
  const pendingOrders = dateFilteredOrders.filter(o => {
    const c = getCanonicalStatus(o.status);
    return c === 'Pending' || c === 'New' || c === 'Confirmed';
  }).length;
  
  const completedOrders = dateFilteredOrders.filter(o => getCanonicalStatus(o.status) === 'Delivered').length;
  const cancelledOrders = dateFilteredOrders.filter(o => getCanonicalStatus(o.status) === 'Cancelled').length;
  const totalCustomers = new Set(dateFilteredOrders.map(o => o.customerInfo?.phone).filter(Boolean)).size;
  const productsCount = products.length;

  // Today calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const todaysOrdersList = activeOrders.filter(o => o.date && o.date.startsWith(todayStr));
  const todaysOrders = todaysOrdersList.length;
  const todaysRevenue = todaysOrdersList.reduce((sum, o) => sum + (o.total || 0), 0);

  // Pending Payments (COD pending)
  const pendingPayments = activeOrders
    .filter(o => getCanonicalStatus(o.status) !== 'Delivered' && getCanonicalStatus(o.status) !== 'Cancelled')
    .reduce((sum, o) => sum + (o.remainingAmount !== undefined ? o.remainingAmount : (o.paymentMethod === 'cod' ? o.total : 0)), 0);

  // DASHBOARD REQUIREMENT: Real-time New Orders awaiting confirmation
  const newOrders = useMemo(() => {
    return activeOrders.filter(order => getCanonicalStatus(order.status) === 'New');
  }, [activeOrders]);

  // Filter new orders by search term
  const filteredNewOrders = useMemo(() => {
    if (!searchTerm.trim()) return newOrders;
    const term = searchTerm.toLowerCase();
    return newOrders.filter(order => {
      const safeId = order.id || '';
      const safeName = order.customerInfo?.name || '';
      const safePhone = order.customerInfo?.phone || '';
      const safeAddress = order.customerInfo?.address || '';
      return (
        safeId.toLowerCase().includes(term) ||
        safeName.toLowerCase().includes(term) ||
        safePhone.includes(term) ||
        safeAddress.toLowerCase().includes(term)
      );
    });
  }, [newOrders, searchTerm]);

  const getStatusBadge = (status: Order['status']) => {
    const canonical = getCanonicalStatus(status);
    switch (canonical) {
      case 'Delivered':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Out for Delivery':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Pending':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Confirmed':
        return 'bg-teal-100 text-teal-800 border-teal-200';
      case 'Cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-amber-100 text-amber-900 border-amber-300';
    }
  };

  const getGoogleMapsUrl = (info: any) => {
    if (!info) return '#';
    if (info.liveLocationUrl && info.liveLocationUrl.trim()) return info.liveLocationUrl.trim();
    if (info.coordinates && info.coordinates.lat && info.coordinates.lng) {
      return `https://www.google.com/maps?q=${info.coordinates.lat},${info.coordinates.lng}`;
    }
    const rawAddress = info.address || '';
    const urlMatch = rawAddress.match(/(https?:\/\/[^\s]+)/);
    if (urlMatch) return urlMatch[0];
    const fullAddressParts = [rawAddress, info.city, info.pincode].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddressParts || rawAddress)}`;
  };

  const handleConfirmOrder = async (orderId: string) => {
    try {
      setActionLoading(orderId);
      await updateOrderStatus(orderId, 'Order Confirmed', '2 hours');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-4 pb-12 max-w-7xl mx-auto w-full min-w-0">

      {/* 1. Date Filter Row - Inspired by Reference Image Ref2 */}
      <div className="bg-white p-2 sm:p-2.5 rounded-2xl border border-gray-200/80 shadow-2xs flex items-center justify-between gap-2 overflow-x-auto w-full min-w-0 scrollbar-none">
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
          {(['Today', 'Last 7 Days', 'Last 30 Days', 'Custom'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setDateFilter(tab)}
              className={`px-3.5 sm:px-4 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer shrink-0 ${
                dateFilter === tab 
                  ? 'bg-[#062e1e] text-white shadow-xs' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab}
            </button>
          ))}
          {dateFilter === 'Custom' && (
            <div className="flex items-center gap-1.5 pl-1">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                aria-label="Start date"
                className="px-2 py-1 border border-gray-200 rounded-lg text-[11px] font-semibold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              <span className="text-[11px] text-gray-400 font-bold">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                aria-label="End date"
                className="px-2 py-1 border border-gray-200 rounded-lg text-[11px] font-semibold text-gray-700 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}
        </div>

        <button
          onClick={() => fetchOrders()}
          className="text-gray-500 hover:text-emerald-800 p-1.5 rounded-lg hover:bg-gray-100 transition shrink-0"
          title="Refresh orders"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      {/* 2. 10 KPI Stat Cards Grid - Inspired by Reference Image Ref2 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3 w-full min-w-0">
        {/* 1. Total Revenue */}
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <TrendingUp size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Total Revenue</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">₹{totalRevenue.toLocaleString('en-IN')}</h3>
          </div>
        </div>

        {/* 2. Total Orders */}
        <Link href="/admin/orders" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-emerald-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <ShoppingBag size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Total Orders</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{totalOrders}</h3>
          </div>
        </Link>

        {/* 3. Pending Orders */}
        <Link href="/admin/orders" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-orange-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Pending Orders</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{pendingOrders}</h3>
          </div>
        </Link>

        {/* 4. Completed */}
        <Link href="/admin/orders" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-emerald-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Completed</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{completedOrders}</h3>
          </div>
        </Link>

        {/* 5. Cancelled */}
        <Link href="/admin/orders" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-red-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <XCircle size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Cancelled</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{cancelledOrders}</h3>
          </div>
        </Link>

        {/* 6. Total Customers */}
        <Link href="/admin/customers" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-purple-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Users size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Total Customers</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{totalCustomers}</h3>
          </div>
        </Link>

        {/* 7. Total Products */}
        <Link href="/admin/products" className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 hover:border-teal-500/50 transition cursor-pointer min-w-0">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
            <Package size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Total Products</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{productsCount}</h3>
          </div>
        </Link>

        {/* 8. Today's Orders */}
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Calendar size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Today&apos;s Orders</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">{todaysOrders}</h3>
          </div>
        </div>

        {/* 9. Today's Revenue */}
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Today&apos;s Revenue</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">₹{todaysRevenue.toLocaleString('en-IN')}</h3>
          </div>
        </div>

        {/* 10. Pending Payments */}
        <div className="bg-white p-3 sm:p-3.5 rounded-2xl border border-gray-200/70 shadow-2xs flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <CreditCard size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-gray-500 font-medium truncate">Pending Payments</p>
            <h3 suppressHydrationWarning className="text-sm sm:text-base font-black text-gray-900 truncate">₹{pendingPayments.toLocaleString('en-IN')}</h3>
          </div>
        </div>
      </div>

      {/* 3. New Incoming Orders Section - Matching Reference Image Ref2 */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-200/80 shadow-2xs space-y-4 mt-4 w-full min-w-0 overflow-hidden">
        
        {/* Section Header: Title, Real-time New Badge, Description, Search & Orders Manager Link */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-700 shrink-0">
              <Bell size={20} className="text-amber-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                  New Incoming Orders
                </h2>
                <span className="bg-[#f59e0b] text-[#062e1e] text-xs font-black px-2.5 py-0.5 rounded-full animate-pulse shadow-2xs">
                  {newOrders.length} New
                </span>
              </div>
              <p className="text-xs text-gray-500 font-medium mt-0.5">
                Only new customer orders appear on the dashboard for immediate action. Confirmed orders move to Orders Manager.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search new orders..." 
                className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white transition"
              />
            </div>
            <Link 
              href="/admin/orders" 
              className="inline-flex items-center gap-1.5 bg-[#062e1e] hover:bg-[#0b482d] text-[#f59e0b] px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-2xs whitespace-nowrap cursor-pointer shrink-0"
            >
              <span>Orders Manager</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* New Order Cards Grid */}
        {filteredNewOrders.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {filteredNewOrders.map(order => {
              const safeName = order.customerInfo?.name || 'Customer';
              const safePhone = order.customerInfo?.phone || '';
              const phoneClean = safePhone.replace(/[^0-9]/g, '');
              const googleMapsUrl = getGoogleMapsUrl(order.customerInfo);

              const isExpress = order.deliveryType === 'express' || (order.estimatedDelivery || '').toLowerCase().includes('within 2');
              const canonical = getCanonicalStatus(order.status);
              let currentEta = order.estimatedDelivery;
              if (!currentEta) {
                if (canonical === 'Delivered') currentEta = 'Delivered Successfully.';
                else if (canonical === 'Out for Delivery') currentEta = '30 minutes';
                else if (canonical === 'Pending') currentEta = '1 hour';
                else if (canonical === 'Confirmed') currentEta = '2 hours';
                else currentEta = isExpress ? 'within 2 hours' : 'in 3-4 hours';
              } else if (canonical === 'Delivered' && !currentEta.toLowerCase().includes('delivered successfully')) {
                currentEta = 'Delivered Successfully.';
              }
              const orderDate = order.date ? new Date(order.date) : new Date();

              return (
                <div 
                  key={order.id} 
                  className="bg-white p-2.5 sm:p-3 rounded-xl border border-amber-300 ring-1 ring-amber-400/30 shadow-2xs hover:shadow-xs transition-all space-y-2 bg-gradient-to-b from-amber-50/20 to-white"
                >
                  {/* Top Bar: Compact Single-Row Order ID, Pulse NEW badge, Speed pill, Date */}
                  <div className="flex flex-wrap items-center justify-between border-b border-amber-100/90 pb-1.5 gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-mono font-black text-gray-900 text-xs sm:text-[13px] tracking-tight">{order.id}</span>
                      <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full animate-pulse flex items-center gap-0.5 shadow-2xs">
                        <Bell size={9} className="fill-white" /> NEW
                      </span>

                      {/* Speed Badge (Click to edit delivery time) */}
                      <button
                        type="button"
                        onClick={() => {
                          setCustomEtaModalOrder(order);
                          setCustomEtaInput(order.estimatedDelivery || currentEta || '');
                        }}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 transition hover:brightness-95 active:scale-95 cursor-pointer ${
                          isExpress ? 'bg-amber-100 text-amber-950 border-amber-300 hover:bg-amber-200' : 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100'
                        }`}
                        title="Click to edit estimated delivery time for customer app"
                      >
                        {isExpress ? <Zap size={10} className="text-amber-700 shrink-0" /> : <Clock size={10} className="text-blue-700 shrink-0" />}
                        <span>{currentEta}</span>
                        <span className="text-[9px] opacity-70 ml-0.5 font-normal">✎</span>
                      </button>
                    </div>

                    <div 
                      suppressHydrationWarning 
                      className="text-[10.5px] sm:text-xs text-gray-500 font-semibold flex items-center gap-1 ml-auto shrink-0"
                    >
                      <span>📅</span> {orderDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}, {orderDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* 3-Column Info: Customer, Delivery Address, Items & Total */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 text-xs">
                    {/* Customer Info */}
                    <div className="min-w-0 flex flex-col justify-between space-y-1">
                      <div>
                        <p className="text-[9.5px] font-black text-gray-400 uppercase tracking-wider mb-0.5">Customer</p>
                        <p className="font-bold text-gray-900 text-xs truncate flex items-center gap-1.5" title={safeName}>
                          <span className="w-4.5 h-4.5 rounded-full bg-emerald-100 text-emerald-950 font-black text-[9.5px] flex items-center justify-center shrink-0 border border-emerald-300">
                            {safeName.charAt(0).toUpperCase()}
                          </span>
                          <span className="truncate">{safeName}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[11px] font-semibold text-gray-700">{safePhone || 'N/A'}</span>
                        {safePhone && (
                          <a 
                            href={`tel:${safePhone}`} 
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-950 text-[10.5px] sm:text-[9.5px] font-bold px-2 py-1 sm:px-1.5 sm:py-0.5 rounded-lg border border-emerald-300 transition flex items-center gap-1 active:scale-95 shrink-0 touch-manipulation shadow-2xs"
                            title="Direct Call Customer"
                          >
                            <Phone size={11} className="text-emerald-700" />
                            <span>Call</span>
                          </a>
                        )}
                        {phoneClean && (
                          <a 
                            href={`https://wa.me/${phoneClean.length === 10 ? `91${phoneClean}` : phoneClean}?text=${encodeURIComponent(`नमस्ते ${safeName}, विश्वकर्मा आटा चक्की से आपका नया ऑर्डर #${order.id} (₹${order.total}) प्राप्त हुआ है। हम इसे ताज़ा तैयार कर रहे हैं।`)}`} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-green-50 hover:bg-green-100 text-green-900 text-[10.5px] sm:text-[9.5px] font-bold px-2 py-1 sm:px-1.5 sm:py-0.5 rounded-lg border border-green-300 transition flex items-center gap-1 active:scale-95 shrink-0 touch-manipulation shadow-2xs"
                            title="WhatsApp Order Update"
                          >
                            <MessageCircle size={11} className="text-green-700" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Delivery Address */}
                    <div className="min-w-0 flex flex-col justify-between space-y-1">
                      <div>
                        <div className="flex items-center justify-between mb-0.5">
                          <p className="text-[9.5px] font-black text-gray-400 uppercase tracking-wider">Address</p>
                          {order.customerInfo?.coordinates && (
                            <span className="text-[8.5px] font-black text-emerald-800 bg-emerald-100/70 px-1 py-0.2 rounded border border-emerald-300">
                              GPS Active
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-800 font-medium leading-snug line-clamp-2 break-words" title={order.customerInfo?.address}>
                          {order.customerInfo?.address || 'N/A'}
                        </p>
                      </div>
                      <div>
                        <a 
                          href={order.customerInfo?.coordinates ? `https://www.google.com/maps/dir/?api=1&destination=${order.customerInfo.coordinates.lat},${order.customerInfo.coordinates.lng}` : googleMapsUrl} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="inline-flex items-center gap-1 text-[11px] sm:text-[10px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50/60 px-2 py-0.5 rounded-md border border-blue-200/80 active:scale-95 transition touch-manipulation"
                        >
                          <Navigation size={11} className="text-blue-600" />
                          <span>{order.customerInfo?.coordinates ? 'Navigate GPS ↗' : 'Open in Maps ↗'}</span>
                        </a>
                      </div>
                    </div>

                    {/* Items & Total */}
                    <div className="bg-gray-50/90 p-2 rounded-lg border border-gray-100 min-w-0 flex flex-col justify-between space-y-1">
                      <div>
                        <p className="text-[9.5px] font-black text-gray-400 uppercase tracking-wider mb-0.5">Items & Total</p>
                        <p className="text-[10.5px] text-gray-800 font-medium truncate" title={order.items?.map(i => `${i.quantity}× ${i.product?.name || 'Atta'}`).join(', ')}>
                          {order.items?.map(i => `${i.quantity}× ${i.product?.name || 'Atta'}`).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-gray-200">
                        <span className="font-black text-xs sm:text-sm text-gray-900">₹{order.total}</span>
                        <span className={`text-[9.5px] font-black px-1.5 py-0.2 rounded border ${
                          (order.advancePaid ?? 0) >= order.total 
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300' 
                            : 'bg-amber-100 text-amber-950 border-amber-300'
                        }`}>
                          {(order.advancePaid ?? 0) >= order.total ? 'PAID' : 'COD'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Bar: Compact Confirm Order Button, Status Dropdown, Cancel, View Details, Delete */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-amber-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Primary Action Button: Confirm Order */}
                      <button
                        onClick={() => handleConfirmOrder(order.id)}
                        disabled={actionLoading === order.id}
                        className="bg-[#062e1e] hover:bg-[#0b482d] text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition flex items-center gap-1 shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                        title="Confirm this order and move to Orders Manager"
                      >
                        <CheckCircle2 size={12} className="text-amber-400" />
                        <span>{actionLoading === order.id ? 'Confirming...' : 'Confirm Order'}</span>
                      </button>

                      {/* Status Dropdown Selector (with Integrated Delivery Times) */}
                      <select
                        value={getStatusDropdownValue(order)}
                        onChange={(e) => handleStatusChangeWithTime(order.id, e.target.value)}
                        className={`text-[11px] font-bold border rounded-lg px-2 py-1 outline-none cursor-pointer ${getStatusBadge(order.status)}`}
                      >
                        <option value="Order Placed">1. New (Placed)</option>
                        <option value="Order Confirmed">2. Confirmed (2 hours)</option>
                        <option value="Preparing Your Order">3. Processing / Preparing (1 hour)</option>
                        <option value="Out for Delivery">4. Out for Delivery (30 mins)</option>
                        <option value="Delivered">5. Delivered (Delivered Successfully)</option>
                        <option value="Cancelled">❌ Cancelled</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 ml-auto">
                      <button
                        onClick={() => {
                          if (confirm(`Cancel order ${order.id}?`)) {
                            updateOrderStatus(order.id, 'Cancelled');
                          }
                        }}
                        className="text-red-700 hover:bg-red-50 border border-red-200 text-[11px] font-bold px-2 py-1 rounded-lg transition cursor-pointer"
                        title="Cancel Order"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="p-1 text-gray-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg border border-gray-200 transition cursor-pointer"
                        title="View Full Details"
                      >
                        <Eye size={13} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete order ${order.id}?`)) {
                            deleteOrder(order.id);
                          }
                        }}
                        className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg border border-gray-200 transition cursor-pointer"
                        title="Delete Order"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Clean Empty State when No New Orders - Exactly as in Reference Image Ref2 */}
        {filteredNewOrders.length === 0 && (
          <div className="bg-[#f9fafb] border border-gray-200/90 rounded-2xl p-8 sm:p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-2xs">
              <CheckCircle2 size={32} />
            </div>
            <h3 className="text-base sm:text-lg font-bold text-gray-900">
              {newOrders.length === 0 
                ? 'All Caught Up! No New Orders Pending Confirmation' 
                : 'No new orders match your search query.'}
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              {newOrders.length === 0 
                ? 'Incoming orders placed by customers appear here automatically for fast confirmation. Once confirmed, orders move to Orders Manager.' 
                : 'Try clearing your search term to see all new incoming orders.'}
            </p>
            <div className="pt-2">
              <Link 
                href="/admin/orders" 
                className="inline-flex items-center gap-2 bg-[#062e1e] text-[#f59e0b] hover:bg-[#0b482d] px-5 py-2.5 rounded-xl text-xs font-bold transition shadow-xs"
              >
                <span>View All Orders in Orders Manager</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        )}

      </div>

      {/* Order Details Modal (No verification code) */}
      {selectedOrder && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 cursor-pointer touch-manipulation"
          onClick={() => setSelectedOrder(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedOrder(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-2 mb-1.5">
              <h3 className="text-lg font-bold text-gray-900 font-mono">
                {selectedOrder.id}
              </h3>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${getStatusBadge(selectedOrder.status)}`}>
                {selectedOrder.status}
              </span>
            </div>

            <p suppressHydrationWarning className="text-xs text-gray-500 mb-4">
              Placed on {new Date(selectedOrder.date).toLocaleString('en-IN')}
            </p>

            <div className="space-y-3 text-xs">
              {/* Delivery Time (ETA) Manager in Modal */}
              <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-3 sm:p-3.5 rounded-xl border border-amber-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <Clock size={14} className="text-amber-700" />
                    Estimated Delivery Time (Synced to App)
                  </span>
                  <span className="text-xs font-black text-amber-950 bg-white px-2 py-0.5 rounded border border-amber-300">
                    {selectedOrder.estimatedDelivery || 'Within 2 hours'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <select
                    value={
                      ETA_PRESETS.some(p => p.value.toLowerCase() === (selectedOrder.estimatedDelivery || '').toLowerCase())
                        ? (selectedOrder.estimatedDelivery || '').toLowerCase()
                        : (selectedOrder.estimatedDelivery ? '__custom_val__' : '')
                    }
                    onChange={async (e) => {
                      const val = e.target.value;
                      if (val === '__custom__' || val === '__custom_val__') {
                        setCustomEtaModalOrder(selectedOrder);
                        setCustomEtaInput(selectedOrder.estimatedDelivery || '');
                        return;
                      }
                      await updateOrderEstimatedDelivery(selectedOrder.id, val);
                      setSelectedOrder(prev => prev ? { ...prev, estimatedDelivery: val } : null);
                      showToast(`⏱️ Delivery time set to "${val}" and synced to customer app!`);
                    }}
                    className="text-xs font-bold bg-white border border-amber-300 rounded-lg px-2 py-1.5 flex-1 outline-none cursor-pointer"
                  >
                    <option value="" disabled>Choose Delivery Time Preset</option>
                    {selectedOrder.estimatedDelivery && !ETA_PRESETS.some(p => p.value.toLowerCase() === selectedOrder.estimatedDelivery?.toLowerCase()) && (
                      <option value="__custom_val__">⭐ {selectedOrder.estimatedDelivery}</option>
                    )}
                    {ETA_PRESETS.map(p => (
                      <option key={p.value} value={p.value}>{p.label}</option>
                    ))}
                    <option value="__custom__">✏️ Custom Time (कस्टम समय)...</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomEtaModalOrder(selectedOrder);
                      setCustomEtaInput(selectedOrder.estimatedDelivery || '');
                    }}
                    className="text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 rounded-lg transition shrink-0 cursor-pointer"
                  >
                    Custom
                  </button>
                </div>
              </div>

              {/* Customer Info */}
              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100 space-y-1.5">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                  Customer Information
                </h4>
                <div><strong className="text-gray-700">Name:</strong> {selectedOrder.customerInfo?.name || 'N/A'}</div>
                <div><strong className="text-gray-700">Phone:</strong> {selectedOrder.customerInfo?.phone || 'N/A'}</div>
                <div><strong className="text-gray-700">Delivery Address:</strong> {selectedOrder.customerInfo?.address || 'N/A'}</div>
                <div className="pt-1">
                  <a 
                    href={getGoogleMapsUrl(selectedOrder.customerInfo)} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                  >
                    <Navigation size={12} /> Open in Google Maps ↗
                  </a>
                </div>
              </div>

              {/* Items List */}
              <div className="border border-gray-100 rounded-xl p-3.5">
                <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Ordered Items
                </h4>
                <div className="divide-y divide-gray-100 text-xs">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-gray-900">{item.product?.name || 'Atta'}</p>
                        <p className="text-gray-500 text-[11px]">Qty: {item.quantity} × ₹{item.product?.price}</p>
                      </div>
                      <span className="font-bold text-gray-900">
                        ₹{item.quantity * item.product?.price}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2.5 flex justify-between font-bold text-sm text-gray-900 border-t border-gray-200">
                    <span>Total Amount:</span>
                    <span className="text-emerald-900">₹{selectedOrder.total}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-bold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delivery Time Modal */}
      {customEtaModalOrder && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 cursor-pointer touch-manipulation"
          onClick={() => setCustomEtaModalOrder(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl relative cursor-default space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3 border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center font-bold">
                  <Clock size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">
                    Set Delivery Time for Customer App
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Order <span className="font-mono font-bold text-gray-700">{customEtaModalOrder.id}</span> • {customEtaModalOrder.customerInfo?.name || 'Customer'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setCustomEtaModalOrder(null)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 uppercase mb-1">
                  Delivery Time (ETA) Text
                </label>
                <input
                  type="text"
                  value={customEtaInput}
                  onChange={(e) => setCustomEtaInput(e.target.value)}
                  placeholder="e.g. Within 30 mins, Today by 6:00 PM, 45 मिनट में"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCustomEtaSubmit();
                    }
                  }}
                />
              </div>

              <div>
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-tight block mb-1.5">
                  Quick Suggestions (Click to fill):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Within 20 mins',
                    'Within 30 mins',
                    'Within 45 mins',
                    'Within 1 hour',
                    'Within 2 hours',
                    'Today by 5:00 PM',
                    'Today by 7:00 PM',
                    'Tomorrow Morning'
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setCustomEtaInput(chip)}
                      className={`text-[10.5px] font-bold px-2 py-1 rounded-lg border transition cursor-pointer ${
                        customEtaInput === chip
                          ? 'bg-amber-100 text-amber-950 border-amber-400 shadow-2xs'
                          : 'bg-gray-50 hover:bg-amber-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 text-[11px] text-emerald-900 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
                <span>This time will show up immediately on the customer&apos;s live tracking screen.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setCustomEtaModalOrder(null)}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCustomEtaSubmit}
                disabled={!customEtaInput.trim()}
                className="px-4 py-2 bg-[#062e1e] hover:bg-[#0b482d] text-[#f59e0b] rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                <Clock size={13} />
                <span>Save & Sync to App</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#062e1e] text-[#f59e0b] border border-amber-500/30 px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold animate-bounce">
          <Clock size={15} className="text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
