function requestPaymentWithMock(order) {
  return new Promise((resolve, reject) => {
    const amountText = order && order.amountText ? order.amountText : '¥0';
    wx.showModal({
      title: '确认支付',
      content: `需支付 ${amountText}，当前为开发调试版支付流程。确认后将模拟支付成功。`,
      confirmText: '确认支付',
      success: (res) => {
        if (res.confirm) {
          resolve({ success: true, tradeNo: `mock-${Date.now()}` });
          return;
        }
        reject(new Error('PAY_CANCELLED'));
      },
      fail: reject,
    });
  });
}

function requestWechatPayment(paymentParams) {
  return new Promise((resolve, reject) => {
    wx.requestPayment({
      ...paymentParams,
      success: resolve,
      fail: reject,
    });
  });
}

async function payOrder(order) {
  const orderService = require('./order-service');
  const prepareResult = await orderService.preparePayment(order).catch(() => null);
  const paymentParams = prepareResult && prepareResult.paymentParams;
  if (paymentParams && paymentParams.timeStamp) {
    await requestWechatPayment(paymentParams);
    return {
      success: true,
      tradeNo: paymentParams.package || `wxpay-${Date.now()}`,
      paymentMode: 'wechat-pay'
    };
  }

  const mockResult = await requestPaymentWithMock(order);
  return {
    ...mockResult,
    paymentMode: 'mock-pay'
  };
}

module.exports = {
  payOrder,
};
