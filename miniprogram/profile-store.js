const profileService = require('./user-service');

const STORAGE_KEY = 'cdjz_profile';

const DEFAULT_PROFILE = profileService.normalizeProfile({
  name: '点击微信登录',
  phone: '',
  city: '景德镇市',
  bio: '登录后可自动同步微信头像与昵称。',
  avatar: profileService.DEFAULT_AVATAR,
  locationText: '',
  role: 'user',
  isLoggedIn: false,
});

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getProfile() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (cached && typeof cached === 'object') {
    return clone(profileService.normalizeProfile({ ...DEFAULT_PROFILE, ...cached }));
  }
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_PROFILE));
  return clone(DEFAULT_PROFILE);
}

function saveProfile(profile) {
  const normalized = profileService.normalizeProfile({ ...DEFAULT_PROFILE, ...profile });
  wx.setStorageSync(STORAGE_KEY, clone(normalized));
  return clone(normalized);
}

function clearProfile() {
  wx.setStorageSync(STORAGE_KEY, clone(DEFAULT_PROFILE));
  return clone(DEFAULT_PROFILE);
}

module.exports = {
  DEFAULT_PROFILE,
  getProfile,
  saveProfile,
  clearProfile,
};
