// pages/index/index.js
Page({
  startGame() {
    wx.navigateTo({
      url: '/pages/game/game?level=1'
    });
  }
});
