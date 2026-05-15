const configService = require('./config-service');

function syncServicesToLocal(items = []) {
  wx.setStorageSync('cdjz_services', items || []);
}

function syncProductsToLocal(items = []) {
  wx.setStorageSync('cdjz_products', items || []);
}

function syncActivitiesToLocal(items = []) {
  wx.setStorageSync('cdjz_activities', items || []);
}

function syncCommunitiesToLocal(items = []) {
  wx.setStorageSync('cdjz_communities', items || []);
}

async function refreshConfigCaches() {
  const [services, products, activities, communities] = await Promise.all([
    configService.listServices(),
    configService.listProducts(),
    configService.listActivities(),
    configService.listCommunities()
  ]);
  syncServicesToLocal(services);
  syncProductsToLocal(products);
  syncActivitiesToLocal(activities);
  syncCommunitiesToLocal(communities);
  return { services, products, activities, communities };
}

module.exports = {
  syncServicesToLocal,
  syncProductsToLocal,
  syncActivitiesToLocal,
  syncCommunitiesToLocal,
  refreshConfigCaches,
};
