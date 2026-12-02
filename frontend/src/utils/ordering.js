
const STORAGE_KEYS = {
  products: 'birona_products',
  cart: 'birona_cart',
  orders: 'birona_orders',
}

export const ORDER_EVENTS = {
  products: 'birona_products_updated',
  cart: 'birona_cart_updated',
  orders: 'birona_orders_updated',
}

export const PRODUCT_CATEGORIES = [
  'Makanan',
  'Minuman',
  'Snack',
  'Dessert',
]

export const ORDER_TYPES = {
  dineIn: 'Dine In',
  takeaway: 'Take Away',
}

export const PAYMENT_METHODS = {
  cash: 'Cash',
  qris: 'QRIS',
}

export const ORDER_STATUSES = {
  waiting: 'waiting',
  processing: 'processing',
  ready: 'ready',
  completed: 'completed',
  cancelled: 'cancelled',
}

export const ORDER_STATUS_LABELS = {
  waiting: 'Menunggu Konfirmasi',
  processing: 'Sedang Diproses',
  ready: 'Siap Diambil',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
}

export const DEFAULT_PRODUCTS = [
  {
    id: 'BRN-M001',
    name: 'Signature Chicken Rice',
    category: 'Makanan',
    description: 'Nasi hangat dengan ayam signature BIRONA, saus spesial, dan pelengkap pilihan.',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=900',
    available: true,
    featured: true,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 10000 },
    ],
    toppings: [
      { name: 'Telur', price: 5000 },
      { name: 'Extra Chicken', price: 12000 },
      { name: 'Extra Sambal', price: 3000 },
    ],
  },
  {
    id: 'BRN-M002',
    name: 'Beef Teriyaki Bowl',
    category: 'Makanan',
    description: 'Irisan daging sapi dengan saus teriyaki khas dan nasi pilihan.',
    price: 45000,
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900',
    available: true,
    featured: true,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 12000 },
    ],
    toppings: [
      { name: 'Telur', price: 5000 },
      { name: 'Extra Beef', price: 15000 },
    ],
  },
  {
    id: 'BRN-M003',
    name: 'Chicken Katsu',
    category: 'Makanan',
    description: 'Ayam katsu renyah dengan saus pilihan dan nasi hangat.',
    price: 42000,
    image: 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?w=900',
    available: true,
    featured: false,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 10000 },
    ],
    toppings: [
      { name: 'Telur', price: 5000 },
      { name: 'Extra Katsu', price: 15000 },
    ],
  },
  {
    id: 'BRN-M004',
    name: 'Crispy Chicken',
    category: 'Makanan',
    description: 'Ayam goreng crispy dengan tekstur renyah dan bumbu spesial.',
    price: 40000,
    image: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=900',
    available: true,
    featured: false,
    variants: [
      { name: '1 Piece', price: 0 },
      { name: '2 Pieces', price: 25000 },
    ],
    toppings: [
      { name: 'Extra Sambal', price: 3000 },
      { name: 'French Fries', price: 12000 },
    ],
  },
  {
    id: 'BRN-D001',
    name: 'Iced Lychee Tea',
    category: 'Minuman',
    description: 'Teh dingin dengan rasa leci yang segar.',
    price: 15000,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=900',
    available: true,
    featured: true,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 5000 },
    ],
    toppings: [
      { name: 'Extra Lychee', price: 5000 },
      { name: 'Extra Jelly', price: 3000 },
    ],
  },
  {
    id: 'BRN-D002',
    name: 'Matcha Latte',
    category: 'Minuman',
    description: 'Perpaduan matcha dan susu dengan rasa lembut.',
    price: 22000,
    image: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=900',
    available: true,
    featured: true,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 6000 },
    ],
    toppings: [
      { name: 'Extra Matcha', price: 5000 },
      { name: 'Cream Cheese', price: 7000 },
    ],
  },
  {
    id: 'BRN-D003',
    name: 'Lemon Tea',
    category: 'Minuman',
    description: 'Teh dengan perasan lemon yang menyegarkan.',
    price: 18000,
    image: 'https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=900',
    available: true,
    featured: false,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 5000 },
    ],
    toppings: [
      { name: 'Extra Lemon', price: 3000 },
    ],
  },
  {
    id: 'BRN-S001',
    name: 'French Fries',
    category: 'Snack',
    description: 'Kentang goreng renyah dengan pilihan saus.',
    price: 15000,
    image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=900',
    available: true,
    featured: false,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 8000 },
    ],
    toppings: [
      { name: 'Cheese Sauce', price: 5000 },
      { name: 'BBQ Sauce', price: 3000 },
    ],
  },
  {
    id: 'BRN-S002',
    name: 'Chocolate Dessert',
    category: 'Dessert',
    description: 'Dessert cokelat dengan tekstur lembut dan rasa manis.',
    price: 25000,
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900',
    available: true,
    featured: false,
    variants: [
      { name: 'Regular', price: 0 },
      { name: 'Large', price: 10000 },
    ],
    toppings: [
      { name: 'Extra Chocolate', price: 5000 },
      { name: 'Cheese', price: 5000 },
    ],
  },
]

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key)

    if (value === null) {
      return fallback
    }

    const parsed = JSON.parse(value)

    return parsed ?? fallback
  } catch (error) {
    console.error(`Gagal membaca ${key}:`, error)
    return fallback
  }
}

function writeStorage(key, value, eventName) {
  try {
    localStorage.setItem(key, JSON.stringify(value))

    if (eventName) {
      window.dispatchEvent(new Event(eventName))
    }

    return true
  } catch (error) {
    console.error(`Gagal menyimpan ${key}:`, error)
    return false
  }
}

// PRODUCTS

export function getProducts() {
  const products = readStorage(STORAGE_KEYS.products, null)

  if (Array.isArray(products)) {
    return products
  }

  saveProducts(DEFAULT_PRODUCTS)

  return DEFAULT_PRODUCTS
}

export function saveProducts(products) {
  return writeStorage(
    STORAGE_KEYS.products,
    products,
    ORDER_EVENTS.products
  )
}

export function getProductById(id) {
  return getProducts().find((product) => product.id === id) || null
}

export function addProduct(product) {
  const products = getProducts()

  const newProduct = {
    ...product,
    id: product.id || `BRN-${Date.now()}`,
    available: product.available ?? true,
    featured: product.featured ?? false,
    variants: product.variants || [],
    toppings: product.toppings || [],
    createdAt: new Date().toISOString(),
  }

  const success = saveProducts([...products, newProduct])

  return success ? newProduct : null
}

export function updateProduct(id, updates) {
  const products = getProducts()

  const updatedProducts = products.map((product) =>
    product.id === id
      ? { ...product, ...updates, id }
      : product
  )

  return saveProducts(updatedProducts)
}

export function deleteProduct(id) {
  const products = getProducts()
  const updatedProducts = products.filter(
    (product) => product.id !== id
  )

  return saveProducts(updatedProducts)
}

// CART

export function getCart() {
  const cart = readStorage(STORAGE_KEYS.cart, [])
  return Array.isArray(cart) ? cart : []
}

export function saveCart(cart) {
  return writeStorage(
    STORAGE_KEYS.cart,
    cart,
    ORDER_EVENTS.cart
  )
}

export function addToCart(product, options = {}) {
  const cart = getCart()

  const quantity = Math.max(1, Number(options.quantity) || 1)

  const variant = options.variant || null
  const toppings = options.toppings || []
  const notes = options.notes || ''

  const variantPrice = Number(variant?.price || 0)

  const toppingsPrice = toppings.reduce(
    (sum, topping) => sum + Number(topping.price || 0),
    0
  )

  const unitPrice =
    Number(product.price || 0) +
    variantPrice +
    toppingsPrice

  const configurationId = JSON.stringify({
    productId: product.id,
    variant: variant?.name || '',
    toppings: toppings.map((item) => item.name).sort(),
    notes: notes.trim(),
  })

  const existingIndex = cart.findIndex(
    (item) => item.configurationId === configurationId
  )

  let updatedCart

  if (existingIndex >= 0) {
    updatedCart = cart.map((item, index) =>
      index === existingIndex
        ? { ...item, quantity: item.quantity + quantity }
        : item
    )
  } else {
    updatedCart = [
      ...cart,
      {
        cartId: `CART-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        configurationId,
        productId: product.id,
        name: product.name,
        image: product.image,
        basePrice: Number(product.price || 0),
        price: unitPrice,
        quantity,
        variant,
        toppings,
        notes: notes.trim(),
      },
    ]
  }

  return saveCart(updatedCart)
}

export function updateCartQuantity(cartId, quantity) {
  const cart = getCart()

  const updatedCart = cart
    .map((item) =>
      item.cartId === cartId
        ? { ...item, quantity: Math.max(1, Number(quantity) || 1) }
        : item
    )

  return saveCart(updatedCart)
}

export function removeFromCart(cartId) {
  const cart = getCart()

  return saveCart(
    cart.filter((item) => item.cartId !== cartId)
  )
}

export function clearCart() {
  return saveCart([])
}

export function getCartTotal() {
  return getCart().reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )
}

export function getCartCount() {
  return getCart().reduce(
    (total, item) => total + item.quantity,
    0
  )
}

// ORDERS

export function getOrders() {
  const orders = readStorage(STORAGE_KEYS.orders, [])
  return Array.isArray(orders) ? orders : []
}

export function saveOrders(orders) {
  return writeStorage(
    STORAGE_KEYS.orders,
    orders,
    ORDER_EVENTS.orders
  )
}

export function createOrder(orderData) {
  const cart = getCart()

  if (!cart.length) {
    return {
      success: false,
      message: 'Keranjang masih kosong.',
    }
  }

  const member = readStorage('birona_member', {})

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  )

  const now = new Date()

  const orderId = `BRN-${now.getFullYear()}${String(
    now.getMonth() + 1
  ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(
    now.getTime()
  ).slice(-6)}`

  const order = {
    id: orderId,
    memberName: member.name || 'Member BIRONA',
    memberEmail: member.email || '',
    memberPhone: member.phone || '',
    date: now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    time: now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' WIB',
    createdAt: now.toISOString(),
    items: cart.map((item) => ({
      name: item.name,
      productId: item.productId,
      quantity: item.quantity,
      price: item.price,
      variant: item.variant,
      toppings: item.toppings,
      notes: item.notes,
      image: item.image,
    })),
    subtotal,
    discount: 0,
    total: subtotal,
    points: 0,
    status: ORDER_STATUSES.waiting,
    payment: orderData.payment,
    orderType: orderData.orderType,
    tableNumber: orderData.tableNumber || '',
    branch: orderData.branch || 'BIRONA',
    notes: orderData.notes || '',
    rating: null,
    review: '',
  }

  const orders = getOrders()

  const saved = saveOrders([order, ...orders])

  if (!saved) {
    return {
      success: false,
      message: 'Pesanan gagal disimpan. Coba kembali.',
    }
  }

  clearCart()

  return {
    success: true,
    order,
  }
}

export function updateOrderStatus(orderId, status) {
  const orders = getOrders()

  const updatedOrders = orders.map((order) =>
    order.id === orderId
      ? { ...order, status, updatedAt: new Date().toISOString() }
      : order
  )

  return saveOrders(updatedOrders)
}

export function updateOrderReview(orderId, rating, review) {
  const orders = getOrders()

  const updatedOrders = orders.map((order) =>
    order.id === orderId
      ? { ...order, rating, review }
      : order
  )

  return saveOrders(updatedOrders)
}

// HELPERS

export function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

export function formatOrderDate(date) {
  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}
