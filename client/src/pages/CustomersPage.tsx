import React, { useState, useEffect, useCallback } from 'react';
import { ICustomer, IPagination } from '../types/index.js';
import { CustomerList } from '../components/customers/CustomerList.js';
import { CustomerFormModal } from '../components/customers/CustomerFormModal.js';
import { CustomerDetailModal } from '../components/customers/CustomerDetailModal.js';
import { Button } from '../components/common/Button.js';
import { Modal } from '../components/common/Modal.js';
import { Pagination } from '../components/common/Pagination.js';
import { Plus, Search, RefreshCw, AlertTriangle } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce.js';
import api from '../lib/axios.js';
import { useToast } from '../store/toastStore.js';

export const CustomersPage: React.FC = () => {
  const [customers, setCustomers] = useState<ICustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<IPagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<ICustomer | null>(null);
  const [viewCustomerId, setViewCustomerId] = useState<string | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<ICustomer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 350);
  const { addToast } = useToast();

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers', {
        params: {
          search: debouncedSearch,
          page,
          limit: 10,
        },
      });

      if (res.data.success) {
        setCustomers(res.data.data.customers);
        setPagination(res.data.data.pagination);
      }
    } catch (err: any) {
      addToast(err.message || 'Lỗi khi tải danh sách khách hàng', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, addToast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleDeleteCustomer = (cust: ICustomer) => {
    setDeletingCustomer(cust);
  };

  const confirmDeleteCustomer = async () => {
    if (!deletingCustomer) return;
    setIsDeleting(true);
    try {
      const hasOrders = (deletingCustomer.orderCount || 0) > 0;
      await api.delete(`/customers/${deletingCustomer._id}`, {
        params: hasOrders ? { force: 'true' } : undefined,
      });
      addToast(`Đã xóa khách hàng "${deletingCustomer.name}" thành công!`, 'success');
      setDeletingCustomer(null);
      fetchCustomers();
    } catch (err: any) {
      addToast(err.message || 'Lỗi khi xóa khách hàng', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Quản lý Khách hàng
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hồ sơ khách hàng, địa chỉ giao nhận, lịch sử đặt hàng và tổng chi tiêu
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchCustomers}
            leftIcon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          >
            Làm mới
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingCustomer(null);
              setFormModalOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Thêm khách hàng
          </Button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tên, email, số điện thoại hoặc địa chỉ..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* List */}
      <CustomerList
        customers={customers}
        loading={loading}
        onView={(cust) => setViewCustomerId(cust._id)}
        onEdit={(cust) => {
          setEditingCustomer(cust);
          setFormModalOpen(true);
        }}
        onDelete={handleDeleteCustomer}
        onCreateNew={() => {
          setEditingCustomer(null);
          setFormModalOpen(true);
        }}
      />

      {/* Pagination */}
      <Pagination
        currentPage={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.total}
        pageSize={pagination.limit}
        onPageChange={(p) => setPage(p)}
      />

      {/* Form Modal (Create / Edit) */}
      {formModalOpen && (
        <CustomerFormModal
          isOpen={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          customer={editingCustomer}
          onSaved={fetchCustomers}
        />
      )}

      {/* Detail Modal */}
      {viewCustomerId && (
        <CustomerDetailModal
          isOpen={!!viewCustomerId}
          customerId={viewCustomerId}
          onClose={() => setViewCustomerId(null)}
        />
      )}

      {/* Confirm Delete Modal */}
      {deletingCustomer && (
        <Modal
          isOpen={!!deletingCustomer}
          onClose={() => !isDeleting && setDeletingCustomer(null)}
          title="Xác nhận xóa Khách hàng"
          subtitle={deletingCustomer.email}
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3 text-xs text-rose-700 dark:text-rose-300">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  Bạn có chắc chắn muốn xóa khách hàng &ldquo;{deletingCustomer.name}&rdquo;?
                </p>
                {(deletingCustomer.orderCount || 0) > 0 ? (
                  <p>
                    Khách hàng này đang có <strong>{deletingCustomer.orderCount} đơn hàng</strong>.
                    Xác nhận xóa sẽ xóa kèm lịch sử đơn hàng, đánh giá và tài khoản đăng nhập liên
                    quan.
                  </p>
                ) : (
                  <p>Hành động này sẽ xóa vĩnh viễn hồ sơ và tài khoản đăng nhập của khách hàng.</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDeletingCustomer(null)}
                disabled={isDeleting}
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={confirmDeleteCustomer}
                isLoading={isDeleting}
              >
                Xác nhận xóa
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
