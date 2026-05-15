// app.js
App({
  globalData: {
    env: 'cloud1-d9gkx60br956b6908',
    userProfile: null,
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
      wx.showModal({
        title: '提示',
        content: '当前微信版本过低，无法使用云能力，请升级到最新微信版本。',
        showCancel: false,
      });
      return;
    }

    wx.cloud.init({
      env: this.globalData.env || undefined,
      traceUser: true,
    });

    const settingsStore = require('./settings-store');
    settingsStore.getSettings().catch((error) => {
      console.warn('初始化系统设置缓存失败', error);
    });

    const configCache = require('./config-cache');
    configCache.refreshConfigCaches().catch((error) => {
      console.warn('初始化配置缓存失败', error);
    });
  },

  updateUserProfile(profile) {
    this.globalData.userProfile = profile;
  },
});
