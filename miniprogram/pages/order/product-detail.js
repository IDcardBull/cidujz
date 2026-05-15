Page({
  data: {
    order: null,
    product: null,
    progressText: '',
    progressSteps: [],
    canPay: false,
    canCancel: false,
    canReview: false,
    canApplyAfterSale: false,
    paying: false,
    hasReviewed: false,
  },
  onLoad(options) {
    this.loadOrder(options.orderId);
  },
  onShow() {
    if (this.data.order && this.data.order.id) {
      this.loadOrder(this.data.order.id);
    }
  },
  async loadOrder(orderId) {
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');
    const configService = require('../../config-service');
    try {
      const order = orderId ? await orderService.getMyOrderDetail(orderId) : null;
      if (!order) {
        return;
      }
      const product = await configService.getProductDetail(order.targetId).catch(() => null);
      this.setData({
        order,
        product: product || { title: '商品订单', category: '' },
        progressText: orderStore.getProgressLabel(order),
        progressSteps: orderStore.getProgressSteps(order),
        canPay: order.status === 'pending_payment',
        canCancel: orderStore.canCancelOrder(order),
        canReview: orderStore.canReviewOrder(order),
        canApplyAfterSale: orderStore.canApplyAfterSale(order),
        hasReviewed: this.hasReviewed(order)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '订单加载失败', icon: 'none' });
    }
  },
  hasReviewed(order) {
    if (!order) {
      return false;
    }
    return order.reviewStatus === 'completed' || Number(order.reviewRating || 0) > 0 || !!String(order.reviewContent || '').trim();
  },
  getMapLocationText(order) {
    if (!order) {
      return '未补充';
    }
    return order.locationAddress || order.locationName || '未补充';
  },
  getCoordinateText(order) {
    if (!order || typeof order.latitude !== 'number' || typeof order.longitude !== 'number') {
      return '未补充';
    }
    return `${order.latitude}, ${order.longitude}`;
  },
  getReviewStatusText(order) {
    if (!order) {
      return '暂无评价';
    }
    if (order.reviewStatus === 'completed') {
      return `${order.reviewRating || 5} 星 · 已评价`;
    }
    if (order.reviewStatus === 'pending') {
      return order.status === 'completed' ? '待评价' : '待完成后可评价';
    }
    return '暂无评价';
  },
  handleContact() {
    wx.showToast({ title: '客服功能待接入', icon: 'none' });
  },
  async handlePayOrder() {
    if (!this.data.canPay || !this.data.order || this.data.paying) {
      return;
    }
    const paymentService = require('../../payment-service');
    const orderService = require('../../order-service');
    this.setData({ paying: true });
    try {
      const paymentResult = await paymentService.payOrder(this.data.order);
      const paidOrder = await orderService.payMyOrder(this.data.order.id, paymentResult);
      this.setData({ order: paidOrder || this.data.order });
      this.loadOrder((paidOrder || this.data.order).id);
    } catch (error) {
      wx.showToast({ title: '支付未完成', icon: 'none' });
    } finally {
      this.setData({ paying: false });
    }
  },
  goToReview() {
    if (!this.data.order || !this.data.canReview) {
      return;
    }
    wx.navigateTo({ url: `/pages/order/review?orderId=${this.data.order.id}` });
  },
  goToAfterSale() {
    if (!this.data.order || !this.data.canApplyAfterSale) {
      return;
    }
    wx.navigateTo({ url: `/pages/order/after-sale?orderId=${this.data.order.id}` });
  },
  handleCancelOrder() {
    if (!this.data.canCancel || !this.data.order) {
      return;
    }
    wx.showModal({
      title: '确认取消订单',
      content: '取消后将无法恢复，是否继续？',
      confirmColor: '#d95d39',
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        const orderService = require('../../order-service');
        orderService.cancelMyOrder(this.data.order.id, '用户取消').then((cancelledOrder) => {
          this.setData({ order: cancelledOrder || this.data.order });
          this.loadOrder((cancelledOrder || this.data.order).id);
          wx.showToast({ title: '订单已取消', icon: 'success' });
        }).catch((error) => {
          wx.showToast({ title: error.message || '取消失败', icon: 'none' });
        });
      }
    });
  }
});
