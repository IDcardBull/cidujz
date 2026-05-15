const mediaUploader = require('../../media-uploader');

Page({
  data: {
    productId: '',
    form: {
      title: '',
      category: '冰箱',
      price: '',
      originalPrice: '',
      tag: '特价机',
      inventoryText: '',
      image: '',
      galleryImages: [],
      videos: [],
      paramsText: '',
      warrantyText: '',
      deliveryRangeText: '',
      showOnHome: false
    },
    currentStatus: 'inactive',
    categoryOptions: [],
    tagOptions: [],
    categoryIndex: 0,
    tagIndex: 0,
    uploadingImages: false,
    uploadingVideo: false
  },
  onLoad(options) {
    const productStore = require('../../product-store');
    this.setData({
      categoryOptions: productStore.PRODUCT_CATEGORIES,
      tagOptions: productStore.PRODUCT_TAGS
    });
    if (options.id) {
      this.setData({ productId: options.id });
    }
  },
  onShow() {
    this.loadProduct();
  },
  async loadProduct() {
    const configService = require('../../config-service');
    const product = await configService.getProductDetail(this.data.productId);
    if (!product) {
      wx.showToast({ title: '商品不存在', icon: 'none' });
      setTimeout(() => {
        wx.navigateBack({ delta: 1 });
      }, 600);
      return;
    }
    const primaryTag = product.tags && product.tags.length ? product.tags[0] : '特价机';
    const categoryIndex = Math.max(this.data.categoryOptions.indexOf(product.category), 0);
    const tagIndex = Math.max(this.data.tagOptions.indexOf(primaryTag), 0);
    this.setData({
      currentStatus: product.status,
      categoryIndex,
      tagIndex,
      form: {
        title: product.title,
        category: product.category,
        price: product.price,
        originalPrice: product.originalPrice,
        tag: primaryTag,
        inventoryText: product.inventoryText,
        image: product.image,
        galleryImages: product.galleryImages || (product.image ? [product.image] : []),
        videos: product.videos || [],
        paramsText: product.paramsText,
        warrantyText: product.warrantyText,
        deliveryRangeText: product.deliveryRangeText,
        showOnHome: product.showOnHome
      }
    });
  },
  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    this.setData({
      [`form.${field}`]: event.detail.value
    });
  },
  handleCategoryChange(event) {
    const categoryIndex = Number(event.detail.value);
    this.setData({
      categoryIndex,
      'form.category': this.data.categoryOptions[categoryIndex]
    });
  },
  handleTagChange(event) {
    const tagIndex = Number(event.detail.value);
    this.setData({
      tagIndex,
      'form.tag': this.data.tagOptions[tagIndex]
    });
  },
  handleSwitchChange(event) {
    this.setData({
      'form.showOnHome': event.detail.value
    });
  },
  async chooseProductImages() {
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
      const uploaded = await mediaUploader.chooseAndUploadImages({
        count: remainCount,
        folder: 'product/images'
      });
      const nextGalleryImages = [...this.data.form.galleryImages, ...uploaded.map((item) => item.fileID)];
      this.setData({
        'form.galleryImages': nextGalleryImages,
        'form.image': nextGalleryImages[0] || this.data.form.image
      });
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
  removeProductImage(event) {
    const { index } = event.currentTarget.dataset;
    const productStore = require('../../product-store');
    const nextGalleryImages = this.data.form.galleryImages.filter((_, itemIndex) => itemIndex !== Number(index));
    this.setData({
      'form.galleryImages': nextGalleryImages,
      'form.image': nextGalleryImages[0] || productStore.DEFAULT_PRODUCT_IMAGE
    });
  },
  previewProductImage(event) {
    const { url } = event.currentTarget.dataset;
    if (!url) {
      return;
    }
    wx.previewImage({
      current: url,
      urls: this.data.form.galleryImages.length ? this.data.form.galleryImages : [url]
    });
  },
  async chooseProductVideo() {
    if (this.data.uploadingVideo) {
      return;
    }
    this.setData({ uploadingVideo: true });
    try {
      const uploaded = await mediaUploader.chooseAndUploadVideo({
        folder: 'product/videos',
        maxDuration: 120
      });
      if (!uploaded) {
        return;
      }
      this.setData({
        'form.videos': [...this.data.form.videos, uploaded.fileID]
      });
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
  removeProductVideo(event) {
    const { index } = event.currentTarget.dataset;
    this.setData({
      'form.videos': this.data.form.videos.filter((_, itemIndex) => itemIndex !== Number(index))
    });
  },
  async saveProduct() {
    const { productId, form } = this.data;
    const configService = require('../../config-service');
    const productStore = require('../../product-store');
    const galleryImages = form.galleryImages.length ? form.galleryImages : [form.image || productStore.DEFAULT_PRODUCT_IMAGE];
    await configService.saveProductItem({
      id: productId,
      title: form.title,
      category: form.category,
      price: form.price,
      originalPrice: form.originalPrice,
      tags: [form.tag, '库存有限'],
      inventoryText: form.inventoryText,
      image: galleryImages[0] || productStore.DEFAULT_PRODUCT_IMAGE,
      galleryImages,
      videos: form.videos,
      paramsText: form.paramsText,
      warrantyText: form.warrantyText,
      deliveryRangeText: form.deliveryRangeText,
      shippingText: form.deliveryRangeText,
      desc: form.paramsText,
      imageCount: galleryImages.length,
      videoCount: form.videos.length,
      showOnHome: form.showOnHome,
      status: this.data.currentStatus
    });
    wx.showToast({ title: '商品已保存', icon: 'success' });
    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 500);
  },
  async handleToggleStatus() {
    const configService = require('../../config-service');
    const updated = await configService.toggleProductItemStatus(this.data.productId);
    if (!updated) {
      return;
    }
    const primaryTag = updated.tags && updated.tags.length ? updated.tags[0] : this.data.form.tag;
    this.setData({
      currentStatus: updated.status,
      'form.tag': primaryTag
    });
    wx.showToast({
      title: updated.status === 'active' ? '商品已重新上架' : '商品已下架',
      icon: 'none'
    });
  }
});
