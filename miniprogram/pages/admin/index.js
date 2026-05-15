Page({
  data: {
    latestNotice: ''
  },
  onShow() {
    if (!this.ensureAdminAccess()) {
      return;
    }
    this.loadLatestNotice();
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
  async loadLatestNotice() {
    const settingsStore = require('../../settings-store');
    const settings = await settingsStore.getSettings();
    this.setData({
      latestNotice: settings.contact.noticeText
    });
  },
  goToOrderList() {
    wx.navigateTo({ url: '/pages/admin/order-list?type=service' });
  },
  goToProductOrders() {
    wx.navigateTo({ url: '/pages/admin/order-list?type=product' });
  },
  goToRecycleOrders() {
    wx.navigateTo({ url: '/pages/admin/order-list?type=recycle' });
  },
  goToServiceManage() {
    wx.navigateTo({ url: '/pages/admin/service-manage' });
  },
  goToProductManage() {
    wx.navigateTo({ url: '/pages/admin/product-manage' });
  },
  goToActivityManage() {
    wx.navigateTo({ url: '/pages/admin/activity-manage' });
  },
  goToSettings() {
    wx.navigateTo({ url: '/pages/admin/settings' });
  },
  goToCommunityManage() {
    wx.navigateTo({ url: '/pages/admin/community-manage' });
  },
  goToOrderDetail() {
    wx.navigateTo({ url: '/pages/admin/order-detail' });
  }
});
