// 简单物理引擎 - 微信小程序适配版
class Physics {
  constructor() {
    this.bodies = [];
    this.gravity = { x: 0, y: 0.5 };
    this.bounds = { width: 0, height: 0 };
  }

  setBounds(w, h) {
    this.bounds = { width: w, height: h };
  }

  // 创建矩形刚体
  createBox(x, y, w, h, options = {}) {
    const body = {
      id: this.bodies.length,
      x, y, w, h,
      vx: 0, vy: 0,
      rotation: 0,
      angularVelocity: 0,
      mass: options.mass || (w * h * 0.001),
      isStatic: options.isStatic || false,
      restitution: options.restitution || 0.3,
      friction: options.friction || 0.1,
      type: 'box',
      ...options
    };
    this.bodies.push(body);
    return body;
  }

  // 创建圆形刚体
  createCircle(x, y, r, options = {}) {
    const body = {
      id: this.bodies.length,
      x, y, r,
      vx: 0, vy: 0,
      rotation: 0,
      angularVelocity: 0,
      mass: options.mass || (r * r * Math.PI * 0.001),
      isStatic: options.isStatic || false,
      restitution: options.restitution || 0.5,
      friction: options.friction || 0.1,
      type: 'circle',
      ...options
    };
    this.bodies.push(body);
    return body;
  }

  // 创建多边形（玩家绘制的图形）
  createPolygon(x, y, points, options = {}) {
    // 计算重心和面积
    let area = 0;
    let cx = 0, cy = 0;
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      const cross = points[i].x * points[j].y - points[j].x * points[i].y;
      area += cross;
      cx += (points[i].x + points[j].x) * cross;
      cy += (points[i].y + points[j].y) * cross;
    }
    area = Math.abs(area) / 2;
    cx = cx / (6 * area);
    cy = cy / (6 * area);

    // 转换为相对于重心的坐标
    const centeredPoints = points.map(p => ({
      x: p.x - cx,
      y: p.y - cy
    }));

    // 简化碰撞检测 - 用包围圆
    let maxR = 0;
    centeredPoints.forEach(p => {
      const r = Math.sqrt(p.x * p.x + p.y * p.y);
      if (r > maxR) maxR = r;
    });

    const body = {
      id: this.bodies.length,
      x: x + cx, y: y + cy,
      points: centeredPoints,
      r: maxR,
      vx: 0, vy: 0,
      rotation: 0,
      angularVelocity: 0,
      mass: options.mass || (area * 0.001),
      isStatic: options.isStatic || false,
      restitution: options.restitution || 0.3,
      friction: options.friction || 0.1,
      type: 'polygon',
      ...options
    };
    this.bodies.push(body);
    return body;
  }

  removeBody(body) {
    const idx = this.bodies.indexOf(body);
    if (idx > -1) {
      this.bodies.splice(idx, 1);
    }
  }

  clear() {
    this.bodies = this.bodies.filter(b => b.isStatic);
  }

  // 物理更新
  update() {
    for (const body of this.bodies) {
      if (body.isStatic) continue;

      // 重力
      body.vx += this.gravity.x;
      body.vy += this.gravity.y;

      // 速度更新位置
      body.x += body.vx;
      body.y += body.vy;
      body.rotation += body.angularVelocity;

      // 边界碰撞
      this.checkBounds(body);

      // 阻尼
      body.vx *= 0.99;
      body.vy *= 0.99;
      body.angularVelocity *= 0.98;
    }

    // 物体间碰撞
    this.checkCollisions();
  }

  checkBounds(body) {
    const r = body.r || Math.min(body.w, body.h) / 2;
    
    // 地面
    if (body.y + r > this.bounds.height) {
      body.y = this.bounds.height - r;
      body.vy *= -body.restitution;
      body.vx *= body.friction;
    }
    
    // 顶部
    if (body.y - r < 0) {
      body.y = r;
      body.vy *= -body.restitution;
    }
    
    // 左右墙壁
    if (body.x - r < 0) {
      body.x = r;
      body.vx *= -body.restitution;
    }
    if (body.x + r > this.bounds.width) {
      body.x = this.bounds.width - r;
      body.vx *= -body.restitution;
    }
  }

  checkCollisions() {
    for (let i = 0; i < this.bodies.length; i++) {
      for (let j = i + 1; j < this.bodies.length; j++) {
        const a = this.bodies[i];
        const b = this.bodies[j];
        
        if (a.isStatic && b.isStatic) continue;

        // 简化的圆形碰撞检测
        const ra = a.r || Math.min(a.w, a.h) / 2;
        const rb = b.r || Math.min(b.w, b.h) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = ra + rb;

        if (dist < minDist && dist > 0) {
          // 碰撞响应
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          // 分离
          const totalMass = a.mass + b.mass;
          if (!a.isStatic) {
            a.x -= nx * overlap * (b.mass / totalMass);
            a.y -= ny * overlap * (b.mass / totalMass);
          }
          if (!b.isStatic) {
            b.x += nx * overlap * (a.mass / totalMass);
            b.y += ny * overlap * (a.mass / totalMass);
          }

          // 相对速度
          const dvx = b.vx - a.vx;
          const dvy = b.vy - a.vy;
          const dvn = dvx * nx + dvy * ny;

          if (dvn < 0) {
            const restitution = Math.min(a.restitution, b.restitution);
            const impulse = -(1 + restitution) * dvn / totalMass;

            if (!a.isStatic) {
              a.vx -= impulse * b.mass * nx;
              a.vy -= impulse * b.mass * ny;
            }
            if (!b.isStatic) {
              b.vx += impulse * a.mass * nx;
              b.vy += impulse * a.mass * ny;
            }
          }
        }
      }
    }
  }
}

module.exports = Physics;
