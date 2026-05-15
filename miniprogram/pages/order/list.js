Page({
  data: {
    summary: {
      pendingService: 0,
      inProgress: 0,
      waitingReview: 0,
      afterSale: 0
    },
    typeOptions: [
      { id: 'all', label: '全部' },
      { id: 'service', label: '服务订单' },
      { id: 'product', label: '商品订单' },
      { id: 'recycle', label: '回收订单' }
    ],
    filterOptions: [
      { id: 'all', label: '全部' },
      { id: 'pending_payment', label: '待支付' },
      { id: 'pending_service', label: '待服务' },
      { id: 'pending_contact', label: '待联系' },
      { id: 'pending_delivery', label: '待发货' },
      { id: 'in_service', label: '服务中' },
      { id: 'delivering', label: '配送中' },
      { id: 'booked', label: '已预约' },
      { id: 'on_site', label: '上门中' },
      { id: 'waiting_review', label: '待评价' },
      { id: 'after_sale', label: '售后中' },
      { id: 'completed', label: '已完成' },
      { id: 'cancelled', label: '已取消' }
    ],
    activeFilter: 'all',
    activeType: 'all',
    orderCards: [],
    filteredOrders: []
  },
  onLoad(options) {
    const activeType = ['service', 'product', 'recycle', 'all'].includes(options.type) ? options.type : 'all';
    this.setData({ activeType });
  },
  onShow() {
    this.loadOrders();
  },
  async loadOrders() {
    const orderService = require('../../order-service');
    const orderStore = require('../../order-store');
    const serviceStore = require('../../service-store');
    const productStore = require('../../product-store');
    try {
      const orders = (await orderService.listMyOrders()).sort((a, b) => b.createdAt - a.createdAt);
      const orderCards = orders.map((order) => {
        const isService = order.type === 'service';
        const isProduct = order.type === 'product';
        const target = isService ? serviceStore.getServiceById(order.targetId) : (isProduct ? productStore.getProductById(order.targetId) : null);
        return {
          ...order,
          title: order.serviceTitle || order.recycleCategory || (target && target.title) || orderStore.getTypeLabel(order),
          desc: isService ? ((target && target.desc) || '等待上门服务') : (isProduct ? ((target && target.desc) || '等待配送') : (order.recycleDesc || '等待上门估价')),
          statusLabel: orderStore.getStatusLabel(order),
          progressLabel: orderStore.getProgressLabel(order),
          typeLabel: orderStore.getTypeLabel(order),
          dispatchStatusLabel: orderStore.getDispatchStatusLabel(order),
          dispatchStatusTone: orderStore.getDispatchStatusTone(order),
          reviewStatusLabel: orderStore.getReviewStatusLabel(order),
          afterSaleStatusLabel: orderStore.getAfterSaleStatusLabel(order)
        };
      });

      this.setData({
        summary: orderStore.getOrderSummary(orders),
        orderCards
      }, () => {
        this.applyFilter(this.data.activeFilter);
      });
    } catch (error) {
      console.error('加载订单失败', error);
      wx.showToast({ title: error.message || '订单加载失败', icon: 'none' });
    }
  },
  handleTypeTap(event) {
    const { id } = event.currentTarget.dataset;
    this.setData({ activeType: id || 'all' }, () => {
      this.applyFilter(this.data.activeFilter);
    });
  },
  handleFilterTap(event) {
    const { id } = event.currentTarget.dataset;
    this.applyFilter(id);
  },
  applyFilter(filterId) {
    const filteredOrders = this.data.orderCards.filter((item) => {
      const typeMatched = this.data.activeType === 'all' ? true : item.type === this.data.activeType;
      const statusMatched = filterId === 'all' ? true : item.status === filterId;
      return typeMatched && statusMatched;
    });
    this.setData({
      activeFilter: filterId,
      filteredOrders
    });
  },
  goToOrderDetail(event) {
    const { id, type } = event.currentTarget.dataset;
    const url = type === 'product' ? `/pages/order/product-detail?orderId=${id}` : (type === 'recycle' ? `/pages/order/recycle-detail?orderId=${id}` : `/pages/order/service-detail?orderId=${id}`);
    wx.navigateTo({ url });
  }
});
