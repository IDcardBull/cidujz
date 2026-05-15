Page({
  data: {
    form: {
      name: '',
      phone: '',
      city: '',
      bio: '',
      avatar: '',
      locationText: '',
      latitude: null,
      longitude: null,
      role: 'user',
    },
    saving: false,
    locating: false,
    firstLogin: false,
  },
  onLoad(options) {
    this.setData({
      firstLogin: options && options.firstLogin === '1'
    });
  },
  onShow() {
    this.loadProfile();
  },
  async loadProfile() {
    const profileStore = require('../../profile-store');
    const userService = require('../../user-service');
    const localProfile = profileStore.getProfile();

    this.setData({
      form: localProfile,
    });

    try {
      const remoteProfile = await userService.getProfile();
      if (remoteProfile.isLoggedIn) {
        const savedProfile = profileStore.saveProfile(remoteProfile);
        getApp().globalData.userProfile = savedProfile;
        this.setData({ form: savedProfile });
      }
    } catch (error) {
      console.warn('读取远端资料失败', error);
    }
  },
  handleChooseAvatar(event) {
    const avatarUrl = event.detail && event.detail.avatarUrl;
    if (!avatarUrl) {
      return;
    }
    this.setData({
      'form.avatar': avatarUrl
    });
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  handleChooseLocation() {
    this.setData({ locating: true });
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        const city = this.data.form.city || '景德镇市';
        this.setData({
          'form.city': city,
          'form.latitude': res.latitude,
          'form.longitude': res.longitude,
          'form.locationText': `${city} · 已开启定位`
        });
      },
      fail: () => {
        wx.showToast({ title: '定位失败，请检查权限', icon: 'none' });
      },
      complete: () => {
        this.setData({ locating: false });
      }
    });
  },
  async saveProfile() {
    const profileStore = require('../../profile-store');
    const userService = require('../../user-service');
    this.setData({ saving: true });
    try {
      const remoteProfile = await userService.updateProfile(this.data.form);
      const savedProfile = profileStore.saveProfile(remoteProfile);
      getApp().globalData.userProfile = savedProfile;
      wx.showToast({ title: '资料已保存', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack({ delta: 1 });
      }, 400);
    } catch (error) {
      console.error('保存资料失败', error);
      wx.showToast({ title: '保存失败，请检查云环境', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
