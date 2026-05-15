const STORAGE_KEY = 'cdjz_cart';

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeCartItem(item = {}) {
  return {
    id: item.id || `cart-${Date.now()}`,
    productId: item.productId || '',
    title: item.title || '',
    price: item.price || '¥0',
    image: item.image || '',
    category: item.category || '',
    summary: item.summary || '',
    quantity: Math.max(1, Number(item.quantity) || 1),
    checked: item.checked !== false,
    addedAt: item.addedAt || Date.now()
  };
}

function getCartItems() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached.map(normalizeCartItem));
  }
  return [];
}

function saveCartItems(items = []) {
  const normalized = items.map(normalizeCartItem);
  wx.setStorageSync(STORAGE_KEY, clone(normalized));
  return clone(normalized);
}

function addToCart(product, quantity = 1) {
  const items = getCartItems();
  const index = items.findIndex((item) => item.productId === product.id);
  if (index > -1) {
    items[index].quantity += quantity;
  } else {
    items.unshift(normalizeCartItem({
      productId: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      category: product.category,
      summary: product.summary,
      quantity,
      checked: true,
      addedAt: Date.now()
    }));
  }
  return saveCartItems(items);
}

function updateCartItem(productId, patch = {}) {
  const items = getCartItems().map((item) => item.productId === productId ? normalizeCartItem({ ...item, ...patch }) : item);
  return saveCartItems(items);
}

function removeCartItem(productId) {
  return saveCartItems(getCartItems().filter((item) => item.productId !== productId));
}

function clearCheckedItems() {
  return saveCartItems(getCartItems().filter((item) => !item.checked));
}

function clearCart() {
  return saveCartItems([]);
}

function getCheckedItems() {
  return getCartItems().filter((item) => item.checked);
}

function getCartCount() {
  return getCartItems().reduce((sum, item) => sum + item.quantity, 0);
}

function parsePrice(priceText) {
  const matched = String(priceText || '').replace('¥', '');
  const value = Number(matched);
  return Number.isFinite(value) ? value : 0;
}

function getCheckedAmountText() {
  const total = getCheckedItems().reduce((sum, item) => sum + parsePrice(item.price) * item.quantity, 0);
  return `¥${total.toFixed(2).replace(/\.00$/, '')}`;
}

function buildCheckedSummary() {
  const checkedItems = getCheckedItems();
  const totalCount = checkedItems.reduce((sum, item) => sum + item.quantity, 0);
  const title = checkedItems.length === 1 ? checkedItems[0].title : `购物车商品等 ${checkedItems.length} 件`;
  const remark = checkedItems.map((item) => `${item.title} x${item.quantity}`).join('；');
  return {
    checkedItems,
    totalCount,
    title,
    remark,
    amountText: getCheckedAmountText()
  };
}

module.exports = {
  getCartItems,
  saveCartItems,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCheckedItems,
  clearCart,
  getCheckedItems,
  getCartCount,
  getCheckedAmountText,
  buildCheckedSummary
};
