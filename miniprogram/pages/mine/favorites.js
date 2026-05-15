Page({
  data: {
    favoriteServices: []
  },
  onShow() {
    this.loadFavorites();
  },
  loadFavorites() {
    const serviceStore = require('../../service-store');
    this.setData({
      favoriteServices: serviceStore.getServices().slice(0, 2)
    });
  },
  goToServiceDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/service/detail?id=${id}` });
  }
});
