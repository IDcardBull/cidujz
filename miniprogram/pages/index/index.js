Page({
  data: {
    homeServices: [],
    homeProducts: [],
    homeBanners: [],
    noticeText: '欢迎使用瓷都家政，热门时段请尽量提前预约。'
  },
  onShow() {
    this.loadHomeData();
    this.loadNotice();
  },
  async loadHomeData() {
    const configService = require('../../config-service');
    try {
      const [services, products, activities] = await Promise.all([
        configService.listServices(),
        configService.listProducts(),
        configService.listActivities()
      ]);
      this.setData({
        homeServices: services.filter((item) => item.status === 'active' && item.showOnHome).slice(0, 2),
        homeProducts: products.filter((item) => item.status === 'active' && item.showOnHome).slice(0, 2),
        homeBanners: activities.filter((item) => item.status === 'active').slice(0, 3).map((item) => ({
          id: item.id,
          title: item.bannerTitle,
          desc: item.bannerDesc,
          label: item.bannerLabel,
          theme: item.bannerTheme,
          targetType: item.bannerTargetType,
          targetValue: item.bannerTargetValue
        }))
      });
    } catch (error) {
      console.error('首页数据加载失败', error);
      wx.showToast({ title: error.message || '首页数据加载失败', icon: 'none' });
    }
  },
  async loadNotice() {
    const settingsStore = require('../../settings-store');
    const settings = await settingsStore.getSettings();
    this.setData({
      noticeText: settings.contact.noticeText
    });
  },
  goToServiceDetail(event) {
    const { id } = event.currentTarget.dataset;
    const serviceId = id || (this.data.homeServices[0] && this.data.homeServices[0].id);
    if (!serviceId) {
      wx.showToast({ title: '暂无服务数据', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/service/detail?id=${serviceId}` });
  },
  goToProductDetail(event) {
    const { id } = event.currentTarget.dataset;
    const productId = id || (this.data.homeProducts[0] && this.data.homeProducts[0].id);
    if (!productId) {
      wx.showToast({ title: '暂无商品数据', icon: 'none' });
      return;
    }
    wx.navigateTo({ url: `/pages/product/detail?id=${productId}` });
  },
  openCategoryWithParams(category, productFilter = null) {
    if (category) {
      wx.setStorageSync('cdjz_selected_category', category);
    } else {
      wx.removeStorageSync('cdjz_selected_category');
    }
    if (productFilter) {
      wx.setStorageSync('cdjz_product_filter', productFilter);
    } else {
      wx.removeStorageSync('cdjz_product_filter');
    }
    wx.switchTab({ url: '/pages/category/index' });
  },
  goToCategory() {
    this.openCategoryWithParams('', null);
  },
  goToMallCategory() {
    this.openCategoryWithParams('特价家电', null);
  },
  goToCategoryByType(event) {
    const { category } = event.currentTarget.dataset;
    if (!category) {
      this.goToCategory();
      return;
    }
    this.openCategoryWithParams(category, category === '特价家电' ? null : null);
  },
  handleBannerTap(event) {
    const { targetType, targetValue } = event.currentTarget.dataset;
    if (targetType === 'mall') {
      this.openCategoryWithParams('特价家电', null);
      return;
    }
    if (targetType === 'mall_category') {
      this.openCategoryWithParams('特价家电', { category: targetValue || '全部', tag: '全部' });
      return;
    }
    if (targetType === 'mall_tag') {
      this.openCategoryWithParams('特价家电', { category: '全部', tag: targetValue || '全部' });
      return;
    }
    if (targetType === 'service_category' && targetValue) {
      this.openCategoryWithParams(targetValue, null);
      return;
    }
    this.goToCategory();
  },
  getBannerThemeClass(theme) {
    if (theme === 'cool') {
      return 'home-banner--cool';
    }
    if (theme === 'accent') {
      return 'home-banner--accent';
    }
    return 'home-banner--warm';
  },
  goToMine() {
    wx.switchTab({ url: '/pages/mine/index' });
  },
  goToNotice() {
    wx.showModal({
      title: '平台公告',
      content: this.data.noticeText,
      showCancel: false
    });
  },
  goToServiceOrderDetail() {
    wx.navigateTo({ url: '/pages/order/service-detail' });
  }
});
