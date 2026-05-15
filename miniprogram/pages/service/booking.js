const paymentService = require('../../payment-service');
const dispatchService = require('../../dispatch-service');

function buildDateOptions() {
  const labels = ['今天', '明天'];
  return Array.from({ length: 7 }).map((_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index);
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    const text = `${year}-${month}-${day}`;
    return index < 2 ? `${labels[index]} (${text})` : text;
  });
}

Page({
  data: {
    service: null,
    specOptions: [],
    addonOptions: [],
    dateOptions: [],
    timeOptions: ['09:00 - 12:00', '14:00 - 17:00', '18:00 - 21:00'],
    selectedDateIndex: -1,
    selectedSpecId: '',
    selectedAddonIds: [],
    selectedDate: '',
    selectedTime: '',
    address: null,
    remark: '',
    totalAmount: 0,
    specPrice: 0,
    selectedSpecLabel: '未选择',
    addonSummary: '无',
    paying: false,
  },

  onLoad(options) {
    this.setData({ dateOptions: buildDateOptions() });
    this.loadPageData(options.id);
  },

  onShow() {
    if (this.data.service) {
      this.loadAddress();
      this.updateAmount();
    }
  },

  async loadPageData(serviceId) {
    const configService = require('../../config-service');
    try {
      let targetId = String(serviceId || (this.data.service && this.data.service.id) || '').trim();
      let service = null;

      if (targetId) {
        service = await configService.getServiceDetail(targetId);
      }

      if (!service) {
        const services = await configService.listServices();
        service = (services || []).find((item) => item.status !== 'inactive') || (services || [])[0] || null;
      }

      if (!service) {
        wx.showToast({ title: '服务不存在', icon: 'none' });
        return;
      }

      const specOptions = (service.specOptions || []).length
        ? service.specOptions.map((item) => ({ id: item.id, label: item.label, price: Number(item.price || 0) || 0 }))
        : [];
      const addonOptions = (service.addonOptions || []).length
        ? service.addonOptions.map((item) => ({ id: item.id, label: item.label, price: Number(item.price || 0) || 0, selected: false }))
        : [];
      this.setData({
        service,
        specOptions,
        selectedSpecId: specOptions[0] ? specOptions[0].id : '',
        addonOptions,
        selectedAddonIds: []
      }, () => {
        this.loadAddress();
        this.updateAmount();
      });
    } catch (error) {
      wx.showToast({ title: error.message || '服务加载失败', icon: 'none' });
    }
  },

  loadAddress() {
    const addressStore = require('../../address-store');
    this.setData({
      address: addressStore.getDefaultAddress()
    });
  },

  selectSpec(event) {
    this.setData({
      selectedSpecId: event.currentTarget.dataset.id
    }, () => this.updateAmount());
  },

  toggleAddon(event) {
    const { id } = event.currentTarget.dataset;
    if (!id) {
      return;
    }
    const addonOptions = (this.data.addonOptions || []).map((item) => (
      item.id === id ? { ...item, selected: !item.selected } : item
    ));
    const selectedAddonIds = addonOptions.filter((item) => item.selected).map((item) => item.id);

    this.setData({
      addonOptions,
      selectedAddonIds
    }, () => {
      this.updateAmount();
    });
  },

  handleDateChange(event) {
    const selectedDateIndex = Number(event.detail.value);
    const selectedDate = this.data.dateOptions[selectedDateIndex] || '';
    this.setData({
      selectedDateIndex,
      selectedDate
    });
  },

  selectTime(event) {
    this.setData({
      selectedTime: event.currentTarget.dataset.value
    });
  },

  handleRemarkInput(event) {
    this.setData({
      remark: event.detail.value
    });
  },

  updateAmount() {
    const spec = this.data.specOptions.find((item) => item.id === this.data.selectedSpecId);
    const selectedAddons = this.data.addonOptions.filter((item) => this.data.selectedAddonIds.includes(item.id));
    const addonAmount = selectedAddons.reduce((sum, item) => sum + item.price, 0);
    const totalAmount = (spec ? spec.price : 0) + addonAmount;

    this.setData({
      totalAmount,
      specPrice: spec ? spec.price : 0,
      selectedSpecLabel: spec ? spec.label : '未选择',
      addonSummary: selectedAddons.length ? `${selectedAddons.length} 项` : '无',
    });
  },

  goToAddressEdit() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },

  async notifyDispatch(order) {
    const orderService = require('../../order-service');

    if (order.dispatchStatus === 'success' || order.dispatchStatus === 'duplicate') {
      return order;
    }

    try {
      const dispatchResult = await dispatchService.pushPaidOrderToWecom({ order });
      if (dispatchResult.skipped) {
        const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
          status: 'skipped',
          message: '自动派单未开启'
        });
        wx.showToast({ title: '支付成功，但自动派单未开启', icon: 'none' });
        return updatedOrder || order;
      }
      const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
        status: dispatchResult.duplicate ? 'duplicate' : 'success',
        message: dispatchResult.message || (dispatchResult.duplicate ? '该订单已派单，已跳过重复发送' : '已派单到师傅群'),
        dispatchedAt: dispatchResult.dispatchedAt,
        logId: dispatchResult.logId || ''
      });
      wx.showToast({ title: dispatchResult.duplicate ? '订单已派过单' : '支付成功，已派单到师傅群', icon: 'success' });
      return updatedOrder || order;
    } catch (error) {
      const updatedOrder = await orderService.updateMyDispatchResult(order.id, {
        status: 'failed',
        message: error.message || '派单失败'
      }).catch(() => null);
      console.error('企业微信群派单失败', error);
      wx.showToast({ title: `支付成功，但派单失败：${error.message || '未知错误'}`, icon: 'none', duration: 2500 });
      return updatedOrder || order;
    }
  },

  async submitOrder() {
    if (this.data.paying) {
      return;
    }

    const orderService = require('../../order-service');
    const profileStore = require('../../profile-store');
    const addressStore = require('../../address-store');
    const { service, address, selectedDate, selectedTime, remark, totalAmount, selectedSpecId } = this.data;
    const spec = this.data.specOptions.find((item) => item.id === selectedSpecId);
    const selectedAddons = this.data.addonOptions.filter((item) => this.data.selectedAddonIds.includes(item.id));
    const profile = profileStore.getProfile();

    if (!service) {
      wx.showToast({ title: '服务信息异常', icon: 'none' });
      return;
    }
    if (!selectedSpecId || !spec) {
      wx.showToast({ title: '请选择服务规格', icon: 'none' });
      return;
    }
    if (!selectedDate) {
      wx.showToast({ title: '请选择预约日期', icon: 'none' });
      return;
    }
    if (!selectedTime) {
      wx.showToast({ title: '请选择预约时段', icon: 'none' });
      return;
    }
    if (!address) {
      wx.showToast({ title: '请先添加服务地址', icon: 'none' });
      return;
    }
    if (!addressStore.isAddressSupported(address, 'service')) {
      const communityStore = require('../../community-store');
      wx.showToast({ title: communityStore.getUnsupportedText('service'), icon: 'none' });
      return;
    }
    if (!address.contactName) {
      wx.showToast({ title: '请先补充联系人', icon: 'none' });
      return;
    }
    if (!address.phone && !profile.phone) {
      wx.showToast({ title: '请先补充联系电话', icon: 'none' });
      return;
    }

    const addressText = addressStore.buildAddressText(address);
    const contactText = addressStore.buildContactText({
      contactName: address.contactName,
      phone: address.phone || profile.phone || ''
    });

    this.setData({ paying: true });
    wx.showLoading({ title: '正在发起支付' });

    const order = await orderService.createOrder({
      type: 'service',
      targetId: service.id,
      status: 'pending_payment',
      amountText: `¥${totalAmount}`,
      scheduleText: `${selectedDate} ${selectedTime}`,
      addressText,
      contactText,
      remark,
      serviceTitle: service.title,
      serviceCategory: service.category,
      specText: spec.label,
      addonText: selectedAddons.length ? selectedAddons.map((item) => item.label).join('、') : '无附加服务',
      addressId: address.id,
      communityId: address.communityId,
      locationName: address.locationName || '',
      locationAddress: address.locationAddress || '',
      latitude: address.latitude,
      longitude: address.longitude
    });

    try {
      const paymentResult = await paymentService.payOrder(order);
      const paidOrder = await orderService.payMyOrder(order.id, paymentResult);
      wx.hideLoading();
      const dispatchedOrder = await this.notifyDispatch(paidOrder || order);
      setTimeout(() => {
        wx.navigateTo({
          url: `/pages/order/service-detail?orderId=${(dispatchedOrder || paidOrder || order).id}`
        });
      }, 400);
    } catch (error) {
      wx.hideLoading();
      console.error('支付失败或取消', error);
      wx.showToast({ title: '支付未完成，可在订单详情继续支付', icon: 'none' });
      setTimeout(() => {
        wx.navigateTo({
          url: `/pages/order/service-detail?orderId=${order.id}`
        });
      }, 400);
    } finally {
      this.setData({ paying: false });
    }
  },

  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
