import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Minus,
  Star,
  ShoppingBag,
  MessageSquareText,
  CheckCircle2,
  Ban,
  UtensilsCrossed,
} from 'lucide-react';
import { IMenuItem } from '../../types/index.js';
import { formatCurrency } from '../../lib/formatters.js';

interface MenuItemDetailModalProps {
  item: IMenuItem | null;
  rating: { score: number; count: number };
  onClose: () => void;
  onAddToCart: (item: IMenuItem, qty: number, itemNote: string) => void;
}

export const MenuItemDetailModal: React.FC<MenuItemDetailModalProps> = ({
  item,
  rating,
  onClose,
  onAddToCart,
}) => {
  const [qty, setQty] = useState(1);
  const [itemNote, setItemNote] = useState('');
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const handleConfirm = () => {
    if (!item.isAvailable) return;
    onAddToCart(item, qty, itemNote.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-item-modal-title"
      onClick={onClose}
    >
      <div
        className="ff-modal-in w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hero Image */}
        <div className="relative h-56 sm:h-64 bg-slate-100 dark:bg-slate-800 shrink-0">
          {imgError || !item.image ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 to-amber-50 dark:from-slate-800 dark:to-slate-900 text-orange-400">
              <UtensilsCrossed className="w-12 h-12 opacity-60" />
            </div>
          ) : (
            <img
              src={item.image}
              alt={item.name}
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover ${!item.isAvailable ? 'grayscale opacity-70' : ''}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết món"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-orange-600 text-white text-[11px] font-bold uppercase tracking-wider mb-1.5">
                {item.category}
              </span>
              <h3
                id="menu-item-modal-title"
                className="text-xl sm:text-2xl font-black text-white leading-tight drop-shadow-sm line-clamp-3 break-words"
              >
                {item.name}
              </h3>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Price, Rating & Availability */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-2xl font-black text-orange-600 dark:text-orange-400 tabular-nums">
              {formatCurrency(item.price)}
            </span>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {rating.score.toFixed(1)}
                <span className="text-amber-600/75 dark:text-amber-400/75 font-medium">
                  ({rating.count})
                </span>
              </span>

              {item.isAvailable ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Còn món
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <Ban className="w-3.5 h-3.5" />
                  Tạm hết
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {item.description || 'Món ăn được chế biến nóng hổi ngay khi nhận đơn với nguyên liệu tươi ngon mỗi ngày.'}
          </p>

          {/* Item Note Input */}
          <div>
            <label
              htmlFor="menu-item-note"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2"
            >
              <MessageSquareText className="w-3.5 h-3.5 text-orange-500" />
              Ghi chú riêng cho món này (tuỳ chọn)
            </label>
            <textarea
              id="menu-item-note"
              rows={2}
              maxLength={150}
              value={itemNote}
              onChange={(e) => setItemNote(e.target.value)}
              disabled={!item.isAvailable}
              placeholder="VD: Không hành, ít đá, thêm sốt cay, cắt làm đôi..."
              className="w-full px-3.5 py-2.5 rounded-xl text-base sm:text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 disabled:opacity-60 resize-none"
            />
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">Số lượng</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Giảm số lượng"
                disabled={qty <= 1 || !item.isAvailable}
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-orange-400 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-base font-black text-slate-900 dark:text-white tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                disabled={qty >= 99 || !item.isAvailable}
                onClick={() => setQty((prev) => Math.min(99, prev + 1))}
                className="w-10 h-10 rounded-xl bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <button
            type="button"
            disabled={!item.isAvailable}
            onClick={handleConfirm}
            className="ff-cta-btn w-full py-3.5 px-5 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 disabled:from-slate-400 disabled:via-slate-400 disabled:to-slate-400 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>
              {item.isAvailable
                ? `Thêm vào giỏ hàng • ${formatCurrency(item.price * qty)}`
                : 'Món hiện tạm hết hàng'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
