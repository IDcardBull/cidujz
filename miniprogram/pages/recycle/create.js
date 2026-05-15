Page({
  data: {
    categoryOptions: ['空调', '冰箱', '洗衣机', '电视', '热水器', '油烟机', '电脑', '其他'],
    conditionOptions: ['可正常使用', '功能部分异常', '无法开机', '机身老旧'],
    selectedCategory: '',
    selectedCondition: '',
    brand: '',
    years: '',
    contactName: '',
    contactPhone: '',
    addressText: '',
    expectTime: '',
    desc: '',
    address: null
  },
  onShow() {
    this.loadAddress();
  },
  loadAddress() {
    const addressStore = require('../../address-store');
    const address = addressStore.getDefaultAddress();
    this.setData({
      address,
      contactName: address ? address.contactName : this.data.contactName,
      contactPhone: address ? address.phone : this.data.contactPhone,
      addressText: address ? addressStore.buildAddressText(address) : this.data.addressText
    });
  },
  selectCategory(event) {
    this.setData({
      selectedCategory: event.currentTarget.dataset.value
    });
  },
  selectCondition(event) {
    this.setData({
      selectedCondition: event.currentTarget.dataset.value
    });
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [field]: event.detail.value
    });
  },
  goToAddressEdit() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },
  chooseTime() {
    wx.showToast({ title: '时间选择功能待接入', icon: 'none' });
  },
  chooseImages() {
    wx.showToast({ title: '图片上传功能待接入', icon: 'none' });
  },
  async submitPreview() {
    const orderService = require('../../order-service');
    const addressStore = require('../../address-store');
    const {
      selectedCategory,
      selectedCondition,
      brand,
      years,
      contactName,
      contactPhone,
      addressText,
      expectTime,
      desc,
      address
    } = this.data;

    if (!selectedCategory) {
      wx.showToast({ title: '请选择回收品类', icon: 'none' });
      return;
    }
    if (!address) {
      wx.showToast({ title: '请先完善上门地址', icon: 'none' });
      return;
    }
    if (!addressStore.isAddressSupported(address, 'recycle')) {
      const communityStore = require('../../community-store');
      wx.showToast({ title: communityStore.getUnsupportedText('recycle'), icon: 'none' });
      return;
    }
    if (!contactName) {
      wx.showToast({ title: '请填写联系人', icon: 'none' });
      return;
    }
    if (!contactPhone) {
      wx.showToast({ title: '请填写联系电话', icon: 'none' });
      return;
    }
    if (!addressText) {
      wx.showToast({ title: '请填写上门地址', icon: 'none' });
      return;
    }

    const recycleOrder = await orderService.createOrder({
      type: 'recycle',
      targetId: 'recycle-default',
      status: 'pending_contact',
      recycleCategory: selectedCategory,
      recycleBrand: brand,
      recycleYears: years,
      recycleCondition: selectedCondition,
      recycleDesc: desc,
      scheduleText: expectTime || '待安排上门时间',
      addressText,
      contactText: addressStore.buildContactText({
        contactName,
        phone: contactPhone
      }),
      remark: desc,
      amountText: '待上门估价',
      addressId: address.id,
      communityId: address.communityId,
      locationName: address.locationName || '',
      locationAddress: address.locationAddress || '',
      latitude: address.latitude,
      longitude: address.longitude
    });

    wx.showToast({ title: '回收信息已提交', icon: 'success' });
    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/order/recycle-detail?orderId=${recycleOrder.id}`
      });
    }, 500);
  }
});
