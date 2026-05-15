Page({
  data: {
    order: null,
    rating: 5,
    content: '',
    submitting: false,
    stars: [1, 2, 3, 4, 5],
    ratingHint: '非常满意，强烈推荐'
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

      if (!orderStore.canReviewOrder(order)) {
        wx.showToast({ title: '当前订单不可评价', icon: 'none' });
        return;
      }

      const rating = order.reviewRating || 5;
      this.setData({
        order,
        rating,
        content: order.reviewContent || '',
        ratingHint: this.getRatingHint(rating)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '订单不存在', icon: 'none' });
    }
  },
  getRatingHint(rating) {
    const map = {
      1: '体验较差，还需继续改进',
      2: '不太满意，希望优化服务',
      3: '服务一般，整体还能接受',
      4: '比较满意，体验不错',
      5: '非常满意，强烈推荐'
    };
    return map[rating] || '非常满意，强烈推荐';
  },
  selectRating(event) {
    const { value } = event.currentTarget.dataset;
    const rating = Number(value) || 5;
    this.setData({
      rating,
      ratingHint: this.getRatingHint(rating)
    });
  },
  handleContentInput(event) {
    this.setData({
      content: event.detail.value
    });
  },
  async submitReview() {
    if (this.data.submitting || !this.data.order) {
      return;
    }

    const orderService = require('../../order-service');
    const { rating, content, order } = this.data;

    if (!rating) {
      wx.showToast({ title: '请选择评分', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      const updatedOrder = await orderService.submitMyOrderReview(order.id, {
        rating,
        content
      });

      wx.showToast({ title: '评价已提交', icon: 'success' });
      setTimeout(() => {
        const detailPage = updatedOrder.type === 'product' ? 'product-detail' : 'service-detail';
        wx.redirectTo({
          url: `/pages/order/${detailPage}?orderId=${updatedOrder.id}`
        });
      }, 500);
    } catch (error) {
      this.setData({ submitting: false });
      wx.showToast({ title: error.message || '评价提交失败', icon: 'none' });
      return;
    }
    this.setData({ submitting: false });
  }
});
