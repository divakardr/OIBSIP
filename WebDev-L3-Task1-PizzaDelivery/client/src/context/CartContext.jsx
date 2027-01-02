import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'pizzahub_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addItem = (newItem) => {
    setItems((prev) => {
      // Merge identical signature pizzas with same size
      if (newItem.kind === 'signature') {
        const idx = prev.findIndex(
          (i) => i.kind === 'signature' && i.pizzaId === newItem.pizzaId && i.size === newItem.size
        );
        if (idx > -1) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(20, next[idx].quantity + (newItem.quantity || 1)),
          };
          return next;
        }
      }
      return [
        ...prev,
        {
          cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          quantity: 1,
          size: 'Medium',
          ...newItem,
        },
      ];
    });
  };

  const updateQuantity = (cartId, delta) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.cartId === cartId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (cartId) => {
    setItems((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const summary = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const deliveryFee = items.length === 0 ? 0 : subtotal >= 599 ? 0 : 49;
    const tax = Math.round(subtotal * 0.05);
    const total = subtotal + deliveryFee + tax;
    return { count, subtotal, deliveryFee, tax, total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
