Page({
  data: {
    title: '全部评价',
    summary: {
      total: 0,
      averageText: '0.0',
      goodRateText: '0%'
    },
    reviews: []
  },
  onLoad(options) {
    const type = options.type || 'service';
    const targetId = options.targetId || '';
    const title = decodeURIComponent(options.title || '全部评价');
    this.loadReviews(type, targetId, title);
  },
  async loadReviews(type, targetId, title) {
    const publicReviewStore = require('../../public-review-store');
    const result = await publicReviewStore.getTargetReviews(type, targetId);
    this.setData({
      title,
      summary: result.summary,
      reviews: result.reviews
    });
    wx.setNavigationBarTitle({ title });
  }
});
