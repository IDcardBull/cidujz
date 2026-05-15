const mediaUploader = require('../../media-uploader');

function buildSpecOption(label = '', price = '') {
  return {
    id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    price,
  };
}

function buildAddonOption(label = '', price = '') {
  return {
    id: `addon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    price,
  };
}

function normalizeOptionList(items = []) {
  return items.map((item) => ({
    id: item.id,
    label: String(item.label || '').trim(),
    price: Number(item.price || 0) || 0,
  })).filter((item) => item.label);
}

function buildPriceText(specOptions = [], fallback = '¥0 起') {
  if (!specOptions.length) {
    return fallback;
  }
  const minPrice = Math.min(...specOptions.map((item) => Number(item.price || 0) || 0));
  return `¥${minPrice} 起`;
}

Page({
  data: {
    form: {
      title: '',
      category: '家政保洁',
      priceText: '¥0 起',
      desc: '',
      metaText: '支持预约',
      tag: '新品',
      showOnHome: true,
      image: '/images/default-goods-image.png',
      galleryImages: [],
      videos: [],
      specOptions: [buildSpecOption('2小时', '99')],
      addonOptions: [buildAddonOption('擦玻璃', '30')]
    },
    categoryOptions: ['家政保洁', '家电清洗', '宠物保洁', '深度保洁', '搬家开荒'],
    tagOptions: ['新品', '热销', '高频', '主推', '养宠家庭'],
    categoryIndex: 0,
    tagIndex: 0,
    uploadingImages: false,
    uploadingVideo: false
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    let value = event.detail.value;
    if (field === 'desc') {
      value = value.slice(0, 60);
    }
    this.setData({ [`form.${field}`]: value });
  },
  handleSpecInput(event) {
    const { index, field } = event.currentTarget.dataset;
    this.setData({ [`form.specOptions[${Number(index)}].${field}`]: event.detail.value });
  },
  addSpecOption() {
    this.setData({ 'form.specOptions': [...this.data.form.specOptions, buildSpecOption()] });
  },
  removeSpecOption(event) {
    const { index } = event.currentTarget.dataset;
    const specOptions = this.data.form.specOptions.filter((_, itemIndex) => itemIndex !== Number(index));
    this.setData({ 'form.specOptions': specOptions.length ? specOptions : [buildSpecOption()] });
  },
  handleAddonInput(event) {
    const { index, field } = event.currentTarget.dataset;
    this.setData({ [`form.addonOptions[${Number(index)}].${field}`]: event.detail.value });
  },
  addAddonOption() {
    this.setData({ 'form.addonOptions': [...this.data.form.addonOptions, buildAddonOption()] });
  },
  removeAddonOption(event) {
    const { index } = event.currentTarget.dataset;
    const addonOptions = this.data.form.addonOptions.filter((_, itemIndex) => itemIndex !== Number(index));
    this.setData({ 'form.addonOptions': addonOptions.length ? addonOptions : [buildAddonOption()] });
  },
  handleCategoryChange(event) {
    const categoryIndex = Number(event.detail.value);
    this.setData({ categoryIndex, 'form.category': this.data.categoryOptions[categoryIndex] });
  },
  handleTagChange(event) {
    const tagIndex = Number(event.detail.value);
    this.setData({ tagIndex, 'form.tag': this.data.tagOptions[tagIndex] });
  },
  handleSwitchChange(event) {
    this.setData({ 'form.showOnHome': event.detail.value });
  },
  async chooseServiceImages() {
    if (this.data.uploadingImages) {
      return;
    }
    this.setData({ uploadingImages: true });
    try {
      const remainCount = Math.max(9 - this.data.form.galleryImages.length, 0);
      if (!remainCount) {
        wx.showToast({ title: '最多上传 9 张图片', icon: 'none' });
        return;
      }
      const uploaded = await mediaUploader.chooseAndUploadImages({ count: remainCount, folder: 'service/images' });
      const nextGalleryImages = [...this.data.form.galleryImages, ...uploaded.map((item) => item.fileID)];
      this.setData({ 'form.galleryImages': nextGalleryImages, 'form.image': nextGalleryImages[0] || '/images/default-goods-image.png' });
      wx.showToast({ title: '图片上传成功', icon: 'success' });
    } catch (error) {
      if (!String(error.errMsg || error.message || '').includes('cancel')) {
        wx.showToast({ title: '图片上传失败', icon: 'none' });
      }
    } finally {
      wx.hideLoading();
      this.setData({ uploadingImages: false });
    }
  },
  removeServiceImage(event) {
    const { index } = event.currentTarget.dataset;
    const nextGalleryImages = this.data.form.galleryImages.filter((_, itemIndex) => itemIndex !== Number(index));
    this.setData({ 'form.galleryImages': nextGalleryImages, 'form.image': nextGalleryImages[0] || '/images/default-goods-image.png' });
  },
  previewServiceImage(event) {
    const { url } = event.currentTarget.dataset;
    if (!url) {
      return;
    }
    wx.previewImage({ current: url, urls: this.data.form.galleryImages.length ? this.data.form.galleryImages : [url] });
  },
  async chooseServiceVideo() {
    if (this.data.uploadingVideo) {
      return;
    }
    this.setData({ uploadingVideo: true });
    try {
      const uploaded = await mediaUploader.chooseAndUploadVideo({ folder: 'service/videos', maxDuration: 120 });
      if (!uploaded) {
        return;
      }
      this.setData({ 'form.videos': [...this.data.form.videos, uploaded.fileID] });
      wx.showToast({ title: '视频上传成功', icon: 'success' });
    } catch (error) {
      if (!String(error.errMsg || error.message || '').includes('cancel')) {
        wx.showToast({ title: '视频上传失败', icon: 'none' });
      }
    } finally {
      wx.hideLoading();
      this.setData({ uploadingVideo: false });
    }
  },
  removeServiceVideo(event) {
    const { index } = event.currentTarget.dataset;
    this.setData({ 'form.videos': this.data.form.videos.filter((_, itemIndex) => itemIndex !== Number(index)) });
  },
  async createService(event) {
    const { mode } = event.currentTarget.dataset;
    const { form } = this.data;
    if (!form.title.trim()) {
      wx.showToast({ title: '请先填写服务名称', icon: 'none' });
      return;
    }
    const configService = require('../../config-service');
    const galleryImages = form.galleryImages.length ? form.galleryImages : ['/images/default-goods-image.png'];
    const specOptions = normalizeOptionList(form.specOptions || []);
    const addonOptions = normalizeOptionList(form.addonOptions || []);

    if (!specOptions.length) {
      wx.showToast({ title: '请至少配置一个服务规格', icon: 'none' });
      return;
    }

    const invalidSpec = specOptions.find((item) => item.price < 0);
    if (invalidSpec) {
      wx.showToast({ title: '服务规格价格不能小于0', icon: 'none' });
      return;
    }

    const invalidAddon = addonOptions.find((item) => item.price < 0);
    if (invalidAddon) {
      wx.showToast({ title: '附加服务价格不能小于0', icon: 'none' });
      return;
    }

    await configService.saveServiceItem({ ...form, specOptions, addonOptions, priceText: buildPriceText(specOptions, form.priceText), id: `service-${Date.now()}`, summary: form.desc.slice(0, 18) || '待补充服务简介', desc: form.desc.slice(0, 60), image: galleryImages[0], galleryImages, imageCount: galleryImages.length, videoCount: form.videos.length, status: mode === 'draft' ? 'inactive' : 'active' });
    wx.showToast({ title: mode === 'draft' ? '草稿已保存' : '服务已上架', icon: 'success' });
    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 500);
  }
});
