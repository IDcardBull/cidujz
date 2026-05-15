Page({
  data: {
    services: []
  },
  onShow() {
    this.loadServices();
  },
  async loadServices() {
    const configService = require('../../config-service');
    try {
      this.setData({
        services: await configService.listServices()
      });
    } catch (error) {
      wx.showToast({ title: error.message || '服务加载失败', icon: 'none' });
    }
  },
  goToCreateService() {
    wx.navigateTo({ url: '/pages/admin/service-create' });
  },
  goToServiceEdit(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/admin/service-edit?id=${id}` });
  },
  async handleToggleStatus(event) {
    const { id } = event.currentTarget.dataset;
    const configService = require('../../config-service');
    try {
      const updated = await configService.toggleServiceItemStatus(id);
      if (!updated) {
        wx.showToast({ title: '服务不存在', icon: 'none' });
        return;
      }
      this.loadServices();
      wx.showToast({
        title: updated.status === 'active' ? '服务已重新上架' : '服务已下架',
        icon: 'none'
      });
    } catch (error) {
      wx.showToast({ title: error.message || '操作失败', icon: 'none' });
    }
  }
});
