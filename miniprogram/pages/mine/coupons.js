Page({
  data: {
    coupons: []
  },
  onShow() {
    this.loadCoupons();
  },
  loadCoupons() {
    const couponStore = require('../../coupon-store');
    this.setData({
      coupons: couponStore.getCoupons()
    });
  }
});
