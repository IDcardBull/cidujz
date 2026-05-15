Page({
  data: {
    order: null,
    service: null,
    progressText: '正在等待师傅上门',
    progressSteps: [],
    canCancel: false,
    canPay: false,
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
        wx.showToast({ title: '订单不存在', icon: 'none' });
        return;
      }
      const service = order.targetId ? await configService.getServiceDetail(order.targetId).catch(() => null) : null;
      this.setData({
        order,
        service: service || { title: order.serviceTitle || '服务订单', category: order.serviceCategory || '' },
        canCancel: orderStore.canCancelOrder(order),
        canPay: order.status === 'pending_payment',
        canReview: orderStore.canReviewOrder(order),
        canApplyAfterSale: orderStore.canApplyAfterSale(order),
        progressText: orderStore.getProgressLabel(order),
        progressSteps: orderStore.getProgressSteps(order),
        hasReviewed: this.hasReviewed(order)
      });
    } catch (error) {
      console.error('加载订单详情失败', error);
      wx.showToast({ title: error.message || '订单加载失败', icon: 'none' });
    }
  },
  hasReviewed(order) {
    if (!order) {
      return false;
    }
    return order.reviewStatus === 'completed' || Number(order.reviewRating || 0) > 0 || !!String(order.reviewContent || '').trim();
  },
  getReviewStatusText(order) {
    if (!order) {
      return '暂无评价';
    }
    if (order.reviewStatus === 'completed') {
      return `${order.reviewRating || 5} 星 · 已评价`;
    }
    if (order.reviewStatus === 'pending') {
      if (order.type === 'product') {
        return order.status === 'completed' ? '待评价' : '待完成后可评价';
      }
      return order.status === 'waiting_review' ? '待评价' : '待管理员确认完成';
    }
    return '暂无评价';
  },
  getAfterSaleStatusText(order) {
    if (!order || order.afterSaleStatus === 'none') {
      return '未申请';
    }
    const map = {
      applying: '已提交，待处理',
      processing: '处理中',
      resolved: '已处理'
    };
    return map[order.afterSaleStatus] || '处理中';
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
  },
  async notifyDispatch(order) {
    const dispatchService = require('../../dispatch-service');
    const orderService = require('../../order-service');

    if (order.dispatchStatus === 'success' || order.dispatchStatus === 'duplicate') {
      return order;
    }

    try {
      const dispatchResult = await dispatchService.pushPaidOrderToWecom({ order });
      if (dispatchResult.skipped) {
        const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
          status: 'skipped',
          message: '自动派单未开启'
        });
        wx.showToast({ title: '支付成功，但自动派单未开启', icon: 'none' });
        return updatedOrder || order;
      }
      const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
        status: dispatchResult.duplicate ? 'duplicate' : 'success',
        message: dispatchResult.message || (dispatchResult.duplicate ? '该订单已派单，已跳过重复发送' : '已派单到师傅群'),
        dispatchedAt: dispatchResult.dispatchedAt,
        logId: dispatchResult.logId || ''
      });
      wx.showToast({ title: dispatchResult.duplicate ? '订单已派过单' : '支付成功，已派单到师傅群', icon: 'success' });
      return updatedOrder || order;
    } catch (error) {
      const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
        status: 'failed',
        message: error.message || '派单失败'
      }).catch(() => null);
      console.error('订单详情派单失败', error);
      wx.showToast({ title: `支付成功，但派单失败：${error.message || '未知错误'}`, icon: 'none', duration: 2500 });
      return updatedOrder || order;
    }
  },
  async handlePayOrder() {
    if (!this.data.canPay || !this.data.order || this.data.paying) {
      return;
    }
    const paymentService = require('../../payment-service');
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');
    this.setData({ paying: true });
    try {
      const paymentResult = await paymentService.payOrder(this.data.order);
      const paidOrder = await orderService.payMyOrder(this.data.order.id, paymentResult);
      const dispatchedOrder = await this.notifyDispatch(paidOrder || this.data.order);
      this.setData({
        order: dispatchedOrder || paidOrder,
        canPay: false,
        canCancel: orderStore.canCancelOrder(dispatchedOrder || paidOrder),
        canReview: orderStore.canReviewOrder(dispatchedOrder || paidOrder),
        canApplyAfterSale: orderStore.canApplyAfterSale(dispatchedOrder || paidOrder),
        progressText: orderStore.getProgressLabel((dispatchedOrder || paidOrder)),
        progressSteps: orderStore.getProgressSteps(dispatchedOrder || paidOrder)
      });
    } catch (error) {
      console.error('订单详情支付失败或取消', error);
      wx.showToast({ title: '支付未完成', icon: 'none' });
    } finally {
      this.setData({ paying: false });
    }
  },
  goToReview() {
    if (!this.data.order || !this.data.canReview) {
      return;
    }
    wx.navigateTo({
      url: `/pages/order/review?orderId=${this.data.order.id}`
    });
  },
  goToAfterSale() {
    if (!this.data.order || !this.data.canApplyAfterSale) {
      return;
    }
    wx.navigateTo({
      url: `/pages/order/after-sale?orderId=${this.data.order.id}`
    });
  },
  handleCancelOrder() {
    if (!this.data.canCancel || !this.data.order) {
      return;
    }

    const reasons = this.data.order.status === 'pending_payment'
      ? ['暂不支付了', '信息填错了', '重复下单', '暂时不需要了']
      : ['行程有变', '地址填错了', '重复下单', '暂时不需要了'];

    wx.showActionSheet({
      itemList: reasons,
      success: (sheetRes) => {
        const reason = reasons[sheetRes.tapIndex];
        wx.showModal({
          title: '确认取消订单',
          content: `取消后将无法恢复，本次取消原因：${reason}`,
          confirmColor: '#d95d39',
          success: (modalRes) => {
            if (!modalRes.confirm) {
              return;
            }
            const orderService = require('../../order-service');
            orderService.cancelMyOrder(this.data.order.id, reason).then((cancelledOrder) => {
              if (!cancelledOrder) {
                wx.showToast({ title: '当前订单不可取消', icon: 'none' });
                return;
              }
              const orderStore = require('../../order-store');
              this.setData({
                order: cancelledOrder,
                canCancel: false,
                canPay: false,
                canReview: false,
                canApplyAfterSale: false,
                progressText: orderStore.getProgressLabel(cancelledOrder),
                progressSteps: orderStore.getProgressSteps(cancelledOrder)
              });
              wx.showToast({ title: '订单已取消', icon: 'success' });
            }).catch((error) => {
              wx.showToast({ title: error.message || '取消失败', icon: 'none' });
            });
          }
        });
      }
    });
  }
});
