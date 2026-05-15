const STORAGE_KEY = 'cdjz_cards';

const DEFAULT_CARDS = [
  {
    id: 'card-1',
    title: '家庭保洁月卡',
    statusText: '生效中',
    desc: '每月可用 4 次日常保洁，每次 2 小时',
    remainText: '剩余 2 次',
    expireText: '到期：2026-06-18',
    accent: true,
    actionText: '查看说明'
  },
  {
    id: 'card-2',
    title: '家电清洗次卡',
    statusText: '未使用',
    desc: '空调 / 洗衣机 / 冰箱任选 3 次专项清洗',
    remainText: '3 次',
    expireText: '有效期：2026-12-31',
    accent: false,
    actionText: '立即使用'
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getCards() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached);
  }
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_CARDS));
  return clone(DEFAULT_CARDS);
}

module.exports = {
  getCards
};
