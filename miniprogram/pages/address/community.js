Page({
  data: {
    keyword: '',
    communities: []
  },
  onShow() {
    this.loadCommunities();
  },
  loadCommunities() {
    const communityStore = require('../../community-store');
    this.setData({
      communities: communityStore.searchCommunities(this.data.keyword)
    });
  },
  handleSearchInput(event) {
    this.setData({
      keyword: event.detail.value
    }, () => {
      this.loadCommunities();
    });
  },
  chooseCommunity(event) {
    const { id } = event.currentTarget.dataset;
    const addressStore = require('../../address-store');
    const communityStore = require('../../community-store');
    const draft = addressStore.getDraftAddress() || addressStore.getDefaultAddress() || addressStore.buildBlankAddress();
    const community = communityStore.getCommunityById(id);
    if (!community) {
      return;
    }

    const nextDraft = {
      ...draft,
      communityId: community.id,
      community: community.name,
      area: community.area,
      city: draft.city || '景德镇市',
      serviceable: community.serviceable
    };

    addressStore.saveDraftAddress(nextDraft);

    wx.showToast({
      title: community.serviceable ? '小区已选择' : '该小区未开通服务',
      icon: 'none'
    });

    setTimeout(() => {
      wx.navigateBack({ delta: 1 });
    }, 300);
  },
  goBack() {
    wx.navigateBack({ delta: 1 });
  }
});
