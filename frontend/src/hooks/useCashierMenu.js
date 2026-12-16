import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api.js';

export function useCashierMenu({ showToast }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stockSearch, setStockSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [stockCategoryFilter, setStockCategoryFilter] = useState('all');
  const [updatingProductId, setUpdatingProductId] = useState(null);
  const [togglingFavoriteId, setTogglingFavoriteId] = useState(null);
  const [menuModalState, setMenuModalState] = useState({
    open: false,
    product: null,
  });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [deleteConflictMsg, setDeleteConflictMsg] = useState('');

  const loadMenuStock = useCallback(async () => {
    try {
      const [productRes, categoryRes] = await Promise.all([
        apiRequest('/menu/products?include_unavailable=true'),
        apiRequest('/menu/categories'),
      ]);
      setProducts(productRes.data || []);
      setCategories(categoryRes.data || []);
    } catch (err) {
      showToast(err.message || 'Gagal memuat daftar menu.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadMenuStock();
  }, [loadMenuStock]);

  async function handleToggleAvailability(product) {
    setUpdatingProductId(product.id);
    try {
      const res = await apiRequest(
        `/menu/products/${product.id}/availability`,
        {
          method: 'PATCH',
          body: JSON.stringify({ is_available: !product.is_available }),
        }
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, ...res.data } : p))
      );
      showToast(res.message || 'Ketersediaan menu diperbarui');
    } catch (err) {
      showToast(err.message || 'Gagal mengubah ketersediaan menu', 'error');
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function handleToggleFavorite(product) {
    setTogglingFavoriteId(product.id);
    try {
      const nextFav = !product.is_favorite;
      const res = await apiRequest(`/menu/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_favorite: nextFav }),
      });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, ...res.data } : p))
      );
      showToast(
        nextFav
          ? `${product.name} ditambahkan ke Menu Favorit`
          : `${product.name} dihapus dari Menu Favorit`
      );
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status favorit', 'error');
    } finally {
      setTogglingFavoriteId(null);
    }
  }

  function handleMenuSaved(savedProduct, isEdit, serverMessage) {
    setProducts((prev) =>
      isEdit
        ? prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
        : [savedProduct, ...prev]
    );
    setMenuModalState({ open: false, product: null });
    showToast(
      serverMessage ||
        (isEdit ? 'Menu berhasil diperbarui' : 'Menu baru berhasil ditambahkan')
    );
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeletingProduct(true);
    setDeleteConflictMsg('');
    try {
      const res = await apiRequest(`/menu/products/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(res.message || 'Menu berhasil dihapus');
    } catch (err) {
      const msg = err.message || 'Gagal menghapus menu.';
      if (msg.toLowerCase().includes('riwayat')) {
        setDeleteConflictMsg(msg);
      } else {
        showToast(msg, 'error');
        setDeleteTarget(null);
      }
    } finally {
      setDeletingProduct(false);
    }
  }

  const stockCounts = useMemo(() => {
    const available = products.filter((p) => p.is_available).length;
    const favorite = products.filter((p) => p.is_favorite).length;
    return {
      all: products.length,
      available,
      soldout: products.length - available,
      favorite,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return products.filter((product) => {
      const matchStatus =
        stockFilter === 'all' ||
        (stockFilter === 'available' && product.is_available) ||
        (stockFilter === 'soldout' && !product.is_available) ||
        (stockFilter === 'favorite' && product.is_favorite);
      const matchCategory =
        stockCategoryFilter === 'all' ||
        product.category_slug === stockCategoryFilter ||
        product.category_id === stockCategoryFilter;
      const matchSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.category_name || '').toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q);
      return matchStatus && matchCategory && matchSearch;
    });
  }, [products, stockSearch, stockFilter, stockCategoryFilter]);

  return {
    products,
    categories,
    filteredProducts,
    stockCounts,
    stockSearch,
    setStockSearch,
    stockFilter,
    setStockFilter,
    stockCategoryFilter,
    setStockCategoryFilter,
    updatingProductId,
    togglingFavoriteId,
    menuModalState,
    setMenuModalState,
    deleteTarget,
    setDeleteTarget,
    deletingProduct,
    deleteConflictMsg,
    setDeleteConflictMsg,
    loadMenuStock,
    handleToggleAvailability,
    handleToggleFavorite,
    handleMenuSaved,
    handleConfirmDelete,
  };
}
