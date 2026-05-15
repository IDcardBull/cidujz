const STORAGE_KEY = 'cdjz_communities';
const ALL_SERVICE_TYPES = ['service', 'product', 'recycle'];

const DEFAULT_COMMUNITIES = [
  { id: 'community-1', name: 'xx花园', area: '珠山区 · 御窑路 88 号', serviceable: true, serviceTypes: ALL_SERVICE_TYPES },
  { id: 'community-2', name: '御景名城', area: '昌江区 · 新厂西路 16 号', serviceable: true, serviceTypes: ALL_SERVICE_TYPES },
  { id: 'community-3', name: '陶阳新村', area: '珠山区 · 朝阳路 19 号', serviceable: false, serviceTypes: [] },
  { id: 'community-4', name: '景城名郡', area: '昌江区 · 瓷都大道 66 号', serviceable: true, serviceTypes: ['service', 'recycle'] },
  { id: 'community-5', name: '金域华庭', area: '珠山区 · 广场南路 28 号', serviceable: false, serviceTypes: [] }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeServiceTypes(serviceTypes, serviceable) {
  if (!serviceable) {
    return [];
  }
  if (!Array.isArray(serviceTypes) || !serviceTypes.length) {
    return clone(ALL_SERVICE_TYPES);
  }
  return ALL_SERVICE_TYPES.filter((type) => serviceTypes.includes(type));
}

function normalizeCommunity(item = {}, index = 0) {
  const serviceable = item.serviceable !== false;
  return {
    id: item.id || `community-${Date.now()}-${index}`,
    name: (item.name || '').trim(),
    area: (item.area || '').trim(),
    serviceable,
    serviceTypes: normalizeServiceTypes(item.serviceTypes, serviceable)
  };
}

function readLegacyCommunities() {
  try {
    const settingsStore = require('./settings-store');
    const settings = settingsStore.readLocalSettings();
    const communities = settings && settings.serviceRange && settings.serviceRange.communities;
    if (Array.isArray(communities) && communities.length) {
      return communities.map(normalizeCommunity).filter((item) => item.name && item.area);
    }
  } catch (error) {
    console.warn('读取旧版小区白名单失败，使用默认数据', error);
  }
  return [];
}

function getCommunities() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached) && cached.length) {
    return clone(cached.map(normalizeCommunity).filter((item) => item.name && item.area));
  }

  const legacyCommunities = readLegacyCommunities();
  const initialCommunities = (legacyCommunities.length ? legacyCommunities : DEFAULT_COMMUNITIES)
    .map(normalizeCommunity)
    .filter((item) => item.name && item.area);

  wx.setStorageSync(STORAGE_KEY, clone(initialCommunities));
  return clone(initialCommunities);
}

function saveCommunities(communities = []) {
  const normalized = communities
    .map(normalizeCommunity)
    .filter((item) => item.name && item.area);
  wx.setStorageSync(STORAGE_KEY, clone(normalized));
  return clone(normalized);
}

function getCommunityById(id) {
  return getCommunities().find((item) => item.id === id) || null;
}

function getCommunityByName(name) {
  return getCommunities().find((item) => item.name === name) || null;
}

function searchCommunities(keyword = '') {
  const text = (keyword || '').trim();
  const communities = getCommunities();
  if (!text) {
    return communities;
  }
  return communities.filter((item) => `${item.name}${item.area}`.includes(text));
}

function saveCommunity(payload = {}) {
  const communities = getCommunities();
  const normalized = normalizeCommunity(payload);
  const index = communities.findIndex((item) => item.id === normalized.id);
  if (index > -1) {
    communities.splice(index, 1, normalized);
  } else {
    communities.unshift(normalized);
  }
  saveCommunities(communities);
  return normalized;
}

function removeCommunity(id) {
  const communities = getCommunities().filter((item) => item.id !== id);
  return saveCommunities(communities);
}

function toggleCommunityServiceable(id) {
  const communities = getCommunities();
  const nextCommunities = communities.map((item) => {
    if (item.id !== id) {
      return item;
    }
    const serviceable = !item.serviceable;
    return {
      ...item,
      serviceable,
      serviceTypes: serviceable ? (item.serviceTypes && item.serviceTypes.length ? item.serviceTypes : clone(ALL_SERVICE_TYPES)) : []
    };
  });
  saveCommunities(nextCommunities);
  return nextCommunities.find((item) => item.id === id) || null;
}

function isCommunitySupported(community, serviceType) {
  if (!community || !community.serviceable) {
    return false;
  }
  if (!serviceType) {
    return true;
  }
  return Array.isArray(community.serviceTypes) && community.serviceTypes.includes(serviceType);
}

function getUnsupportedText(serviceType) {
  if (serviceType === 'product') {
    return '该小区暂未开通配送服务';
  }
  if (serviceType === 'recycle') {
    return '该小区暂未开通回收服务';
  }
  return '该小区暂未开通服务';
}

module.exports = {
  ALL_SERVICE_TYPES,
  DEFAULT_COMMUNITIES,
  getCommunities,
  saveCommunities,
  getCommunityById,
  getCommunityByName,
  searchCommunities,
  saveCommunity,
  removeCommunity,
  toggleCommunityServiceable,
  isCommunitySupported,
  getUnsupportedText
};
