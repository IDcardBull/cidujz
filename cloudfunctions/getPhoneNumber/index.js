const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

/**
 * 获取用户手机号云函数
 * 
 * 使用方式：
 * 1. 小程序端通过 <button open-type="getPhoneNumber" bindgetphonenumber="onGetPhoneNumber">
 * 2. 在回调中获取 res.detail.code
 * 3. 调用本云函数，传入 code
 * 4. 云函数通过 wx-server-sdk 的 phonenumber.getPhoneNumber 接口获取手机号
 */
exports.main = async (event, context) => {
  const { code } = event;

  if (!code) {
    return {
      success: false,
      errMsg: '缺少 code 参数',
    };
  }

  try {
    // 通过 code 获取手机号信息
    const phoneNumberInfo = await cloud.openapi.phonenumber.getPhoneNumber({
      code,
    });

    console.log('手机号信息:', phoneNumberInfo);

    return {
      success: true,
      phoneInfo: {
        countryCode: phoneNumberInfo.countryCode || '86',
        phoneNumber: phoneNumberInfo.phoneNumber || '',
        purePhoneNumber: phoneNumberInfo.purePhoneNumber || '',
        watermark: phoneNumberInfo.watermark || {},
      },
    };
  } catch (err) {
    console.error('获取手机号失败', err);
    return {
      success: false,
      errMsg: err.errMsg || '获取手机号失败',
    };
  }
};
