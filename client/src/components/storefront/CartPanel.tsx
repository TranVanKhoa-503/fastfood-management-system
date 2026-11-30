import React from 'react';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  MapPin,
  Store as StoreIcon,
  CreditCard,
  Wallet,
  Banknote,
  QrCode,
  Loader2,
  ChevronRight,
  MessageSquareText,
  AlertTriangle,
} from 'lucide-react';
import { IMenuItem, IStore, PaymentMethod } from '../../types/index.js';
import { formatCurrency } from '../../lib/formatters.js';

export interface CartEntry {
  key: string;
  item: IMenuItem;
  qty: number;
  note?: string;
}

interface CartPanelProps {
  cart: CartEntry[];
  selectedStore?: IStore;
  deliveryAddress: string;
  onDeliveryAddressChange: (value: string) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (value: PaymentMethod) => void;
  orderNote: string;
  onOrderNoteChange: (value: string) => void;
  deliveryFee: number;
  submittingOrder: boolean;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onSubmitOrder: (e: React.FormEvent) => void;
}

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'cash', label: 'Tiền mặt', icon: Banknote },
  { id: 'momo', label: 'MoMo', icon: Wallet },
  { id: 'vnpay', label: 'VNPay', icon: QrCode },
  { id: 'card', label: 'Thẻ', icon: CreditCard },
];

export const CartPanel: React.FC<CartPanelProps> = ({
  cart,
  selectedStore,
  deliveryAddress,
  onDeliveryAddressChange,
  paymentMethod,
  onPaymentMethodChange,
  orderNote,
  onOrderNoteChange,
  deliveryFee,
  submittingOrder,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSubmitOrder,
}) => {
  const totalItems = cart.reduce((sum, entry) => sum + entry.qty, 0);
  const subtotal = cart.reduce((sum, entry) => sum + entry.item.price * entry.qty, 0);
  const totalAmount = cart.length > 0 ? subtotal + deliveryFee : 0;
  const isStoreClosed = selectedStore?.status === 'closed';

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
              Giỏ hàng của bạn
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {totalItems} phần món • {selectedStore ? selectedStore.name : 'Chưa chọn chi nhánh'}
            </p>
          </div>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-bold text-rose-500 hover:text-rose-600 transition-colors shrink-0 cursor-pointer"
          >
            Xoá hết
          </button>
        )}
      </div>

      {/* Store Info / Closed Warning Pill */}
      {selectedStore && (
        <div
          role={isStoreClosed ? 'alert' : undefined}
          className={`mt-3 px-3 py-2 rounded-xl border flex items-center gap-2 text-xs ${
            isStoreClosed
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              : 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-200/70 dark:border-orange-900/50 text-orange-900 dark:text-orange-200'
          }`}
        >
          {isStoreClosed ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <StoreIcon className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
          )}
          <span className="font-semibold truncate">
            {isStoreClosed
              ? `${selectedStore.name} đang đóng cửa — vui lòng chọn chi nhánh khác`
              : `Giao từ: ${selectedStore.name}`}
          </span>
        </div>
      )}

      {/* Cart Item List */}
      <div className="py-4 max-h-64 overflow-y-auto space-y-2.5">
        {cart.length === 0 ? (
          <div className="py-10 px-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 dark:bg-slate-800 flex items-center justify-center mx-auto mb-3 text-orange-400 dark:text-slate-500">
              <ShoppingCart className="w-7 h-7" />
            </div>
            <p className="text-sm font-extrabold text-slate-700 dark:text-slate-300">
              Giỏ hàng đang trống
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Chọn món ăn yêu thích bên thực đơn để bắt đầu đặt hàng!
            </p>
          </div>
        ) : (
          cart.map((entry) => (
            <div
              key={entry.key}
              className="ff-cart-item-in flex items-start gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
            >
              <img
                src={entry.item.image}
                alt={entry.item.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-200 dark:bg-slate-700"
              />
              <div className="flex-1 min-w-0">
                <p
                  title={entry.item.name}
                  className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-2 break-words leading-snug"
                >
                  {entry.item.name}
                </p>
                {entry.note && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 break-words italic">
                    Ghi chú: {entry.note}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-xs font-black text-orange-600 dark:text-orange-400 tabular-nums">
                    {formatCurrency(entry.item.price * entry.qty)}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`Giảm số lượng ${entry.item.name}`}
                      onClick={() => onUpdateQty(entry.key, -1)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:border-orange-400 active:scale-95 transition-all cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                      {entry.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tăng số lượng ${entry.item.name}`}
                      onClick={() => onUpdateQty(entry.key, 1)}
                      className="w-7 h-7 rounded-lg bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xoá ${entry.item.name} khỏi giỏ`}
                      onClick={() => onRemoveItem(entry.key)}
                      className="ml-0.5 p-1.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Checkout Form */}
      <form
        onSubmit={onSubmitOrder}
        className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5 mt-auto"
      >
        <div>
          <label
            htmlFor="checkout-address"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
          >
            <MapPin className="w-3.5 h-3.5 text-orange-500" />
            Địa chỉ giao hàng <span className="text-red-500">*</span>
          </label>
          <input
            id="checkout-address"
            type="text"
            maxLength={300}
            required
            value={deliveryAddress}
            onChange={(e) => onDeliveryAddressChange(e.target.value)}
            placeholder="Số nhà, tên đường, quận/huyện..."
            className="w-full px-3 py-2.5 rounded-xl text-base sm:text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
          />
        </div>

        {/* Payment Method Pills */}
        <div>
          <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">
            <CreditCard className="w-3.5 h-3.5 text-orange-500" />
            Phương thức thanh toán
          </span>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = paymentMethod === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onPaymentMethodChange(option.id)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-orange-50 dark:bg-orange-950/50 border-orange-500 text-orange-700 dark:text-orange-300 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-orange-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="checkout-note"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-orange-500" />
            Ghi chú đơn hàng
          </label>
          <input
            id="checkout-note"
            type="text"
            maxLength={250}
            value={orderNote}
            onChange={(e) => onOrderNoteChange(e.target.value)}
            placeholder="VD: Gọi trước khi giao, giao sảnh A..."
            className="w-full px-3 py-2.5 rounded-xl text-base sm:text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
          />
        </div>

        {/* Totals */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs tabular-nums">
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Tạm tính ({totalItems} món)</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {formatCurrency(subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500 dark:text-slate-400">
            <span>Phí giao hàng</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {cart.length > 0 ? formatCurrency(deliveryFee) : formatCurrency(0)}
            </span>
          </div>
          <div className="flex justify-between text-base font-black pt-1.5 text-slate-900 dark:text-white">
            <span>Tổng thanh toán</span>
            <span className="text-orange-600 dark:text-orange-400">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submittingOrder || cart.length === 0 || !selectedStore || isStoreClosed}
          className="ff-cta-btn w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 disabled:from-slate-400 disabled:via-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
        >
          {submittingOrder ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang gửi đơn hàng...</span>
            </>
          ) : (
            <>
              <span>{isStoreClosed ? 'Chi nhánh đang đóng cửa' : 'Đặt hàng ngay'}</span>
              {!isStoreClosed && <ChevronRight className="w-4 h-4" />}
            </>
          )}
        </button>
      </form>
    </div>
  );
};
