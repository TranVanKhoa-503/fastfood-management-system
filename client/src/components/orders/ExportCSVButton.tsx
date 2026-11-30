import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '../common/Button.js';
import { useToast } from '../../store/toastStore.js';
import api from '../../lib/axios.js';

interface ExportCSVButtonProps {
  search?: string;
  status?: string;
  storeId?: string;
  startDate?: string;
  endDate?: string;
}

export const ExportCSVButton: React.FC<ExportCSVButtonProps> = ({
  search,
  status,
  storeId,
  startDate,
  endDate,
}) => {
  const [exporting, setExporting] = useState(false);
  const { addToast } = useToast();

  const handleExport = async () => {
    setExporting(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (status && status !== 'all') params.status = status;
      if (storeId && storeId !== 'all') params.storeId = storeId;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await api.get('/orders/export/csv', {
        params,
        responseType: 'blob',
      });

      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `fastfood-orders-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(downloadUrl);

      addToast('Xuất dữ liệu đơn hàng CSV thành công!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Lỗi khi xuất CSV', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      isLoading={exporting}
      leftIcon={<Download className="w-4 h-4" />}
    >
      Xuất CSV
    </Button>
  );
};
