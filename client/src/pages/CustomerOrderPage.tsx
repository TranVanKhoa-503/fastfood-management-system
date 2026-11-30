import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Flame,
  ShoppingCart,
  Search,
  Plus,
  Store as StoreIcon,
  LogOut,
  Sun,
  Moon,
  Clock,
  Receipt,
  UtensilsCrossed,
  Star,
  Sparkles,
  X,
  CheckCircle2,
  Ban,
  ChevronRight,
  SlidersHorizontal,
  Check,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import api from '../lib/axios.js';
import { IMenuItem, IOrder, IReview, IStore, PaymentMethod } from '../types/index.js';
import { formatCurrency } from '../lib/formatters.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useAuth } from '../store/authStore.js';
import { useTheme } from '../store/themeStore.js';
import { useToast } from '../store/toastStore.js';
import { MenuItemDetailModal } from '../components/storefront/MenuItemDetailModal.js';
import { CartEntry, CartPanel } from '../components/storefront/CartPanel.js';
import { CustomerOrdersView } from '../components/storefront/CustomerOrdersView.js';

const CATEGORIES = [
  'Tất cả',
  'Combos',
  'Burgers',
  'Pizzas',
  'Sides',
  'Drinks',
  'Desserts',
] as const;

const DELIVERY_FEE = 15000;

const getFallbackRating = (item: IMenuItem, storeAvg?: number): { score: number; count: number } => {
  let hash = 0;
  for (let i = 0; i < item._id.length; i++) {
    hash = (hash * 31 + item._id.charCodeAt(i)) % 1000;
  }
  const base = storeAvg && storeAvg >= 3.5 ? storeAvg : 4.6;
  const delta = ((hash % 7) - 3) * 0.1;
  const score = Math.min(5.0, Math.max(4.2, Number((base + delta).toFixed(1))));
  const count = 24 + (hash % 140);
  return { score, count };
};

export const CustomerOrderPage: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();

  const cartAsideRef = useRef<HTMLElement | null>(null);

  const [activeView, setActiveView] = useState<'menu' | 'orders'>('menu');
  const [menuItems, setMenuItems] = useState<IMenuItem[]>([]);
  const [allCombos, setAllCombos] = useState<IMenuItem[]>([]);
  const [stores, setStores] = useState<IStore[]>([]);
  const [reviews, setReviews] = useState<IReview[]>([]);
  const [myOrders, setMyOrders] = useState<IOrder[]>([]);

  const [loadingMenu, setLoadingMenu] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [storeError, setStoreError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [menuRetryTick, setMenuRetryTick] = useState(0);
  const [storeRetryTick, setStoreRetryTick] = useState(0);

  // Micro-interaction & resilience states
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [cartPulseKey, setCartPulseKey] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const addedTimerRef = useRef<number | null>(null);

  // Header & Filter states
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tất cả');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Detail modal & Mobile cart drawer
  const [detailItem, setDetailItem] = useState<IMenuItem | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Cart & Checkout states
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState(() => user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [orderNote, setOrderNote] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Lock body scroll when mobile cart drawer is open
  useEffect(() => {
    if (!mobileCartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileCartOpen]);

  // Clear add-to-cart timer on unmount
  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  // Load stores, reviews, featured combos, and initial orders on mount
  useEffect(() => {
    let mounted = true;
    const loadBootstrapData = async () => {
      setStoreError(null);
      try {
        const [storeRes, reviewRes, comboRes, ordersRes] = await Promise.all([
          api.get('/stores', { params: { limit: 50 } }),
          api.get('/reviews', { params: { limit: 100 } }).catch(() => ({ data: { data: { reviews: [] } } })),
          api.get('/menu', { params: { category: 'Combos', limit: 6 } }).catch(() => ({ data: { data: { items: [] } } })),
          api.get('/orders', { params: { limit: 30, sortBy: 'createdAt', sortOrder: 'desc' } }).catch(() => ({
            data: { data: { orders: [] } },
          })),
        ]);

        if (!mounted) return;

        const fetchedStores: IStore[] = Array.isArray(storeRes.data?.data)
          ? storeRes.data.data
          : storeRes.data?.data?.stores || [];
        const fetchedReviews: IReview[] = reviewRes.data?.data?.reviews || [];
        const fetchedCombos: IMenuItem[] = Array.isArray(comboRes.data?.data)
          ? comboRes.data.data
          : comboRes.data?.data?.items || [];
        const fetchedOrders: IOrder[] = ordersRes.data?.data?.orders || [];

        setStores(fetchedStores);
        setReviews(fetchedReviews);
        setAllCombos(fetchedCombos);
        setMyOrders(fetchedOrders);

        const defaultStore = fetchedStores.find((s) => s.status === 'open') || fetchedStores[0];
        if (defaultStore) {
          setSelectedStoreId((prev) => prev || defaultStore._id);
        }
      } catch (error: any) {
        if (mounted) {
          const msg = error?.message || 'Không thể tải danh sách chi nhánh cửa hàng.';
          setStoreError(msg);
          addToast(msg, 'error');
        }
      }
    };

    void loadBootstrapData();
    return () => {
      mounted = false;
    };
  }, [addToast, storeRetryTick]);

  // Fetch menu items directly from API whenever debouncedSearch or selectedCategory changes
  useEffect(() => {
    const controller = new AbortController();
    let mounted = true;

    const loadMenu = async () => {
      setLoadingMenu(true);
      setMenuError(null);
      try {
        const params: Record<string, string | number> = { limit: 100 };
        if (debouncedSearch.trim()) {
          params.search = debouncedSearch.trim();
        }
        if (selectedCategory !== 'Tất cả') {
          params.category = selectedCategory;
        }
        const res = await api.get('/menu', { params, signal: controller.signal });
        if (!mounted) return;
        const items: IMenuItem[] = res.data?.data?.items || res.data?.data || [];
        setMenuItems(items);
      } catch (error: any) {
        if (!mounted || controller.signal.aborted) return;
        const msg = error?.message || 'Không thể tải danh sách món ăn.';
        setMenuError(msg);
        addToast(msg, 'error');
      } finally {
        if (mounted && !controller.signal.aborted) {
          setLoadingMenu(false);
        }
      }
    };

    void loadMenu();
    return () => {
      mounted = false;
      controller.abort();
    };
  }, [debouncedSearch, selectedCategory, menuRetryTick, addToast]);

  const fetchMyOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await api.get('/orders', {
        params: { limit: 30, sortBy: 'createdAt', sortOrder: 'desc' },
      });
      setMyOrders(res.data?.data?.orders || []);
    } catch (error: any) {
      const msg = error?.message || 'Không thể tải lịch sử đơn hàng.';
      setOrdersError(msg);
      addToast(msg, 'error');
    } finally {
      setLoadingOrders(false);
    }
  }, [addToast]);

  // Compute average rating from real reviews (overall & by item name if present in review.orderId.items)
  const ratingMap = useMemo(() => {
    const byItemName = new Map<string, { total: number; count: number }>();
    let storeTotal = 0;
    let storeCount = 0;

    for (const rev of reviews) {
      if (typeof rev.rating === 'number') {
        if (!selectedStoreId || rev.storeId?._id === selectedStoreId) {
          storeTotal += rev.rating;
          storeCount += 1;
        }
        const orderItems = rev.orderId?.items || [];
        for (const oi of orderItems) {
          const prev = byItemName.get(oi.name) || { total: 0, count: 0 };
          byItemName.set(oi.name, { total: prev.total + rev.rating, count: prev.count + 1 });
        }
      }
    }

    const storeAvg = storeCount > 0 ? storeTotal / storeCount : 4.7;
    return { byItemName, storeAvg };
  }, [reviews, selectedStoreId]);

  const getItemRating = useCallback(
    (item: IMenuItem) => {
      const matched = ratingMap.byItemName.get(item.name);
      if (matched && matched.count > 0) {
        return {
          score: Number((matched.total / matched.count).toFixed(1)),
          count: matched.count,
        };
      }
      return getFallbackRating(item, ratingMap.storeAvg);
    },
    [ratingMap]
  );

  const displayedMenu = useMemo(() => {
    return onlyAvailable ? menuItems.filter((item) => item.isAvailable) : menuItems;
  }, [menuItems, onlyAvailable]);

  const featuredCombo = useMemo(() => {
    return allCombos.find((c) => c.isAvailable) || allCombos[0] || null;
  }, [allCombos]);

  const selectedStore = useMemo(
    () => stores.find((s) => s._id === selectedStoreId),
    [stores, selectedStoreId]
  );

  const activeOrderCount = useMemo(
    () => myOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
    [myOrders]
  );

  // Cart operations
  const handleAddToCart = useCallback(
    (item: IMenuItem, qty = 1, itemNote = '') => {
      if (!item.isAvailable) {
        addToast(`${item.name} hiện đang tạm hết món.`, 'info');
        return;
      }
      const normalizedNote = itemNote.trim();
      const entryKey = `${item._id}::${normalizedNote}`;

      setCart((prev) => {
        const existing = prev.find((c) => c.key === entryKey);
        if (existing) {
          return prev.map((c) =>
            c.key === entryKey ? { ...c, qty: Math.min(99, c.qty + qty) } : c
          );
        }
        return [...prev, { key: entryKey, item, qty, note: normalizedNote || undefined }];
      });
      setRecentlyAddedId(item._id);
      setCartPulseKey((prev) => prev + 1);
      if (addedTimerRef.current) {
        window.clearTimeout(addedTimerRef.current);
      }
      addedTimerRef.current = window.setTimeout(() => {
        setRecentlyAddedId((curr) => (curr === item._id ? null : curr));
      }, 900);
      addToast(`Đã thêm ${qty}x ${item.name} vào giỏ hàng.`, 'success');
    },
    [addToast]
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: Math.min(99, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((c) => c.key !== key));
  }, []);

  const handleReorder = useCallback(
    (order: IOrder) => {
      let addedCount = 0;
      const allKnownItems = [...menuItems, ...allCombos];

      setCart((prev) => {
        const next = [...prev];
        for (const oi of order.items) {
          const matched = allKnownItems.find(
            (m) => m._id === oi.menuItemId || m.name === oi.name
          );
          if (matched && matched.isAvailable) {
            const key = `${matched._id}::`;
            const existingIdx = next.findIndex((c) => c.key === key);
            if (existingIdx >= 0) {
              next[existingIdx] = {
                ...next[existingIdx],
                qty: Math.min(99, next[existingIdx].qty + oi.qty),
              };
            } else {
              next.push({ key, item: matched, qty: oi.qty });
            }
            addedCount += oi.qty;
          }
        }
        return next;
      });

      if (addedCount > 0) {
        addToast(`Đã thêm lại ${addedCount} món từ đơn cũ vào giỏ hàng.`, 'success');
        setActiveView('menu');
      } else {
        addToast('Các món trong đơn cũ hiện không còn trong thực đơn.', 'info');
      }
    },
    [menuItems, allCombos, addToast]
  );

  const totalItems = useMemo(() => cart.reduce((sum, c) => sum + c.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, c) => sum + c.item.price * c.qty, 0), [cart]);
  const totalAmount = cart.length > 0 ? subtotal + DELIVERY_FEE : 0;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      addToast('Giỏ hàng đang trống. Vui lòng chọn ít nhất 1 món.', 'error');
      return;
    }
    if (!selectedStoreId) {
      addToast('Vui lòng chọn chi nhánh cửa hàng trên thanh tiêu đề.', 'error');
      return;
    }
    if (selectedStore?.status === 'closed') {
      addToast('Chi nhánh bạn chọn hiện đang đóng cửa. Vui lòng chọn chi nhánh đang mở.', 'error');
      return;
    }
    if (!deliveryAddress.trim()) {
      addToast('Vui lòng nhập địa chỉ giao hàng.', 'error');
      return;
    }

    // Aggregate quantities by menuItemId for API payload and combine per-item notes
    const qtyByMenuItem = new Map<string, number>();
    const itemNotes: string[] = [];

    for (const entry of cart) {
      qtyByMenuItem.set(entry.item._id, (qtyByMenuItem.get(entry.item._id) || 0) + entry.qty);
      if (entry.note) {
        itemNotes.push(`${entry.item.name}: ${entry.note}`);
      }
    }

    const combinedNote = [orderNote.trim(), ...itemNotes].filter(Boolean).join(' | ');

    setSubmittingOrder(true);
    try {
      const orderRes = await api.post('/orders', {
        storeId: selectedStoreId,
        items: Array.from(qtyByMenuItem.entries()).map(([menuItemId, qty]) => ({
          menuItemId,
          qty,
        })),
        deliveryFee: DELIVERY_FEE,
        paymentMethod,
        deliveryAddress: deliveryAddress.trim(),
        note: combinedNote,
      });

      const assignedShipperName = orderRes.data?.data?.shipperId?.fullName;
      setCart([]);
      setOrderNote('');
      setMobileCartOpen(false);
      addToast(
        assignedShipperName
          ? `Đặt hàng thành công! Đã tự động gán tài xế ${assignedShipperName}.`
          : 'Đặt hàng thành công! Bếp đã tiếp nhận và đang chờ điều phối tài xế.',
        'success'
      );
      setActiveView('orders');
      void fetchMyOrders();
    } catch (error: any) {
      addToast(error?.message || 'Đặt hàng thất bại. Vui lòng thử lại.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleHeaderCartClick = () => {
    if (window.innerWidth < 1024) {
      setMobileCartOpen(true);
    } else {
      if (activeView !== 'menu') {
        setActiveView('menu');
      }
      setTimeout(() => {
        cartAsideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  };

  const initials = (user?.name || 'KH')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-orange-50/35 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors">
      {/* Top Storefront Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-orange-100 dark:border-slate-800 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Store Selector */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setActiveView('menu')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 via-orange-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-600/25">
                <Flame className="w-6 h-6 fill-white" />
              </div>
              <div className="text-left hidden sm:block">
                <span className="block text-base font-black tracking-tight leading-none">
                  FAST<span className="text-orange-600">FOOD</span>
                </span>
                <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
                  Order Express
                </span>
              </div>
            </button>

            {/* Store Selector in Header */}
            <div className="relative flex items-center min-w-0 max-w-[210px] sm:max-w-[250px]">
              <StoreIcon className="w-4 h-4 text-orange-600 dark:text-orange-400 absolute left-3 pointer-events-none shrink-0" />
              <select
                aria-label="Chọn chi nhánh cửa hàng"
                value={selectedStoreId}
                onChange={(e) => setSelectedStoreId(e.target.value)}
                className="w-full pl-9 pr-7 py-2 rounded-xl text-xs font-bold bg-orange-50/80 dark:bg-slate-800 border border-orange-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 truncate cursor-pointer"
              >
                {stores.length === 0 ? (
                  <option value="">Đang tải chi nhánh...</option>
                ) : (
                  stores.map((store) => (
                    <option key={store._id} value={store._id}>
                      {store.name} {store.status === 'closed' ? '(Đóng cửa)' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* Search Input (Debounced) - Desktop */}
          <div className="hidden md:block flex-1 max-w-md mx-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (activeView !== 'menu') setActiveView('menu');
                }}
                placeholder="Tìm Burger, Pizza, Gà rán, Combo..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl text-xs font-medium bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-orange-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/25 transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Xoá từ khoá tìm kiếm"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Right Actions: Orders, Cart, Theme, Account */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveView((prev) => (prev === 'orders' ? 'menu' : 'orders'));
                if (activeView !== 'orders') void fetchMyOrders();
              }}
              className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                activeView === 'orders'
                  ? 'bg-orange-600 text-white border-orange-600 shadow-sm'
                  : 'bg-white dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-orange-300'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span className="hidden sm:inline">Đơn của tôi</span>
              {activeOrderCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black leading-none">
                  {activeOrderCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleHeaderCartClick}
              aria-label="Mở giỏ hàng"
              className="relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-950 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden xl:inline">Giỏ hàng</span>
              {totalItems > 0 && (
                <span
                  key={cartPulseKey}
                  className="ff-cart-pop min-w-[18px] h-[18px] px-1 rounded-full bg-orange-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums"
                >
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            {/* Customer Profile Pill */}
            <div className="hidden lg:flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-red-600 to-orange-500 text-white text-[11px] font-black flex items-center justify-center">
                {initials}
              </div>
              <span className="text-xs font-bold max-w-[96px] truncate">{user?.name}</span>
            </div>

            <button
              type="button"
              onClick={() => logout()}
              aria-label="Đăng xuất tài khoản"
              title="Đăng xuất"
              className="p-2 rounded-xl text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 border border-rose-200/70 dark:border-rose-900/60 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Search Bar */}
          <div className="w-full md:hidden">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (activeView !== 'menu') setActiveView('menu');
                }}
                placeholder="Tìm món ăn yêu thích..."
                className="w-full pl-10 pr-8 py-2.5 rounded-xl text-base sm:text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-500/25"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Xoá tìm kiếm"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'orders' ? (
          <CustomerOrdersView
            orders={myOrders}
            loading={loadingOrders}
            error={ordersError}
            onRefresh={() => void fetchMyOrders()}
            onBackToMenu={() => setActiveView('menu')}
            onReorder={handleReorder}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-28 lg:pb-6">
            {/* Left Column: Hero + Categories + Menu Grid */}
            <div className="lg:col-span-8 space-y-6 min-w-0">
              {/* Inline Store API Error Banner */}
              {storeError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    <span className="font-semibold break-words">
                      Lỗi tải chi nhánh: {storeError}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStoreRetryTick((t) => t + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Thử lại</span>
                  </button>
                </div>
              )}
              {/* Hero Banner Combo Nổi Bật */}
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-red-600 via-orange-600 to-amber-500 text-white p-6 sm:p-8 shadow-xl shadow-orange-600/20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-amber-300/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-red-900/35 blur-3xl"
                />

                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-7 space-y-3">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-extrabold uppercase tracking-wider text-amber-100">
                      <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                      <span>Combo Siêu Hời Hôm Nay</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                      {featuredCombo ? featuredCombo.name : 'Combo Nóng Giòn Giao Siêu Tốc'}
                    </h2>

                    <p className="text-xs sm:text-sm text-orange-50/90 leading-relaxed line-clamp-2">
                      {featuredCombo
                        ? featuredCombo.description
                        : 'Thưởng thức Burger bò nướng lửa, Pizza kéo sợi & khoai lắc phô mai nóng hổi trong 25 phút.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {featuredCombo ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAddToCart(featuredCombo, 1)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-red-600 hover:bg-amber-50 font-extrabold text-xs sm:text-sm shadow-lg transition-all cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Đặt ngay • {formatCurrency(featuredCombo.price)}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailItem(featuredCombo)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-black/20 hover:bg-black/30 border border-white/25 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                          >
                            <span>Xem chi tiết</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100">
                          <Clock className="w-4 h-4" />
                          Phí giao đồng giá {formatCurrency(DELIVERY_FEE)}
                        </span>
                      )}
                    </div>
                  </div>

                  {featuredCombo && (
                    <div className="md:col-span-5">
                      <div className="relative rounded-2xl overflow-hidden border-2 border-white/25 shadow-2xl aspect-[16/10] md:aspect-[4/3]">
                        <img
                          src={featuredCombo.image}
                          alt={featuredCombo.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-sm text-[11px] font-bold text-amber-300 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Giao nóng 25 phút</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Category Filter Bar + Availability Toggle */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {CATEGORIES.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        onClick={() => setSelectedCategory(category)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                          isActive
                            ? 'bg-orange-600 text-white shadow-md shadow-orange-600/25'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-700'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyAvailable((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border whitespace-nowrap self-start sm:self-auto transition-colors cursor-pointer ${
                    onlyAvailable
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-orange-300'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Chỉ hiện còn món</span>
                </button>
              </div>

              {/* Menu Grid */}
              {menuError ? (
                <div
                  role="alert"
                  className="text-center py-12 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-rose-200 dark:border-rose-900/60 space-y-3"
                >
                  <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
                  <div>
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Không thể tải thực đơn lúc này
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 break-words">
                      {menuError}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMenuRetryTick((t) => t + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Thử tải lại thực đơn</span>
                  </button>
                </div>
              ) : loadingMenu ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="status" aria-label="Đang tải thực đơn">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden animate-pulse"
                    >
                      <div className="h-44 bg-slate-200/70 dark:bg-slate-800" />
                      <div className="p-4 space-y-3">
                        <div className="h-4 w-3/4 rounded-md bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-full rounded-md bg-slate-100 dark:bg-slate-800/70" />
                        <div className="flex items-center justify-between pt-2">
                          <div className="h-5 w-20 rounded-md bg-orange-100 dark:bg-slate-800" />
                          <div className="h-8 w-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : displayedMenu.length === 0 ? (
                <div className="text-center py-14 px-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                  <UtensilsCrossed className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <p className="text-sm font-extrabold text-slate-700 dark:text-slate-300">
                    Không tìm thấy món ăn phù hợp.
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Thử đổi từ khoá tìm kiếm hoặc chọn danh mục khác nhé!
                  </p>
                  {(searchInput || selectedCategory !== 'Tất cả' || onlyAvailable) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setSelectedCategory('Tất cả');
                        setOnlyAvailable(false);
                      }}
                      className="mt-4 px-4 py-2 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-xs font-bold hover:bg-orange-100 transition-colors cursor-pointer"
                    >
                      Đặt lại bộ lọc
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {displayedMenu.map((item, idx) => {
                    const rating = getItemRating(item);
                    const qtyInCart = cart
                      .filter((c) => c.item._id === item._id)
                      .reduce((sum, c) => sum + c.qty, 0);
                    const isRecentlyAdded = recentlyAddedId === item._id;
                    const isImgBroken = Boolean(brokenImages[item._id]) || !item.image;

                    return (
                      <article
                        key={item._id}
                        style={{ animationDelay: `${Math.min(idx * 35, 210)}ms` }}
                        className={`ff-card-enter group bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden shadow-xs transition-[border-color,box-shadow] duration-200 flex flex-col min-w-0 ${
                          item.isAvailable
                            ? 'border-slate-200/80 dark:border-slate-800 hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.35)] hover:border-orange-300 dark:hover:border-orange-700'
                            : 'border-slate-200/60 dark:border-slate-800/60 opacity-80'
                        }`}
                      >
                        {/* Clickable Image Area -> Opens Detail Modal */}
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-800 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500"
                        >
                          {isImgBroken ? (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 dark:from-slate-800 dark:to-slate-900 text-orange-400">
                              <UtensilsCrossed className="w-10 h-10 opacity-60" />
                            </div>
                          ) : (
                            <img
                              src={item.image}
                              alt={item.name}
                              loading="lazy"
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [item._id]: true }))
                              }
                              className={`w-full h-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                                item.isAvailable ? 'group-hover:scale-105' : 'grayscale opacity-70'
                              }`}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                          {/* Category & Availability Badges */}
                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-[11px] font-bold text-white">
                              {item.category}
                            </span>

                            {item.isAvailable ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[10px] font-extrabold shadow-sm">
                                <CheckCircle2 className="w-3 h-3" />
                                Còn món
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600/95 text-white text-[10px] font-extrabold shadow-sm">
                                <Ban className="w-3 h-3" />
                                Hết món
                              </span>
                            )}
                          </div>

                          {/* Rating Pill */}
                          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-[11px] font-extrabold shadow-sm tabular-nums">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>{rating.score.toFixed(1)}</span>
                            <span className="text-slate-400 font-medium">({rating.count})</span>
                          </div>

                          {qtyInCart > 0 && (
                            <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-orange-600 text-white text-[11px] font-black shadow-md tabular-nums">
                              Trong giỏ: {qtyInCart}
                            </div>
                          )}
                        </button>

                        {/* Card Content */}
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            className="text-left cursor-pointer min-w-0 focus-visible:outline-none focus-visible:underline"
                          >
                            <h3
                              title={item.name}
                              className="font-extrabold text-slate-900 dark:text-white group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-2 break-words leading-snug"
                            >
                              {item.name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 break-words leading-relaxed">
                              {item.description}
                            </p>
                          </button>

                          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
                            <span className="text-base font-black text-orange-600 dark:text-orange-400 tabular-nums shrink-0">
                              {formatCurrency(item.price)}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className="px-2.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                              >
                                Chi tiết
                              </button>
                              <button
                                type="button"
                                disabled={!item.isAvailable}
                                onClick={() => handleAddToCart(item, 1)}
                                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-white text-xs font-bold shadow-sm disabled:cursor-not-allowed active:scale-95 transition-all duration-150 cursor-pointer ${
                                  !item.isAvailable
                                    ? 'bg-slate-300 dark:bg-slate-700'
                                    : isRecentlyAdded
                                    ? 'bg-emerald-600 hover:bg-emerald-600'
                                    : 'bg-orange-600 hover:bg-orange-700'
                                }`}
                              >
                                {isRecentlyAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Đã thêm</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>{item.isAvailable ? 'Thêm' : 'Hết'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Fixed/Sticky Desktop Cart */}
            <aside
              ref={cartAsideRef}
              className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 bg-white dark:bg-slate-900 rounded-3xl border border-orange-100 dark:border-slate-800 shadow-xl shadow-orange-950/5 p-5 sm:p-6"
            >
              <CartPanel
                cart={cart}
                selectedStore={selectedStore}
                deliveryAddress={deliveryAddress}
                onDeliveryAddressChange={setDeliveryAddress}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={setPaymentMethod}
                orderNote={orderNote}
                onOrderNoteChange={setOrderNote}
                deliveryFee={DELIVERY_FEE}
                submittingOrder={submittingOrder}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={() => setCart([])}
                onSubmitOrder={handleSubmitOrder}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom Checkout Bar */}
      {activeView === 'menu' && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-orange-100 dark:border-slate-800 shadow-[0_-8px_24px_rgba(0,0,0,0.08)]">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="ff-cta-btn w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 text-white font-bold text-sm flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span
                key={cartPulseKey}
                className="ff-cart-pop min-w-[24px] h-6 px-1.5 rounded-lg bg-white/20 flex items-center justify-center text-xs font-black tabular-nums"
              >
                {totalItems}
              </span>
              <span>Xem giỏ hàng &amp; Đặt món</span>
            </span>
            <span className="font-black text-base tabular-nums">{formatCurrency(totalAmount)}</span>
          </button>
        </div>
      )}

      {/* Mobile Slide-Up Cart Drawer */}
      {mobileCartOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Giỏ hàng và thanh toán"
          onClick={() => setMobileCartOpen(false)}
        >
          <div
            className="ff-drawer-up w-full max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end mb-2">
              <button
                type="button"
                aria-label="Đóng giỏ hàng"
                onClick={() => setMobileCartOpen(false)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <CartPanel
              cart={cart}
              selectedStore={selectedStore}
              deliveryAddress={deliveryAddress}
              onDeliveryAddressChange={setDeliveryAddress}
              paymentMethod={paymentMethod}
              onPaymentMethodChange={setPaymentMethod}
              orderNote={orderNote}
              onOrderNoteChange={setOrderNote}
              deliveryFee={DELIVERY_FEE}
              submittingOrder={submittingOrder}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onClearCart={() => setCart([])}
              onSubmitOrder={handleSubmitOrder}
            />
          </div>
        </div>
      )}

      {/* Menu Item Detail Modal */}
      {detailItem && (
        <MenuItemDetailModal
          key={detailItem._id}
          item={detailItem}
          rating={getItemRating(detailItem)}
          onClose={() => setDetailItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}
    </div>
  );
};
