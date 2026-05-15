Page({
  data: {
    typeOptions: [
      { id: 'service', label: '服务订单' },
      { id: 'product', label: '商品订单' },
      { id: 'recycle', label: '回收订单' }
    ],
    filterOptions: [
      { id: 'all', label: '全部' },
      { id: 'pending_service', label: '待上门' },
      { id: 'pending_contact', label: '待联系' },
      { id: 'booked', label: '已预约' },
      { id: 'on_site', label: '上门中' },
      { id: 'in_service', label: '服务中' },
      { id: 'waiting_review', label: '待评价' },
      { id: 'after_sale', label: '售后中' },
      { id: 'completed', label: '已完成' }
    ],
    activeFilter: 'all',
    activeType: 'service',
    orders: [],
    filteredOrders: []
  },
  onLoad(options) {
    if (!this.ensureAdminAccess()) {
      return;
    }
    const activeType = ['service', 'product', 'recycle'].includes(options.type) ? options.type : 'service';
    this.setData({ activeType });
  },
  onShow() {
    if (!this.ensureAdminAccess()) {
      return;
    }
    this.loadOrders();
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
  async loadOrders() {
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');
    const serviceStore = require('../../service-store');
    try {
      const type = this.data.activeType === 'recycle' ? 'recycle' : (this.data.activeType === 'product' ? 'product' : 'service');
      const orders = (await orderService.listAdminOrders(type))
        .sort((a, b) => b.createdAt - a.createdAt)
        .map((order) => {
          return {
            ...order,
            title: order.type === 'recycle'
              ? (order.recycleCategory || '回收订单')
              : (order.type === 'product' ? '商品订单' : (order.serviceTitle || '服务订单')),
            statusLabel: orderStore.getStatusLabel(order),
            dispatchStatusLabel: orderStore.getDispatchStatusLabel(order)
          };
        });
      this.setData({ orders }, () => {
        this.applyFilter(this.data.activeFilter);
      });
    } catch (error) {
      console.error('加载管理订单失败', error);
      wx.showToast({ title: error.message || '订单加载失败', icon: 'none' });
    }
  },
  handleTypeTap(event) {
    const { id } = event.currentTarget.dataset;
    if (!id || id === this.data.activeType) {
      return;
    }
    this.setData({ activeType: id, activeFilter: 'all' }, () => {
      this.loadOrders();
    });
  },
  handleFilterTap(event) {
    this.applyFilter(event.currentTarget.dataset.id);
  },
  applyFilter(filterId) {
    const filteredOrders = filterId === 'all' ? this.data.orders : this.data.orders.filter((item) => item.status === filterId);
    this.setData({
      activeFilter: filterId,
      filteredOrders
    });
  },
  goToOrderDetail(event) {
    wx.navigateTo({
      url: `/pages/admin/order-detail?orderId=${event.currentTarget.dataset.id}`
    });
  }
});
