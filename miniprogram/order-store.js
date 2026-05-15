const STORAGE_KEY = 'cdjz_orders';

const DEFAULT_ORDERS = [
  {
    id: 'order-service-1',
    type: 'service',
    targetId: 'service-1',
    status: 'pending_service',
    amountText: '¥99 起',
    scheduleText: '2026-04-18 09:00 - 12:00',
    addressText: 'xx花园 5栋 2单元 1203',
    contactText: '138****0000',
    remark: '家中有宠物，请提前联系；小区门禁需要提前打电话。',
    createdAt: 1713300000000,
    dispatchStatus: 'success',
    dispatchMessage: '已派单到师傅群',
    dispatchAt: 1713300300000,
    dispatchLogId: 'dispatch-demo-1',
    reviewStatus: 'pending',
    reviewRating: 0,
    reviewContent: '',
    reviewImages: [],
    reviewAt: null,
    afterSaleStatus: 'none',
    afterSaleType: '',
    afterSaleReason: '',
    afterSaleRemark: '',
    afterSaleAt: null,
  },
  {
    id: 'order-product-1',
    type: 'product',
    targetId: 'product-1',
    status: 'shipping',
    amountText: '¥1999',
    scheduleText: '预计今天送达',
    addressText: '御窑景巷 3栋 1单元 802',
    contactText: '139****1111',
    remark: '送货后电话联系上门安装',
    createdAt: 1713303600000,
    dispatchStatus: 'not_applicable',
    dispatchMessage: '',
    dispatchAt: null,
    dispatchLogId: '',
    reviewStatus: 'not_applicable',
    reviewRating: 0,
    reviewContent: '',
    reviewImages: [],
    reviewAt: null,
    afterSaleStatus: 'none',
    afterSaleType: '',
    afterSaleReason: '',
    afterSaleRemark: '',
    afterSaleAt: null,
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function isServiceOrder(order = {}) {
  return order.type === 'service';
}

function isProductOrder(order = {}) {
  return order.type === 'product';
}

function isRecycleOrder(order = {}) {
  return order.type === 'recycle';
}

function getCanonicalStatus(order = {}) {
  const type = order.type || 'service';
  const status = order.status || '';
  if (type === 'product') {
    return status === 'shipping' ? 'delivering' : (status || 'pending_delivery');
  }
  if (type === 'recycle') {
    return status === 'pending_service' ? 'pending_contact' : (status || 'pending_contact');
  }
  return status || 'pending_payment';
}

function getDefaultReviewStatus(order = {}) {
  if (!isServiceOrder(order)) {
    return 'not_applicable';
  }
  return order.status === 'completed' ? 'completed' : 'pending';
}

function normalizeOrder(order = {}) {
  const type = order.type || 'service';
  const status = getCanonicalStatus({ ...order, type });
  return {
    id: order.id || `order-${Date.now()}`,
    type,
    targetId: order.targetId || '',
    status,
    amountText: order.amountText || '¥0',
    scheduleText: order.scheduleText || '待安排',
    addressText: order.addressText || '待补充',
    contactText: order.contactText || '待补充',
    remark: order.remark || '',
    cancelReason: order.cancelReason || '',
    cancelNote: order.cancelNote || '',
    cancelledAt: order.cancelledAt || null,
    paidAt: order.paidAt || null,
    tradeNo: order.tradeNo || '',
    paymentMode: order.paymentMode || '',
    dispatchStatus: order.dispatchStatus || (type === 'service' || type === 'recycle' ? 'pending' : 'not_applicable'),
    dispatchMessage: order.dispatchMessage || '',
    dispatchAt: order.dispatchAt || null,
    dispatchLogId: order.dispatchLogId || '',
    reviewStatus: order.reviewStatus || getDefaultReviewStatus({ ...order, type }),
    reviewRating: typeof order.reviewRating === 'number' ? order.reviewRating : 0,
    reviewContent: order.reviewContent || '',
    reviewImages: Array.isArray(order.reviewImages) ? order.reviewImages : [],
    reviewAt: order.reviewAt || null,
    afterSaleStatus: order.afterSaleStatus || 'none',
    afterSaleType: order.afterSaleType || '',
    afterSaleReason: order.afterSaleReason || '',
    afterSaleRemark: order.afterSaleRemark || '',
    afterSaleAt: order.afterSaleAt || null,
    recycleCategory: order.recycleCategory || '',
    recycleBrand: order.recycleBrand || '',
    recycleYears: order.recycleYears || '',
    recycleCondition: order.recycleCondition || '',
    recycleDesc: order.recycleDesc || '',
    recycleImageCount: typeof order.recycleImageCount === 'number' ? order.recycleImageCount : 0,
    createdAt: order.createdAt || Date.now(),
    ...order
  };
}

function getOrders() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached.map(normalizeOrder));
  }
  const initialOrders = DEFAULT_ORDERS.map(normalizeOrder);
  wx.setStorageSync(STORAGE_KEY, clone(initialOrders));
  return clone(initialOrders);
}

function saveOrders(orders) {
  wx.setStorageSync(STORAGE_KEY, clone(orders.map(normalizeOrder)));
}

function getOrderById(id) {
  return getOrders().find((item) => item.id === id);
}

function getLatestOrderByType(type) {
  return getOrders()
    .filter((item) => item.type === type)
    .sort((a, b) => b.createdAt - a.createdAt)[0] || null;
}

function createOrder(order) {
  const orders = getOrders();
  const nextOrder = normalizeOrder({
    id: `order-${Date.now()}`,
    type: 'service',
    targetId: '',
    status: 'pending_payment',
    amountText: '¥0',
    scheduleText: '待安排',
    addressText: '待补充',
    contactText: '待补充',
    remark: '',
    dispatchStatus: 'pending',
    dispatchMessage: '',
    dispatchAt: null,
    dispatchLogId: '',
    reviewStatus: 'pending',
    reviewRating: 0,
    reviewContent: '',
    reviewImages: [],
    reviewAt: null,
    afterSaleStatus: 'none',
    afterSaleType: '',
    afterSaleReason: '',
    afterSaleRemark: '',
    afterSaleAt: null,
    recycleCategory: '',
    recycleBrand: '',
    recycleYears: '',
    recycleCondition: '',
    recycleDesc: '',
    recycleImageCount: 0,
    createdAt: Date.now(),
    ...order
  });
  orders.unshift(nextOrder);
  saveOrders(orders);
  return nextOrder;
}

function createRecycleOrder(payload = {}) {
  return createOrder({
    type: 'recycle',
    targetId: payload.targetId || 'recycle-default',
    status: 'pending_contact',
    amountText: payload.amountText || '待上门估价',
    scheduleText: payload.scheduleText || '待安排上门时间',
    addressText: payload.addressText || '待补充',
    contactText: payload.contactText || '待补充',
    remark: payload.remark || '',
    dispatchStatus: 'pending',
    dispatchMessage: '待派单给回收师傅',
    reviewStatus: 'not_applicable',
    recycleCategory: payload.recycleCategory || '',
    recycleBrand: payload.recycleBrand || '',
    recycleYears: payload.recycleYears || '',
    recycleCondition: payload.recycleCondition || '',
    recycleDesc: payload.recycleDesc || '',
    recycleImageCount: payload.recycleImageCount || 0
  });
}

function updateOrder(id, patch) {
  const orders = getOrders();
  let updatedOrder = null;
  const nextOrders = orders.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedOrder = normalizeOrder({
      ...item,
      ...patch
    });
    return updatedOrder;
  });
  saveOrders(nextOrders);
  return updatedOrder;
}

function markOrderPaid(id, paymentResult = {}) {
  const current = getOrderById(id);
  if (!current) {
    return null;
  }
  const nextStatus = isProductOrder(current) ? 'pending_delivery' : (isRecycleOrder(current) ? 'pending_contact' : 'pending_service');
  const nextDispatchStatus = isProductOrder(current) ? 'not_applicable' : 'pending';
  return updateOrder(id, {
    status: nextStatus,
    paidAt: Date.now(),
    tradeNo: paymentResult.tradeNo || '',
    paymentMode: paymentResult.paymentMode || 'wechat-pay',
    dispatchStatus: nextDispatchStatus,
    dispatchMessage: '',
    dispatchAt: null,
    dispatchLogId: '',
    reviewStatus: isServiceOrder(current) ? 'pending' : 'not_applicable',
    reviewRating: 0,
    reviewContent: '',
    reviewImages: [],
    reviewAt: null,
  });
}

function markOrderDispatchResult(id, result = {}) {
  const status = result.status || (result.success ? 'success' : 'failed');
  return updateOrder(id, {
    dispatchStatus: status,
    dispatchMessage: result.message || '',
    dispatchAt: result.dispatchedAt || (status === 'success' ? Date.now() : null),
    dispatchLogId: result.logId || ''
  });
}

function markOrderCompleted(id) {
  const current = getOrderById(id);
  if (!current || !isServiceOrder(current) || current.status !== 'pending_service') {
    return null;
  }
  return updateOrder(id, {
    status: 'waiting_review',
    reviewStatus: 'pending'
  });
}

function canReviewOrder(order) {
  if (!order) {
    return false;
  }
  if (isServiceOrder(order)) {
    return order.status === 'waiting_review' || (order.status === 'completed' && order.reviewStatus !== 'completed');
  }
  if (isProductOrder(order)) {
    return order.status === 'completed' && order.reviewStatus !== 'completed';
  }
  return false;
}

function submitOrderReview(id, review = {}) {
  const current = getOrderById(id);
  if (!canReviewOrder(current)) {
    return null;
  }
  return updateOrder(id, {
    status: 'completed',
    reviewStatus: 'completed',
    reviewRating: Number(review.rating) || 5,
    reviewContent: review.content || '',
    reviewImages: Array.isArray(review.images) ? review.images : [],
    reviewAt: Date.now()
  });
}

function canApplyAfterSale(order) {
  if (!order) {
    return false;
  }
  if (order.afterSaleStatus === 'applying' || order.afterSaleStatus === 'processing') {
    return false;
  }
  return ['pending_service', 'waiting_review', 'completed'].includes(order.status);
}

function submitAfterSale(id, payload = {}) {
  const current = getOrderById(id);
  if (!canApplyAfterSale(current)) {
    return null;
  }
  return updateOrder(id, {
    status: 'after_sale',
    afterSaleStatus: 'applying',
    afterSaleType: payload.type || '服务问题',
    afterSaleReason: payload.reason || '',
    afterSaleRemark: payload.remark || '',
    afterSaleAt: Date.now()
  });
}

function canCancelOrder(order) {
  if (!order) {
    return false;
  }
  if (isProductOrder(order)) {
    return ['pending_delivery', 'delivering'].includes(order.status);
  }
  if (isRecycleOrder(order)) {
    return ['pending_contact', 'booked'].includes(order.status);
  }
  return ['pending_payment', 'pending_service'].includes(order.status);
}

function cancelOrder(id, reason, note = '') {
  const current = getOrderById(id);
  if (!canCancelOrder(current)) {
    return null;
  }
  return updateOrder(id, {
    status: 'cancelled',
    cancelReason: reason || '用户取消',
    cancelNote: note || '',
    cancelledAt: Date.now()
  });
}

function updateOrderStatus(id, status) {
  const current = getOrderById(id);
  if (!current) {
    return null;
  }
  const patch = { status };
  if (status === 'waiting_review') {
    patch.reviewStatus = 'pending';
  }
  return updateOrder(id, patch);
}

function getStatusLabel(order = {}) {
  const status = getCanonicalStatus(order);
  if (isProductOrder(order)) {
    return ({ pending_delivery: '待发货', delivering: '配送中', delivered: '待确认', completed: '已完成', after_sale: '售后中', cancelled: '已取消' }[status] || '处理中');
  }
  if (isRecycleOrder(order)) {
    return ({ pending_contact: '待联系', booked: '已预约', on_site: '上门中', completed: '已完成', cancelled: '已取消' }[status] || '处理中');
  }
  return ({ pending_payment: '待支付', pending_service: '待上门', in_service: '服务中', waiting_review: '待评价', completed: '已完成', after_sale: '售后中', cancelled: '已取消' }[status] || '处理中');
}

function getProgressLabel(order = {}) {
  const status = getCanonicalStatus(order);
  if (isProductOrder(order)) {
    return ({ pending_delivery: '商家正在备货，待安排配送', delivering: '商品正在配送途中', delivered: '商品已送达，等待用户确认', completed: '商品订单已完成', after_sale: '商品售后处理中', cancelled: '商品订单已取消' }[status] || '订单处理中');
  }
  if (isRecycleOrder(order)) {
    return ({ pending_contact: '回收信息已提交，等待管理员联系', booked: '已预约回收时间，等待师傅上门', on_site: '回收师傅已上门评估', completed: '回收订单已完成', cancelled: '回收订单已取消' }[status] || '订单处理中');
  }
  return ({ pending_payment: '等待支付，支付后才会安排上门', pending_service: '师傅待接单，等待上门', in_service: '师傅正在服务中', waiting_review: '服务已完成，等待评价', completed: '订单已完成', after_sale: '售后处理中', cancelled: '订单已取消' }[status] || '订单处理中');
}

function getDispatchStatusLabel(order = {}) {
  if (isProductOrder(order)) {
    return '无需派单';
  }
  return order.dispatchMessage || ({ pending: '待派单', success: '已派单', duplicate: '已存在派单记录', failed: '派单失败', skipped: '派单已跳过' }[order.dispatchStatus] || '待派单');
}

function getDispatchStatusTone(order = {}) {
  if (isProductOrder(order)) {
    return 'neutral';
  }
  if (order.dispatchStatus === 'success' || order.dispatchStatus === 'duplicate') {
    return 'success';
  }
  if (order.dispatchStatus === 'failed') {
    return 'danger';
  }
  return 'neutral';
}

function getReviewStatusLabel(order = {}) {
  if (!isServiceOrder(order)) {
    return '不适用';
  }
  if (order.reviewStatus === 'completed') {
    return `${order.reviewRating || 5} 星评价`;
  }
  if (order.reviewStatus === 'pending') {
    return order.status === 'waiting_review' ? '待评价' : '未评价';
  }
  return '不适用';
}

function getAfterSaleStatusLabel(order = {}) {
  if (order.afterSaleStatus === 'none') {
    return '未申请';
  }
  return ({ applying: '售后申请中', processing: '售后处理中', resolved: '售后已完成' }[order.afterSaleStatus] || '处理中');
}

function getTypeLabel(order = {}) {
  return isProductOrder(order) ? '商品订单' : (isRecycleOrder(order) ? '回收订单' : '服务订单');
}

function getAdminStatusOptions(order = {}) {
  if (isProductOrder(order)) {
    return [{ id: 'pending_delivery', label: '改为待发货' }, { id: 'delivering', label: '改为配送中' }, { id: 'delivered', label: '改为待确认' }, { id: 'completed', label: '改为已完成' }];
  }
  if (isRecycleOrder(order)) {
    return [{ id: 'pending_contact', label: '改为待联系' }, { id: 'booked', label: '改为已预约' }, { id: 'on_site', label: '改为上门中' }, { id: 'completed', label: '改为已完成' }];
  }
  return [{ id: 'pending_service', label: '改为待上门' }, { id: 'in_service', label: '改为服务中' }, { id: 'waiting_review', label: '改为待评价' }, { id: 'completed', label: '改为已完成' }];
}

function getOrderSummary(orders = []) {
  return {
    pendingService: orders.filter((item) => ['pending_service', 'pending_contact', 'pending_delivery'].includes(item.status)).length,
    inProgress: orders.filter((item) => ['in_service', 'delivering', 'booked', 'on_site', 'delivered'].includes(item.status)).length,
    waitingReview: orders.filter((item) => item.status === 'waiting_review').length,
    afterSale: orders.filter((item) => item.status === 'after_sale').length
  };
}

function getProgressSteps(order = {}) {
  const status = getCanonicalStatus(order);
  if (isProductOrder(order)) {
    return [
      { id: 'created', label: '已下单', state: 'done' },
      { id: 'pending_delivery', label: '待发货', state: status === 'pending_delivery' ? 'current' : (['delivering', 'delivered', 'completed', 'after_sale'].includes(status) ? 'done' : '') },
      { id: 'delivering', label: '配送中', state: status === 'delivering' ? 'current' : (['delivered', 'completed', 'after_sale'].includes(status) ? 'done' : '') },
      { id: 'delivered', label: '待确认', state: status === 'delivered' ? 'current' : (['completed', 'after_sale'].includes(status) ? 'done' : '') },
      { id: 'completed', label: '已完成', state: status === 'completed' ? 'current' : '' }
    ];
  }
  if (isRecycleOrder(order)) {
    return [
      { id: 'created', label: '已提交', state: 'done' },
      { id: 'pending_contact', label: '待联系', state: status === 'pending_contact' ? 'current' : (['booked', 'on_site', 'completed'].includes(status) ? 'done' : '') },
      { id: 'booked', label: '已预约', state: status === 'booked' ? 'current' : (['on_site', 'completed'].includes(status) ? 'done' : '') },
      { id: 'on_site', label: '上门中', state: status === 'on_site' ? 'current' : (status === 'completed' ? 'done' : '') },
      { id: 'completed', label: '已完成', state: status === 'completed' ? 'current' : '' }
    ];
  }
  return [
    { id: 'created', label: '已下单', state: 'done' },
    { id: 'pending_payment', label: '待支付', state: status === 'pending_payment' ? 'current' : (['pending_service', 'in_service', 'waiting_review', 'completed', 'after_sale'].includes(status) ? 'done' : '') },
    { id: 'pending_service', label: '待上门', state: status === 'pending_service' ? 'current' : (['in_service', 'waiting_review', 'completed', 'after_sale'].includes(status) ? 'done' : '') },
    { id: 'in_service', label: '服务中', state: status === 'in_service' ? 'current' : (['waiting_review', 'completed', 'after_sale'].includes(status) ? 'done' : '') },
    { id: 'completed', label: '已完成', state: status === 'completed' ? 'current' : '' }
  ];
}

module.exports = {
  getOrders,
  saveOrders,
  getOrderById,
  getLatestOrderByType,
  createOrder,
  createRecycleOrder,
  updateOrder,
  updateOrderStatus,
  markOrderPaid,
  markOrderDispatchResult,
  markOrderCompleted,
  submitOrderReview,
  submitAfterSale,
  canReviewOrder,
  canApplyAfterSale,
  canCancelOrder,
  cancelOrder,
  isRecycleOrder,
  isProductOrder,
  isServiceOrder,
  getStatusLabel,
  getProgressLabel,
  getDispatchStatusLabel,
  getDispatchStatusTone,
  getReviewStatusLabel,
  getAfterSaleStatusLabel,
  getTypeLabel,
  getAdminStatusOptions,
  getOrderSummary,
  getProgressSteps
};
