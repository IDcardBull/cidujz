Page({
  data: {
    order: null,
    typeOptions: ['服务问题', '人员态度', '服务时效', '价格争议', '其他'],
    selectedType: '服务问题',
    reason: '',
    remark: '',
    submitting: false
  },
  onLoad(options) {
    this.loadOrder(options.orderId);
  },
  async loadOrder(orderId) {
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');

    try {
      const order = orderId ? await orderService.getMyOrderDetail(orderId) : null;

      if (!order) {
        wx.showToast({ title: '订单不存在', icon: 'none' });
        return;
      }

      if (!orderStore.canApplyAfterSale(order)) {
        wx.showToast({ title: '当前订单不可申请售后', icon: 'none' });
        return;
      }

      this.setData({
        order,
        selectedType: order.afterSaleType || '服务问题',
        reason: order.afterSaleReason || '',
        remark: order.afterSaleRemark || ''
      });
    } catch (error) {
      wx.showToast({ title: error.message || '订单不存在', icon: 'none' });
    }
  },
  selectType(event) {
    const { value } = event.currentTarget.dataset;
    this.setData({
      selectedType: value
    });
  },
  handleReasonInput(event) {
    this.setData({
      reason: event.detail.value
    });
  },
  handleRemarkInput(event) {
    this.setData({
      remark: event.detail.value
    });
  },
  async submitAfterSale() {
    if (this.data.submitting || !this.data.order) {
      return;
    }

    const orderService = require('../../order-service');
    const { order, selectedType, reason, remark } = this.data;

    if (!reason) {
      wx.showToast({ title: '请填写售后原因', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      const updatedOrder = await orderService.submitMyAfterSale(order.id, {
        type: selectedType,
        reason,
        remark
      });

      wx.showToast({ title: '售后申请已提交', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/order/service-detail?orderId=${updatedOrder.id}`
        });
      }, 500);
    } catch (error) {
      this.setData({ submitting: false });
      wx.showToast({ title: error.message || '提交售后失败', icon: 'none' });
      return;
    }
    this.setData({ submitting: false });
  }
});
