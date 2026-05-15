Page({
  data: {
    activeIndex: 0,
    categories: [],
    productCategoryOptions: [],
    productTagOptions: [],
    selectedProductCategory: '全部',
    selectedProductTag: '全部'
  },
  onShow() {
    this.loadCategories();
  },
  async loadCategories() {
    const configService = require('../../config-service');
    const productStore = require('../../product-store');
    const selectedCategory = wx.getStorageSync('cdjz_selected_category');
    const savedFilter = wx.getStorageSync('cdjz_product_filter') || {};

    try {
      const [services, products] = await Promise.all([
        configService.listServices(),
        configService.listProducts()
      ]);

      const groupedServices = services.reduce((map, item) => {
        const key = item.category || '家政保洁';
        if (!map[key]) {
          map[key] = [];
        }
        map[key].push(item);
        return map;
      }, {});

      const serviceCategories = Object.keys(groupedServices)
        .map((name) => {
          const activeItems = groupedServices[name]
            .filter((item) => item.status === 'active')
            .map((item) => ({
              id: item.id,
              title: item.title,
              desc: item.desc,
              price: item.priceText,
              image: item.image,
              type: 'service',
              itemTag: item.tag || '',
              originalPrice: '',
              summary: item.summary || ''
            }));
          return {
            name,
            desc: `${activeItems.length} 个服务`,
            items: activeItems,
            countText: `${activeItems.length}`
          };
        })
        .filter((category) => category.items.length);

      const allActiveProducts = products.filter((item) => item.status === 'active');
    const productCategoryOptions = ['全部', ...productStore.PRODUCT_CATEGORIES];
    const productTagOptions = ['全部', ...productStore.PRODUCT_TAGS];
    const selectedProductCategory = productCategoryOptions.includes(savedFilter.category) ? savedFilter.category : '全部';
    const selectedProductTag = productTagOptions.includes(savedFilter.tag) ? savedFilter.tag : '全部';

    const filteredProducts = allActiveProducts.filter((item) => {
      const matchCategory = selectedProductCategory === '全部' || item.category === selectedProductCategory;
      const matchTag = selectedProductTag === '全部' || item.tags.includes(selectedProductTag);
      return matchCategory && matchTag;
    });

    const productItems = filteredProducts.map((item) => ({
      id: item.id,
      title: item.title,
      desc: `${item.category} · ${item.tags.join(' / ')}`,
      price: item.price,
      originalPrice: item.originalPrice || '',
      image: item.image,
      type: 'product',
      itemTag: item.tags[0] || '',
      summary: item.summary || ''
    }));

    const categories = [...serviceCategories];
    categories.push({
      name: '家电回收',
      desc: '旧机回收 / 上门估价',
      countText: '1',
      items: [
        {
          id: 'recycle-entry',
          title: '旧家电回收',
          desc: '支持空调、冰箱、洗衣机、电视等旧机回收，先填写信息再安排上门。',
          price: '免费估价',
          originalPrice: '',
          image: '',
          type: 'recycle',
          itemTag: '上门估价',
          summary: '填写回收信息后安排上门'
        }
      ]
    });
    if (allActiveProducts.length) {
      categories.push({
        name: '特价家电',
        desc: `${productItems.length} / ${allActiveProducts.length} 个商品`,
        countText: `${productItems.length}`,
        items: productItems,
        rawCount: allActiveProducts.length
      });
    }

    let activeIndex = categories.length ? Math.min(this.data.activeIndex, categories.length - 1) : 0;
    if (selectedCategory) {
      const matchedIndex = categories.findIndex((item) => item.name === selectedCategory);
      if (matchedIndex !== -1) {
        activeIndex = matchedIndex;
      }
      wx.removeStorageSync('cdjz_selected_category');
    }

    this.setData({
      categories,
      activeIndex,
      productCategoryOptions,
      productTagOptions,
      selectedProductCategory,
      selectedProductTag
    });
    } catch (error) {
      console.error('分类数据加载失败', error);
      wx.showToast({ title: error.message || '分类数据加载失败', icon: 'none' });
    }
  },
  setActiveCategory(e) {
    this.setData({
      activeIndex: e.currentTarget.dataset.index
    });
  },
  handleProductCategoryFilter(e) {
    const category = e.currentTarget.dataset.value;
    this.setData({
      selectedProductCategory: category
    }, () => {
      wx.setStorageSync('cdjz_product_filter', {
        category: this.data.selectedProductCategory,
        tag: this.data.selectedProductTag
      });
      this.loadCategories();
    });
  },
  handleProductTagFilter(e) {
    const tag = e.currentTarget.dataset.value;
    this.setData({
      selectedProductTag: tag
    }, () => {
      wx.setStorageSync('cdjz_product_filter', {
        category: this.data.selectedProductCategory,
        tag: this.data.selectedProductTag
      });
      this.loadCategories();
    });
  },
  handleItemTap(e) {
    const { type, id } = e.currentTarget.dataset;
    if (type === 'product') {
      wx.navigateTo({ url: `/pages/product/detail?id=${id}` });
      return;
    }
    if (type === 'recycle') {
      wx.navigateTo({ url: '/pages/recycle/create' });
      return;
    }
    wx.navigateTo({ url: `/pages/service/detail?id=${id}` });
  }
});
