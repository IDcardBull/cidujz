Page({
  data: {
    profile: {
      name: '点击微信登录',
      phone: '',
      avatar: '/images/avatar.png',
      isLoggedIn: false,
      role: 'user'
    },
    latestService: null,
    latestProduct: null,
    cartCount: 0,
    loadingProfile: false,
    showAuthSheet: false,
    authPhoneNumber: '',
    authLocationText: '',
    authCity: '',
    authLatitude: null,
    authLongitude: null,
    authLoading: false,
  },
  onShow() {
    this.loadDynamicData();
  },
  async loadDynamicData() {
    const profileStore = require('../../profile-store');
    const userService = require('../../user-service');
    const serviceStore = require('../../service-store');
    const productStore = require('../../product-store');
    const cartStore = require('../../cart-store');
    const latestService = serviceStore.getServices()[0] || null;
    const latestProduct = productStore.getProducts()[0] || null;
    const localProfile = profileStore.getProfile();

    this.setData({
      profile: localProfile,
      latestService,
      latestProduct,
      cartCount: cartStore.getCartCount(),
      loadingProfile: true
    });

    try {
      const remoteProfile = await userService.getProfile();
      if (remoteProfile.isLoggedIn) {
        const savedProfile = profileStore.saveProfile(remoteProfile);
        getApp().globalData.userProfile = savedProfile;
        this.setData({ profile: savedProfile });
      }
    } catch (error) {
      console.warn('获取用户资料失败', error);
    } finally {
      this.setData({ loadingProfile: false });
    }
  },

  buildDefaultNickname() {
    const now = Date.now().toString();
    return `微信用户${now.slice(-4)}`;
  },

  buildFriendlyLocation(city = '景德镇市') {
    return `${city} · 已开启定位`;
  },

  openAuthSheet() {
    this.setData({
      showAuthSheet: true,
      authPhoneNumber: '',
      authLocationText: '',
      authCity: '',
      authLatitude: null,
      authLongitude: null,
    });
    this.tryGetAuthLocation();
  },

  closeAuthSheet() {
    if (this.data.authLoading) {
      return;
    }
    this.setData({ showAuthSheet: false });
  },

  stopSheetTap() {},

  tryGetAuthLocation() {
    wx.getSetting({
      success: (settingRes) => {
        const hasLocationAuth = settingRes.authSetting['scope.userLocation'];
        if (hasLocationAuth === false) {
          wx.showToast({ title: '定位权限已拒绝，可稍后在资料页补充', icon: 'none' });
          return;
        }
        const doGetLocation = () => {
          wx.getLocation({
            type: 'gcj02',
            success: (res) => {
              const city = '景德镇市';
              this.setData({
                authCity: city,
                authLocationText: this.buildFriendlyLocation(city),
                authLatitude: res.latitude,
                authLongitude: res.longitude,
              });
            },
            fail: () => {
              wx.showToast({ title: '未获取定位，可稍后在资料页补充', icon: 'none' });
            },
          });
        };
        if (hasLocationAuth) {
          doGetLocation();
          return;
        }
        wx.authorize({
          scope: 'scope.userLocation',
          success: doGetLocation,
          fail: () => {
            wx.showToast({ title: '你已取消定位授权，可稍后补充', icon: 'none' });
          },
        });
      },
    });
  },

  async handleOneTapRegister(event) {
    const code = event.detail && event.detail.code;
    const errMsg = event.detail && event.detail.errMsg;
    if (!code) {
      if (errMsg && errMsg.includes('fail')) {
        wx.showToast({ title: '你已取消手机号授权', icon: 'none' });
      } else {
        wx.showToast({ title: '当前环境未返回授权码，请用真机最新版微信测试', icon: 'none', duration: 2500 });
      }
      return;
    }

    const userService = require('../../user-service');
    const profileStore = require('../../profile-store');
    this.setData({ authLoading: true });

    try {
      const phoneRes = await wx.cloud.callFunction({ name: 'getPhoneNumber', data: { code } });
      const phoneResult = phoneRes.result || {};
      if (!phoneResult.success || !phoneResult.phoneInfo || !phoneResult.phoneInfo.purePhoneNumber) {
        wx.showToast({ title: phoneResult.errMsg || '手机号获取失败', icon: 'none' });
        return;
      }
      const phoneNumber = phoneResult.phoneInfo.purePhoneNumber;
      this.setData({ authPhoneNumber: phoneNumber });
      const remoteProfile = await userService.login({
        name: this.buildDefaultNickname(),
        avatar: '/images/avatar.png',
        phone: phoneNumber,
        city: this.data.authCity,
        locationText: this.data.authLocationText,
        latitude: this.data.authLatitude,
        longitude: this.data.authLongitude,
      });
      const savedProfile = profileStore.saveProfile(remoteProfile);
      getApp().globalData.userProfile = savedProfile;
      this.setData({ profile: savedProfile, showAuthSheet: false });
      wx.showModal({
        title: '注册完成',
        content: '已帮你完成手机号注册，是否现在补全头像和昵称？',
        confirmText: '去完善',
        cancelText: '稍后再说',
        success: (modalRes) => {
          if (modalRes.confirm) {
            wx.navigateTo({ url: '/pages/mine/profile-edit?firstLogin=1' });
          }
        },
      });
    } catch (error) {
      console.error('一键注册失败', error);
      wx.showToast({ title: '注册失败，请重试', icon: 'none' });
    } finally {
      this.setData({ authLoading: false });
    }
  },

  handleLogout() {
    const profileStore = require('../../profile-store');
    const clearedProfile = profileStore.clearProfile();
    getApp().globalData.userProfile = clearedProfile;
    this.setData({ profile: clearedProfile });
    wx.showToast({ title: '已退出当前登录', icon: 'success' });
  },
  goToProfileEdit() {
    wx.navigateTo({ url: '/pages/mine/profile-edit' });
  },
  goToCoupons() {
    wx.showToast({ title: '优惠券功能暂未开放，后续上线', icon: 'none' });
  },
  goToCards() {
    wx.showToast({ title: '套餐卡功能暂未开放，后续上线', icon: 'none' });
  },
  goToCart() {
    wx.navigateTo({ url: '/pages/cart/index' });
  },
  goToAddressEdit() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },
  goToHelp() {
    wx.navigateTo({ url: '/pages/mine/help' });
  },
  goToAbout() {
    wx.navigateTo({ url: '/pages/mine/about' });
  },
  goToAgreement() {
    wx.navigateTo({ url: '/pages/mine/agreement' });
  },
  handleContactService() {
    wx.showToast({ title: '联系客服功能待接入', icon: 'none' });
  },
  goToAdmin() {
    wx.navigateTo({ url: '/pages/admin/index' });
  },
  goToOrderList() {
    wx.switchTab({ url: '/pages/order/list' });
  }
});
