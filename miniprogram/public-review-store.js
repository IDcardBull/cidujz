function buildStars(rating = 5) {
  return [1, 2, 3, 4, 5].map((value) => ({
    id: value,
    filled: value <= rating
  }));
}

function normalizeReview(item = {}) {
  const rating = Number(item.rating || 5) || 5;
  return {
    ...item,
    rating,
    ratingText: `${rating}.0 分`,
    stars: buildStars(rating),
    tags: Array.isArray(item.tags) ? item.tags : ['真实评价']
  };
}

function formatDateText(timestamp) {
  if (!timestamp) {
    return '';
  }
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function mapOrderToReview(order = {}, index = 0) {
  const rating = Number(order.reviewRating || 5) || 5;
  return {
    id: order.id || `local-review-${index + 1}`,
    orderId: order.id || '',
    nickname: order.contactText ? String(order.contactText).split('/').shift().trim() : '匿名用户',
    rating,
    content: order.reviewContent || '该用户没有填写文字评价',
    images: Array.isArray(order.reviewImages) ? order.reviewImages : [],
    dateText: formatDateText(order.reviewAt || order.updatedAt || order.createdAt || Date.now()),
    source: 'local-order'
  };
}

function getMockReviews(type, targetId) {
  const mockMap = {
    'service:service-1': [
      { id: 'mock-service-1', nickname: '用户18***', rating: 5, content: '阿姨很细心，厨房和卫生间都打扫得很干净，整体非常满意。', dateText: '2026-04-10' },
      { id: 'mock-service-2', nickname: '用户27***', rating: 4, content: '上门比较准时，沟通顺畅，清洁效果不错。', dateText: '2026-04-07' }
    ],
    'service:service-2': [
      { id: 'mock-service-3', nickname: '用户35***', rating: 5, content: '空调清洗后出风舒服很多，师傅做事认真。', dateText: '2026-04-09' }
    ],
    'product:product-1': [
      { id: 'mock-product-1', nickname: '用户42***', rating: 5, content: '冰箱成色比预期好，配送也很及时，整体很值。', dateText: '2026-04-11' },
      { id: 'mock-product-2', nickname: '用户51***', rating: 4, content: '送货师傅态度不错，商品功能正常。', dateText: '2026-04-05' }
    ],
    'product:product-2': [
      { id: 'mock-product-3', nickname: '用户63***', rating: 4, content: '空调安装顺利，制冷效果可以，性价比不错。', dateText: '2026-04-08' }
    ]
  };
  return (mockMap[`${type}:${targetId}`] || []).map((item) => ({
    ...item,
    stars: buildStars(item.rating),
    ratingText: `${item.rating}.0 分`,
    tags: ['真实评价'],
    source: 'mock'
  }));
}

async function getTargetReviews(type, targetId) {
  const orderService = require('./order-service');
  const result = await orderService.listPublicReviews(type, targetId).catch(() => null);
  if (result && Array.isArray(result.reviews) && result.reviews.length) {
    return {
      reviews: result.reviews.map(normalizeReview),
      summary: result.summary || { total: 0, averageText: '0.0', goodRateText: '0%' },
      debugInfo: result.debugInfo || null
    };
  }

  const myOrders = await orderService.listMyOrders().catch(() => []);
  const myReviews = (myOrders || [])
    .filter((item) => String(item.type || '') === type && String(item.targetId || '') === targetId && String(item.reviewStatus || '') === 'completed')
    .sort((a, b) => (b.reviewAt || b.updatedAt || b.createdAt || 0) - (a.reviewAt || a.updatedAt || a.createdAt || 0))
    .map(mapOrderToReview);

  if (myReviews.length) {
    const total = myReviews.length;
    const average = myReviews.reduce((sum, item) => sum + item.rating, 0) / total;
    return {
      reviews: myReviews.map(normalizeReview),
      summary: {
        total,
        averageText: average.toFixed(1),
        goodRateText: `${Math.round((myReviews.filter((item) => item.rating >= 4).length / total) * 100)}%`
      },
      debugInfo: {
        ...(result && result.debugInfo ? result.debugInfo : {}),
        fallback: 'listMyOrders',
        myOrderReviewCount: myReviews.length
      }
    };
  }

  if (result && Array.isArray(result.reviews)) {
    return {
      reviews: result.reviews.map(normalizeReview),
      summary: result.summary || { total: 0, averageText: '0.0', goodRateText: '0%' },
      debugInfo: result.debugInfo || null
    };
  }

  const reviews = getMockReviews(type, targetId).map(normalizeReview);
  const total = reviews.length;
  const average = total ? (reviews.reduce((sum, item) => sum + item.rating, 0) / total) : 0;
  return {
    reviews,
    summary: {
      total,
      averageText: average.toFixed(1),
      goodRateText: total ? `${Math.round((reviews.filter((item) => item.rating >= 4).length / total) * 100)}%` : '0%'
    }
  };
}

module.exports = {
  getTargetReviews
};
