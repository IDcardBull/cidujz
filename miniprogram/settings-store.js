const FUNCTION_NAME = 'cdjz';
const STORAGE_KEY = 'cdjz_settings';

const DEFAULT_COMMUNITIES = [
  { id: 'community-1', name: 'xx花园', area: '珠山区 · 御窑路 88 号', serviceable: true },
  { id: 'community-2', name: '御景名城', area: '昌江区 · 新厂西路 16 号', serviceable: true },
  { id: 'community-3', name: '陶阳新村', area: '珠山区 · 朝阳路 19 号', serviceable: false },
  { id: 'community-4', name: '景城名郡', area: '昌江区 · 瓷都大道 66 号', serviceable: true },
  { id: 'community-5', name: '金域华庭', area: '珠山区 · 广场南路 28 号', serviceable: false }
];

function buildDefaultSettings() {
  return {
    serviceRange: {
      areasText: '珠山区 / 昌江区 / 浮梁县部分区域',
      limitText: '超出范围需人工确认',
      enabled: true,
      communities: DEFAULT_COMMUNITIES
    },
    serviceTime: {
      weekdayText: '08:00 - 20:00',
      weekendText: '08:30 - 18:30',
      holidayText: '节假日配置暂未启用',
      statusText: '正常'
    },
    contact: {
      phoneText: '400-888-6688',
      noticeText: '欢迎使用瓷都家政，热门时段请尽量提前预约。',
      published: true,
      updatedAt: Date.now()
    },
    dispatch: {
      webhookUrl: '',
      secret: '',
      enabled: false,
      lastUpdatedAt: null
    },
    map: {
      tencentKey: '',
      enabled: false,
      lastUpdatedAt: null
    }
  };
}

const DEFAULT_SETTINGS = buildDefaultSettings();

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeCommunity(item = {}, index = 0) {
  return {
    id: item.id || `community-${Date.now()}-${index}`,
    name: item.name || '',
    area: item.area || '',
    serviceable: item.serviceable !== false
  };
}

function normalizeSettings(settings = {}) {
  const defaults = buildDefaultSettings();
  return {
    serviceRange: {
      ...defaults.serviceRange,
      ...(settings.serviceRange || {}),
      communities: Array.isArray(settings.serviceRange && settings.serviceRange.communities)
        ? settings.serviceRange.communities.map(normalizeCommunity)
        : defaults.serviceRange.communities.map(normalizeCommunity)
    },
    serviceTime: {
      ...defaults.serviceTime,
      ...(settings.serviceTime || {})
    },
    contact: {
      ...defaults.contact,
      ...(settings.contact || {})
    },
    dispatch: {
      ...defaults.dispatch,
      ...(settings.dispatch || {})
    },
    map: {
      ...defaults.map,
      ...(settings.map || {})
    }
  };
}

function readLocalSettings() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (cached && typeof cached === 'object') {
    return clone(normalizeSettings(cached));
  }
  const initialSettings = normalizeSettings(DEFAULT_SETTINGS);
  wx.setStorageSync(STORAGE_KEY, clone(initialSettings));
  return clone(initialSettings);
}

function writeLocalSettings(settings) {
  const normalized = normalizeSettings(settings);
  wx.setStorageSync(STORAGE_KEY, clone(normalized));
  return clone(normalized);
}

function callSettingsAction(action, data = {}) {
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
          reject(new Error(result.errMsg || '系统设置调用失败'));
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

async function getSettings() {
  const localSettings = readLocalSettings();
  try {
    const result = await callSettingsAction('getSystemSettings');
    return writeLocalSettings(result.settings || localSettings);
  } catch (error) {
    console.warn('读取云端系统设置失败，使用本地缓存', error);
    return localSettings;
  }
}

async function saveSettings(settings) {
  const localSettings = writeLocalSettings(settings);
  const result = await callSettingsAction('updateSystemSettings', { settings: localSettings });
  return writeLocalSettings(result.settings || localSettings);
}

async function updateContact(patch = {}) {
  const settings = await getSettings();
  return saveSettings({
    ...settings,
    contact: {
      ...settings.contact,
      ...patch,
      updatedAt: Date.now()
    }
  });
}

async function updateDispatch(patch = {}) {
  const settings = await getSettings();
  return saveSettings({
    ...settings,
    dispatch: {
      ...settings.dispatch,
      ...patch,
      lastUpdatedAt: Date.now()
    }
  });
}

async function updateMap(patch = {}) {
  const settings = await getSettings();
  return saveSettings({
    ...settings,
    map: {
      ...settings.map,
      ...patch,
      lastUpdatedAt: Date.now()
    }
  });
}

module.exports = {
  DEFAULT_SETTINGS,
  normalizeSettings,
  readLocalSettings,
  getSettings,
  saveSettings,
  updateContact,
  updateDispatch,
  updateMap
};
