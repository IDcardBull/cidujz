const DEFAULT_SERVICE_TYPES = ['service', 'product', 'recycle'];

function normalizeServiceTypes(serviceTypes = [], serviceable = true) {
  if (!serviceable) {
    return [];
  }
  if (!Array.isArray(serviceTypes) || !serviceTypes.length) {
    return [...DEFAULT_SERVICE_TYPES];
  }
  return DEFAULT_SERVICE_TYPES.filter((item) => serviceTypes.includes(item));
}

function buildCheckedMap(serviceTypes = []) {
  return {
    service: serviceTypes.includes('service'),
    product: serviceTypes.includes('product'),
    recycle: serviceTypes.includes('recycle')
  };
}

function buildForm(data = {}) {
  const serviceable = data.serviceable !== false;
  const serviceTypes = normalizeServiceTypes(data.serviceTypes, serviceable);
  return {
    id: data.id || `community-${Date.now()}`,
    name: data.name || '',
    area: data.area || '',
    serviceable,
    serviceTypes,
    serviceTypeChecked: buildCheckedMap(serviceTypes)
  };
}

Page({
  data: {
    communityId: '',
    form: buildForm(),
    saving: false,
    deleting: false
  },
  onLoad(options) {
    this.setData({
      communityId: options.id || ''
    });
  },
  onShow() {
    this.loadCommunity();
  },
  async loadCommunity() {
    const configService = require('../../config-service');
    try {
      const current = this.data.communityId ? await configService.getCommunityDetail(this.data.communityId) : null;
      this.setData({
        form: current ? buildForm(current) : buildForm()
      });
    } catch (error) {
      wx.showToast({ title: error.message || '小区加载失败', icon: 'none' });
    }
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  handleSwitch(event) {
    const serviceable = event.detail.value;
    const serviceTypes = normalizeServiceTypes(this.data.form.serviceTypes, serviceable);
    this.setData({
      'form.serviceable': serviceable,
      'form.serviceTypes': serviceTypes,
      'form.serviceTypeChecked': buildCheckedMap(serviceTypes)
    });
  },
  handleServiceTypeChange(event) {
    const serviceTypes = normalizeServiceTypes(event.detail.value, this.data.form.serviceable);
    this.setData({
      'form.serviceTypes': serviceTypes,
      'form.serviceTypeChecked': buildCheckedMap(serviceTypes)
    });
  },
  async saveCommunity() {
    const configService = require('../../config-service');
    const configCache = require('../../config-cache');
    const addressStore = require('../../address-store');
    const { form, communityId } = this.data;

    if (!form.name.trim()) {
      wx.showToast({ title: '请填写小区名称', icon: 'none' });
      return;
    }
    if (!form.area.trim()) {
      wx.showToast({ title: '请填写小区地址', icon: 'none' });
      return;
    }
    if (form.serviceable && (!Array.isArray(form.serviceTypes) || !form.serviceTypes.length)) {
      wx.showToast({ title: '请至少勾选一种支持业务', icon: 'none' });
      return;
    }

    this.setData({ saving: true });
    try {
      await configService.saveCommunityItem({
        id: form.id || communityId || `community-${Date.now()}`,
        name: form.name.trim(),
        area: form.area.trim(),
        serviceable: form.serviceable !== false,
        serviceTypes: form.serviceable ? form.serviceTypes : []
      });
      await configCache.refreshConfigCaches();
      addressStore.refreshAddressServiceable();
      wx.showToast({ title: '小区已保存', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack({ delta: 1 });
      }, 300);
    } catch (error) {
      console.error('保存小区失败', error);
      wx.showToast({ title: '保存失败', icon: 'none' });
    } finally {
      this.setData({ saving: false });
    }
  },
  deleteCommunity() {
    if (!this.data.communityId) {
      wx.navigateBack({ delta: 1 });
      return;
    }

    wx.showModal({
      title: '确认删除',
      content: '删除后该小区将不能再被用户选择，是否继续？',
      success: ({ confirm }) => {
        if (!confirm) {
          return;
        }
        const configService = require('../../config-service');
        const configCache = require('../../config-cache');
        const addressStore = require('../../address-store');

        this.setData({ deleting: true });
        configService.removeCommunityItem(this.data.communityId)
          .then(() => configCache.refreshConfigCaches())
          .then(() => {
            addressStore.refreshAddressServiceable();
            wx.showToast({ title: '小区已删除', icon: 'success' });
            setTimeout(() => {
              wx.navigateBack({ delta: 1 });
            }, 300);
          })
          .catch((error) => {
            console.error('删除小区失败', error);
            wx.showToast({ title: '删除失败', icon: 'none' });
          })
          .finally(() => {
            this.setData({ deleting: false });
          });
      }
    });
  }
});
