const STORAGE_KEY = 'cdjz_reviews';

const DEFAULT_REVIEWS = [
  {
    id: 'review-1',
    serviceTitle: '日常保洁',
    dateText: '2026-04-12',
    staffText: '阿姨李姐',
    ratingText: '★★★★★',
    content: '阿姨很细心，厨房和卫生间都清理得很干净，下次还会继续预约。',
    tags: ['守时', '服务细致', '态度好']
  },
  {
    id: 'review-2',
    serviceTitle: '空调清洗',
    dateText: '2026-04-06',
    staffText: '师傅王师傅',
    ratingText: '★★★★☆',
    content: '清洗后异味明显减轻，整体满意，建议下次自带防尘垫会更好。',
    tags: []
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getReviews() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached);
  }
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_REVIEWS));
  return clone(DEFAULT_REVIEWS);
}

module.exports = {
  getReviews
};
