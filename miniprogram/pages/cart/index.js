Page({
  data: {
    items: [],
    address: null,
    allChecked: false,
    checkedCount: 0,
    amountText: '¥0',
    submitting: false
  },
  onShow() {
    this.loadPageData();
  },
  loadPageData() {
    this.loadCart();
    this.loadAddress();
  },
  loadCart() {
    const cartStore = require('../../cart-store');
    const items = cartStore.getCartItems();
    const checkedItems = items.filter((item) => item.checked);
    this.setData({
      items,
      allChecked: Boolean(items.length) && checkedItems.length === items.length,
      checkedCount: checkedItems.length,
      amountText: cartStore.getCheckedAmountText()
    });
  },
  loadAddress() {
    const addressStore = require('../../address-store');
    this.setData({
      address: addressStore.getDefaultAddress()
    });
  },
  goToAddressEdit() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },
  toggleChecked(event) {
    const { id } = event.currentTarget.dataset;
    const cartStore = require('../../cart-store');
    const current = this.data.items.find((item) => item.productId === id);
    if (!current) {
      return;
    }
    cartStore.updateCartItem(id, { checked: !current.checked });
    this.loadCart();
  },
  toggleAllChecked() {
    const cartStore = require('../../cart-store');
    const nextChecked = !this.data.allChecked;
    this.data.items.forEach((item) => {
      cartStore.updateCartItem(item.productId, { checked: nextChecked });
    });
    this.loadCart();
  },
  clearCart() {
    if (!this.data.items.length) {
      return;
    }
    wx.showModal({
      title: '清空购物车',
      content: '确认清空购物车中的全部商品吗？',
      confirmColor: '#d95d39',
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        const cartStore = require('../../cart-store');
        cartStore.clearCart();
        this.loadCart();
        wx.showToast({ title: '购物车已清空', icon: 'success' });
      }
    });
  },
  changeQuantity(event) {
    const { id, delta } = event.currentTarget.dataset;
    const cartStore = require('../../cart-store');
    const current = this.data.items.find((item) => item.productId === id);
    if (!current) {
      return;
    }
    const nextQuantity = Math.max(1, current.quantity + Number(delta));
    cartStore.updateCartItem(id, { quantity: nextQuantity });
    this.loadCart();
  },
  removeItem(event) {
    const { id } = event.currentTarget.dataset;
    const cartStore = require('../../cart-store');
    cartStore.removeCartItem(id);
    this.loadCart();
    wx.showToast({ title: '已移出购物车', icon: 'success' });
  },
  async submitCart() {
    if (this.data.submitting) {
      return;
    }
    const cartStore = require('../../cart-store');
    const orderStore = require('../../order-store');
    const addressStore = require('../../address-store');
    const profileStore = require('../../profile-store');
    const checkedSummary = cartStore.buildCheckedSummary();
    const address = addressStore.getDefaultAddress();
    const profile = profileStore.getProfile();

    if (!checkedSummary.checkedItems.length) {
      wx.showToast({ title: '请先勾选商品', icon: 'none' });
      return;
    }
    if (!address) {
      wx.showToast({ title: '请先添加收货地址', icon: 'none' });
      return;
    }
    if (!addressStore.isAddressSupported(address, 'product')) {
      const communityStore = require('../../community-store');
      wx.showToast({ title: communityStore.getUnsupportedText('product'), icon: 'none' });
      return;
    }
    if (!address.contactName) {
      wx.showToast({ title: '请先补充联系人', icon: 'none' });
      return;
    }
    if (!address.phone && !profile.phone) {
      wx.showToast({ title: '请先补充联系电话', icon: 'none' });
      return;
    }

    const paymentService = require('../../payment-service');
    const addressText = addressStore.buildAddressText(address);
    const contactText = addressStore.buildContactText({
      contactName: address.contactName,
      phone: address.phone || profile.phone || ''
    });

    const order = orderStore.createOrder({
      type: 'product',
      targetId: checkedSummary.checkedItems[0].productId,
      status: 'pending_delivery',
      amountText: checkedSummary.amountText,
      scheduleText: `购物车结算 · 共 ${checkedSummary.totalCount} 件`,
      addressText,
      contactText,
      remark: checkedSummary.remark,
      serviceTitle: checkedSummary.title,
      addressId: address.id,
      communityId: address.communityId,
      locationName: address.locationName || '',
      locationAddress: address.locationAddress || '',
      latitude: address.latitude,
      longitude: address.longitude
    });

    this.setData({ submitting: true });
    try {
      const paymentResult = await paymentService.payOrder(order);
      const paidOrder = orderStore.markOrderPaid(order.id, paymentResult);
      cartStore.clearCheckedItems();
      wx.showToast({ title: '支付成功，已提交结算', icon: 'success' });
      setTimeout(() => {
        wx.navigateTo({ url: `/pages/order/product-detail?orderId=${(paidOrder || order).id}` });
      }, 400);
    } catch (error) {
      console.error('购物车结算失败或取消', error);
      wx.showToast({ title: '支付未完成，可重新结算', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
      this.loadPageData();
    }
  },
  goToProduct(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/product/detail?id=${id}` });
  }
});
