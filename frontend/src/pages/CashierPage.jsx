import { AlertCircle } from 'lucide-react';
import { useState } from 'react';
import CashierHeader from '../components/cashier/CashierHeader.jsx';
import StoreStatusControl from '../components/cashier/StoreStatusControl.jsx';
import CashierForecastTab from '../components/cashier/forecast/CashierForecastTab.jsx';
import CashierMenuTab from '../components/cashier/menu/CashierMenuTab.jsx';
import DeleteMenuModal from '../components/cashier/menu/DeleteMenuModal.jsx';
import MenuFormModal from '../components/cashier/menu/MenuFormModal.jsx';
import CashierOrdersTab from '../components/cashier/orders/CashierOrdersTab.jsx';
import CashierQrisModal from '../components/cashier/qris/CashierQrisModal.jsx';
import CashierRecapTab from '../components/cashier/recap/CashierRecapTab.jsx';
import OrderReceiptModal from '../components/receipt/OrderReceiptModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCashierForecast } from '../hooks/useCashierForecast.js';
import { useCashierMenu } from '../hooks/useCashierMenu.js';
import { useCashierOrders } from '../hooks/useCashierOrders.js';
import { useCashierRecap } from '../hooks/useCashierRecap.js';
import { useThermalPrinter } from '../hooks/useThermalPrinter.js';

export default function CashierPage() {
  const { user } = useAuth();
  const isCashierOnly = user?.role === 'cashier';
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('orders');

  const menu = useCashierMenu({ showToast });
  const orders = useCashierOrders({ products: menu.products, showToast });
  const recap = useCashierRecap({ activeTab, showToast });
  const forecast = useCashierForecast({ activeTab, showToast });
  const printer = useThermalPrinter({ showToast });

  return (
    <div className="space-y-6">
      <CashierHeader
        isCashierOnly={isCashierOnly}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onRefresh={() => {
          orders.loadOrders();
          menu.loadMenuStock();
          if (activeTab === 'recap') {
            recap.loadRecap(recap.recapDate, recap.recapMonth);
          }
          if (activeTab === 'forecast') {
            forecast.loadForecast(forecast.forecastDays);
          }
        }}
        isRefreshing={
          orders.loadingOrders || recap.loadingRecap || forecast.loadingForecast
        }
        stats={orders.stats}
      />

      <StoreStatusControl />

      {orders.errorMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{orders.errorMsg}</span>
        </div>
      )}

      {activeTab === 'orders' && (
        <CashierOrdersTab
          posFormProps={orders.posFormProps}
          printer={printer}
          lastReadyReceiptOrder={orders.lastReadyReceiptOrder}
          onDismissLastReceipt={() => orders.setLastReadyReceiptOrder(null)}
          onOpenReceipt={(order) => orders.setReceiptModalOrder(order)}
          statusFilter={orders.statusFilter}
          setStatusFilter={orders.setStatusFilter}
          searchQuery={orders.searchQuery}
          setSearchQuery={orders.setSearchQuery}
          filteredOrders={orders.filteredOrders}
          updatingOrderId={orders.updatingOrderId}
          onUpdateStatus={orders.handleUpdateStatus}
          onShowQris={(order) =>
            orders.setQrisModalState({ open: true, order })
          }
        />
      )}

      {activeTab === 'menu' && (
        <CashierMenuTab
          products={menu.products}
          categories={menu.categories}
          filteredProducts={menu.filteredProducts}
          stockCounts={menu.stockCounts}
          stockSearch={menu.stockSearch}
          setStockSearch={menu.setStockSearch}
          stockFilter={menu.stockFilter}
          setStockFilter={menu.setStockFilter}
          stockCategoryFilter={menu.stockCategoryFilter}
          setStockCategoryFilter={menu.setStockCategoryFilter}
          updatingProductId={menu.updatingProductId}
          togglingFavoriteId={menu.togglingFavoriteId}
          onToggleAvailability={menu.handleToggleAvailability}
          onToggleFavorite={menu.handleToggleFavorite}
          onOpenCreateModal={() =>
            menu.setMenuModalState({ open: true, product: null })
          }
          onOpenEditModal={(product) =>
            menu.setMenuModalState({ open: true, product })
          }
          onRequestDelete={(product) => {
            menu.setDeleteConflictMsg('');
            menu.setDeleteTarget(product);
          }}
        />
      )}

      {activeTab === 'recap' && (
        <CashierRecapTab
          recapDate={recap.recapDate}
          setRecapDate={recap.setRecapDate}
          recapMonth={recap.recapMonth}
          setRecapMonth={recap.setRecapMonth}
          recapData={recap.recapData}
          loadingRecap={recap.loadingRecap}
          exportingPdf={recap.exportingPdf}
          onExportPdf={recap.handleExportPdf}
        />
      )}

      {activeTab === 'forecast' && (
        <CashierForecastTab
          forecastDays={forecast.forecastDays}
          setForecastDays={forecast.setForecastDays}
          forecastData={forecast.forecastData}
          loadingForecast={forecast.loadingForecast}
          forecastError={forecast.forecastError}
        />
      )}

      {orders.qrisModalState.open && (
        <CashierQrisModal
          order={orders.qrisModalState.order}
          qrisConfig={orders.qrisConfig}
          onQrisConfigChange={(nextCfg) =>
            orders.setQrisConfig((prev) => ({ ...prev, ...nextCfg }))
          }
          onConfirmPaid={(orderId) =>
            orders.handleUpdateStatus(orderId, 'preparing')
          }
          onOrderSynced={() => orders.loadOrders({ silent: true })}
          onClose={() => orders.setQrisModalState({ open: false, order: null })}
          showToast={showToast}
        />
      )}

      {menu.menuModalState.open && (
        <MenuFormModal
          categories={menu.categories}
          existingProducts={menu.products}
          initialProduct={menu.menuModalState.product}
          onClose={() => menu.setMenuModalState({ open: false, product: null })}
          onSaved={menu.handleMenuSaved}
        />
      )}

      <DeleteMenuModal
        product={menu.deleteTarget}
        deleting={menu.deletingProduct}
        conflictMsg={menu.deleteConflictMsg}
        onCancel={() => menu.setDeleteTarget(null)}
        onConfirmDelete={menu.handleConfirmDelete}
        onMarkSoldOut={async (target) => {
          menu.setDeleteTarget(null);
          menu.setDeleteConflictMsg('');
          await menu.handleToggleAvailability(target);
        }}
      />

      {orders.receiptModalOrder && (
        <OrderReceiptModal
          order={orders.receiptModalOrder}
          roleLabel="Kasir POS"
          onClose={() => orders.setReceiptModalOrder(null)}
        />
      )}
    </div>
  );
}
