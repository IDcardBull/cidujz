Page({
  data: {
    product: null,
    address: null,
    buying: false,
    cartCount: 0,
    reviewSummary: {
      total: 0,
      averageText: '0.0',
      goodRateText: '0%'
    },
    reviewPreview: []
  },
  onLoad(options) {
    this.loadProduct(options.id);
  },
  onShow() {
    if (this.data.product && this.data.product.id) {
      this.loadProduct(this.data.product.id);
    }
    this.loadAddress();
    this.loadCartCount();
  },
  async loadProduct(productId) {
    const configService = require('../../config-service');
    const publicReviewStore = require('../../public-review-store');
    try {
      const product = productId ? await configService.getProductDetail(productId) : null;
      if (!product) {
        wx.showToast({ title: '商品不存在', icon: 'none' });
        return;
      }
      const reviewResult = await publicReviewStore.getTargetReviews('product', product.id);
      this.setData({
        product,
        reviewSummary: reviewResult.summary,
        reviewPreview: reviewResult.reviews.slice(0, 2)
      });
    } catch (error) {
      wx.showToast({ title: error.message || '商品加载失败', icon: 'none' });
    }
  },
  loadAddress() {
    const addressStore = require('../../address-store');
    this.setData({
      address: addressStore.getDefaultAddress()
    });
  },
  loadCartCount() {
    const cartStore = require('../../cart-store');
    this.setData({
      cartCount: cartStore.getCartCount()
    });
  },
  goToAddressEdit() {
    wx.navigateTo({ url: '/pages/address/edit' });
  },
  goToCart() {
    wx.navigateTo({ url: '/pages/cart/index' });
  },
  goToReviews() {
    const product = this.data.product;
    if (!product) {
      return;
    }
    wx.navigateTo({
      url: `/pages/reviews/index?type=product&targetId=${product.id}&title=${encodeURIComponent(product.title + '评价')}`
    });
  },
  handleAddToCart() {
    if (!this.data.product) {
      return;
    }
    const cartStore = require('../../cart-store');
    cartStore.addToCart(this.data.product, 1);
    this.loadCartCount();
    wx.showToast({ title: '已加入购物车', icon: 'success' });
  },
  async handleBuyNow() {
    if (this.data.buying || !this.data.product) {
      return;
    }

    const paymentService = require('../../payment-service');
    const orderService = require('../../order-service');
    const addressStore = require('../../address-store');
    const profileStore = require('../../profile-store');
    const { product, address } = this.data;
    const profile = profileStore.getProfile();

    if (!address) {
      wx.showToast({ title: '请先添加收货地址', icon: 'none' });
      return;
    }
    if (!addressStore.isAddressSupported(address, 'product')) {
      const communityStore = require('../../community-store');
      wx.showToast({ title: communityStore.getUnsupportedText('product'), icon: 'none' });
      return;
    }
    if (!address.contactName) {
      wx.showToast({ title: '请先补充联系人', icon: 'none' });
      return;
    }
    if (!address.phone && !profile.phone) {
      wx.showToast({ title: '请先补充联系电话', icon: 'none' });
      return;
    }

    const addressText = addressStore.buildAddressText(address);
    const contactText = addressStore.buildContactText({
      contactName: address.contactName,
      phone: address.phone || profile.phone || ''
    });

    this.setData({ buying: true });

    const order = await orderService.createOrder({
      type: 'product',
      targetId: product.id,
      status: 'pending_payment',
      amountText: product.price,
      scheduleText: '预计 24 小时内配送',
      addressText,
      contactText,
      remark: product.shippingText || '配送后如需安装会提前联系',
      addressId: address.id,
      communityId: address.communityId,
      locationName: address.locationName || '',
      locationAddress: address.locationAddress || '',
      latitude: address.latitude,
      longitude: address.longitude
    });

    try {
      const paymentResult = await paymentService.payOrder(order);
      const paidOrder = await orderService.payMyOrder(order.id, paymentResult);
      wx.showToast({ title: '支付成功，订单已创建', icon: 'success' });
      setTimeout(() => {
        wx.navigateTo({
          url: `/pages/order/product-detail?orderId=${(paidOrder || order).id}`
        });
      }, 400);
    } catch (error) {
      console.error('商品立即购买支付失败或取消', error);
      wx.showToast({ title: '支付未完成，可稍后重试', icon: 'none' });
    } finally {
      this.setData({ buying: false });
    }
  }
});
