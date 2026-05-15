const STORAGE_KEY = 'cdjz_addresses';
const DRAFT_KEY = 'cdjz_address_draft';

const DEFAULT_ADDRESSES = [
  {
    id: 'address-1',
    contactName: '张三',
    phone: '13800138000',
    city: '景德镇市',
    communityId: 'community-1',
    community: 'xx花园',
    area: '珠山区 · 御窑路 88 号',
    building: '5栋 / 2单元 / 1203',
    detail: '南门进，电梯右侧',
    locationName: 'xx花园南门',
    locationAddress: '景德镇市珠山区御窑路 88 号',
    latitude: null,
    longitude: null,
    isDefault: true,
    serviceable: true,
    serviceTypes: ['service', 'product', 'recycle'],
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getCommunityById(id) {
  const communityStore = require('./community-store');
  return communityStore.getCommunityById(id);
}

function getCommunityByName(name) {
  const communityStore = require('./community-store');
  return communityStore.getCommunityByName(name);
}

function normalizeAddress(address = {}) {
  const community = getCommunityById(address.communityId) || getCommunityByName(address.community);
  return {
    id: address.id || `address-${Date.now()}`,
    contactName: address.contactName || '',
    phone: address.phone || '',
    city: address.city || '景德镇市',
    communityId: community ? community.id : (address.communityId || ''),
    community: community ? community.name : (address.community || ''),
    area: community ? community.area : (address.area || ''),
    building: address.building || '',
    detail: address.detail || '',
    locationName: address.locationName || '',
    locationAddress: address.locationAddress || '',
    latitude: typeof address.latitude === 'number' ? address.latitude : null,
    longitude: typeof address.longitude === 'number' ? address.longitude : null,
    isDefault: Boolean(address.isDefault),
    serviceable: community ? community.serviceable : address.serviceable !== false,
    serviceTypes: community ? community.serviceTypes || [] : (Array.isArray(address.serviceTypes) ? address.serviceTypes : []),
    createdAt: address.createdAt || Date.now(),
    updatedAt: Date.now()
  };
}

function getAddresses() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached) && cached.length) {
    return clone(cached.map(normalizeAddress));
  }
  const initialAddresses = DEFAULT_ADDRESSES.map(normalizeAddress);
  wx.setStorageSync(STORAGE_KEY, clone(initialAddresses));
  return clone(initialAddresses);
}

function saveAddresses(addresses) {
  const normalized = addresses.map(normalizeAddress);
  const hasDefault = normalized.some((item) => item.isDefault);
  const finalAddresses = normalized.map((item, index) => ({
    ...item,
    isDefault: hasDefault ? item.isDefault : index === 0
  }));
  wx.setStorageSync(STORAGE_KEY, clone(finalAddresses));
  return clone(finalAddresses);
}

function refreshAddressServiceable() {
  const addresses = getAddresses();
  return saveAddresses(addresses);
}

function getDefaultAddress() {
  const addresses = getAddresses();
  return addresses.find((item) => item.isDefault) || addresses[0] || null;
}

function getAddressById(id) {
  return getAddresses().find((item) => item.id === id) || null;
}

function saveAddress(payload = {}) {
  const addresses = getAddresses();
  const normalized = normalizeAddress(payload);
  let nextAddresses = [];

  if (normalized.isDefault) {
    nextAddresses = addresses.map((item) => ({
      ...item,
      isDefault: item.id === normalized.id ? true : false
    }));
  } else {
    nextAddresses = [...addresses];
  }

  const existingIndex = nextAddresses.findIndex((item) => item.id === normalized.id);
  if (existingIndex > -1) {
    nextAddresses.splice(existingIndex, 1, normalized);
  } else {
    nextAddresses.unshift(normalized);
  }

  return saveAddresses(nextAddresses).find((item) => item.id === normalized.id) || normalized;
}

function updateAddress(id, patch = {}) {
  const current = getAddressById(id);
  if (!current) {
    return saveAddress({ id, ...patch });
  }
  return saveAddress({
    ...current,
    ...patch,
    id: current.id,
    createdAt: current.createdAt
  });
}

function buildBlankAddress() {
  return normalizeAddress({
    id: `address-${Date.now()}`,
    isDefault: !getAddresses().length
  });
}

function saveDraftAddress(address = {}) {
  wx.setStorageSync(DRAFT_KEY, clone(normalizeAddress(address)));
}

function getDraftAddress() {
  const cached = wx.getStorageSync(DRAFT_KEY);
  if (cached && typeof cached === 'object') {
    return clone(normalizeAddress(cached));
  }
  return null;
}

function clearDraftAddress() {
  wx.removeStorageSync(DRAFT_KEY);
}

function getCommunities(keyword = '') {
  const communityStore = require('./community-store');
  return clone(communityStore.searchCommunities(keyword));
}

function isAddressSupported(address, serviceType) {
  const communityStore = require('./community-store');
  if (!address) {
    return false;
  }
  const community = getCommunityById(address.communityId) || getCommunityByName(address.community);
  if (!community) {
    return false;
  }
  return communityStore.isCommunitySupported(community, serviceType);
}

function buildAddressText(address = {}) {
  const parts = [address.city, address.community, address.building, address.detail].filter(Boolean);
  return parts.join(' ');
}

function buildContactText(address = {}) {
  const parts = [address.contactName, address.phone].filter(Boolean);
  return parts.join(' / ');
}

module.exports = {
  getAddresses,
  saveAddresses,
  refreshAddressServiceable,
  getDefaultAddress,
  getAddressById,
  saveAddress,
  updateAddress,
  buildBlankAddress,
  saveDraftAddress,
  getDraftAddress,
  clearDraftAddress,
  getCommunities,
  getCommunityById,
  getCommunityByName,
  isAddressSupported,
  buildAddressText,
  buildContactText
};
