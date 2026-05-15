const FUNCTION_NAME = 'cdjz';

function callConfigAction(action, data = {}) {
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: FUNCTION_NAME,
      data: {
        action,
        data,
      },
      success(res) {
        const result = res.result || {};
        if (result.success === false) {
          reject(new Error(result.errMsg || '云函数调用失败'));
          return;
        }
        resolve(result);
      },
      fail(error) {
        reject(error);
      },
    });
  });
}

function listServices() {
  return callConfigAction('listServices').then((result) => result.items || []);
}

function getServiceDetail(id) {
  return callConfigAction('getServiceDetail', { id }).then((result) => result.item || null);
}

function saveServiceItem(item) {
  return callConfigAction('saveServiceItem', { item }).then((result) => result.item || null);
}

function toggleServiceItemStatus(id) {
  return callConfigAction('toggleServiceItemStatus', { id }).then((result) => result.item || null);
}

function listProducts() {
  return callConfigAction('listProducts').then((result) => result.items || []);
}

function getProductDetail(id) {
  return callConfigAction('getProductDetail', { id }).then((result) => result.item || null);
}

function saveProductItem(item) {
  return callConfigAction('saveProductItem', { item }).then((result) => result.item || null);
}

function toggleProductItemStatus(id) {
  return callConfigAction('toggleProductItemStatus', { id }).then((result) => result.item || null);
}

function listActivities() {
  return callConfigAction('listActivities').then((result) => result.items || []);
}

function saveActivityItem(item) {
  return callConfigAction('saveActivityItem', { item }).then((result) => result.item || null);
}

function toggleActivityItemStatus(id) {
  return callConfigAction('toggleActivityItemStatus', { id }).then((result) => result.item || null);
}

function listCommunities() {
  return callConfigAction('listCommunities').then((result) => result.items || []);
}

function getCommunityDetail(id) {
  return callConfigAction('getCommunityDetail', { id }).then((result) => result.item || null);
}

function saveCommunityItem(item) {
  return callConfigAction('saveCommunityItem', { item }).then((result) => result.item || null);
}

function toggleCommunityItemStatus(id) {
  return callConfigAction('toggleCommunityItemStatus', { id }).then((result) => result.item || null);
}

function removeCommunityItem(id) {
  return callConfigAction('removeCommunityItem', { id }).then((result) => result.success === true);
}

module.exports = {
  listServices,
  getServiceDetail,
  saveServiceItem,
  toggleServiceItemStatus,
  listProducts,
  getProductDetail,
  saveProductItem,
  toggleProductItemStatus,
  listActivities,
  saveActivityItem,
  toggleActivityItemStatus,
  listCommunities,
  getCommunityDetail,
  saveCommunityItem,
  toggleCommunityItemStatus,
  removeCommunityItem,
};
