import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { secureGet, secureSet } from '../lib/secureStorage'

export const CartContext = createContext(null)

const STORAGE_KEY = 'cart'

export function CartProvider({ children }) {
  const [items, setItems] = useState([])
  const [ready, setReady] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)

  // Restore the cart (decrypted) once on load, then persist (encrypted) on every change.
  useEffect(() => {
    let alive = true
    secureGet(STORAGE_KEY)
      .then((saved) => alive && Array.isArray(saved) && setItems(saved))
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (ready) secureSet(STORAGE_KEY, items)
  }, [items, ready])

  const addItem = useCallback(
    (product) =>
      setItems((prev) => {
        if (prev.some((i) => i.id === product.id)) {
          return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i))
        }
        return [...prev, { id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 }]
      }),
    [],
  )

  const changeQty = useCallback(
    (id, delta) =>
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)),
    [],
  )

  const removeItem = useCallback((id) => setItems((prev) => prev.filter((i) => i.id !== id)), [])
  const clear = useCallback(() => setItems([]), [])

  const total = useMemo(() => items.reduce((sum, i) => sum + i.price * i.qty, 0), [items])
  const count = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items])

  const value = useMemo(
    () => ({ items, total, count, addItem, changeQty, removeItem, clear, cartOpen, setCartOpen }),
    [items, total, count, addItem, changeQty, removeItem, clear, cartOpen],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
