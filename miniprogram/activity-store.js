const STORAGE_KEY = 'cdjz_activities';

const DEFAULT_ACTIVITIES = [
  {
    id: 'activity-1',
    title: '五一家政狂欢节',
    status: 'active',
    periodText: '04.29 - 05.05',
    typeText: '限时促销',
    tagText: '五一特惠 / 限时折扣',
    bannerTitle: '家庭保洁特惠专场',
    bannerDesc: '点击进入分类页，快速查看当前需要的保洁和清洗服务。',
    bannerLabel: '热门推荐',
    bannerButtonText: '查看服务',
    bannerTheme: 'warm',
    bannerTargetType: 'service_category',
    bannerTargetValue: '家政保洁',
    targetIds: ['service-1', 'service-2', 'product-1', 'product-2']
  },
  {
    id: 'activity-2',
    title: '空调清洗季',
    status: 'active',
    periodText: '05.06 - 05.31',
    typeText: '季节活动',
    tagText: '空调清洗 / 夏季高频',
    bannerTitle: '空调深度清洗',
    bannerDesc: '进入分类页直接查看家电清洗服务，适合换季前集中预约。',
    bannerLabel: '当季常用',
    bannerButtonText: '查看清洗',
    bannerTheme: 'cool',
    bannerTargetType: 'service_category',
    bannerTargetValue: '家电清洗',
    targetIds: ['service-2']
  },
  {
    id: 'activity-3',
    title: '同城特价家电',
    status: 'active',
    periodText: '长期有效',
    typeText: '商城活动',
    tagText: '样机 / 特价机 / 库存机',
    bannerTitle: '同城特价商城',
    bannerDesc: '点击进入商城分组，可按分类和标签筛选当前在售特价家电。',
    bannerLabel: '限时特价',
    bannerButtonText: '进入商城',
    bannerTheme: 'accent',
    bannerTargetType: 'mall',
    bannerTargetValue: '',
    targetIds: ['product-1', 'product-2']
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeActivity(activity) {
  return {
    ...activity,
    title: activity.title || activity.bannerTitle || '新 Banner',
    periodText: activity.periodText || '长期有效',
    typeText: activity.typeText || '首页运营',
    tagText: activity.tagText || 'Banner 推荐',
    bannerTitle: activity.bannerTitle || activity.title || '首页活动',
    bannerDesc: activity.bannerDesc || '点击查看当前推荐内容。',
    bannerLabel: activity.bannerLabel || activity.typeText || '推荐',
    bannerTheme: activity.bannerTheme || 'warm',
    bannerTargetType: activity.bannerTargetType || 'service_category',
    bannerTargetValue: activity.bannerTargetValue || '',
    targetIds: Array.isArray(activity.targetIds) ? activity.targetIds : []
  };
}

function getActivities() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached.map(normalizeActivity));
  }
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_ACTIVITIES));
  return clone(DEFAULT_ACTIVITIES.map(normalizeActivity));
}

function saveActivities(activities) {
  wx.setStorageSync(STORAGE_KEY, clone(activities.map(normalizeActivity)));
}

function createActivity(patch = {}) {
  const activities = getActivities();
  const nextActivity = normalizeActivity({
    id: `activity-${Date.now()}`,
    title: '新首页 Banner',
    status: 'pending',
    periodText: '长期有效',
    typeText: '首页运营',
    tagText: 'Banner 推荐',
    bannerTitle: '请填写 Banner 标题',
    bannerDesc: '请填写 Banner 描述',
    bannerLabel: '新品推荐',
    bannerTheme: 'warm',
    bannerTargetType: 'service_category',
    bannerTargetValue: '家政保洁',
    targetIds: [],
    ...patch,
    updatedAt: Date.now()
  });
  activities.unshift(nextActivity);
  saveActivities(activities);
  return nextActivity;
}

function toggleActivityStatus(id) {
  const activities = getActivities();
  let updated = null;
  const nextActivities = activities.map((item) => {
    if (item.id !== id) {
      return item;
    }
    const nextStatus = item.status === 'active' ? 'ended' : 'active';
    updated = {
      ...item,
      status: nextStatus
    };
    return updated;
  });
  saveActivities(nextActivities);
  return updated;
}

function updateActivity(id, patch) {
  const activities = getActivities();
  let updated = null;
  const nextActivities = activities.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updated = normalizeActivity({
      ...item,
      ...patch,
      updatedAt: Date.now()
    });
    return updated;
  });
  saveActivities(nextActivities);
  return updated;
}

function getHomeBanners(limit = 3) {
  return getActivities()
    .filter((item) => item.status === 'active')
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      title: item.bannerTitle,
      desc: item.bannerDesc,
      label: item.bannerLabel,
      theme: item.bannerTheme,
      targetType: item.bannerTargetType,
      targetValue: item.bannerTargetValue
    }));
}

module.exports = {
  getActivities,
  saveActivities,
  createActivity,
  toggleActivityStatus,
  updateActivity,
  getHomeBanners
};
