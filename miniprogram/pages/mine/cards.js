Page({
  data: {
    cards: []
  },
  onShow() {
    this.loadCards();
  },
  loadCards() {
    const cardStore = require('../../card-store');
    this.setData({
      cards: cardStore.getCards()
    });
  }
});
