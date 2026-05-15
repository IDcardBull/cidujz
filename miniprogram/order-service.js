const FUNCTION_NAME = 'cdjz';

function callOrderAction(action, data = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: FUNCTION_NAME,
      data: {
        action,
        data,
      },
      success(res) {
        const result = res.result || {};
        if (result.success === false) {
          reject(new Error(result.errMsg || '云函数调用失败'));
          return;
        }
        resolve(result);
      },
      fail(error) {
        reject(error);
      },
    });
  });
}

function createOrder(order) {
  return callOrderAction('createOrder', { order }).then((result) => result.order);
}

function listMyOrders() {
  return callOrderAction('listMyOrders').then((result) => result.orders || []);
}

function getMyOrderDetail(orderId) {
  return callOrderAction('getMyOrderDetail', { orderId }).then((result) => result.order || null);
}

function payMyOrder(orderId, paymentResult = {}) {
  return callOrderAction('payMyOrder', { orderId, paymentResult }).then((result) => result.order || null);
}

function updateMyDispatchResult(orderId, result) {
  return callOrderAction('updateMyDispatchResult', { orderId, result }).then((res) => res.order || null);
}

function cancelMyOrder(orderId, reason, note = '') {
  return callOrderAction('cancelMyOrder', { orderId, reason, note }).then((result) => result.order || null);
}

function submitMyOrderReview(orderId, review) {
  return callOrderAction('submitMyOrderReview', { orderId, review }).then((result) => result.order || null);
}

function submitMyAfterSale(orderId, payload) {
  return callOrderAction('submitMyAfterSale', { orderId, payload }).then((result) => result.order || null);
}

function listAdminOrders(type = '') {
  return callOrderAction('listAdminOrders', { type }).then((result) => result.orders || []);
}

function getAdminOrderDetail(orderId) {
  return callOrderAction('getAdminOrderDetail', { orderId }).then((result) => result.order || null);
}

function updateAdminOrderStatus(orderId, status) {
  return callOrderAction('updateAdminOrderStatus', { orderId, status }).then((result) => result.order || null);
}

function updateAdminAfterSaleStatus(orderId, afterSaleStatus) {
  return callOrderAction('updateAdminAfterSaleStatus', { orderId, afterSaleStatus }).then((result) => result.order || null);
}

function updateAdminDispatchResult(orderId, result) {
  return callOrderAction('updateAdminDispatchResult', { orderId, result }).then((res) => res.order || null);
}

function preparePayment(order) {
  return callOrderAction('preparePayment', { order });
}

function listPublicReviews(type, targetId) {
  return callOrderAction('listPublicReviews', { type, targetId }).then((result) => ({
    reviews: result.reviews || [],
    summary: result.summary || { total: 0, averageText: '0.0', goodRateText: '0%' },
    debugInfo: result.debugInfo || null
  }));
}

module.exports = {
  createOrder,
  listMyOrders,
  getMyOrderDetail,
  payMyOrder,
  updateMyDispatchResult,
  cancelMyOrder,
  submitMyOrderReview,
  submitMyAfterSale,
  listAdminOrders,
  getAdminOrderDetail,
  updateAdminOrderStatus,
  updateAdminAfterSaleStatus,
  updateAdminDispatchResult,
  preparePayment,
  listPublicReviews,
};
