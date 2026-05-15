const STORAGE_KEY = 'cdjz_coupons';

const DEFAULT_COUPONS = [
  {
    id: 'coupon-1',
    title: '新人立减券',
    desc: '满 99 元可用 · 适用于保洁 / 清洗类服务',
    amountText: '¥30',
    expireText: '有效期至 2026-05-20',
    status: 'available',
    accent: true
  },
  {
    id: 'coupon-2',
    title: '深度保洁专享券',
    desc: '满 199 元可用 · 周末也能使用',
    amountText: '¥50',
    expireText: '有效期至 2026-05-28',
    status: 'available',
    accent: false
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getCoupons() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached);
  }
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_COUPONS));
  return clone(DEFAULT_COUPONS);
}

module.exports = {
  getCoupons
};
