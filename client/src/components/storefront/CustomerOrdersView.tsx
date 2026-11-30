import React, { useState, useMemo } from 'react';
import {
  Receipt,
  RefreshCw,
  MapPin,
  Store as StoreIcon,
  Bike,
  CreditCard,
  RotateCcw,
  Loader2,
  CheckCircle2,
  UtensilsCrossed,
  AlertCircle,
} from 'lucide-react';
import { IOrder } from '../../types/index.js';
import { formatCurrency, formatDate, getStatusColor } from '../../lib/formatters.js';
import { OrderStatusStepper } from '../orders/OrderStatusStepper.js';

interface CustomerOrdersViewProps {
  orders: IOrder[];
  loading: boolean;
  error?: string | null;
  onRefresh: () => void;
  onBackToMenu: () => void;
  onReorder: (order: IOrder) => void;
}

type StatusGroup = 'all' | 'active' | 'delivered' | 'cancelled';

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Tiền mặt',
  momo: 'Ví MoMo',
  vnpay: 'VNPay QR',
  card: 'Thẻ ngân hàng',
};

export const CustomerOrdersView: React.FC<CustomerOrdersViewProps> = ({
  orders,
  loading,
  error,
  onRefresh,
  onBackToMenu,
  onReorder,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusGroup>('all');

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter === 'all') return true;
      if (statusFilter === 'delivered') return order.status === 'delivered';
      if (statusFilter === 'cancelled') return order.status === 'cancelled';
      return !['delivered', 'cancelled'].includes(order.status);
    });
  }, [orders, statusFilter]);

  const counts = useMemo(() => {
    const active = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    const cancelled = orders.filter((o) => o.status === 'cancelled').length;
    return { all: orders.length, active, delivered, cancelled };
  }, [orders]);

  return (
    <section className="space-y-6 pb-16 lg:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-orange-600" />
            Lịch sử &amp; Trạng thái Đơn hàng
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Theo dõi tiến trình bếp chuẩn bị, tài xế giao hàng và đặt lại món yêu thích chỉ với 1 chạm.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-orange-400 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20 transition-colors cursor-pointer"
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            <span>Đặt thêm món</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'Tất cả', count: counts.all },
            { id: 'active', label: 'Đang xử lý / Giao', count: counts.active },
            { id: 'delivered', label: 'Đã giao thành công', count: counts.delivered },
            { id: 'cancelled', label: 'Đã hủy', count: counts.cancelled },
          ] as Array<{ id: StatusGroup; label: string; count: number }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/25'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-orange-300'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                statusFilter === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Inline API Error State */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-700 dark:text-rose-300"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span className="font-medium break-words">Không thể tải đơn hàng: {error}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Order Cards */}
      {loading && orders.length === 0 ? (
        <div className="p-14 text-center text-sm text-slate-500 flex items-center justify-center gap-2 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
          <span>Đang tải danh sách đơn hàng của bạn...</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <CheckCircle2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <p className="font-extrabold text-slate-800 dark:text-slate-200">
            Chưa có đơn hàng nào ở mục này.
          </p>
          <p className="text-xs text-slate-400 mt-1 mb-5">
            Khám phá thực đơn nóng giòn và đặt ngay bữa ăn yêu thích!
          </p>
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
          >
            Xem thực đơn ngay
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const statusInfo = getStatusColor(order.status);
            return (
              <article
                key={order._id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
              >
                {/* Top Row: ID, Store, Status Badge */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        #{order._id.slice(-8).toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(order.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                      <StoreIcon className="w-4 h-4 text-orange-500 shrink-0" />
                      <span>{order.storeId?.name || 'FastFood Store'}</span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusInfo.bg}`}
                  >
                    <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
                    {statusInfo.label}
                  </span>
                </div>

                {/* Live Status Stepper */}
                <div className="py-1">
                  <OrderStatusStepper
                    status={order.status}
                    statusHistory={order.statusHistory || []}
                  />
                </div>

                {/* Order Items & Delivery Info */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="lg:col-span-7 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Chi tiết món ăn ({order.items.reduce((s, i) => s + i.qty, 0)} phần)
                    </p>
                    <div className="space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order._id}-${idx}`}
                          className="flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-800/50 px-3 py-2 rounded-xl"
                        >
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            <strong className="text-orange-600 dark:text-orange-400 mr-1.5">
                              {item.qty}x
                            </strong>
                            {item.name}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {formatCurrency(item.price * item.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl p-4 text-xs">
                    <div className="space-y-2">
                      <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                        <span>{order.deliveryAddress}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <CreditCard className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span>
                          Thanh toán:{' '}
                          <strong>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</strong>
                        </span>
                      </div>
                      {order.shipperId && (
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                          <Bike className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>
                            Tài xế: <strong>{order.shipperId.fullName}</strong> ({order.shipperId.phone})
                          </span>
                        </div>
                      )}
                      {order.note && (
                        <p className="text-[11px] italic text-slate-500 dark:text-slate-400 pt-1">
                          Ghi chú: &ldquo;{order.note}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-slate-400">Tổng thanh toán</p>
                        <p className="text-lg font-black text-orange-600 dark:text-orange-400 leading-tight">
                          {formatCurrency(order.totalAmount)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-100 dark:bg-orange-950/60 hover:bg-orange-200 dark:hover:bg-orange-950 text-orange-700 dark:text-orange-300 font-bold text-xs transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Đặt lại</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
