Page({
  data: {
    addressId: '',
    form: null,
    loadingLocation: false
  },
  onLoad(options) {
    this.setData({
      addressId: options.id || ''
    });
  },
  onShow() {
    this.loadAddress();
  },
  loadAddress() {
    const addressStore = require('../../address-store');
    const draft = addressStore.getDraftAddress();
    const current = this.data.addressId
      ? addressStore.getAddressById(this.data.addressId)
      : null;
    const form = draft || current || addressStore.getDefaultAddress() || addressStore.buildBlankAddress();

    this.setData({
      addressId: form.id,
      form
    });
  },
  syncDraft(nextForm) {
    const addressStore = require('../../address-store');
    addressStore.saveDraftAddress(nextForm);
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    const nextForm = {
      ...this.data.form,
      [field]: event.detail.value
    };
    this.setData({ form: nextForm });
    this.syncDraft(nextForm);
  },
  handleDefaultChange(event) {
    const nextForm = {
      ...this.data.form,
      isDefault: Boolean(event.detail.value.length)
    };
    this.setData({ form: nextForm });
    this.syncDraft(nextForm);
  },
  goToCommunity() {
    if (this.data.form) {
      const addressStore = require('../../address-store');
      addressStore.saveDraftAddress(this.data.form);
    }
    wx.navigateTo({ url: '/pages/address/community' });
  },
  async fillAddressByLocation(latitude, longitude, fallbackName = '', fallbackAddress = '') {
    const mapService = require('../../map-service');
    try {
      const result = await mapService.reverseGeocode({ latitude, longitude });
      const location = result.location || {};
      const nextForm = {
        ...this.data.form,
        city: location.city || this.data.form.city,
        locationName: location.poiTitle || fallbackName || this.data.form.locationName,
        locationAddress: location.address || location.recommend || fallbackAddress || this.data.form.locationAddress,
        latitude,
        longitude
      };
      this.setData({ form: nextForm });
      this.syncDraft(nextForm);
    } catch (error) {
      const nextForm = {
        ...this.data.form,
        locationName: fallbackName || this.data.form.locationName,
        locationAddress: fallbackAddress || this.data.form.locationAddress,
        latitude,
        longitude
      };
      this.setData({ form: nextForm });
      this.syncDraft(nextForm);
      wx.showToast({ title: error.message || '逆地理解析失败', icon: 'none', duration: 2500 });
    }
  },
  chooseMapLocation() {
    if (this.data.loadingLocation) {
      return;
    }
    this.setData({ loadingLocation: true });
    wx.chooseLocation({
      success: async (res) => {
        await this.fillAddressByLocation(
          typeof res.latitude === 'number' ? res.latitude : null,
          typeof res.longitude === 'number' ? res.longitude : null,
          res.name || '',
          res.address || ''
        );
      },
      fail: () => {
        wx.showToast({ title: '地图选点未完成', icon: 'none' });
      },
      complete: () => {
        this.setData({ loadingLocation: false });
      }
    });
  },
  getCurrentLocation() {
    if (this.data.loadingLocation) {
      return;
    }
    this.setData({ loadingLocation: true });
    wx.getLocation({
      type: 'gcj02',
      success: async (res) => {
        await this.fillAddressByLocation(res.latitude, res.longitude, '当前定位点', '');
        wx.showToast({ title: '已获取当前位置', icon: 'success' });
      },
      fail: () => {
        wx.showToast({ title: '定位获取失败', icon: 'none' });
      },
      complete: () => {
        this.setData({ loadingLocation: false });
      }
    });
  },
  saveAddress() {
    const addressStore = require('../../address-store');
    const { form } = this.data;

    if (!form.contactName) {
      wx.showToast({ title: '请填写联系人', icon: 'none' });
      return;
    }
    if (!form.phone) {
      wx.showToast({ title: '请填写手机号', icon: 'none' });
      return;
    }
    if (!/^1\d{10}$/.test(form.phone)) {
      wx.showToast({ title: '手机号格式不正确', icon: 'none' });
      return;
    }
    if (!form.communityId) {
      wx.showToast({ title: '请先选择小区', icon: 'none' });
      return;
    }
    if (!form.building) {
      wx.showToast({ title: '请填写楼栋 / 单元 / 门牌号', icon: 'none' });
      return;
    }

    const savedAddress = addressStore.saveAddress({
      ...form,
      id: this.data.addressId || form.id
    });
    addressStore.clearDraftAddress();

    this.setData({
      addressId: savedAddress.id,
      form: savedAddress
    });

    wx.showToast({
      title: savedAddress.serviceable ? '地址已保存' : '地址已保存，但当前小区未开通服务',
      icon: 'none'
    });

    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 400);
  },
  goBack() {
    const addressStore = require('../../address-store');
    addressStore.clearDraftAddress();
    wx.navigateBack({ delta: 1 });
  }
});
