Page({
  data: {
    activities: [],
    expandedActivityId: '',
    bannerTargetTypeOptions: [
      { value: 'service_category', label: '服务分类' },
      { value: 'mall', label: '商城首页' },
      { value: 'mall_category', label: '商城分类' },
      { value: 'mall_tag', label: '商城标签' }
    ],
    bannerTargetValueOptions: {
      service_category: ['家政保洁', '家电清洗', '宠物保洁', '深度保洁', '搬家开荒'],
      mall_category: ['全部', '冰箱', '洗衣机', '空调', '电视', '厨卫', '小家电'],
      mall_tag: ['全部', '特价机', '样机', '尾货机', '磕碰机', '库存有限']
    },
    bannerThemeOptions: ['warm', 'cool', 'accent']
  },
  onShow() {
    this.loadActivities();
  },
  async loadActivities() {
    const configService = require('../../config-service');
    try {
      const services = await configService.listServices();
      const products = await configService.listProducts();
      const serviceMap = Object.fromEntries(services.map((item) => [item.id, item.title]));
      const productMap = Object.fromEntries(products.map((item) => [item.id, item.title]));
      const activities = (await configService.listActivities()).map((activity) => {
      const targetTitles = activity.targetIds.map((id) => serviceMap[id] || productMap[id]).filter(Boolean);
      const targetValueOptions = this.getTargetValueOptions(activity.bannerTargetType);
      return {
        ...activity,
        targetText: targetTitles.join('、') || '未绑定对象',
        countText: `${targetTitles.length} 个服务/商品`,
        targetTypeLabel: this.getTargetTypeLabel(activity.bannerTargetType),
        themeLabel: this.getThemeLabel(activity.bannerTheme),
        targetValueOptions,
        showTargetValue: activity.bannerTargetType !== 'mall',
        bannerThemeIndex: Math.max(this.data.bannerThemeOptions.indexOf(activity.bannerTheme), 0),
        bannerTargetTypeIndex: Math.max(this.data.bannerTargetTypeOptions.findIndex((item) => item.value === activity.bannerTargetType), 0),
        bannerTargetValueIndex: Math.max(targetValueOptions.indexOf(activity.bannerTargetValue), 0),
        isExpanded: this.data.expandedActivityId === activity.id
      };
    });
    this.setData({ activities });
    } catch (error) {
      wx.showToast({ title: error.message || 'Banner 加载失败', icon: 'none' });
    }
  },
  getTargetTypeLabel(value) {
    const matched = this.data.bannerTargetTypeOptions.find((item) => item.value === value);
    return matched ? matched.label : '未设置';
  },
  getThemeLabel(value) {
    if (value === 'cool') {
      return '冷色服务';
    }
    if (value === 'accent') {
      return '商城橙金';
    }
    return '暖色推荐';
  },
  getTargetValueOptions(type) {
    return this.data.bannerTargetValueOptions[type] || [];
  },
  async handleCreateActivity() {
    const configService = require('../../config-service');
    const created = await configService.saveActivityItem({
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
      targetIds: []
    });
    this.setData({
      expandedActivityId: created.id
    });
    this.loadActivities();
    wx.showToast({ title: '已新建 Banner', icon: 'success' });
  },
  handleToggleExpand(event) {
    const { id } = event.currentTarget.dataset;
    this.setData({
      expandedActivityId: this.data.expandedActivityId === id ? '' : id
    });
    this.loadActivities();
  },
  async handleToggleStatus(event) {
    const { id } = event.currentTarget.dataset;
    const configService = require('../../config-service');
    await configService.toggleActivityItemStatus(id);
    this.loadActivities();
  },
  handleBannerInput(event) {
    const { id, field } = event.currentTarget.dataset;
    const value = event.detail.value;
    this.updateBannerField(id, { [field]: value });
  },
  handleBannerThemeChange(event) {
    const { id } = event.currentTarget.dataset;
    const bannerTheme = this.data.bannerThemeOptions[Number(event.detail.value)] || 'warm';
    this.updateBannerField(id, { bannerTheme });
  },
  handleBannerTargetTypeChange(event) {
    const { id } = event.currentTarget.dataset;
    const bannerTargetType = this.data.bannerTargetTypeOptions[Number(event.detail.value)].value;
    const nextValueOptions = this.getTargetValueOptions(bannerTargetType);
    this.updateBannerField(id, {
      bannerTargetType,
      bannerTargetValue: bannerTargetType === 'mall' ? '' : (nextValueOptions[0] || '')
    });
  },
  handleBannerTargetValueChange(event) {
    const { id } = event.currentTarget.dataset;
    const activity = this.data.activities.find((item) => item.id === id);
    if (!activity) {
      return;
    }
    const options = this.getTargetValueOptions(activity.bannerTargetType);
    const bannerTargetValue = options[Number(event.detail.value)] || '';
    this.updateBannerField(id, { bannerTargetValue });
  },
  updateBannerField(id, patch) {
    const configService = require('../../config-service');
    const current = this.data.activities.find((item) => item.id === id);
    if (!current) {
      return;
    }
    configService.saveActivityItem({ ...current, ...patch }).then(() => {
      this.loadActivities();
    }).catch((error) => {
      wx.showToast({ title: error.message || '保存失败', icon: 'none' });
    });
  }
});
