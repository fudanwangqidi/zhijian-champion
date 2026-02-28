// pages/game/game.js
const Physics = require('../../libs/physics.js');

Page({
  data: {
    level: 1,
    maxLevel: 5,
    score: 0,
    isDrawing: false,
    drawPoints: [],
    gameState: 'playing', // playing, win, lose
    ball: null,
    obstacles: [],
    drawnShapes: [],
    message: '',
    showLevelComplete: false
  },

  onLoad(options) {
    const level = parseInt(options.level) || 1;
    this.setData({ level });
    this.initGame();
  },

  onReady() {
    this.ctx = wx.createCanvasContext('gameCanvas', this);
    this.physics = new Physics();
    
    // 获取屏幕尺寸
    const sysInfo = wx.getSystemInfoSync();
    const width = sysInfo.windowWidth;
    const height = sysInfo.windowHeight - 100; // 减去header高度
    
    this.physics.setBounds(width, height);
    this.startLevel();
  },

  initGame() {
    this.data.drawnShapes = [];
    this.data.gameState = 'playing';
    this.data.showLevelComplete = false;
  },

  startLevel() {
    this.physics.clear();
    const { width, height } = this.physics.bounds;
    
    // 清理旧物体
    this.physics.bodies = [];

    // 创建球
    const ballStartX = width - 80;
    const ballStartY = 100;
    const ball = this.physics.createCircle(ballStartX, ballStartY, 20, {
      isStatic: false,
      restitution: 0.6,
      type: 'ball',
      level: this.data.level
    });
    this.data.ball = ball;

    // 创建关卡障碍物
    this.createLevelObstacles(width, height);

    // 目标区域 - 左侧
    this.data.targetX = 50;

    // 开始游戏循环
    this.gameLoop();
  },

  createLevelObstacles(width, height) {
    const level = this.data.level;
    
    if (level === 1) {
      // 第1关：简单的椅子
      this.physics.createBox(100, height - 150, 120, 15, { isStatic: true, type: 'chair-seat' });
      this.physics.createBox(60, height - 220, 15, 150, { isStatic: true, type: 'chair-leg' });
      this.physics.createBox(140, height - 220, 15, 150, { isStatic: true, type: 'chair-leg' });
    } 
    else if (level === 2) {
      // 第2关：桌子
      this.physics.createBox(150, height - 120, 180, 15, { isStatic: true, type: 'table-top' });
      this.physics.createBox(80, height - 200, 15, 160, { isStatic: true, type: 'table-leg' });
      this.physics.createBox(220, height - 200, 15, 160, { isStatic: true, type: 'table-leg' });
    }
    else if (level === 3) {
      // 第3关：椅子 + 斜坡
      this.physics.createBox(80, height - 180, 100, 12, { isStatic: true, type: 'chair-seat', rotation: 0.1 });
      this.physics.createBox(50, height - 250, 12, 140, { isStatic: true, type: 'chair-leg' });
      this.physics.createBox(110, height - 250, 12, 140, { isStatic: true, type: 'chair-leg' });
      this.physics.createBox(width - 150, 200, 120, 12, { isStatic: true, type: 'ramp', rotation: 0.3 });
    }
    else if (level === 4) {
      // 第4关：多重障碍
      this.physics.createBox(100, height - 100, 80, 12, { isStatic: true, type: 'platform' });
      this.physics.createBox(200, height - 200, 80, 12, { isStatic: true, type: 'platform' });
      this.physics.createBox(150, height - 300, 12, 80, { isStatic: true, type: 'wall' });
    }
    else {
      // 第5关：终极挑战 - 椅子和桌子组合
      this.physics.createBox(100, height - 150, 100, 12, { isStatic: true, type: 'chair-seat' });
      this.physics.createBox(70, height - 220, 10, 140, { isStatic: true, type: 'chair-leg' });
      this.physics.createBox(130, height - 220, 10, 140, { isStatic: true, type: 'chair-leg' });
      
      this.physics.createBox(220, height - 250, 100, 12, { isStatic: true, type: 'table-top' });
      this.physics.createBox(185, height - 320, 10, 140, { isStatic: true, type: 'table-leg' });
      this.physics.createBox(255, height - 320, 10, 140, { isStatic: true, type: 'table-leg' });
    }
  },

  gameLoop() {
    if (this.data.gameState !== 'playing') return;

    // 更新物理
    this.physics.update();

    // 检查胜利条件 - 球碰到左侧
    if (this.data.ball && this.data.ball.x - this.data.ball.r < 60) {
      this.onWin();
      return;
    }

    // 检查失败 - 球掉出屏幕
    if (this.data.ball && this.data.ball.y > this.physics.bounds.height + 50) {
      this.onLose();
      return;
    }

    this.draw();
    this.animationId = requestAnimationFrame(() => this.gameLoop());
  },

  draw() {
    const ctx = this.ctx;
    const width = this.physics.bounds.width;
    const height = this.physics.bounds.height;

    // 清空画布
    ctx.setFillStyle('#1a1a2e');
    ctx.fillRect(0, 0, width, height);

    // 绘制目标区域
    ctx.setFillStyle('rgba(0, 255, 136, 0.2)');
    ctx.fillRect(0, 0, 60, height);
    ctx.setStrokeStyle('#00ff88');
    ctx.setLineWidth(2);
    ctx.moveTo(60, 0);
    ctx.lineTo(60, height);
    ctx.stroke();

    // 绘制障碍物
    for (const body of this.physics.bodies) {
      if (body.type === 'ball') continue;
      
      ctx.save();
      ctx.translate(body.x, body.y);
      ctx.rotate(body.rotation);
      
      if (body.type === 'box') {
        ctx.setFillStyle('#4a4a6a');
        ctx.setStrokeStyle('#6a6a8a');
        ctx.setLineWidth(2);
        ctx.fillRect(-body.w/2, -body.h/2, body.w, body.h);
        ctx.strokeRect(-body.w/2, -body.h/2, body.w, body.h);
      } else if (body.type === 'circle') {
        ctx.setFillStyle('#4a4a6a');
        ctx.arc(0, 0, body.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (body.type === 'polygon') {
        ctx.setFillStyle('#ff6b6b');
        ctx.setStrokeStyle('#ff8787');
        ctx.beginPath();
        body.points.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      
      ctx.restore();
    }

    // 绘制球
    if (this.data.ball) {
      const ball = this.data.ball;
      ctx.save();
      ctx.translate(ball.x, ball.y);
      
      // 球体渐变
      const grd = ctx.createLinearGradient(-ball.r, -ball.r, ball.r, ball.r);
      grd.addColorStop(0, '#ffd93d');
      grd.addColorStop(1, '#ff9f1c');
      ctx.setFillStyle(grd);
      ctx.beginPath();
      ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
      ctx.fill();
      
      // 高光
      ctx.setFillStyle('rgba(255,255,255,0.4)');
      ctx.beginPath();
      ctx.arc(-ball.r*0.3, -ball.r*0.3, ball.r*0.3, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
    }

    // 绘制玩家正在绘制的图形
    if (this.data.isDrawing && this.data.drawPoints.length > 1) {
      ctx.setStrokeStyle('#ff6b6b');
      ctx.setLineWidth(3);
      ctx.setLineCap('round');
      ctx.setLineJoin('round');
      ctx.beginPath();
      this.data.drawPoints.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    ctx.draw();
  },

  // 触摸事件
  onTouchStart(e) {
    if (this.data.gameState !== 'playing') return;
    
    const touch = e.touches[0];
    this.data.isDrawing = true;
    this.data.drawPoints = [{ x: touch.x, y: touch.y }];
  },

  onTouchMove(e) {
    if (!this.data.isDrawing) return;
    
    const touch = e.touches[0];
    const points = this.data.drawPoints;
    const lastPoint = points[points.length - 1];
    
    // 限制点之间的距离，避免过于密集
    const dx = touch.x - lastPoint.x;
    const dy = touch.y - lastPoint.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    if (dist > 5) {
      this.data.drawPoints.push({ x: touch.x, y: touch.y });
      this.draw();
    }
  },

  onTouchEnd(e) {
    if (!this.data.isDrawing) return;
    
    this.data.isDrawing = false;
    
    // 创建物理形状
    if (this.data.drawPoints.length >= 3) {
      // 计算中心点
      let cx = 0, cy = 0;
      this.data.drawPoints.forEach(p => {
        cx += p.x;
        cy += p.y;
      });
      cx /= this.data.drawPoints.length;
      cy /= this.data.drawPoints.length;

      const shape = this.physics.createPolygon(0, 0, this.data.drawPoints, {
        restitution: 0.3,
        type: 'polygon'
      });
      
      // 设置初始位置
      shape.x = cx;
      shape.y = cy;
      shape.vx = 0;
      shape.vy = 0;
      
      this.data.drawnShapes.push(shape);
    }
    
    this.data.drawPoints = [];
    this.draw();
  },

  onWin() {
    this.data.gameState = 'win';
    this.data.showLevelComplete = true;
    this.data.message = `第 ${this.data.level} 关通过！`;
    
    this.setData({
      gameState: 'win',
      showLevelComplete: true,
      message: this.data.message
    });
    
    // 庆祝动画
    this.celebrate();
  },

  onLose() {
    this.data.gameState = 'lose';
    this.data.message = '球掉了！重新尝试';
    
    this.setData({
      gameState: 'lose',
      message: this.data.message
    });
  },

  celebrate() {
    // 简单的庆祝效果
    const ctx = this.ctx;
    const width = this.physics.bounds.width;
    const height = this.physics.bounds.height;
    
    for (let i = 0; i < 20; i++) {
      setTimeout(() => {
        ctx.setFillStyle(`hsl(${Math.random() * 360}, 80%, 60%)`);
        const x = Math.random() * width;
        const y = Math.random() * height;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.draw(true);
      }, i * 50);
    }
  },

  nextLevel() {
    if (this.data.level < this.data.maxLevel) {
      this.setData({ level: this.data.level + 1 });
    } else {
      this.setData({ level: 1 });
      this.data.message = '恭喜通关全部关卡！';
    }
    this.initGame();
    this.startLevel();
  },

  retry() {
    this.initGame();
    this.startLevel();
  },

  onUnload() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
  }
});
