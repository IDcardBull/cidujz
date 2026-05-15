Page({
  data: {
    service: null,
    reviewSummary: {
      total: 0,
      averageText: '0.0',
      goodRateText: '0%'
    },
    reviewPreview: []
  },
  onLoad(options) {
    this.loadService(options.id);
  },
  onShow() {
    if (this.data.service && this.data.service.id) {
      this.loadService(this.data.service.id);
    }
  },
  async loadService(serviceId) {
    const configService = require('../../config-service');
    const publicReviewStore = require('../../public-review-store');
    try {
      const service = serviceId ? await configService.getServiceDetail(serviceId) : null;
      if (!service) {
        wx.showToast({ title: '服务不存在', icon: 'none' });
        return;
      }
      const reviewResult = await publicReviewStore.getTargetReviews('service', service.id);
      this.setData({
        service,
        reviewSummary: reviewResult.summary,
        reviewPreview: reviewResult.reviews.slice(0, 2)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '服务加载失败', icon: 'none' });
    }
  },
  goToBooking() {
    const serviceId = this.data.service && this.data.service.id;
    wx.navigateTo({ url: `/pages/service/booking${serviceId ? `?id=${serviceId}` : ''}` });
  },
  goToReviews() {
    const service = this.data.service;
    if (!service) {
      return;
    }
    wx.navigateTo({
      url: `/pages/reviews/index?type=service&targetId=${service.id}&title=${encodeURIComponent(service.title + '评价')}`
    });
  }
});
