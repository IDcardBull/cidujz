const FUNCTION_NAME = 'cdjz';
const DEFAULT_AVATAR = '/images/avatar.png';

function normalizeProfile(profile = {}) {
  return {
    id: profile.id || '',
    openid: profile.openid || '',
    name: profile.name || '点击微信登录',
    avatar: profile.avatar || DEFAULT_AVATAR,
    phone: profile.phone || '',
    city: profile.city || '',
    bio: profile.bio || '',
    locationText: profile.locationText || '',
    latitude: typeof profile.latitude === 'number' ? profile.latitude : null,
    longitude: typeof profile.longitude === 'number' ? profile.longitude : null,
    role: profile.role || 'user',
    isLoggedIn: Boolean(profile.isLoggedIn),
  };
}

function callUserAction(action, data = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: FUNCTION_NAME,
      data: {
        action,
        data,
      },
      success(res) {
        const result = res.result || {};
        if (result.success === false) {
          reject(new Error(result.errMsg || '云函数调用失败'));
          return;
        }
        resolve(result);
      },
      fail(error) {
        reject(error);
      },
    });
  });
}

function login(profile) {
  return callUserAction('login', { profile }).then((result) => normalizeProfile(result.profile));
}

function getProfile() {
  return callUserAction('getUserProfile').then((result) => normalizeProfile(result.profile || { isLoggedIn: false }));
}

function updateProfile(profile) {
  return callUserAction('updateUserProfile', { profile }).then((result) => normalizeProfile(result.profile));
}

function updatePhone(phone) {
  return callUserAction('updateUserProfile', {
    profile: { phone }
  }).then((result) => normalizeProfile(result.profile));
}

function searchUsersByPhone(phone) {
  return callUserAction('searchUsersByPhone', { phone }).then((result) =>
    (result.users || []).map((item) => normalizeProfile(item))
  );
}

function updateUserRole(userId, role) {
  return callUserAction('updateUserRole', { userId, role }).then((result) => normalizeProfile(result.user));
}

module.exports = {
  DEFAULT_AVATAR,
  normalizeProfile,
  login,
  getProfile,
  updateProfile,
  updatePhone,
  searchUsersByPhone,
  updateUserRole,
};
