Page({
  data: {
    products: []
  },
  onShow() {
    this.loadProducts();
  },
  async loadProducts() {
    const configService = require('../../config-service');
    try {
      this.setData({
        products: await configService.listProducts()
      });
    } catch (error) {
      wx.showToast({ title: error.message || '商品加载失败', icon: 'none' });
    }
  },
  goToCreateProduct() {
    wx.navigateTo({ url: '/pages/admin/product-create' });
  },
  goToProductEdit(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/admin/product-edit?id=${id}` });
  },
  async handleToggleStatus(event) {
    const { id } = event.currentTarget.dataset;
    const configService = require('../../config-service');
    try {
      const updated = await configService.toggleProductItemStatus(id);
      if (!updated) {
        wx.showToast({ title: '商品不存在', icon: 'none' });
        return;
      }
      this.loadProducts();
      wx.showToast({
        title: updated.status === 'active' ? '商品已重新上架' : '商品已下架',
        icon: 'none'
      });
    } catch (error) {
      wx.showToast({ title: error.message || '操作失败', icon: 'none' });
    }
  }
});
