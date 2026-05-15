Page({
  data: {
    reviewStats: {
      total: 0,
      averageText: '0.0',
      goodRateText: '0%'
    },
    reviews: []
  },
  onShow() {
    this.loadReviews();
  },
  loadReviews() {
    const orderStore = require('../../order-store');
    const serviceStore = require('../../service-store');
    const orders = orderStore.getOrders()
      .filter((item) => item.type === 'service' && item.reviewStatus === 'completed')
      .sort((a, b) => (b.reviewAt || b.createdAt) - (a.reviewAt || a.createdAt));

    const reviews = orders.map((order) => {
      const service = serviceStore.getServiceById(order.targetId);
      const rating = Number(order.reviewRating) || 5;
      return {
        id: order.id,
        orderId: order.id,
        title: order.serviceTitle || (service && service.title) || '服务订单',
        category: order.serviceCategory || (service && service.category) || '家政服务',
        rating,
        stars: this.buildStars(rating),
        ratingText: `${rating}.0 分`,
        content: order.reviewContent || '用户未填写文字评价，但给出了好评。',
        dateText: this.formatDate(order.reviewAt || order.createdAt),
        scheduleText: order.scheduleText || '待安排',
        addressText: order.addressText || '待补充',
        tags: this.buildTags(order, rating)
      };
    });

    const total = reviews.length;
    const average = total ? (reviews.reduce((sum, item) => sum + item.rating, 0) / total) : 0;
    const goodCount = reviews.filter((item) => item.rating >= 4).length;

    this.setData({
      reviewStats: {
        total,
        averageText: average.toFixed(1),
        goodRateText: total ? `${Math.round((goodCount / total) * 100)}%` : '0%'
      },
      reviews
    });
  },
  buildStars(rating) {
    return [1, 2, 3, 4, 5].map((value) => ({
      id: value,
      filled: value <= rating
    }));
  },
  buildTags(order, rating) {
    const tags = [];
    if (rating >= 5) {
      tags.push('强烈推荐');
    } else if (rating >= 4) {
      tags.push('整体满意');
    }
    if (order.scheduleText && order.scheduleText.includes('09:00')) {
      tags.push('预约准时');
    }
    if (order.reviewContent) {
      if (order.reviewContent.includes('干净') || order.reviewContent.includes('整洁')) {
        tags.push('清洁到位');
      }
      if (order.reviewContent.includes('细心') || order.reviewContent.includes('认真')) {
        tags.push('服务细致');
      }
      if (order.reviewContent.includes('态度') || order.reviewContent.includes('热情')) {
        tags.push('态度很好');
      }
    }
    if (!tags.length) {
      tags.push('真实评价');
    }
    return tags.slice(0, 3);
  },
  formatDate(timestamp) {
    const date = new Date(timestamp || Date.now());
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  goToOrderDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/order/service-detail?orderId=${id}`
    });
  }
});
