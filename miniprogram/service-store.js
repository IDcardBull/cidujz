const STORAGE_KEY = 'cdjz_services';
const DEFAULT_SERVICE_IMAGE = '/images/default-goods-image.png';
const BROKEN_LOCAL_IMAGES = ['/images/cleaning-aunt.png'];

const DEFAULT_SERVICES = [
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
    videos: ['/images/default-goods-image.png'],
    imageCount: 3,
    videoCount: 1,
    showOnHome: true,
    status: 'active'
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
    videos: ['/images/default-goods-image.png', '/images/default-goods-image.png'],
    imageCount: 4,
    videoCount: 2,
    showOnHome: true,
    status: 'active'
  },
  {
    id: 'service-3',
    title: '宠物保洁',
    category: '宠物保洁',
    summary: '面向养宠家庭的专项服务',
    priceText: '¥129 起',
    desc: '聚焦宠物家庭卫生与异味清洁，适合养宠人群定期维护。',
    metaText: '提前一天预约',
    tag: '养宠家庭',
    image: DEFAULT_SERVICE_IMAGE,
    galleryImages: [DEFAULT_SERVICE_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: false,
    status: 'inactive'
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function inferCategory(service) {
  if (service.category) {
    return service.category;
  }

  const text = `${service.title || ''} ${service.summary || ''}`;

  if (
    text.includes('空调') ||
    text.includes('洗衣机') ||
    text.includes('油烟机') ||
    text.includes('家电')
  ) {
    return '家电清洗';
  }

  if (text.includes('宠')) {
    return '宠物保洁';
  }

  if (text.includes('深度')) {
    return '深度保洁';
  }

  if (text.includes('搬家') || text.includes('开荒')) {
    return '搬家开荒';
  }

  return '家政保洁';
}

function normalizeService(service) {
  const image = !service.image || BROKEN_LOCAL_IMAGES.includes(service.image)
    ? DEFAULT_SERVICE_IMAGE
    : service.image;
  const galleryImages = (Array.isArray(service.galleryImages) ? service.galleryImages : [image])
    .map((item) => String(item || '').trim())
    .filter(Boolean);
  const videos = (Array.isArray(service.videos) ? service.videos : [])
    .map((item) => String(item || '').trim())
    .filter(Boolean);

  return {
    ...service,
    image,
    galleryImages: galleryImages.length ? galleryImages : [image],
    videos,
    imageCount: service.imageCount || galleryImages.length || 1,
    videoCount: service.videoCount || videos.length,
    category: inferCategory(service)
  };
}

function getServices() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached.map(normalizeService));
  }

  const initialServices = DEFAULT_SERVICES.map(normalizeService);
  wx.setStorageSync(STORAGE_KEY, clone(initialServices));
  return clone(initialServices);
}

function saveServices(services) {
  wx.setStorageSync(STORAGE_KEY, clone(services.map(normalizeService)));
}

function getServiceById(id) {
  return getServices().find((item) => item.id === id);
}

function getHomeServices(limit = 2) {
  return getServices()
    .filter((item) => item.status === 'active' && item.showOnHome)
    .slice(0, limit);
}

function getServiceCategories() {
  const categories = [];

  getServices().forEach((service) => {
    const categoryName = inferCategory(service);
    const existingCategory = categories.find((item) => item.name === categoryName);

    if (existingCategory) {
      existingCategory.items.push(service);
      return;
    }

    categories.push({
      name: categoryName,
      desc: `${categoryName}服务`,
      items: [service]
    });
  });

  return categories;
}

function createService(service) {
  const services = getServices();
  const nextService = normalizeService({
    id: `service-${Date.now()}`,
    title: '新服务',
    category: '家政保洁',
    summary: '待补充服务简介',
    priceText: '¥0 起',
    desc: '请补充服务说明。',
    metaText: '支持预约',
    tag: '新品',
    image: DEFAULT_SERVICE_IMAGE,
    galleryImages: [DEFAULT_SERVICE_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
    ...service,
    updatedAt: Date.now()
  });

  services.unshift(nextService);
  saveServices(services);
  return nextService;
}

function updateService(id, patch) {
  const services = getServices();
  let updatedService = null;

  const nextServices = services.map((item) => {
    if (item.id !== id) {
      return item;
    }

    updatedService = normalizeService({
      ...item,
      ...patch,
      updatedAt: Date.now()
    });

    return updatedService;
  });

  saveServices(nextServices);
  return updatedService;
}

function toggleServiceStatus(id) {
  const current = getServiceById(id);
  if (!current) {
    return null;
  }

  const nextStatus = current.status === 'active' ? 'inactive' : 'active';
  return updateService(id, { status: nextStatus });
}

module.exports = {
  getServices,
  getServiceById,
  getHomeServices,
  getServiceCategories,
  createService,
  updateService,
  toggleServiceStatus
};
