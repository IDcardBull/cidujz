const crypto = require('crypto');
const https = require('https');
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const _ = db.command;
const USER_COLLECTION = 'users';
const DEFAULT_AVATAR = '/images/avatar.png';
const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'system';
const DISPATCH_LOG_COLLECTION = 'dispatch_logs';
const ORDER_COLLECTION = 'orders';
const SERVICE_COLLECTION = 'services';
const PRODUCT_COLLECTION = 'products';
const ACTIVITY_COLLECTION = 'activities';
const COMMUNITY_COLLECTION = 'communities';
const DEFAULT_SERVICE_IMAGE = '/images/default-goods-image.png';
const DEFAULT_PRODUCT_IMAGE = '/images/default-goods-image.png';
const ALL_SERVICE_TYPES = ['service', 'product', 'recycle'];
const DEFAULT_SERVICE_ITEMS = [
  {
    id: 'service-1',
    title: '日常保洁',
    category: '家政保洁',
    summary: '适合日常家务与出租屋打扫',
    priceText: '¥99 起',
    desc: '日常家务、出租屋、老人家庭都适合，阿姨上门更省心。',
    metaText: '支持当天预约',
    tag: '热销',
    image: DEFAULT_SERVICE_IMAGE,
    galleryImages: [DEFAULT_SERVICE_IMAGE],
    videos: [],
    specOptions: [
      { id: '2h', label: '2小时', price: 99 },
      { id: '3h', label: '3小时', price: 139 },
      { id: '4h', label: '4小时', price: 179 },
    ],
    addonOptions: [
      { id: 'glass', label: '擦玻璃', price: 30 },
      { id: 'disinfect', label: '消毒', price: 20 },
      { id: 'mite', label: '除螨', price: 25 },
    ],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
  },
  {
    id: 'service-2',
    title: '空调清洗',
    category: '家电清洗',
    summary: '夏季高频服务项目',
    priceText: '¥79 起',
    desc: '高温季节前先清洗空调，改善出风异味和积尘问题。',
    metaText: '上门拆洗',
    tag: '高频',
    image: DEFAULT_SERVICE_IMAGE,
    galleryImages: [DEFAULT_SERVICE_IMAGE],
    videos: [],
    specOptions: [
      { id: 'standard', label: '标准清洗', price: 79 },
      { id: 'deep', label: '深度清洗', price: 119 },
    ],
    addonOptions: [
      { id: 'deep-clean', label: '深度清洗', price: 40 },
      { id: 'disinfect', label: '消毒', price: 20 },
    ],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
  },
];
const DEFAULT_PRODUCT_ITEMS = [
  {
    id: 'product-1',
    title: '海尔双开门冰箱',
    category: '冰箱',
    summary: '样机 · 支持配送安装',
    price: '¥1999',
    originalPrice: '¥2999',
    tags: ['样机', '库存有限'],
    inventoryText: '3 台',
    shippingText: '景德镇主城区配送 + 安装',
    deliveryRangeText: '珠山区 / 昌江区主城区配送，郊区需提前沟通。',
    paramsText: '双开门 / 450L / 一级能效 / 风冷无霜',
    warrantyText: '整机保修 90 天，核心部件保修 180 天。',
    desc: '双开门 / 450L / 一级能效 / 风冷无霜',
    image: DEFAULT_PRODUCT_IMAGE,
    galleryImages: [DEFAULT_PRODUCT_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
  },
  {
    id: 'product-2',
    title: '美的 1.5P 空调',
    category: '空调',
    summary: '特价机 · 可安装',
    price: '¥1599',
    originalPrice: '¥2399',
    tags: ['特价机', '库存有限'],
    inventoryText: '1 台',
    shippingText: '景德镇主城区送装一体',
    deliveryRangeText: '珠山区 / 昌江区支持送装，浮梁县部分区域需补差价。',
    paramsText: '1.5P / 变频 / 冷暖两用 / 壁挂式',
    warrantyText: '整机保修 1 年，安装后 30 天内质量问题可协助处理。',
    desc: '1.5P / 变频 / 冷暖两用 / 壁挂式',
    image: DEFAULT_PRODUCT_IMAGE,
    galleryImages: [DEFAULT_PRODUCT_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
  },
];
const DEFAULT_ACTIVITY_ITEMS = [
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
    targetIds: ['service-1', 'service-2'],
  },
];
const DEFAULT_COMMUNITY_ITEMS = [
  { id: 'community-1', name: 'xx花园', area: '珠山区 · 御窑路 88 号', serviceable: true, serviceTypes: ALL_SERVICE_TYPES },
  { id: 'community-2', name: '御景名城', area: '昌江区 · 新厂西路 16 号', serviceable: true, serviceTypes: ALL_SERVICE_TYPES },
  { id: 'community-3', name: '陶阳新村', area: '珠山区 · 朝阳路 19 号', serviceable: false, serviceTypes: [] },
];
const WEBHOOK_TIMEOUT = 8000;

function buildDefaultSettings() {
  return {
    serviceRange: {
      areasText: '珠山区 / 昌江区 / 浮梁县部分区域',
      limitText: '超出范围需人工确认',
      enabled: true,
    },
    serviceTime: {
      weekdayText: '08:00 - 20:00',
      weekendText: '08:30 - 18:30',
      holidayText: '节假日配置暂未启用',
      statusText: '正常',
    },
    contact: {
      phoneText: '400-888-6688',
      noticeText: '欢迎使用瓷都家政，热门时段请尽量提前预约。',
      published: true,
      updatedAt: Date.now(),
    },
    dispatch: {
      webhookUrl: '',
      secret: '',
      enabled: false,
      lastUpdatedAt: null,
    },
    map: {
      tencentKey: '',
      enabled: false,
      lastUpdatedAt: null,
    },
  };
}

const DEFAULT_SETTINGS = buildDefaultSettings();

function isCollectionNotExistsError(error) {
  const message = String((error && (error.errMsg || error.message)) || error || '');
  return message.includes('collection') && (message.includes('does not exist') || message.includes('not exists'));
}

function isDocumentNotExistsError(error) {
  const message = String((error && (error.errMsg || error.message)) || error || '');
  return message.includes('document') && (message.includes('does not exist') || message.includes('not exist'));
}

function normalizeSettings(settings = {}) {
  const defaults = buildDefaultSettings();
  return {
    serviceRange: {
      ...defaults.serviceRange,
      ...(settings.serviceRange || {}),
    },
    serviceTime: {
      ...defaults.serviceTime,
      ...(settings.serviceTime || {}),
    },
    contact: {
      ...defaults.contact,
      ...(settings.contact || {}),
    },
    dispatch: {
      ...defaults.dispatch,
      ...(settings.dispatch || {}),
    },
    map: {
      ...defaults.map,
      ...(settings.map || {}),
    },
  };
}

async function ensureUserCollection() {
  try {
    await db.createCollection(USER_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureSettingsCollection() {
  try {
    await db.createCollection(SETTINGS_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureDispatchLogCollection() {
  try {
    await db.createCollection(DISPATCH_LOG_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureOrderCollection() {
  try {
    await db.createCollection(ORDER_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureServiceCollection() {
  try {
    await db.createCollection(SERVICE_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureProductCollection() {
  try {
    await db.createCollection(PRODUCT_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureActivityCollection() {
  try {
    await db.createCollection(ACTIVITY_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function ensureCommunityCollection() {
  try {
    await db.createCollection(COMMUNITY_COLLECTION);
  } catch (error) {
    const message = String((error && (error.errMsg || error.message)) || error || '');
    if (!message.includes('already exists') && !message.includes('ResourceExist') && !message.includes('Table exist')) {
      throw error;
    }
  }
}

async function getUserByOpenid(openid) {
  try {
    const result = await db.collection(USER_COLLECTION).where({ openid }).limit(1).get();
    return result.data[0] || null;
  } catch (error) {
    if (!isCollectionNotExistsError(error)) {
      throw error;
    }
    await ensureUserCollection();
    const result = await db.collection(USER_COLLECTION).where({ openid }).limit(1).get();
    return result.data[0] || null;
  }
}

async function getCurrentUser(wxContext) {
  return getUserByOpenid(wxContext.OPENID);
}

async function requireAdmin(wxContext) {
  const currentUser = await getCurrentUser(wxContext);
  if (!currentUser || currentUser.role !== 'admin') {
    throw new Error('无管理员权限');
  }
  return currentUser;
}

async function ensureSystemSettingsDoc() {
  await ensureSettingsCollection();
  try {
    const result = await db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID).get();
    return normalizeSettings(result.data || {});
  } catch (error) {
    if (!isCollectionNotExistsError(error) && !isDocumentNotExistsError(error)) {
      throw error;
    }
    const initialSettings = normalizeSettings(DEFAULT_SETTINGS);
    await db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID).set({
      data: initialSettings,
    });
    return initialSettings;
  }
}

async function getSystemSettings() {
  return ensureSystemSettingsDoc();
}

async function updateSystemSettings(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const nextSettings = normalizeSettings((event.data && event.data.settings) || {});
  await ensureSettingsCollection();
  await db.collection(SETTINGS_COLLECTION).doc(SETTINGS_DOC_ID).set({
    data: nextSettings,
  });
  return {
    success: true,
    settings: nextSettings,
  };
}

function buildDefaultUser(wxContext, profileInput = {}) {
  const now = Date.now();
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID,
    unionid: wxContext.UNIONID || '',
    name: profileInput.name || '微信用户',
    avatar: profileInput.avatar || DEFAULT_AVATAR,
    phone: profileInput.phone || '',
    city: profileInput.city || '',
    bio: profileInput.bio || '',
    locationText: profileInput.locationText || '',
    latitude: typeof profileInput.latitude === 'number' ? profileInput.latitude : null,
    longitude: typeof profileInput.longitude === 'number' ? profileInput.longitude : null,
    role: 'user',
    createdAt: now,
    updatedAt: now,
  };
}

function formatUser(userDoc) {
  if (!userDoc) {
    return null;
  }
  return {
    id: userDoc._id,
    openid: userDoc.openid,
    name: userDoc.name || '微信用户',
    avatar: userDoc.avatar || DEFAULT_AVATAR,
    phone: userDoc.phone || '',
    city: userDoc.city || '',
    bio: userDoc.bio || '',
    locationText: userDoc.locationText || '',
    latitude: typeof userDoc.latitude === 'number' ? userDoc.latitude : null,
    longitude: typeof userDoc.longitude === 'number' ? userDoc.longitude : null,
    role: userDoc.role || 'user',
    isLoggedIn: true,
  };
}

function normalizeServiceItem(item = {}) {
  const image = String(item.image || DEFAULT_SERVICE_IMAGE).trim() || DEFAULT_SERVICE_IMAGE;
  const galleryImages = (Array.isArray(item.galleryImages) ? item.galleryImages : [image]).map((value) => String(value || '').trim()).filter(Boolean);
  const videos = (Array.isArray(item.videos) ? item.videos : []).map((value) => String(value || '').trim()).filter(Boolean);
  const specOptions = (Array.isArray(item.specOptions) ? item.specOptions : []).map((spec, index) => ({
    id: String((spec && spec.id) || `spec-${index + 1}`).trim() || `spec-${index + 1}`,
    label: String((spec && spec.label) || '').trim(),
    price: Number((spec && spec.price) || 0) || 0,
  })).filter((spec) => spec.label);
  const addonOptions = (Array.isArray(item.addonOptions) ? item.addonOptions : []).map((addon, index) => ({
    id: String((addon && addon.id) || `addon-${index + 1}`).trim() || `addon-${index + 1}`,
    label: String((addon && addon.label) || '').trim(),
    price: Number((addon && addon.price) || 0) || 0,
  })).filter((addon) => addon.label);
  return {
    id: item.id || `service-${Date.now()}`,
    title: item.title || '新服务',
    category: item.category || '家政保洁',
    summary: item.summary || '待补充服务简介',
    priceText: item.priceText || '¥0 起',
    desc: item.desc || '请补充服务说明。',
    metaText: item.metaText || '支持预约',
    tag: item.tag || '新品',
    image,
    galleryImages: galleryImages.length ? galleryImages : [image],
    videos,
    specOptions,
    addonOptions,
    imageCount: item.imageCount || galleryImages.length || 1,
    videoCount: item.videoCount || videos.length,
    showOnHome: item.showOnHome !== false,
    status: item.status || 'active',
    updatedAt: item.updatedAt || Date.now(),
    createdAt: item.createdAt || Date.now(),
  };
}

function normalizeProductItem(item = {}) {
  const image = String(item.image || DEFAULT_PRODUCT_IMAGE).trim() || DEFAULT_PRODUCT_IMAGE;
  const galleryImages = (Array.isArray(item.galleryImages) ? item.galleryImages : [image]).map((value) => String(value || '').trim()).filter(Boolean);
  const videos = (Array.isArray(item.videos) ? item.videos : []).map((value) => String(value || '').trim()).filter(Boolean);
  const tags = (Array.isArray(item.tags) ? item.tags : String(item.tags || '').split(/[、,，/\s]+/)).map((value) => String(value || '').trim()).filter(Boolean);
  return {
    id: item.id || `product-${Date.now()}`,
    title: item.title || '新商品',
    category: item.category || '冰箱',
    summary: item.summary || '待补充商品简介',
    price: item.price || '¥0',
    originalPrice: item.originalPrice || '¥0',
    tags: tags.length ? tags : ['库存有限'],
    inventoryText: item.inventoryText || '1 台',
    shippingText: item.shippingText || item.deliveryRangeText || '支持景德镇市区配送',
    deliveryRangeText: item.deliveryRangeText || item.shippingText || '支持景德镇市区配送',
    paramsText: item.paramsText || item.desc || '请补充商品参数',
    warrantyText: item.warrantyText || '以到店沟通为准',
    desc: item.desc || item.paramsText || '请补充商品参数',
    image,
    galleryImages: galleryImages.length ? galleryImages : [image],
    videos,
    imageCount: item.imageCount || galleryImages.length || 1,
    videoCount: item.videoCount || videos.length,
    showOnHome: item.showOnHome !== false,
    status: item.status || 'active',
    updatedAt: item.updatedAt || Date.now(),
    createdAt: item.createdAt || Date.now(),
  };
}

function normalizeActivityItem(item = {}) {
  return {
    id: item.id || `activity-${Date.now()}`,
    title: item.title || item.bannerTitle || '新首页 Banner',
    status: item.status || 'pending',
    periodText: item.periodText || '长期有效',
    typeText: item.typeText || '首页运营',
    tagText: item.tagText || 'Banner 推荐',
    bannerTitle: item.bannerTitle || item.title || '首页活动',
    bannerDesc: item.bannerDesc || '点击查看当前推荐内容。',
    bannerLabel: item.bannerLabel || '推荐',
    bannerButtonText: item.bannerButtonText || '立即查看',
    bannerTheme: item.bannerTheme || 'warm',
    bannerTargetType: item.bannerTargetType || 'service_category',
    bannerTargetValue: item.bannerTargetValue || '',
    targetIds: Array.isArray(item.targetIds) ? item.targetIds : [],
    updatedAt: item.updatedAt || Date.now(),
    createdAt: item.createdAt || Date.now(),
  };
}

function normalizeCommunityItem(item = {}, index = 0) {
  const serviceable = item.serviceable !== false;
  const serviceTypes = serviceable
    ? ((Array.isArray(item.serviceTypes) && item.serviceTypes.length ? item.serviceTypes : ALL_SERVICE_TYPES).filter((type) => ALL_SERVICE_TYPES.includes(type)))
    : [];
  return {
    id: item.id || `community-${Date.now()}-${index}`,
    name: String(item.name || '').trim(),
    area: String(item.area || '').trim(),
    serviceable,
    serviceTypes,
    updatedAt: item.updatedAt || Date.now(),
    createdAt: item.createdAt || Date.now(),
  };
}

async function ensureCollectionData(collectionName, defaults = [], normalizer) {
  const ensureMap = {
    [SERVICE_COLLECTION]: ensureServiceCollection,
    [PRODUCT_COLLECTION]: ensureProductCollection,
    [ACTIVITY_COLLECTION]: ensureActivityCollection,
    [COMMUNITY_COLLECTION]: ensureCommunityCollection,
  };
  await ensureMap[collectionName]();
  const collection = db.collection(collectionName);
  const current = await collection.limit(1).get();
  if ((current.data || []).length) {
    return;
  }
  for (let index = 0; index < defaults.length; index += 1) {
    const item = typeof normalizer === 'function' ? normalizer(defaults[index], index) : defaults[index];
    await collection.add({ data: item });
  }
}

async function listCollectionData(collectionName, defaults = [], normalizer) {
  await ensureCollectionData(collectionName, defaults, normalizer);
  const result = await db.collection(collectionName).orderBy('createdAt', 'desc').limit(200).get();
  return (result.data || []).map((item, index) => (typeof normalizer === 'function' ? normalizer(item, index) : item));
}

async function getSingleConfigItem(collectionName, id, defaults = [], normalizer) {
  const items = await listCollectionData(collectionName, defaults, normalizer);
  return items.find((item) => item.id === id) || null;
}

async function saveConfigItem(collectionName, payload, defaults = [], normalizer) {
  await ensureCollectionData(collectionName, defaults, normalizer);
  const collection = db.collection(collectionName);
  const normalized = typeof normalizer === 'function' ? normalizer(payload) : payload;
  const result = await collection.where({ id: normalized.id }).limit(1).get();
  if ((result.data || []).length) {
    await collection.doc(result.data[0]._id).update({ data: { ...normalized, updatedAt: Date.now() } });
  } else {
    await collection.add({ data: normalized });
  }
  return normalized;
}

async function toggleConfigStatus(collectionName, id, defaults = [], normalizer, statusField = 'status', onValue = 'active', offValue = 'inactive') {
  await ensureCollectionData(collectionName, defaults, normalizer);
  const collection = db.collection(collectionName);
  const result = await collection.where({ id }).limit(1).get();
  const current = result.data[0] || null;
  if (!current) {
    return null;
  }
  const nextValue = current[statusField] === onValue ? offValue : onValue;
  await collection.doc(current._id).update({ data: { [statusField]: nextValue, updatedAt: Date.now() } });
  return typeof normalizer === 'function' ? normalizer({ ...current, [statusField]: nextValue, updatedAt: Date.now() }) : { ...current, [statusField]: nextValue, updatedAt: Date.now() };
}

async function upsertUserProfile(wxContext, profileInput = {}, shouldCreateIfMissing = true) {
  let userDoc = await getUserByOpenid(wxContext.OPENID);

  if (!userDoc && shouldCreateIfMissing) {
    const defaultUser = buildDefaultUser(wxContext, profileInput);
    const addResult = await db.collection(USER_COLLECTION).add({
      data: defaultUser,
    });
    userDoc = {
      _id: addResult._id,
      ...defaultUser,
    };
  }

  if (!userDoc) {
    return null;
  }

  const patch = {};
  const profileFields = ['name', 'avatar', 'phone', 'city', 'bio', 'locationText', 'latitude', 'longitude'];

  profileFields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(profileInput, field)) {
      patch[field] = profileInput[field];
    }
  });

  if (Object.keys(patch).length) {
    patch.updatedAt = Date.now();
    await db.collection(USER_COLLECTION).doc(userDoc._id).update({
      data: patch,
    });
    userDoc = {
      ...userDoc,
      ...patch,
    };
  }

  return userDoc;
}

function buildSignedWebhookUrl(webhookUrl, secret) {
  if (!secret) {
    return webhookUrl;
  }
  const timestamp = Date.now();
  const sign = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}\n${secret}`)
    .digest('base64');
  const separator = webhookUrl.includes('?') ? '&' : '?';
  return `${webhookUrl}${separator}timestamp=${timestamp}&sign=${encodeURIComponent(sign)}`;
}

function buildDispatchMessage(order = {}) {
  return [
    '【新订单派单通知】',
    `订单编号：${order.id || '未知订单'}`,
    `服务名称：${order.serviceTitle || '未命名服务'}`,
    `服务分类：${order.serviceCategory || '未分类'}`,
    `服务规格：${order.specText || '标准服务'}`,
    `附加服务：${order.addonText || '无附加服务'}`,
    `预约时间：${order.scheduleText || '待安排'}`,
    `服务地址：${order.addressText || '待补充'}`,
    `地图定位：${order.locationAddress || order.locationName || '未补充'}`,
    `联系电话：${order.contactText || '待补充'}`,
    `订单金额：${order.amountText || '¥0'}`,
    `支付流水：${order.tradeNo || '暂无'}`,
    `订单备注：${order.remark || '无'}`,
    '请师傅尽快接单并联系用户。',
  ].join('\n');
}

async function logDispatchAttempt(log = {}) {
  await ensureDispatchLogCollection();
  const now = Date.now();
  const record = {
    orderId: log.orderId || '',
    status: log.status || 'pending',
    message: log.message || '',
    requestPayload: log.requestPayload || null,
    responseDetail: log.responseDetail || null,
    createdAt: now,
    updatedAt: now,
  };
  const addResult = await db.collection(DISPATCH_LOG_COLLECTION).add({
    data: record,
  });
  return addResult._id;
}

async function updateDispatchLog(logId, patch = {}) {
  if (!logId) {
    return;
  }
  await db.collection(DISPATCH_LOG_COLLECTION).doc(logId).update({
    data: {
      ...patch,
      updatedAt: Date.now(),
    },
  });
}

async function findLatestDispatchLogByOrderId(orderId) {
  if (!orderId) {
    return null;
  }
  await ensureDispatchLogCollection();
  const result = await db.collection(DISPATCH_LOG_COLLECTION)
    .where({
      orderId,
      status: _.in(['success', 'duplicate']),
    })
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();
  return result.data[0] || null;
}

function postJson(url, payload, timeout = WEBHOOK_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const request = https.request(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
    }, (response) => {
      let raw = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        raw += chunk;
      });
      response.on('end', () => {
        try {
          resolve({
            statusCode: response.statusCode,
            data: raw ? JSON.parse(raw) : {},
          });
        } catch (error) {
          reject(new Error(`企业微信群返回解析失败: ${raw || 'empty response'}`));
        }
      });
    });

    request.on('error', (error) => {
      reject(error);
    });

    request.setTimeout(timeout, () => {
      request.destroy(new Error(`企业微信群请求超时（>${timeout}ms）`));
    });

    request.write(JSON.stringify(payload));
    request.end();
  });
}

function getJson(url, timeout = WEBHOOK_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, (response) => {
      let raw = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        raw += chunk;
      });
      response.on('end', () => {
        try {
          resolve({
            statusCode: response.statusCode,
            data: raw ? JSON.parse(raw) : {},
          });
        } catch (error) {
          reject(new Error(`腾讯地图返回解析失败: ${raw || 'empty response'}`));
        }
      });
    });

    request.on('error', (error) => {
      reject(error);
    });

    request.setTimeout(timeout, () => {
      request.destroy(new Error(`腾讯地图请求超时（>${timeout}ms）`));
    });
  });
}

async function dispatchPaidOrderToWecom(event) {
  const settings = await getSystemSettings();
  const dispatchConfig = settings.dispatch || {};

  if (!dispatchConfig.enabled) {
    return {
      success: true,
      skipped: true,
      reason: 'dispatch disabled',
    };
  }

  return sendWecomMessage((event.data && event.data.order) || {}, dispatchConfig, {
    force: false,
  });
}

async function dispatchManualOrderToWecom(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const settings = await getSystemSettings();
  const dispatchConfig = settings.dispatch || {};

  if (!dispatchConfig.webhookUrl) {
    return {
      success: false,
      errMsg: '企业微信群 Webhook 未配置',
    };
  }

  return sendWecomMessage((event.data && event.data.order) || {}, dispatchConfig, {
    force: true,
  });
}

async function dispatchWecomTestMessage(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const payload = (event && event.data) || {};
  const webhookUrl = payload.webhookUrl || '';
  const secret = payload.secret || '';

  if (!webhookUrl) {
    return {
      success: false,
      errMsg: '企业微信群 Webhook 未配置',
    };
  }

  const testOrder = {
    id: `test-${Date.now()}`,
    serviceTitle: '企业微信群测试派单',
    serviceCategory: '系统测试',
    specText: '测试规格',
    addonText: '无附加服务',
    scheduleText: '立即测试',
    addressText: '景德镇市 · 系统测试地址',
    locationAddress: '景德镇市测试地图定位',
    contactText: '400-888-6688',
    amountText: '¥0',
    tradeNo: `test-trade-${Date.now()}`,
    remark: '这是一条来自管理端系统设置的测试消息',
  };

  return sendWecomMessage(testOrder, {
    webhookUrl,
    secret,
    enabled: true,
  }, {
    force: true,
  });
}

async function mapReverseGeocode(event) {
  const payload = (event && event.data) || {};
  const latitude = Number(payload.latitude);
  const longitude = Number(payload.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {
      success: false,
      errMsg: '缺少有效的经纬度参数',
    };
  }

  const settings = await getSystemSettings();
  const mapConfig = settings.map || {};
  if (!mapConfig.enabled || !mapConfig.tencentKey) {
    return {
      success: false,
      errMsg: '腾讯地图能力未启用或 Key 未配置',
    };
  }

  const url = `https://apis.map.qq.com/ws/geocoder/v1/?location=${encodeURIComponent(`${latitude},${longitude}`)}&key=${encodeURIComponent(mapConfig.tencentKey)}`;
  const response = await getJson(url);
  const result = response.data || {};

  if (response.statusCode !== 200 || Number(result.status) !== 0 || !result.result) {
    return {
      success: false,
      errMsg: result.message || `腾讯地图返回异常，状态码 ${response.statusCode}`,
    };
  }

  const location = result.result || {};
  const component = location.address_component || {};
  const formatted = location.formatted_addresses || {};
  const pois = Array.isArray(location.pois) ? location.pois : [];
  const poi = pois[0] || {};

  return {
    success: true,
    location: {
      latitude,
      longitude,
      address: location.address || '',
      recommend: formatted.recommend || '',
      rough: formatted.rough || '',
      province: component.province || '',
      city: component.city || '',
      district: component.district || '',
      street: component.street || '',
      streetNumber: component.street_number || '',
      poiTitle: poi.title || '',
      poiAddress: poi.address || '',
    },
  };
}

async function sendWecomMessage(order, dispatchConfig = {}, options = {}) {
  if (!dispatchConfig.webhookUrl) {
    return {
      success: false,
      errMsg: '企业微信群 Webhook 未配置',
    };
  }

  const existingLog = options.force ? null : await findLatestDispatchLogByOrderId(order.id);
  if (existingLog) {
    return {
      success: true,
      duplicate: true,
      logId: existingLog._id,
      dispatchedAt: existingLog.updatedAt || existingLog.createdAt || Date.now(),
      message: '该订单已派单，已跳过重复发送',
      detail: existingLog.responseDetail || null,
    };
  }

  const requestPayload = {
    msgtype: 'text',
    text: {
      content: buildDispatchMessage(order),
    },
  };
  const webhookUrl = buildSignedWebhookUrl(dispatchConfig.webhookUrl, dispatchConfig.secret);
  const logId = await logDispatchAttempt({
    orderId: order.id || '',
    status: 'pending',
    message: '准备发送派单消息',
    requestPayload,
  });

  try {
    const response = await postJson(webhookUrl, requestPayload);
    const result = response.data || {};

    if (response.statusCode !== 200 || result.errcode !== 0) {
      await updateDispatchLog(logId, {
        status: 'failed',
        message: result.errmsg || `企业微信群通知发送失败，状态码 ${response.statusCode}`,
        responseDetail: result,
      });
      return {
        success: false,
        errMsg: result.errmsg || `企业微信群通知发送失败，状态码 ${response.statusCode}`,
        detail: result,
        logId,
      };
    }

    await updateDispatchLog(logId, {
      status: 'success',
      message: '已派单到师傅群',
      responseDetail: result,
    });

    return {
      success: true,
      detail: result,
      logId,
      dispatchedAt: Date.now(),
      message: '已派单到师傅群',
    };
  } catch (error) {
    await updateDispatchLog(logId, {
      status: 'failed',
      message: error.message || '企业微信群请求失败',
      responseDetail: {
        errMsg: error.message || '企业微信群请求失败',
      },
    });
    return {
      success: false,
      errMsg: error.message || '企业微信群请求失败',
      logId,
    };
  }
}

async function getOpenId() {
  const wxContext = cloud.getWXContext();
  return {
    openid: wxContext.OPENID,
    appid: wxContext.APPID,
    unionid: wxContext.UNIONID,
  };
}

function normalizeOrderPayload(order = {}, wxContext = {}) {
  const type = order.type || 'service';
  const status = order.status || (type === 'product' ? 'pending_delivery' : (type === 'recycle' ? 'pending_contact' : 'pending_payment'));
  const isService = type === 'service';
  const isProduct = type === 'product';
  return {
    id: order.id || `order-${Date.now()}`,
    userOpenid: order.userOpenid || wxContext.OPENID || '',
    appid: order.appid || wxContext.APPID || '',
    type,
    targetId: order.targetId || '',
    status,
    amountText: order.amountText || '¥0',
    scheduleText: order.scheduleText || '待安排',
    addressText: order.addressText || '待补充',
    contactText: order.contactText || '待补充',
    remark: order.remark || '',
    cancelReason: order.cancelReason || '',
    cancelNote: order.cancelNote || '',
    cancelledAt: order.cancelledAt || null,
    paidAt: order.paidAt || null,
    tradeNo: order.tradeNo || '',
    paymentMode: order.paymentMode || '',
    dispatchStatus: order.dispatchStatus || (isProduct ? 'not_applicable' : 'pending'),
    dispatchMessage: order.dispatchMessage || '',
    dispatchAt: order.dispatchAt || null,
    dispatchLogId: order.dispatchLogId || '',
    reviewStatus: order.reviewStatus || ((isService || isProduct) ? 'pending' : 'not_applicable'),
    reviewRating: typeof order.reviewRating === 'number' ? order.reviewRating : 0,
    reviewContent: order.reviewContent || '',
    reviewImages: Array.isArray(order.reviewImages) ? order.reviewImages : [],
    reviewAt: order.reviewAt || null,
    afterSaleStatus: order.afterSaleStatus || 'none',
    afterSaleType: order.afterSaleType || '',
    afterSaleReason: order.afterSaleReason || '',
    afterSaleRemark: order.afterSaleRemark || '',
    afterSaleAt: order.afterSaleAt || null,
    recycleCategory: order.recycleCategory || '',
    recycleBrand: order.recycleBrand || '',
    recycleYears: order.recycleYears || '',
    recycleCondition: order.recycleCondition || '',
    recycleDesc: order.recycleDesc || '',
    recycleImageCount: typeof order.recycleImageCount === 'number' ? order.recycleImageCount : 0,
    serviceTitle: order.serviceTitle || '',
    serviceCategory: order.serviceCategory || '',
    specText: order.specText || '',
    addonText: order.addonText || '',
    addressId: order.addressId || '',
    communityId: order.communityId || '',
    locationName: order.locationName || '',
    locationAddress: order.locationAddress || '',
    latitude: typeof order.latitude === 'number' ? order.latitude : null,
    longitude: typeof order.longitude === 'number' ? order.longitude : null,
    createdAt: order.createdAt || Date.now(),
    updatedAt: order.updatedAt || Date.now(),
  };
}

async function getOrderByIdForOwner(orderId, openid) {
  if (!orderId) {
    return null;
  }
  await ensureOrderCollection();
  const result = await db.collection(ORDER_COLLECTION).where({ id: orderId, userOpenid: openid }).limit(1).get();
  return result.data[0] || null;
}

async function getOrderByIdAsAdmin(orderId) {
  if (!orderId) {
    return null;
  }
  await ensureOrderCollection();
  const result = await db.collection(ORDER_COLLECTION).where({ id: orderId }).limit(1).get();
  return result.data[0] || null;
}

function canReviewOrder(order = {}) {
  if (!order) {
    return false;
  }
  if (order.type === 'service') {
    return order.status === 'waiting_review' || (order.status === 'completed' && order.reviewStatus !== 'completed');
  }
  if (order.type === 'product') {
    return order.status === 'completed' && order.reviewStatus !== 'completed';
  }
  return false;
}

function canApplyAfterSale(order = {}) {
  if (!order || order.afterSaleStatus === 'applying' || order.afterSaleStatus === 'processing') {
    return false;
  }
  return ['pending_service', 'waiting_review', 'completed'].includes(order.status);
}

function canCancelOrder(order = {}) {
  if (!order) {
    return false;
  }
  if (order.type === 'product') {
    return ['pending_delivery', 'delivering'].includes(order.status);
  }
  if (order.type === 'recycle') {
    return ['pending_contact', 'booked'].includes(order.status);
  }
  return ['pending_payment', 'pending_service'].includes(order.status);
}

async function createOrder(event) {
  const wxContext = cloud.getWXContext();
  const payload = normalizeOrderPayload((event.data && event.data.order) || {}, wxContext);
  await ensureOrderCollection();
  await db.collection(ORDER_COLLECTION).add({ data: payload });
  return { success: true, order: payload };
}

async function listMyOrders() {
  const wxContext = cloud.getWXContext();
  await ensureOrderCollection();
  const result = await db.collection(ORDER_COLLECTION).where({ userOpenid: wxContext.OPENID }).orderBy('createdAt', 'desc').limit(200).get();
  return { success: true, orders: (result.data || []).map((item) => normalizeOrderPayload(item, wxContext)) };
}

async function getMyOrderDetail(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  return { success: true, order: normalizeOrderPayload(order, wxContext) };
}

async function payMyOrder(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const paymentResult = (event.data && event.data.paymentResult) || {};
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (order.status !== 'pending_payment') {
    return { success: false, errMsg: '当前订单不可支付' };
  }
  const nextStatus = order.type === 'product' ? 'pending_delivery' : (order.type === 'recycle' ? 'pending_contact' : 'pending_service');
  const nextDispatchStatus = order.type === 'product' ? 'not_applicable' : 'pending';
  const patch = {
    status: nextStatus,
    paidAt: Date.now(),
    tradeNo: paymentResult.tradeNo || '',
    paymentMode: paymentResult.paymentMode || 'mock-pay',
    dispatchStatus: nextDispatchStatus,
    dispatchMessage: '',
    dispatchAt: null,
    dispatchLogId: '',
    reviewStatus: order.type === 'service' || order.type === 'product' ? 'pending' : 'not_applicable',
    reviewRating: 0,
    reviewContent: '',
    reviewImages: [],
    reviewAt: null,
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function updateMyDispatchResult(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const result = (event.data && event.data.result) || {};
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  const status = result.status || (result.success ? 'success' : 'failed');
  const patch = {
    dispatchStatus: status,
    dispatchMessage: result.message || '',
    dispatchAt: result.dispatchedAt || (status === 'success' ? Date.now() : null),
    dispatchLogId: result.logId || '',
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function cancelMyOrder(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const reason = String((event.data && event.data.reason) || '').trim();
  const note = String((event.data && event.data.note) || '').trim();
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (!canCancelOrder(order)) {
    return { success: false, errMsg: '当前订单不可取消' };
  }
  const patch = {
    status: 'cancelled',
    cancelReason: reason || '用户取消',
    cancelNote: note || '',
    cancelledAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function submitMyOrderReview(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const review = (event.data && event.data.review) || {};
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (!canReviewOrder(order)) {
    return { success: false, errMsg: '当前订单不可评价' };
  }
  const patch = {
    status: 'completed',
    reviewStatus: 'completed',
    reviewRating: Number(review.rating) || 5,
    reviewContent: String(review.content || '').trim(),
    reviewImages: Array.isArray(review.images) ? review.images : [],
    reviewAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function submitMyAfterSale(event) {
  const wxContext = cloud.getWXContext();
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const payload = (event.data && event.data.payload) || {};
  const order = await getOrderByIdForOwner(orderId, wxContext.OPENID);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (!canApplyAfterSale(order)) {
    return { success: false, errMsg: '当前订单不可申请售后' };
  }
  const patch = {
    status: 'after_sale',
    afterSaleStatus: 'applying',
    afterSaleType: payload.type || '服务问题',
    afterSaleReason: payload.reason || '',
    afterSaleRemark: payload.remark || '',
    afterSaleAt: Date.now(),
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

function getAdminStatusOptions(order = {}) {
  if (order.type === 'product') {
    return ['pending_delivery', 'delivering', 'delivered', 'completed', 'cancelled'];
  }
  if (order.type === 'recycle') {
    return ['pending_contact', 'booked', 'on_site', 'completed', 'cancelled'];
  }
  return ['pending_service', 'in_service', 'waiting_review', 'completed', 'cancelled'];
}

async function listAdminOrders(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const orderType = String((event.data && event.data.type) || '').trim();
  await ensureOrderCollection();
  const where = orderType ? { type: orderType } : {};
  const result = await db.collection(ORDER_COLLECTION).where(where).orderBy('createdAt', 'desc').limit(200).get();
  return { success: true, orders: (result.data || []).map((item) => normalizeOrderPayload(item, wxContext)) };
}

async function getAdminOrderDetail(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const order = await getOrderByIdAsAdmin(orderId);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  return { success: true, order: normalizeOrderPayload(order, wxContext) };
}

async function updateAdminOrderStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const status = String((event.data && event.data.status) || '').trim();
  const order = await getOrderByIdAsAdmin(orderId);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (!getAdminStatusOptions(order).includes(status)) {
    return { success: false, errMsg: '状态参数无效' };
  }
  const patch = { status, updatedAt: Date.now() };
  if (status === 'waiting_review') {
    patch.reviewStatus = 'pending';
  }
  if (status === 'cancelled') {
    patch.cancelReason = '管理员取消';
    patch.cancelledAt = Date.now();
  }
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function updateAdminAfterSaleStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const afterSaleStatus = String((event.data && event.data.afterSaleStatus) || '').trim();
  const order = await getOrderByIdAsAdmin(orderId);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  if (!['processing', 'resolved'].includes(afterSaleStatus)) {
    return { success: false, errMsg: '售后状态无效' };
  }
  const patch = {
    afterSaleStatus,
    status: afterSaleStatus === 'resolved' ? 'completed' : 'after_sale',
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function updateAdminDispatchResult(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const orderId = String((event.data && event.data.orderId) || '').trim();
  const result = (event.data && event.data.result) || {};
  const order = await getOrderByIdAsAdmin(orderId);
  if (!order) {
    return { success: false, errMsg: '订单不存在' };
  }
  const status = result.status || (result.success ? 'success' : 'failed');
  const patch = {
    dispatchStatus: status,
    dispatchMessage: result.message || '',
    dispatchAt: result.dispatchedAt || (status === 'success' ? Date.now() : null),
    dispatchLogId: result.logId || '',
    updatedAt: Date.now(),
  };
  await db.collection(ORDER_COLLECTION).doc(order._id).update({ data: patch });
  return { success: true, order: normalizeOrderPayload({ ...order, ...patch }, wxContext) };
}

async function preparePayment() {
  return {
    success: true,
    mode: 'mock',
    paymentParams: null,
    message: '未配置商户参数，已回退到开发调试支付流程',
  };
}

async function preparePayment() {
  return {
    success: true,
    mode: 'mock',
    paymentParams: null,
    message: '未配置商户参数，已回退到开发调试支付流程',
  };
}

function listPublicReviewCandidates(items = [], type = '', targetId = '') {
  return (items || []).map((item) => ({
    id: item.id || item._id || '',
    type: String(item.type || ''),
    targetId: String(item.targetId || ''),
    status: String(item.status || ''),
    reviewStatus: String(item.reviewStatus || ''),
    reviewRating: Number(item.reviewRating || 0) || 0,
    reviewContent: String(item.reviewContent || '').slice(0, 30),
  })).filter((item) => item.targetId === targetId || item.type === type);
}

async function listPublicReviews(event) {
  const wxContext = cloud.getWXContext();
  const type = String((event.data && event.data.type) || '').trim();
  const targetId = String((event.data && event.data.targetId) || '').trim();

  if (!type || !targetId) {
    return {
      success: true,
      reviews: [],
      summary: {
        total: 0,
        averageText: '0.0',
        goodRateText: '0%'
      },
      debugInfo: {
        type,
        targetId,
        scannedCount: 0,
        matchedCount: 0,
        myMatchedCount: 0,
        candidates: []
      }
    };
  }

  await ensureOrderCollection();
  const allResult = await db.collection(ORDER_COLLECTION)
    .limit(200)
    .get();

  const allOrders = allResult.data || [];
  const matchedOrders = allOrders.filter((item) => (
    String(item.targetId || '') === targetId
      && String(item.type || '') === type
      && String(item.reviewStatus || '') === 'completed'
  ));

  const myResult = await db.collection(ORDER_COLLECTION)
    .where({
      userOpenid: wxContext.OPENID,
      targetId,
      type,
      reviewStatus: 'completed'
    })
    .limit(20)
    .get();

  const mergedMap = new Map();
  [...matchedOrders, ...(myResult.data || [])].forEach((item) => {
    const key = item.id || item._id;
    if (key) {
      mergedMap.set(key, item);
    }
  });
  const visibleOrders = Array.from(mergedMap.values());

  const reviews = visibleOrders
    .sort((a, b) => {
      const timeA = a.reviewAt || a.updatedAt || a.createdAt || 0;
      const timeB = b.reviewAt || b.updatedAt || b.createdAt || 0;
      return timeB - timeA;
    })
    .map((item, index) => {
      const rating = Number(item.reviewRating || 5) || 5;
      const reviewAt = item.reviewAt || item.updatedAt || item.createdAt || Date.now();
      return {
        id: item.id || item._id || `review-${index + 1}`,
        orderId: item.id || '',
        nickname: item.contactText ? String(item.contactText).split(' ').shift() : '匿名用户',
        rating,
        content: item.reviewContent || '该用户没有填写文字评价',
        images: Array.isArray(item.reviewImages) ? item.reviewImages : [],
        dateText: formatDate(reviewAt),
        source: 'cloud'
      };
    });

  const total = reviews.length;
  const average = total ? (reviews.reduce((sum, item) => sum + item.rating, 0) / total) : 0;
  const goodRate = total ? Math.round((reviews.filter((item) => item.rating >= 4).length / total) * 100) : 0;

  return {
    success: true,
    reviews,
    summary: {
      total,
      averageText: average.toFixed(1),
      goodRateText: `${goodRate}%`
    },
    debugInfo: {
      type,
      targetId,
      scannedCount: allOrders.length,
      matchedCount: matchedOrders.length,
      myMatchedCount: (myResult.data || []).length,
      candidates: listPublicReviewCandidates([...allOrders, ...(myResult.data || [])], type, targetId).slice(0, 10)
    }
  };
}

async function listServices() {
  return {
    success: true,
    items: await listCollectionData(SERVICE_COLLECTION, DEFAULT_SERVICE_ITEMS, normalizeServiceItem),
  };
}

async function getServiceDetail(event) {
  const id = String((event.data && event.data.id) || '').trim();
  return {
    success: true,
    item: await getSingleConfigItem(SERVICE_COLLECTION, id, DEFAULT_SERVICE_ITEMS, normalizeServiceItem),
  };
}

async function saveServiceItem(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const item = await saveConfigItem(SERVICE_COLLECTION, (event.data && event.data.item) || {}, DEFAULT_SERVICE_ITEMS, normalizeServiceItem);
  return { success: true, item };
}

async function toggleServiceItemStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const id = String((event.data && event.data.id) || '').trim();
  const item = await toggleConfigStatus(SERVICE_COLLECTION, id, DEFAULT_SERVICE_ITEMS, normalizeServiceItem);
  return item ? { success: true, item } : { success: false, errMsg: '服务不存在' };
}

async function listProducts() {
  return {
    success: true,
    items: await listCollectionData(PRODUCT_COLLECTION, DEFAULT_PRODUCT_ITEMS, normalizeProductItem),
  };
}

async function getProductDetail(event) {
  const id = String((event.data && event.data.id) || '').trim();
  return {
    success: true,
    item: await getSingleConfigItem(PRODUCT_COLLECTION, id, DEFAULT_PRODUCT_ITEMS, normalizeProductItem),
  };
}

async function saveProductItem(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const item = await saveConfigItem(PRODUCT_COLLECTION, (event.data && event.data.item) || {}, DEFAULT_PRODUCT_ITEMS, normalizeProductItem);
  return { success: true, item };
}

async function toggleProductItemStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const id = String((event.data && event.data.id) || '').trim();
  const item = await toggleConfigStatus(PRODUCT_COLLECTION, id, DEFAULT_PRODUCT_ITEMS, normalizeProductItem);
  return item ? { success: true, item } : { success: false, errMsg: '商品不存在' };
}

async function listActivities() {
  return {
    success: true,
    items: await listCollectionData(ACTIVITY_COLLECTION, DEFAULT_ACTIVITY_ITEMS, normalizeActivityItem),
  };
}

async function saveActivityItem(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const item = await saveConfigItem(ACTIVITY_COLLECTION, (event.data && event.data.item) || {}, DEFAULT_ACTIVITY_ITEMS, normalizeActivityItem);
  return { success: true, item };
}

async function toggleActivityItemStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const id = String((event.data && event.data.id) || '').trim();
  const item = await toggleConfigStatus(ACTIVITY_COLLECTION, id, DEFAULT_ACTIVITY_ITEMS, normalizeActivityItem, 'status', 'active', 'ended');
  return item ? { success: true, item } : { success: false, errMsg: 'Banner 不存在' };
}

async function listCommunities() {
  return {
    success: true,
    items: await listCollectionData(COMMUNITY_COLLECTION, DEFAULT_COMMUNITY_ITEMS, normalizeCommunityItem),
  };
}

async function getCommunityDetail(event) {
  const id = String((event.data && event.data.id) || '').trim();
  return {
    success: true,
    item: await getSingleConfigItem(COMMUNITY_COLLECTION, id, DEFAULT_COMMUNITY_ITEMS, normalizeCommunityItem),
  };
}

async function saveCommunityItem(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const item = await saveConfigItem(COMMUNITY_COLLECTION, (event.data && event.data.item) || {}, DEFAULT_COMMUNITY_ITEMS, normalizeCommunityItem);
  return { success: true, item };
}

async function toggleCommunityItemStatus(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const id = String((event.data && event.data.id) || '').trim();
  await ensureCollectionData(COMMUNITY_COLLECTION, DEFAULT_COMMUNITY_ITEMS, normalizeCommunityItem);
  const collection = db.collection(COMMUNITY_COLLECTION);
  const result = await collection.where({ id }).limit(1).get();
  const current = result.data[0] || null;
  if (!current) {
    return { success: false, errMsg: '小区不存在' };
  }
  const serviceable = !(current.serviceable !== false);
  const patch = {
    serviceable,
    serviceTypes: serviceable ? ((Array.isArray(current.serviceTypes) && current.serviceTypes.length) ? current.serviceTypes : ALL_SERVICE_TYPES) : [],
    updatedAt: Date.now(),
  };
  await collection.doc(current._id).update({ data: patch });
  return { success: true, item: normalizeCommunityItem({ ...current, ...patch }) };
}

async function removeCommunityItem(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const id = String((event.data && event.data.id) || '').trim();
  await ensureCollectionData(COMMUNITY_COLLECTION, DEFAULT_COMMUNITY_ITEMS, normalizeCommunityItem);
  const collection = db.collection(COMMUNITY_COLLECTION);
  const result = await collection.where({ id }).limit(1).get();
  const current = result.data[0] || null;
  if (!current) {
    return { success: false, errMsg: '小区不存在' };
  }
  await collection.doc(current._id).remove();
  return { success: true };
}

async function login(event) {
  const wxContext = cloud.getWXContext();
  const profileInput = (event.data && event.data.profile) || {};
  const userDoc = await upsertUserProfile(wxContext, profileInput, true);
  return {
    success: true,
    profile: formatUser(userDoc),
  };
}

async function getUserProfile() {
  const wxContext = cloud.getWXContext();
  const userDoc = await getUserByOpenid(wxContext.OPENID);
  return {
    success: true,
    profile: userDoc ? formatUser(userDoc) : null,
  };
}

async function updateUserProfile(event) {
  const wxContext = cloud.getWXContext();
  const profileInput = (event.data && event.data.profile) || {};
  const userDoc = await upsertUserProfile(wxContext, profileInput, true);
  return {
    success: true,
    profile: formatUser(userDoc),
  };
}

async function searchUsersByPhone(event) {
  const wxContext = cloud.getWXContext();
  await requireAdmin(wxContext);
  const phone = String((event.data && event.data.phone) || '').trim();
  if (!phone) {
    return {
      success: true,
      users: [],
    };
  }
  await ensureUserCollection();
  const result = await db.collection(USER_COLLECTION)
    .where({
      phone,
    })
    .limit(20)
    .get();
  return {
    success: true,
    users: (result.data || []).map((item) => formatUser(item)),
  };
}

async function updateUserRole(event) {
  const wxContext = cloud.getWXContext();
  const currentUser = await requireAdmin(wxContext);
  const userId = String((event.data && event.data.userId) || '').trim();
  const role = String((event.data && event.data.role) || '').trim();

  if (!userId) {
    return {
      success: false,
      errMsg: '缺少用户ID',
    };
  }
  if (!['user', 'admin'].includes(role)) {
    return {
      success: false,
      errMsg: '角色参数无效',
    };
  }
  if (currentUser._id === userId && role !== 'admin') {
    return {
      success: false,
      errMsg: '不可取消自己的管理员权限',
    };
  }

  await ensureUserCollection();
  await db.collection(USER_COLLECTION).doc(userId).update({
    data: {
      role,
      updatedAt: Date.now(),
    },
  });
  const updated = await db.collection(USER_COLLECTION).doc(userId).get();
  return {
    success: true,
    user: formatUser(updated.data),
  };
}

exports.main = async (event) => {
  const action = event.action || event.type;

  switch (action) {
    case 'getOpenId':
      return getOpenId();
    case 'login':
      return login(event);
    case 'getUserProfile':
      return getUserProfile();
    case 'updateUserProfile':
      return updateUserProfile(event);
    case 'createOrder':
      return createOrder(event);
    case 'listMyOrders':
      return listMyOrders();
    case 'getMyOrderDetail':
      return getMyOrderDetail(event);
    case 'payMyOrder':
      return payMyOrder(event);
    case 'updateMyDispatchResult':
      return updateMyDispatchResult(event);
    case 'cancelMyOrder':
      return cancelMyOrder(event);
    case 'submitMyOrderReview':
      return submitMyOrderReview(event);
    case 'submitMyAfterSale':
      return submitMyAfterSale(event);
    case 'listAdminOrders':
      return listAdminOrders(event);
    case 'getAdminOrderDetail':
      return getAdminOrderDetail(event);
    case 'updateAdminOrderStatus':
      return updateAdminOrderStatus(event);
    case 'updateAdminAfterSaleStatus':
      return updateAdminAfterSaleStatus(event);
    case 'updateAdminDispatchResult':
      return updateAdminDispatchResult(event);
    case 'listPublicReviews':
      return listPublicReviews(event);
    case 'preparePayment':
      return preparePayment(event);
    case 'listServices':
      return listServices(event);
    case 'getServiceDetail':
      return getServiceDetail(event);
    case 'saveServiceItem':
      return saveServiceItem(event);
    case 'toggleServiceItemStatus':
      return toggleServiceItemStatus(event);
    case 'listProducts':
      return listProducts(event);
    case 'getProductDetail':
      return getProductDetail(event);
    case 'saveProductItem':
      return saveProductItem(event);
    case 'toggleProductItemStatus':
      return toggleProductItemStatus(event);
    case 'listActivities':
      return listActivities(event);
    case 'saveActivityItem':
      return saveActivityItem(event);
    case 'toggleActivityItemStatus':
      return toggleActivityItemStatus(event);
    case 'listCommunities':
      return listCommunities(event);
    case 'getCommunityDetail':
      return getCommunityDetail(event);
    case 'saveCommunityItem':
      return saveCommunityItem(event);
    case 'toggleCommunityItemStatus':
      return toggleCommunityItemStatus(event);
    case 'removeCommunityItem':
      return removeCommunityItem(event);
    case 'searchUsersByPhone':
      return searchUsersByPhone(event);
    case 'updateUserRole':
      return updateUserRole(event);
    case 'getSystemSettings':
      return {
        success: true,
        settings: await getSystemSettings(),
      };
    case 'updateSystemSettings':
      return updateSystemSettings(event);
    case 'dispatchPaidOrderToWecom':
      return dispatchPaidOrderToWecom(event);
    case 'dispatchManualOrderToWecom':
      return dispatchManualOrderToWecom(event);
    case 'dispatchWecomTestMessage':
      return dispatchWecomTestMessage(event);
    case 'mapReverseGeocode':
      return mapReverseGeocode(event);
    default:
      return {
        success: false,
        errMsg: `unknown action: ${action}`,
      };
  }
};
