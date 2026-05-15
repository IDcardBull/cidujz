Page({
  data: {
    settings: null,
    communityCount: 0,
    rangeForm: {
      areasText: '',
      limitText: '',
      enabled: true
    },
    contactForm: {
      phoneText: '',
      noticeText: ''
    },
    dispatchForm: {
      webhookUrl: '',
      secret: '',
      enabled: false
    },
    mapForm: {
      tencentKey: '',
      enabled: false
    },
    adminForm: {
      phone: ''
    },
    matchedUsers: [],
    savingRange: false,
    saving: false,
    savingDispatch: false,
    testingDispatch: false,
    savingMap: false,
    testingMap: false,
    searchingUsers: false,
    updatingRoleUserId: ''
  },
  onShow() {
    this.loadSettings();
  },
  async loadSettings() {
    const settingsStore = require('../../settings-store');
    const settings = await settingsStore.getSettings();
    this.setData({
      settings,
      communityCount: (settings.serviceRange.communities || []).length,
      rangeForm: {
        areasText: settings.serviceRange.areasText,
        limitText: settings.serviceRange.limitText,
        enabled: settings.serviceRange.enabled
      },
      contactForm: {
        phoneText: settings.contact.phoneText,
        noticeText: settings.contact.noticeText
      },
      dispatchForm: {
        webhookUrl: settings.dispatch.webhookUrl,
        secret: settings.dispatch.secret,
        enabled: settings.dispatch.enabled
      },
      mapForm: {
        tencentKey: (settings.map && settings.map.tencentKey) || '',
        enabled: Boolean(settings.map && settings.map.enabled)
      }
    });
  },
  handleRangeInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`rangeForm.${field}`]: event.detail.value
    });
  },
  handleRangeSwitch(event) {
    this.setData({
      'rangeForm.enabled': event.detail.value
    });
  },
  goToCommunityManage() {
    wx.navigateTo({ url: '/pages/admin/community-manage' });
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`contactForm.${field}`]: event.detail.value
    });
  },
  handleDispatchInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`dispatchForm.${field}`]: event.detail.value
    });
  },
  handleDispatchSwitch(event) {
    this.setData({
      'dispatchForm.enabled': event.detail.value
    });
  },
  handleMapInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`mapForm.${field}`]: event.detail.value
    });
  },
  handleMapSwitch(event) {
    this.setData({
      'mapForm.enabled': event.detail.value
    });
  },
  handleAdminPhoneInput(event) {
    this.setData({
      'adminForm.phone': event.detail.value
    });
  },
  async searchUsers() {
    const userService = require('../../user-service');
    const phone = (this.data.adminForm.phone || '').trim();
    if (!phone) {
      wx.showToast({ title: '请先输入手机号', icon: 'none' });
      return;
    }
    this.setData({ searchingUsers: true });
    try {
      const matchedUsers = await userService.searchUsersByPhone(phone);
      this.setData({ matchedUsers });
      if (!matchedUsers.length) {
        wx.showToast({ title: '未找到该手机号用户', icon: 'none' });
      }
    } catch (error) {
      console.error('查询用户失败', error);
      wx.showToast({ title: error.message || '查询失败', icon: 'none' });
    } finally {
      this.setData({ searchingUsers: false });
    }
  },
  async handleRoleChange(event) {
    const userService = require('../../user-service');
    const { userId, role } = event.currentTarget.dataset;
    if (!userId || !role) {
      return;
    }
    this.setData({ updatingRoleUserId: userId });
    try {
      const updatedUser = await userService.updateUserRole(userId, role);
      const matchedUsers = this.data.matchedUsers.map((item) => (item.id === userId ? updatedUser : item));
      this.setData({ matchedUsers });
      wx.showToast({ title: role === 'admin' ? '已设为管理员' : '已取消管理员', icon: 'success' });
    } catch (error) {
      console.error('更新角色失败', error);
      wx.showToast({ title: error.message || '更新失败', icon: 'none' });
    } finally {
      this.setData({ updatingRoleUserId: '' });
    }
  },
  async saveRangeSettings() {
    const settingsStore = require('../../settings-store');
    const { settings, rangeForm } = this.data;

    if (!rangeForm.areasText) {
      wx.showToast({ title: '请填写覆盖区域说明', icon: 'none' });
      return;
    }
    if (!rangeForm.limitText) {
      wx.showToast({ title: '请填写预约限制说明', icon: 'none' });
      return;
    }

    this.setData({ savingRange: true });
    try {
      const nextSettings = await settingsStore.saveSettings({
        ...settings,
        serviceRange: {
          ...settings.serviceRange,
          areasText: rangeForm.areasText,
          limitText: rangeForm.limitText,
          enabled: rangeForm.enabled
        }
      });
      this.setData({ settings: nextSettings, communityCount: (nextSettings.serviceRange.communities || []).length });
      wx.showToast({ title: '服务范围说明已保存', icon: 'success' });
    } catch (error) {
      console.error('服务范围保存失败', error);
      wx.showToast({ title: '服务范围保存失败', icon: 'none' });
    } finally {
      this.setData({ savingRange: false });
    }
  },
  async saveContactSettings() {
    const settingsStore = require('../../settings-store');
    const { phoneText, noticeText } = this.data.contactForm;

    if (!phoneText) {
      wx.showToast({ title: '请填写客服电话', icon: 'none' });
      return;
    }
    if (!noticeText) {
      wx.showToast({ title: '请填写公告内容', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    try {
      const settings = await settingsStore.updateContact({
        phoneText,
        noticeText,
        published: true
      });
      this.setData({ settings });
      wx.showToast({ title: '公告已发布', icon: 'success' });
    } catch (error) {
      console.error('公告保存失败', error);
      wx.showToast({ title: '云端保存失败，请重试', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
  async saveDispatchSettings() {
    const settingsStore = require('../../settings-store');
    const { webhookUrl, secret, enabled } = this.data.dispatchForm;

    if (enabled && !webhookUrl) {
      wx.showToast({ title: '请填写企业微信群 Webhook', icon: 'none' });
      return;
    }

    this.setData({ savingDispatch: true });
    try {
      const settings = await settingsStore.updateDispatch({
        webhookUrl,
        secret,
        enabled
      });
      this.setData({ settings });
      wx.showToast({ title: '派单设置已保存', icon: 'success' });
    } catch (error) {
      console.error('派单设置保存失败', error);
      wx.showToast({ title: '云端保存失败，请检查云函数', icon: 'none' });
    } finally {
      this.setData({ savingDispatch: false });
    }
  },
  async saveMapSettings() {
    const settingsStore = require('../../settings-store');
    const { tencentKey, enabled } = this.data.mapForm;

    if (enabled && !tencentKey) {
      wx.showToast({ title: '请填写腾讯地图 Key', icon: 'none' });
      return;
    }

    this.setData({ savingMap: true });
    try {
      const settings = await settingsStore.updateMap({
        tencentKey,
        enabled
      });
      this.setData({ settings });
      wx.showToast({ title: '地图设置已保存', icon: 'success' });
    } catch (error) {
      console.error('地图设置保存失败', error);
      wx.showToast({ title: '地图设置保存失败', icon: 'none' });
    } finally {
      this.setData({ savingMap: false });
    }
  },
  async testDispatch() {
    const dispatchService = require('../../dispatch-service');
    const { webhookUrl, secret } = this.data.dispatchForm;

    if (this.data.testingDispatch) {
      return;
    }
    if (!webhookUrl) {
      wx.showToast({ title: '请先填写 Webhook', icon: 'none' });
      return;
    }

    this.setData({ testingDispatch: true });
    wx.showLoading({ title: '测试发送中' });
    try {
      const result = await dispatchService.sendWecomTestMessage({
        source: 'admin-settings',
        webhookUrl,
        secret,
      });
      wx.hideLoading();
      if (result.skipped) {
        wx.showToast({ title: '测试被跳过', icon: 'none' });
        return;
      }
      wx.showToast({ title: '测试消息已发送', icon: 'success' });
    } catch (error) {
      wx.hideLoading();
      console.error('测试派单失败', error);
      wx.showToast({ title: `测试失败：${error.message || '未知错误'}`, icon: 'none', duration: 2600 });
    } finally {
      this.setData({ testingDispatch: false });
    }
  },
  async testMapAbility() {
    const mapService = require('../../map-service');
    if (this.data.testingMap) {
      return;
    }
    this.setData({ testingMap: true });
    wx.showLoading({ title: '地图测试中' });
    try {
      const location = await new Promise((resolve, reject) => {
        wx.getLocation({
          type: 'gcj02',
          success: resolve,
          fail: reject
        });
      });
      const result = await mapService.reverseGeocode({
        latitude: location.latitude,
        longitude: location.longitude
      });
      wx.hideLoading();
      wx.showModal({
        title: '地图测试成功',
        content: result.location.address || result.location.recommend || '逆地理解析成功',
        showCancel: false
      });
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: `地图测试失败：${error.message || '未知错误'}`, icon: 'none', duration: 2600 });
    } finally {
      this.setData({ testingMap: false });
    }
  }
});
