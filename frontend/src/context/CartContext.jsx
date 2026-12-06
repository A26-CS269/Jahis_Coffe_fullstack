import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'kopikita_cart_v1';
const ORDER_CODES_KEY = 'kopikita_guest_orders_v1';

function buildItemKey(productId, options) {
  if (!options) return productId;
  const temp = options.temperature || '';
  const sugar = options.sugar || '';
  const note = (options.itemNote || '').trim();
  if (!temp && !sugar && !note) return productId;
  return `${productId}::${temp}::${sugar}::${note}`;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.map((item) => ({
            ...item,
            cartKey: item.cartKey || item.id,
          }))
        : [];
    } catch {
      return [];
    }
  });

  const [guestOrderCodes, setGuestOrderCodes] = useState(() => {
    try {
      const saved = localStorage.getItem(ORDER_CODES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(ORDER_CODES_KEY, JSON.stringify(guestOrderCodes));
  }, [guestOrderCodes]);

  const addItem = useCallback((product, quantity = 1, options = null) => {
    const cartKey = buildItemKey(product.id, options);
    setItems((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          ...product,
          cartKey,
          options: options || undefined,
          quantity,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((cartKeyOrId, delta) => {
    setItems((prev) => {
      const exactIndex = prev.findIndex((i) => i.cartKey === cartKeyOrId);
      const targetIndex =
        exactIndex !== -1
          ? exactIndex
          : prev.findIndex((i) => i.id === cartKeyOrId);
      if (targetIndex === -1) return prev;

      return prev
        .map((i, idx) =>
          idx === targetIndex ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0);
    });
  }, []);

  const removeItem = useCallback((cartKeyOrId) => {
    setItems((prev) => {
      const hasExact = prev.some((i) => i.cartKey === cartKeyOrId);
      return prev.filter((i) =>
        hasExact ? i.cartKey !== cartKeyOrId : i.id !== cartKeyOrId
      );
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const saveGuestOrderCode = useCallback((code) => {
    setGuestOrderCodes((prev) =>
      prev.includes(code) ? prev : [code, ...prev].slice(0, 20)
    );
  }, []);

  const totalItems = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const totalAmount = useMemo(
    () => items.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [items]
  );

  const getProductQuantity = useCallback(
    (productId) =>
      items
        .filter((i) => i.id === productId)
        .reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalAmount,
        guestOrderCodes,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        saveGuestOrderCode,
        getProductQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return ctx;
}
