import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildCashierLineKey } from '../components/cashier/cashierConstants.js';
import { apiRequest, formatRupiah } from '../services/api.js';
import {
  aggregateOrderItems,
  formatItemsNotes,
} from '../services/orderCheckout.js';
import { buildDefaultDrinkOptions } from '../utils/drinkOptions.js';

export function useCashierOrders({ products, showToast }) {
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const [cashierCustomerName, setCashierCustomerName] = useState('');
  const [cashierNotes, setCashierNotes] = useState('');
  const [cashierProductSearch, setCashierProductSearch] = useState('');
  const [cashierItems, setCashierItems] = useState([]);
  const [cashierPaymentMethod, setCashierPaymentMethod] = useState('cashier');
  const [cashReceivedDigits, setCashReceivedDigits] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);

  const [qrisConfig, setQrisConfig] = useState({
    midtrans_configured: false,
    static_qris_url: null,
    merchant_name: 'JahisCoffee',
  });
  const [qrisModalState, setQrisModalState] = useState({
    open: false,
    order: null,
  });
  const [receiptModalOrder, setReceiptModalOrder] = useState(null);
  const [lastReadyReceiptOrder, setLastReadyReceiptOrder] = useState(null);

  const loadOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingOrders(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/orders');
      setOrders(res.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal memuat daftar pesanan.');
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  }, []);

  const loadQrisConfig = useCallback(async () => {
    try {
      const res = await apiRequest('/payments/qris-config');
      if (res.data) setQrisConfig(res.data);
    } catch {
      // Abaikan bila belum dapat dimuat
    }
  }, []);

  useEffect(() => {
    loadOrders();
    loadQrisConfig();
  }, [loadOrders, loadQrisConfig]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadOrders({ silent: true });
    }, 10000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  async function handleUpdateStatus(orderId, status) {
    setUpdatingOrderId(orderId);
    try {
      const targetBefore = orders.find((o) => o.id === orderId) || null;
      const res = await apiRequest(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(res.message || 'Status pesanan diperbarui');
      await loadOrders({ silent: true });
      if (
        targetBefore &&
        ['preparing', 'ready', 'completed'].includes(status)
      ) {
        setLastReadyReceiptOrder({
          ...targetBefore,
          ...(res.data || {}),
          status,
          items: targetBefore.items || [],
        });
      }
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status pesanan', 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function handleAddCashierItem(productId) {
    const product = products.find(
      (item) => item.id === productId && item.is_available
    );
    if (!product) return;

    const defaultOpts = buildDefaultDrinkOptions(product);
    const lineKey = buildCashierLineKey(product.id, defaultOpts);

    setCashierItems((current) => {
      const existing = current.find((item) => item.lineKey === lineKey);
      return existing
        ? current.map((item) =>
            item.lineKey === lineKey
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [
            ...current,
            { ...product, lineKey, options: defaultOpts, quantity: 1 },
          ];
    });
    setCashierProductSearch('');
  }

  function handleChangeCashierQuantity(lineKey, amount) {
    setCashierItems((current) =>
      current
        .map((item) =>
          item.lineKey === lineKey
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function handleUpdateCashierItemOption(lineKey, optionPatch) {
    setCashierItems((current) => {
      const target = current.find((i) => i.lineKey === lineKey);
      if (!target) return current;

      const nextOptions = { ...(target.options || {}), ...optionPatch };
      const nextKey = buildCashierLineKey(target.id, nextOptions);
      if (nextKey === lineKey) return current;

      const duplicate = current.find((i) => i.lineKey === nextKey);
      if (duplicate) {
        return current
          .filter((i) => i.lineKey !== lineKey)
          .map((i) =>
            i.lineKey === nextKey
              ? { ...i, quantity: i.quantity + target.quantity }
              : i
          );
      }

      return current.map((i) =>
        i.lineKey === lineKey
          ? { ...i, lineKey: nextKey, options: nextOptions }
          : i
      );
    });
  }

  async function handleCreateCashierOrder(event) {
    event.preventDefault();
    if (!cashierCustomerName.trim() || cashierItems.length === 0) {
      showToast('Isi nama pembeli dan pilih minimal satu menu.', 'error');
      return;
    }

    const totalOrder = cashierItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const cashReceived =
      cashReceivedDigits === '' ? null : Number(cashReceivedDigits);

    if (
      cashierPaymentMethod === 'cashier' &&
      cashReceived !== null &&
      cashReceived < totalOrder
    ) {
      showToast('Nominal uang tunai kurang dari total tagihan.', 'error');
      return;
    }

    setCreatingOrder(true);
    try {
      const res = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: cashierCustomerName.trim(),
          notes: formatItemsNotes(cashierItems, cashierNotes),
          payment_method: cashierPaymentMethod,
          cash_received:
            cashierPaymentMethod === 'cashier' ? cashReceived : null,
          items: aggregateOrderItems(cashierItems),
        }),
      });

      const createdOrder = res.data;
      setCashierCustomerName('');
      setCashierNotes('');
      setCashierItems([]);
      setCashReceivedDigits('');
      await loadOrders({ silent: true });

      if (cashierPaymentMethod === 'qris') {
        setQrisModalState({ open: true, order: createdOrder });
        showToast(
          `Pesanan ${createdOrder.order_code} dibuat — silakan arahkan pembeli scan QRIS.`
        );
      } else {
        setLastReadyReceiptOrder(createdOrder);
        const changeInfo =
          cashReceived !== null && cashReceived > totalOrder
            ? ` (Kembalian ${formatRupiah(cashReceived - totalOrder)})`
            : '';
        showToast(
          `Pesanan ${createdOrder.order_code} lunas tunai${changeInfo} & siap cetak nota.`
        );
      }
    } catch (err) {
      showToast(err.message || 'Gagal membuat pesanan kasir.', 'error');
    } finally {
      setCreatingOrder(false);
    }
  }

  const stats = useMemo(() => {
    const active = orders.filter((o) =>
      ['pending_payment', 'preparing', 'ready'].includes(o.status)
    ).length;
    const pendingPay = orders.filter(
      (o) => o.status === 'pending_payment'
    ).length;
    const readyCount = orders.filter((o) => o.status === 'ready').length;
    const revenue = orders
      .filter((o) => o.status !== 'cancelled' && o.status !== 'pending_payment')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    return { active, pendingPay, readyCount, revenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchStatus =
        statusFilter === 'all' || order.status === statusFilter;
      const matchSearch =
        !q ||
        order.order_code.toLowerCase().includes(q) ||
        order.customer_name.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery]);

  const cashierProductMatches = useMemo(() => {
    const q = cashierProductSearch.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.is_available &&
          [p.name, p.slug, p.category_name]
            .filter(Boolean)
            .some((val) => val.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [products, cashierProductSearch]);

  const quickCashierProducts = useMemo(() => {
    const available = products.filter((p) => p.is_available);
    const favs = available.filter((p) => p.is_favorite);
    return (favs.length > 0 ? favs : available).slice(0, 8);
  }, [products]);

  return {
    loadingOrders,
    errorMsg,
    stats,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    filteredOrders,
    updatingOrderId,
    loadOrders,
    handleUpdateStatus,
    qrisConfig,
    setQrisConfig,
    qrisModalState,
    setQrisModalState,
    receiptModalOrder,
    setReceiptModalOrder,
    lastReadyReceiptOrder,
    setLastReadyReceiptOrder,
    posFormProps: {
      customerName: cashierCustomerName,
      setCustomerName: setCashierCustomerName,
      productSearch: cashierProductSearch,
      setProductSearch: setCashierProductSearch,
      productMatches: cashierProductMatches,
      quickProducts: quickCashierProducts,
      items: cashierItems,
      notes: cashierNotes,
      setNotes: setCashierNotes,
      paymentMethod: cashierPaymentMethod,
      setPaymentMethod: setCashierPaymentMethod,
      cashReceivedDigits,
      setCashReceivedDigits,
      creating: creatingOrder,
      onAddItem: handleAddCashierItem,
      onChangeQuantity: handleChangeCashierQuantity,
      onUpdateItemOption: handleUpdateCashierItemOption,
      onOpenQrisSetup: () => setQrisModalState({ open: true, order: null }),
      onSubmit: handleCreateCashierOrder,
    },
  };
}
