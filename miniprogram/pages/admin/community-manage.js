const SERVICE_TYPE_LABELS = {
  service: '服务预约',
  product: '商品配送',
  recycle: '回收上门'
};

function decorateCommunity(item = {}) {
  const serviceTypes = Array.isArray(item.serviceTypes) ? item.serviceTypes : [];
  return {
    ...item,
    serviceTypeTags: serviceTypes.map((type) => ({
      id: type,
      label: SERVICE_TYPE_LABELS[type] || type
    }))
  };
}

Page({
  data: {
    keyword: '',
    communities: [],
    saving: false
  },
  onShow() {
    this.loadCommunities();
  },
  async loadCommunities() {
    const configService = require('../../config-service');
    try {
      const keyword = this.data.keyword;
      const communities = await configService.listCommunities();
      const filtered = keyword ? communities.filter((item) => `${item.name}${item.area}`.includes(keyword)) : communities;
      this.setData({
        communities: filtered.map(decorateCommunity)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '小区加载失败', icon: 'none' });
    }
  },
  handleSearchInput(event) {
    const keyword = event.detail.value;
    this.setData({ keyword }, () => {
      this.loadCommunities();
    });
  },
  goToCreate() {
    wx.navigateTo({ url: '/pages/admin/community-edit' });
  },
  goToEdit(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/admin/community-edit?id=${id}` });
  },
  async toggleCommunity(event) {
    const { id } = event.currentTarget.dataset;
    const configService = require('../../config-service');
    const configCache = require('../../config-cache');
    const addressStore = require('../../address-store');
    this.setData({ saving: true });
    try {
      await configService.toggleCommunityItemStatus(id);
      await configCache.refreshConfigCaches();
      addressStore.refreshAddressServiceable();
      wx.showToast({ title: '小区状态已更新', icon: 'success' });
      this.loadCommunities();
    } catch (error) {
      console.error('切换小区状态失败', error);
      wx.showToast({ title: '更新失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
  removeCommunity(event) {
    const { id } = event.currentTarget.dataset;

    wx.showModal({
      title: '确认删除',
      content: '删除后该小区将不能再被用户选择，是否继续？',
      success: ({ confirm }) => {
        if (!confirm) {
          return;
        }
        const configService = require('../../config-service');
        const configCache = require('../../config-cache');
        const addressStore = require('../../address-store');
        this.setData({ saving: true });
        configService.removeCommunityItem(id)
          .then(() => configCache.refreshConfigCaches())
          .then(() => {
            addressStore.refreshAddressServiceable();
            wx.showToast({ title: '小区已删除', icon: 'success' });
            this.loadCommunities();
          })
          .catch((error) => {
            console.error('删除小区失败', error);
            wx.showToast({ title: '删除失败', icon: 'none' });
          })
          .finally(() => {
            this.setData({ saving: false });
          });
      }
    });
  }
});
