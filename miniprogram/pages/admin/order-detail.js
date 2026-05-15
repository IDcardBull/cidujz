Page({
  data: {
    order: null,
    statusLabel: '',
    dispatchStatusLabel: '',
    reviewStatusLabel: '',
    afterSaleStatusLabel: '',
    dispatching: false
  },
  onLoad(options) {
    if (!this.ensureAdminAccess()) {
      return;
    }
    this.loadOrder(options.orderId);
  },
  onShow() {
    if (!this.ensureAdminAccess()) {
      return;
    }
    if (this.data.order && this.data.order.id) {
      this.loadOrder(this.data.order.id);
    }
  },
  ensureAdminAccess() {
    const profileStore = require('../../profile-store');
    const profile = profileStore.getProfile();
    if (profile.role === 'admin') {
      return true;
    }
    wx.showToast({ title: '无管理员权限', icon: 'none' });
    setTimeout(() => {
      wx.switchTab({ url: '/pages/mine/index' });
    }, 400);
    return false;
  },
  async loadOrder(orderId) {
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');
    const serviceStore = require('../../service-store');
    const productStore = require('../../product-store');
    try {
      const order = await orderService.getAdminOrderDetail(orderId);
      if (!order) {
        wx.showToast({ title: '订单不存在', icon: 'none' });
        return;
      }
      const target = order.type === 'service' ? serviceStore.getServiceById(order.targetId) : productStore.getProductById(order.targetId);
      this.setData({
        order: {
          ...order,
          title: order.serviceTitle || order.recycleCategory || (target && target.title) || orderStore.getTypeLabel(order)
        },
        statusLabel: orderStore.getStatusLabel(order),
        dispatchStatusLabel: orderStore.getDispatchStatusLabel(order),
        reviewStatusLabel: orderStore.getReviewStatusLabel(order),
        afterSaleStatusLabel: orderStore.getAfterSaleStatusLabel(order)
      });
    } catch (error) {
      console.error('加载订单失败', error);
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
  async handleDispatch() {
    if (!this.data.order || this.data.dispatching) {
      return;
    }
    const dispatchService = require('../../dispatch-service');
    const orderService = require('../../order-service');
    this.setData({ dispatching: true });
    try {
      const result = await dispatchService.pushManualOrderToWecom({ order: this.data.order });
      const updatedOrder = await orderService.updateAdminDispatchResult(this.data.order.id, {
        status: 'success',
        message: result.message || '管理员已手动重派到师傅群',
        dispatchedAt: result.dispatchedAt,
        logId: result.logId || ''
      });
      this.loadOrder((updatedOrder || this.data.order).id);
      wx.showToast({ title: '已手动发送到师傅群', icon: 'success' });
    } catch (error) {
      await orderService.updateAdminDispatchResult(this.data.order.id, { status: 'failed', message: error.message || '手动派单失败' }).catch(() => null);
      this.loadOrder(this.data.order.id);
      wx.showToast({ title: `手动派单失败：${error.message || '未知错误'}`, icon: 'none', duration: 2600 });
    } finally {
      this.setData({ dispatching: false });
    }
  },
  handleStatusChange() {
    if (!this.data.order) {
      return;
    }
    const orderStore = require('../../order-store');
    const orderService = require('../../order-service');
    const options = orderStore.getAdminStatusOptions(this.data.order);
    wx.showActionSheet({
      itemList: options.map((item) => item.label),
      success: async ({ tapIndex }) => {
        const next = options[tapIndex];
        try {
          const nextOrder = await orderService.updateAdminOrderStatus(this.data.order.id, next.id);
          this.loadOrder(nextOrder.id);
          wx.showToast({ title: '订单状态已更新', icon: 'success' });
        } catch (error) {
          wx.showToast({ title: error.message || '状态修改失败', icon: 'none' });
        }
      }
    });
  },
  handleCompleteService() {
    if (!this.data.order || this.data.order.type !== 'service') {
      return;
    }
    const currentStatus = this.data.order.status;
    if (!['pending_service', 'in_service'].includes(currentStatus)) {
      wx.showToast({ title: '当前状态不可确认完成', icon: 'none' });
      return;
    }
    wx.showModal({
      title: '确认服务完成',
      content: '确认后该订单会进入待评价状态，用户可开始评价。',
      confirmColor: '#1f6b5c',
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        const orderService = require('../../order-service');
        orderService.updateAdminOrderStatus(this.data.order.id, 'waiting_review').then((nextOrder) => {
          this.loadOrder(nextOrder.id);
          wx.showToast({ title: '已确认服务完成', icon: 'success' });
        }).catch((error) => {
          wx.showToast({ title: error.message || '确认完成失败', icon: 'none' });
        });
      }
    });
  },
  handleAfterSaleProcess() {
    if (!this.data.order || this.data.order.afterSaleStatus === 'none') {
      wx.showToast({ title: '当前订单暂无售后', icon: 'none' });
      return;
    }
    const options = ['标记处理中', '标记已处理'];
    wx.showActionSheet({
      itemList: options,
      success: async ({ tapIndex }) => {
        const orderService = require('../../order-service');
        const nextStatus = tapIndex === 0 ? 'processing' : 'resolved';
        try {
          const nextOrder = await orderService.updateAdminAfterSaleStatus(this.data.order.id, nextStatus);
          this.loadOrder(nextOrder.id);
          wx.showToast({ title: tapIndex === 0 ? '已改为处理中' : '已标记售后完成', icon: 'success' });
        } catch (error) {
          wx.showToast({ title: error.message || '售后处理失败', icon: 'none' });
        }
      }
    });
  },
  handleCancelOrder() {
    if (!this.data.order) {
      return;
    }
    const orderService = require('../../order-service');
    orderService.updateAdminOrderStatus(this.data.order.id, 'cancelled').then((nextOrder) => {
      this.loadOrder(nextOrder.id);
      wx.showToast({ title: '订单已取消', icon: 'success' });
    }).catch((error) => {
      wx.showToast({ title: error.message || '当前订单不可取消', icon: 'none' });
    });
  },
  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
