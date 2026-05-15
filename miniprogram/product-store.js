const STORAGE_KEY = 'cdjz_products';

const PRODUCT_CATEGORIES = ['冰箱', '洗衣机', '空调', '电视', '厨卫', '小家电'];
const PRODUCT_TAGS = ['特价机', '样机', '尾货机', '磕碰机', '库存有限'];
const DEFAULT_PRODUCT_IMAGE = '/images/default-goods-image.png';

const DEFAULT_PRODUCTS = [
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
    galleryImages: [DEFAULT_PRODUCT_IMAGE, DEFAULT_PRODUCT_IMAGE],
    videos: [DEFAULT_PRODUCT_IMAGE, DEFAULT_PRODUCT_IMAGE],
    imageCount: 4,
    videoCount: 2,
    showOnHome: true,
    status: 'active'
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
    videos: [DEFAULT_PRODUCT_IMAGE],
    imageCount: 5,
    videoCount: 1,
    showOnHome: true,
    status: 'active'
  },
  {
    id: 'product-3',
    title: '二手洗衣机',
    category: '洗衣机',
    summary: '尾货机 · 待整理上新',
    price: '¥699',
    originalPrice: '¥999',
    tags: ['尾货机', '库存有限'],
    inventoryText: '1 台',
    shippingText: '暂不展示',
    deliveryRangeText: '当前待整理，暂未开放配送。',
    paramsText: '波轮 / 8kg / 家用 / 成色一般',
    warrantyText: '暂未开放保修承诺，成交前请先确认。',
    desc: '波轮 / 8kg / 家用 / 成色一般',
    image: DEFAULT_PRODUCT_IMAGE,
    galleryImages: [DEFAULT_PRODUCT_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: false,
    status: 'inactive'
  },
  {
    id: 'product-4',
    title: '方太燃气灶套餐',
    category: '厨卫',
    summary: '磕碰机 · 功能正常',
    price: '¥899',
    originalPrice: '¥1499',
    tags: ['磕碰机', '库存有限'],
    inventoryText: '2 台',
    shippingText: '支持送货入户',
    deliveryRangeText: '景德镇主城区送货入户，安装需另约时间。',
    paramsText: '双灶 / 天然气款 / 钢化面板 / 带熄火保护',
    warrantyText: '整机保修 60 天，运输破损可协助处理。',
    desc: '双灶 / 天然气款 / 钢化面板 / 带熄火保护',
    image: DEFAULT_PRODUCT_IMAGE,
    galleryImages: [DEFAULT_PRODUCT_IMAGE, DEFAULT_PRODUCT_IMAGE],
    videos: [DEFAULT_PRODUCT_IMAGE],
    imageCount: 3,
    videoCount: 1,
    showOnHome: false,
    status: 'active'
  }
];

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function inferCategory(product) {
  if (PRODUCT_CATEGORIES.includes(product.category)) {
    return product.category;
  }
  const text = `${product.title || ''} ${product.summary || ''}`;
  if (text.includes('冰箱')) {
    return '冰箱';
  }
  if (text.includes('洗衣机')) {
    return '洗衣机';
  }
  if (text.includes('空调')) {
    return '空调';
  }
  if (text.includes('电视')) {
    return '电视';
  }
  if (text.includes('灶') || text.includes('热水器') || text.includes('油烟机') || text.includes('马桶') || text.includes('厨卫')) {
    return '厨卫';
  }
  return '小家电';
}

function normalizeTags(tags) {
  const normalized = (Array.isArray(tags) ? tags : String(tags || '').split(/[、,，/\s]+/))
    .map((item) => String(item || '').trim())
    .filter(Boolean)
    .filter((item, index, array) => array.indexOf(item) === index);

  if (!normalized.length) {
    return ['库存有限'];
  }

  return normalized.slice(0, 4);
}

function normalizeGalleryImages(images, fallbackImage) {
  const normalized = (Array.isArray(images) ? images : [images])
    .map((item) => String(item || '').trim())
    .filter(Boolean);

  if (normalized.length) {
    return normalized;
  }

  return [fallbackImage || DEFAULT_PRODUCT_IMAGE];
}

function normalizeVideos(videos) {
  return (Array.isArray(videos) ? videos : [])
    .map((item) => String(item || '').trim())
    .filter(Boolean);
}

function normalizeProduct(product) {
  const nextTags = normalizeTags(product.tags);
  const image = product.image || DEFAULT_PRODUCT_IMAGE;
  const galleryImages = normalizeGalleryImages(product.galleryImages, image);
  const videos = normalizeVideos(product.videos);
  const paramsText = product.paramsText || product.desc || '请补充商品参数';
  const deliveryRangeText = product.deliveryRangeText || product.shippingText || '支持景德镇市区配送';
  const warrantyText = product.warrantyText || '以到店沟通为准';

  return {
    ...product,
    category: inferCategory(product),
    tags: nextTags,
    image,
    galleryImages,
    videos,
    paramsText,
    warrantyText,
    deliveryRangeText,
    shippingText: product.shippingText || deliveryRangeText,
    desc: product.desc || paramsText,
    summary: product.summary || nextTags.join(' · '),
    imageCount: product.imageCount || galleryImages.length,
    videoCount: product.videoCount || videos.length
  };
}

function getProducts() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  if (Array.isArray(cached)) {
    return clone(cached.map(normalizeProduct));
  }
  const initialProducts = DEFAULT_PRODUCTS.map(normalizeProduct);
  wx.setStorageSync(STORAGE_KEY, clone(initialProducts));
  return clone(initialProducts);
}

function saveProducts(products) {
  wx.setStorageSync(STORAGE_KEY, clone(products.map(normalizeProduct)));
}

function getProductById(id) {
  return getProducts().find((item) => item.id === id);
}

function getHomeProducts(limit = 2) {
  return getProducts()
    .filter((item) => item.status === 'active' && item.showOnHome)
    .slice(0, limit);
}

function createProduct(product) {
  const products = getProducts();
  const nextProduct = normalizeProduct({
    id: `product-${Date.now()}`,
    title: '新商品',
    category: '冰箱',
    summary: '待补充商品简介',
    price: '¥0',
    originalPrice: '¥0',
    tags: ['库存有限'],
    inventoryText: '1 台',
    shippingText: '支持同城配送',
    deliveryRangeText: '支持景德镇市区配送',
    paramsText: '请补充商品参数',
    warrantyText: '以到店沟通为准',
    desc: '请补充商品参数',
    image: DEFAULT_PRODUCT_IMAGE,
    galleryImages: [DEFAULT_PRODUCT_IMAGE],
    videos: [],
    imageCount: 1,
    videoCount: 0,
    showOnHome: true,
    status: 'active',
    ...product,
    updatedAt: Date.now()
  });
  products.unshift(nextProduct);
  saveProducts(products);
  return nextProduct;
}

function updateProduct(id, patch) {
  const products = getProducts();
  let updatedProduct = null;
  const nextProducts = products.map((item) => {
    if (item.id !== id) {
      return item;
    }
    updatedProduct = normalizeProduct({
      ...item,
      ...patch,
      updatedAt: Date.now()
    });
    return updatedProduct;
  });
  saveProducts(nextProducts);
  return updatedProduct;
}

function toggleProductStatus(id) {
  const current = getProductById(id);
  if (!current) {
    return null;
  }
  const nextStatus = current.status === 'active' ? 'inactive' : 'active';
  return updateProduct(id, { status: nextStatus });
}

module.exports = {
  PRODUCT_CATEGORIES,
  PRODUCT_TAGS,
  DEFAULT_PRODUCT_IMAGE,
  getProducts,
  getProductById,
  getHomeProducts,
  createProduct,
  updateProduct,
  toggleProductStatus
};
