# 窑变·数化 — 数字瓷器博物馆

## 项目概述

基于 Three.js 的 3D 虚拟瓷器博物馆，用于展示中国历代瓷器（青花瓷、汝窑、粉彩等）。包含虚拟展厅漫游、展品浏览、交互式藏品展示等功能。

**课程定位**：
- 本课程项目同时作为 **Web前端开发** 和 **网页动画制作** 两门课的课设
- Web前端开发部分已终止提交，**当前仅专注于网页动画制作部分**

## 技术栈

| 类别 | 工具 | 加载方式 |
|------|------|----------|
| 3D 引擎 | Three.js r0.172.0 | importmap → CDN |
| 动画 | GSAP 3.12 | importmap → CDN |
| 调参 | lil-gui 0.20 | importmap → CDN |
| 后处理 | UnrealBloomPass | Three.js 自带 addon |

### importmap 配置（exhibition.html 中使用）

```json
{
  "imports": {
    "three": "https://cdnjs.cloudflare.com/ajax/libs/three.js/0.172.0/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/",
    "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js",
    "lil-gui": "https://cdn.jsdelivr.net/npm/lil-gui@0.20.2/dist/lil-gui.esm.min.js"
  }
}
```

## 项目结构

```
WebAndAnimal/
├── images/              # 瓷器图片、Hero背景、作者头像（21张PNG）
├── models/              # 瓷器3D模型（10个.glb文件，每个12-17MB）
├── music/
│   └── music.mp3        # 背景音乐（循环播放）
├── 老师源码/
│   └── Three.js源码/    # 老师上课源码，可参考风格框架
└── v4/                  # ★ 当前主项目
    ├── index.html       # 首页（非3D，纯展示+营销）
    ├── collection.html  # 展品浏览页（非3D，搜索+筛选）
    ├── exhibition.html  # ★ 3D虚拟展厅（Three.js核心页面）
    ├── css/
    │   └── style.css    # 全局样式表（~600行）
    └── js/
        ├── common.js    # 共享脚本（光标、页面过渡、音乐、滚动动画）
        └── particles.js # Canvas 2D粒子背景系统
```

## 老师框架（参考，不强制照搬）

老师源码在 `老师源码/Three.js源码/`，所有示例采用**统一的单文件架构**。下面是要点——采纳哪些、改进哪些由实际需求决定。

### 老师的标准框架模板

```javascript
import * as THREE from "three";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ——————————————————————————————————————————————
// 全局变量，g表示global
let g_scene, g_camera, g_renderer, g_controls;

// ***************程序主逻辑********************
init();
loop();

function loop() {
  requestAnimationFrame(loop);
  update();
  render();
}

function update() {
  // 每帧更新逻辑（用GSAP时可简化此函数）
}

function render() {
  g_renderer.render(g_scene, g_camera);
}

function init() {
  initScene();        // 初始化场景
  initCamera();       // 初始化相机
  initRenderer();     // 初始化渲染器
  initLight();        // 初始化光照
  setWindow();        // 窗口设置
  setEventsMouse();   // 鼠标事件
  setKeyEvents();     // 键盘事件
  setOrbitControl();  // OrbitControls控制
  setMesh();          // 创建场景物体
}
```

### 老师框架的特点

| 特点 | 说明 |
|------|------|
| `g_` 前缀 | 全局变量统一用 `g_`（`g_scene`、`g_camera`、`g_renderer`） |
| 单文件 | 所有代码在一个 HTML 文件内，`<script type="module">` |
| init/set 拆分 | 每个子系统各一个函数，职责清晰 |
| loop/update/render | 标准游戏循环，update 算逻辑、render 画画面 |
| 中文注释 | `//***************程序主逻辑********************` 星号框风格 |
| 无 GUI 工具 | 老师不用 dat.gui/lil-gui（但我们要加） |
| 无 GUI 工具 | 老师不用 dat.gui/lil-gui（但我们要加） |

### v4 项目与老师框架的差异（保留 v4 风格的部分）

| 项目 | v4 当前做法 | 是否保留 |
|------|-----------|:---:|
| 文件组织 | 多文件（common.js + particles.js + 内联脚本） | ✅ 保留 |
| 全局变量 | 无 `g_` 前缀（如 `scene`、`camera`、`renderer`） | ✅ 保留 |
| 动画循环 | 直接用 `requestAnimationFrame` | → 改用 GSAP |
| 调参 | 无 GUI，靠改代码 | → 加 lil-gui |
| 后处理 | 无 | → 加 UnrealBloomPass |

## 代码风格规范

### 注释
- **所有注释必须用中文**，详细说明每段代码的用途
- HTML 区块分隔：`<!-- ==================== 区块名 ==================== -->`
- JS 区块分隔：`// ============ 区块名 ============`，也可以用老师的 `//*******` 星号框
- CSS 区块分隔：`/* ==================== 区块名 ==================== */`

### 命名约定
- **类名**：PascalCase（如 `CustomCursor`、`PageTransition`）
- **方法/变量**：camelCase（如 `flyTo`、`exhibitData`）
- **常量**：SCREAMING_SNAKE_CASE（如 `WHITE_WALL`、`DARK_FLOOR`）
- **变量名用简单的英文**，不要用太难的词汇，方便自己读懂
- 如果某个模块要仿照老师框架风格，可以用 `g_` 前缀标记全局变量

### 代码架构原则
- 架构清晰简洁，**最终我要能讲清楚每一行代码**
- 功能拆分合理，一个函数只做一件事
- 老师框架的 init/set 拆分模式很好，新模块优先采用
- JS 加载顺序：`common.js` → `particles.js` → 页面内联脚本 → Three.js module 脚本

### CSS 设计系统
- 使用 CSS 自定义属性（`:root` 中定义颜色、字体、间距）
- 暗色博物馆主题：`--bg-deep: #0f0d0b`
- 色板：铜金 `#c4926a`、天青 `#8aacb8`、月白 `#e8e4dc`、窑变紫 `#8a6a8a`

## 当前 v4 展厅架构（exhibition.html）

### 场景组成
- **房间**：20×15×4.5m，地板 + 天花板 + 四面外墙（高2.8m）
- **展墙**：8面（北3/南3/西1/东1），每面2.2m宽×3.8m高
- **展品**：10件瓷器模型（.glb），含底座 + 玻璃展柜
- **灯光**：环境光 + 展墙射灯 + 中央展品独立射灯
- **装饰**：4根圆柱、天花板轨道灯、地面引导箭头、入口环

### 交互系统
- OrbitControls（阻尼0.08，距离限制1.5-28）
- 点击展品 → 相机平滑飞行到近景
- 独览模式：隐藏其他展品，增强灯光
- 键盘快捷键：数字键1-9和0飞向展品，Esc退出
- 响应式窗口适配

### 材质参数（参考值）
| 材质 | 类型 | 关键参数 |
|------|------|----------|
| 白墙 | MeshStandardMaterial | roughness: 0.7, metalness: 0.05 |
| 深色地板 | MeshStandardMaterial | roughness: 0.6, metalness: 0.1 |
| 展台 | MeshStandardMaterial | roughness: 0.55, metalness: 0.15 |
| 玻璃展柜 | MeshPhysicalMaterial | roughness: 0.08, metalness: 0.35, transmission: 0.92, ior: 1.5 |

## 动画课设方向（当前开发重点）

使用以下三个工具增强展厅：

### GSAP — 动画编排
- 替代手写 `requestAnimationFrame` 插值逻辑
- 用途：相机飞行动画、展品悬浮旋转、UI淡入淡出、时间线编排
- 链式写法：`gsap.timeline().to(...).to(...)`

### lil-gui — 开发期调参
- 实时调节材质参数（粗糙度、清漆度、透射率等）
- 调节后处理参数（Bloom强度、阈值等）
- **注意**：这是开发调试工具，最终提交前需隐藏

### UnrealBloomPass — 后处理泛光
- 瓷器釉面高光边缘柔光晕
- 展厅射灯/灯带发光效果
- 建议参数：threshold 0.6-0.85, strength 1.0-1.5, radius 0.4

## 路径约定

所有路径从 `v4/` 回退到项目根目录：
- 图片：`../images/文件名.png`
- 模型：`../models/文件名.glb`
- 音频：`../music/music.mp3`

## 无构建工具

本项目不使用 npm / webpack / vite。纯 HTML + CSS + JS，通过 CDN importmap 加载依赖。直接打开 HTML 文件或使用 Live Server 即可运行。
