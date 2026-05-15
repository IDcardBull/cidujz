Page({
  data: {
    order: null,
    progressText: '等待管理员联系并安排上门估价',
    progressSteps: []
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
    try {
      const order = orderId ? await orderService.getMyOrderDetail(orderId) : null;
      if (!order) {
        return;
      }
      this.setData({
        order,
        progressText: orderStore.getProgressLabel(order),
        progressSteps: orderStore.getProgressSteps(order)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '订单加载失败', icon: 'none' });
    }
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
  handleContact() {
    wx.showToast({ title: '客服功能待接入', icon: 'none' });
  }
});
