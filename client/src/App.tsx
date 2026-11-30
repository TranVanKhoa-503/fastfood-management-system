import React, { lazy, Suspense, useState } from 'react';
import { Flame, Loader2 } from 'lucide-react';
import { ThemeProvider } from './store/themeStore.js';
import { ToastProvider } from './store/toastStore.js';
import { AuthProvider, useAuth } from './store/authStore.js';
import { Layout } from './components/layout/Layout.js';

const AuthPage = lazy(() => import('./pages/AuthPage.js').then((page) => ({ default: page.AuthPage })));
const CustomerOrderPage = lazy(() =>
  import('./pages/CustomerOrderPage.js').then((page) => ({ default: page.CustomerOrderPage }))
);
const DashboardPage = lazy(() => import('./pages/DashboardPage.js').then((page) => ({ default: page.DashboardPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage.js').then((page) => ({ default: page.OrdersPage })));
const MenuPage = lazy(() => import('./pages/MenuPage.js').then((page) => ({ default: page.MenuPage })));
const CustomersPage = lazy(() => import('./pages/CustomersPage.js').then((page) => ({ default: page.CustomersPage })));
const StoresPage = lazy(() => import('./pages/StoresPage.js').then((page) => ({ default: page.StoresPage })));
const ShippersPage = lazy(() => import('./pages/ShippersPage.js').then((page) => ({ default: page.ShippersPage })));
const ReviewsPage = lazy(() => import('./pages/ReviewsPage.js').then((page) => ({ default: page.ReviewsPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.js').then((page) => ({ default: page.AnalyticsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage.js').then((page) => ({ default: page.SettingsPage })));

const FullScreenLoader: React.FC<{ label?: string }> = ({ label = 'Đang tải...' }) => (
  <div
    role="status"
    className="min-h-screen w-full flex flex-col items-center justify-center gap-4 bg-orange-50/40 dark:bg-slate-950 text-slate-600 dark:text-slate-300"
  >
    <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-red-600 via-orange-600 to-amber-500 flex items-center justify-center text-white shadow-xl shadow-orange-600/30 animate-pulse">
      <Flame className="w-8 h-8 fill-white" />
    </div>
    <div className="flex items-center gap-2 text-sm font-semibold">
      <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
      <span>{label}</span>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  if (isLoading) {
    return <FullScreenLoader label="Đang khôi phục phiên đăng nhập..." />;
  }

  if (!isAuthenticated || !user) {
    return (
      <Suspense fallback={<FullScreenLoader label="Đang tải trang đăng nhập..." />}>
        <AuthPage />
      </Suspense>
    );
  }

  if (user.role === 'customer') {
    return (
      <Suspense fallback={<FullScreenLoader label="Đang tải trang đặt hàng..." />}>
        <CustomerOrderPage />
      </Suspense>
    );
  }

  const renderAdminContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardPage onNavigate={setCurrentTab} />;
      case 'orders':
        return <OrdersPage />;
      case 'menu':
        return <MenuPage />;
      case 'customers':
        return <CustomersPage />;
      case 'stores':
        return <StoresPage />;
      case 'shippers':
        return <ShippersPage />;
      case 'reviews':
        return <ReviewsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setCurrentTab} />;
    }
  };

  return (
    <Layout currentTab={currentTab} onSelectTab={setCurrentTab}>
      <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500" role="status">Đang tải màn hình...</div>}>
        {renderAdminContent()}
      </Suspense>
    </Layout>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
