const FUNCTION_NAME = 'cdjz';

function callMapAction(action, data = {}) {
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
          reject(new Error(result.errMsg || '地图服务调用失败'));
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

function reverseGeocode(payload = {}) {
  return callMapAction('mapReverseGeocode', payload);
}

module.exports = {
  reverseGeocode,
};
