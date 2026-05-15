const FUNCTION_NAME = 'cdjz';

function callDispatchAction(action, data = {}) {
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
          reject(new Error(result.errMsg || '派单失败'));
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

function pushPaidOrderToWecom(payload) {
  return callDispatchAction('dispatchPaidOrderToWecom', payload);
}

function pushManualOrderToWecom(payload) {
  return callDispatchAction('dispatchManualOrderToWecom', payload);
}

function sendWecomTestMessage(payload = {}) {
  return callDispatchAction('dispatchWecomTestMessage', payload);
}

module.exports = {
  pushPaidOrderToWecom,
  pushManualOrderToWecom,
  sendWecomTestMessage,
};
