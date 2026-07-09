// ==================== 导入 ====================
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import GUI from "lil-gui";

// ==================== 全局变量 ====================
let scene, camera, renderer, controls;
let composer, bloomPass;
let gui;
let ambient, fillLight;

// 已加载的展品列表
const allExhibits = [];

// ==================== 行走系统 ====================
const PLAYER_SPEED = 4;       // 行走速度（米/秒）
const PLAYER_HEIGHT = 1.6;    // 眼睛高度
const PLAYER_RADIUS = 0.25;   // 碰撞半径

const keys = { w: false, a: false, s: false, d: false };
let navTarget = null;           // 自动走向的目标点 { x, z }
let navTargetExhibit = null;    // 目标展品索引（用于到达后弹出详情）

const obstacles = [];           // 碰撞体列表 { minX, maxX, minZ, maxZ }

// ==================== 常量 ====================
const ROOM_W = 20, ROOM_D = 15, ROOM_H = 4.5;

// ==================== 材质（模块级，gui 可改） ====================
const mats = {
  whiteWall:  new THREE.MeshStandardMaterial({ color: 0xfafaf5, roughness: 0.37, metalness: 0.45 }),
  darkFloor:  new THREE.MeshStandardMaterial({ color: 0x333230, roughness: 0.0,  metalness: 0.03 }),
  blackFrame: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.35, metalness: 0.08 }),
  pedestal:   new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 1.0,  metalness: 0.01 }),
  glassCase:  new THREE.MeshPhysicalMaterial({ color: 0x2a2218, roughness: 1.0, metalness: 0.35, transparent: true, opacity: 0.5, envMapIntensity: 3.0, depthWrite: false }),
  outerWall:  new THREE.MeshStandardMaterial({ color: 0xece8e0, roughness: 0.7,  metalness: 0.02 }),
};

// ==================== 展墙布局定义 ====================
const wallDefs = [
  { x: -6.5, z: -7.44, rotY: 0 },
  { x:    0, z: -7.44, rotY: 0 },
  { x:  6.5, z: -7.44, rotY: 0 },
  { x: -6.5, z:  7.44, rotY: 0 },
  { x:    0, z:  7.44, rotY: 0 },
  { x:  6.5, z:  7.44, rotY: 0 },
  { x: -9.94, z: 0,  rotY: Math.PI / 2 },
  { x:  9.94, z: 0,  rotY: Math.PI / 2 },
];

// ==================== 展品数据 ====================
const exhibitData = [
  { name: '元青花鬼谷子下山图罐',   dynasty: '元代',   file: '元青花鬼谷子下山图罐.glb',      wall: 0 },
  { name: '明宣德青花云龙纹扁瓶',   dynasty: '明宣德', file: '明宣德青花海水云龙纹扁瓶.glb',  wall: 1 },
  { name: '汝窑天青釉碗',           dynasty: '北宋',   file: '汝窑天青碗 3d模型.glb',          wall: 2 },
  { name: '汝窑天青釉弦纹樽',       dynasty: '北宋',   file: '汝窑天青釉弦纹樽 3d模型.glb',    wall: 3 },
  { name: '清雍正粉彩蝠桃纹橄榄瓶', dynasty: '清雍正', file: '粉彩蝠桃纹橄榄瓶 3d模型.glb',    wall: 4 },
  { name: '清康熙五彩花鸟纹碗',     dynasty: '清康熙', file: '清代五彩碗3d模型.glb',           wall: 5 },
  { name: '北宋定窑白釉刻花梅瓶',   dynasty: '北宋',   file: '北宋定窑梅瓶 3d模型.glb',        wall: 6 },
  { name: '南宋官窑青釉贯耳瓶',     dynasty: '南宋',   file: '南宋官窑青釉贯耳瓶3d模型.glb',   wall: 7 },
  { name: '明永乐青花缠枝莲纹执壶', dynasty: '明永乐', file: '明永乐青花缠枝莲纹执壶.glb',      wall: -1, center: [ 3.5, 0] },
  { name: '定窑白釉印花盘',         dynasty: '北宋',   file: '定窑碗 3d 模型.glb',             wall: -1, center: [-3.5, 0] },
];

// ==================== 展品详情（按F键查看） ====================
const exhibitInfo = [
  {
    label: '元青花',
    image: '元代青花瓷.png',
    text: '元青花是中国瓷器的分水岭。元代以前瓷器以素面单色为主，元青花首创钴料釉下彩绘，开启了彩瓷时代。其标志性特征为使用波斯进口"苏麻离青"钴料，烧成后发色浓艳如蓝宝石，积料处有自然铁锈斑痕。纹饰层次繁密，常见主题包括龙纹、缠枝莲、人物故事等，体现了元代多民族融合的审美。元青花存世量极罕，据统计全世界不足400件，且多藏于海外博物馆，是中国瓷器中的顶级珍品。',
  },
  {
    label: '青花瓷',
    image: '青花瓷.png',
    text: '青花瓷是中国瓷器的代表品种，指以氧化钴为呈色剂、在素胎上绘画后罩透明釉高温烧成的釉下彩瓷。发端于唐、成熟于元、鼎盛于明清。明代宣德年间（1426—1435）的青花被公认为历代之冠，有"青花首推宣德"之说。宣德青花使用进口苏麻离青料，呈色浓郁深沉，自然晕散，有水墨画"墨分五色"的韵味。纹饰题材丰富多样，从龙凤瑞兽到花鸟山水，笔法洒脱自然，是明代宫廷审美的集中体现。',
  },
  {
    label: '汝窑',
    image: '汝窑.png',
    text: '汝窑位居宋代"汝、官、哥、钧、定"五大名窑之首，专为北宋宫廷烧制，烧造时间仅约20年（1086—1106年）。其最核心特征为天青釉——釉色如"雨过天青云破处"，介于蓝绿之间，温润如玉。釉面满布细碎开片（冰裂纹），这是釉与胎冷却收缩率不同形成的自然纹理，反而成为鉴赏家追逐的美学特征。汝窑器型以简洁素雅著称，不作繁缛装饰，体现了宋代"绚烂之极归于平淡"的至高审美。传世汝窑完整器不足百件，件件国宝。',
  },
  {
    label: '汝窑',
    image: '汝窑.png',
    text: '汝窑瓷器以天青釉为标志，釉质肥润如堆脂，宝光内蕴不刺眼，被形容为"似玉非玉而胜玉"。汝窑胎体为香灰色（俗称"香灰胎"），因烧成温度偏低（约1200°C），胎质不如其他名窑致密，但这也成就了汝窑独特的温润感。器物多采用支钉烧造——底部留有细小支钉痕，这也是鉴定真伪的重要依据。汝窑器型涵盖碗、盘、瓶、洗、樽等，无一不追求比例精妙与线条克制，是宋代文人审美在瓷器上的最高表达。',
  },
  {
    label: '粉彩瓷',
    image: '粉彩瓷.png',
    text: '粉彩瓷是清代景德镇的伟大发明，始创于康熙晚期，至雍正、乾隆时期达到顶峰。其核心工艺是在烧好的白釉瓷胎上，用含砷的"玻璃白"打底，再施彩料绘画，经低温（约700°C）二次烧成。因"玻璃白"具有乳浊效果，色彩呈现柔美粉嫩之感，故称"粉彩"。雍正粉彩以"胎薄、釉白、彩润、画工精"四绝闻名，纹饰以花鸟、人物为主，画风受宫廷画师影响，工细写实，色彩过渡柔和自然，是中国彩瓷艺术的巅峰。',
  },
  {
    label: '五彩瓷',
    image: '明清彩瓷.png',
    text: '五彩瓷是明清彩瓷的重要品类，指在烧好的白瓷上用红、黄、绿、蓝、紫等多种彩料绘画，再经低温二次烧成的瓷器。"五彩"并非只限五种颜色，而是泛指多彩。明代五彩以红、绿、黄为主，风格热烈奔放；清代康熙五彩首创以蓝彩替代青花蓝色，色彩对比更加强烈，线条刚劲有力，被日本陶瓷界称为"康熙五彩"并尊为"赤絵"之源。五彩瓷构图饱满、色彩浓艳、笔法老辣，对日本伊万里烧和欧洲彩瓷产生了深远影响。',
  },
  {
    label: '定窑白瓷',
    image: '北宋定窑白釉刻花梅瓶.png',
    text: '定窑是宋代五大名窑中唯一以白瓷著称的窑口，窑址在今河北曲阳县。定窑白瓷胎体洁白细腻，釉色微微泛黄如象牙，温润含蓄。其装饰技法以刻花、划花、印花最为著名——工匠以刀代笔在半干的坯体上刻划纹饰，刀法遒劲流畅，烧成后纹饰在釉下若隐若现，含蓄雅致。北宋中期发明的印花工艺更实现了量产化，纹饰精细如发丝。苏轼曾赞"定州花瓷琢红玉"，足见定瓷在宋代文人心中的地位。',
  },
  {
    label: '官窑青瓷',
    image: '南宋官窑青釉贯耳瓶.png',
    text: '南宋官窑是宋室南渡后在临安（今杭州）设立的宫廷御用瓷窑，分"修内司"和"郊坛下"两处。官窑青瓷以粉青釉为上品，釉色如青玉般温润，釉层肥厚（多次施釉），烧成后釉面满布不规则开片，纹理错落交织如"金丝铁线"。其最显著特征是"紫口铁足"——因釉在高温下流淌，口沿釉薄处露出深色胎骨（紫口），圈足无釉处呈铁褐色（铁足），这是鉴定官窑真伪的关键标志。官窑器型多仿商周青铜礼器，体现了南宋宫廷的崇古风尚。',
  },
  {
    label: '青花瓷',
    image: '青花瓷.png',
    text: '明永乐年间（1403—1424年）是青花瓷的黄金时代。永乐青花继承元代工艺，同样使用进口苏麻离青料，呈色浓艳处有自然铁锈斑痕，层次丰富。此时郑和七下西洋极大促进了青花瓷的海外贸易——永乐青花大量作为国礼和贸易品流向东南亚、中东和东非。器型上，永乐青花融合了伊斯兰金银器的造型元素（如执壶、扁瓶、大盘等），纹饰以缠枝花卉、海水龙纹、折枝花果为主，风格秀美典雅，是明代瓷器外销的第一个高峰。',
  },
  {
    label: '定窑白瓷',
    image: '北宋定窑白釉刻花梅瓶.png',
    text: '定窑白瓷的另一绝技是印花工艺——始于北宋中期，以刻有精细花纹的模具在坯体上压印，烧成后花纹清晰细腻，纹饰繁而不乱，线条细如毫发。印花不仅保证了纹饰的标准化和精致度，更大幅提高了生产效率，使定窑成为宋代产量最大的名窑。定窑器型丰富，以碗、盘、碟等日用器为主，也有梅瓶、净瓶等陈设器。因采用覆烧法（口沿朝下扣烧），器物口沿无釉形成"芒口"，常以金银铜镶边，这种金属与白瓷的搭配也成为定窑的独特风格。',
  },
];

// ==================== 展墙尺寸 ====================
const WALL_W = 2.2, WALL_H = 3.8, WALL_DEPTH = 0.12;

// *************** 程序主逻辑 ********************

/**
 * 初始化整个展厅（从 HTML 调用）
 */
export function initExhibition(container) {
  initScene();
  initCamera(container);
  initRenderer(container);
  initPostProcessing();
  initLight();
  buildObstacles();       // 必须在场景搭建前计算碰撞边界
  initGui();
  setWindow(container);
  setRoom();
  setExhibitWalls();
  setDecorations();
  loadExhibits();
  loadHDR();
  setupInteraction();
  startLoop();
}

// ==================== 初始化场景 ====================
function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111111);
}

// ==================== 初始化相机 ====================
function initCamera(container) {
  const aspect = container.clientWidth / container.clientHeight;
  camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 60);
  // 从入口开始（展厅西南角）
  camera.position.set(-8.5, PLAYER_HEIGHT, -6.5);
  camera.lookAt(0,0,0);
}

// ==================== 初始化渲染器 + 第一人称控制 ====================
function initRenderer(container) {
  renderer = new THREE.WebGLRenderer({ antialias: true });//抗锯齿
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));//像素密度
  renderer.shadowMap.enabled = true;//开启阴影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;//柔和阴影
  renderer.toneMapping = THREE.ACESFilmicToneMapping;//影视级别调色
  renderer.toneMappingExposure = 0.3;//曝光度
  container.appendChild(renderer.domElement);

  // 第一人称控制器（WASD行走 + 鼠标视角）
  controls = new PointerLockControls(camera, renderer.domElement);
}

// ==================== 初始化后处理（Bloom 泛光） ====================
function initPostProcessing() {
  const container = renderer.domElement.parentElement;
  const w = container.clientWidth, h = container.clientHeight;

  composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(w, h),
    0.0,   // strength  泛光强度
    0.0,   // radius    光晕扩散半径
    0.0    // threshold 亮度阈值
  );
  composer.addPass(bloomPass);
}

// ==================== 初始化灯光 ====================
function initLight() {
  ambient = new THREE.AmbientLight(0x3d3b38, 0.0);
  scene.add(ambient);

  fillLight = new THREE.PointLight(0xffeedd, 40, 16, 1.5);
  fillLight.position.set(0, ROOM_H - 0.3, 0);
  scene.add(fillLight);

  wallDefs.forEach(w => {
    const isSide = w.rotY > 0.1;
    const lx = isSide ? (w.x + (w.x > 0 ? -0.6 : 0.6)) : w.x;
    const lz = isSide ? w.z : (w.z + (w.z > 0 ? -0.6 : 0.6));
    const tx = isSide ? (w.x + (w.x > 0 ? -1.5 : 1.5)) : w.x;
    const tz = isSide ? w.z : (w.z + (w.z > 0 ? -1.5 : 1.5));

    const spot = new THREE.SpotLight(0xfff8f0, 80, 8, Math.PI / 10, 0.3, 0.5);
    spot.position.set(lx, ROOM_H - 0.2, lz);
    spot.target.position.set(tx, 1.2, tz);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0003;
    scene.add(spot);
    scene.add(spot.target);
  });

  [[3.5, 0], [-3.5, 0]].forEach(([px, pz]) => {
    const spot = new THREE.SpotLight(0xfff8f0, 70, 7, Math.PI / 10, 0.3, 0.5);
    spot.position.set(px, ROOM_H - 0.2, pz);
    spot.target.position.set(px, 1.1, pz);
    spot.castShadow = true;
    spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0003;
    scene.add(spot);
    scene.add(spot.target);
  });
}

// ==================== 构建碰撞体列表 ====================
function buildObstacles() {
  // — 四周围墙内侧 —
  obstacles.push({ minX: -10.0, maxX: 10.0, minZ: -7.55, maxZ: -7.35 }); // 北
  obstacles.push({ minX: -10.0, maxX: 10.0, minZ:  7.35, maxZ:  7.55 }); // 南
  obstacles.push({ minX: -10.05, maxX: -9.85, minZ: -7.55, maxZ: 7.55 }); // 西
  obstacles.push({ minX:  9.85, maxX: 10.05, minZ: -7.55, maxZ: 7.55 }); // 东

  // — 8面展墙 —
  wallDefs.forEach(w => {
    const halfW = WALL_W / 2 + 0.2;
    const halfD = WALL_DEPTH / 2 + 0.2;
    if (w.rotY > 0.1) {
      // 东西墙：长边沿Z
      obstacles.push({ minX: w.x - halfD, maxX: w.x + halfD, minZ: w.z - halfW, maxZ: w.z + halfW });
    } else {
      // 南北墙：长边沿X
      obstacles.push({ minX: w.x - halfW, maxX: w.x + halfW, minZ: w.z - halfD, maxZ: w.z + halfD });
    }
  });

  // — 4根圆柱 —
  const pillarR = 0.50;
  [[-3.8, -3.2], [3.8, -3.2], [-3.8, 3.2], [3.8, 3.2]].forEach(([cx, cz]) => {
    obstacles.push({ minX: cx - pillarR, maxX: cx + pillarR, minZ: cz - pillarR, maxZ: cz + pillarR });
  });

  // — 10个展台（含底座+展柜） —
  exhibitData.forEach(item => {
    let px, pz, halfSize;
    if (item.wall >= 0) {
      const w = wallDefs[item.wall];
      const isSide = w.rotY > 0.1;
      px = w.x + (isSide ? (w.x > 0 ? -1.2 : 1.2) : 0);
      pz = w.z + (isSide ? 0 : (w.z > 0 ? -1.2 : 1.2));
      halfSize = 0.35;
    } else {
      [px, pz] = item.center;
      halfSize = 0.40;
    }
    obstacles.push({ minX: px - halfSize, maxX: px + halfSize, minZ: pz - halfSize, maxZ: pz + halfSize });
  });
}

// ==================== 碰撞检测 ====================
/** 检查指定XZ坐标是否与障碍物重叠 */
function checkCollision(x, z) {
  for (const obs of obstacles) {
    if (x + PLAYER_RADIUS > obs.minX && x - PLAYER_RADIUS < obs.maxX &&
        z + PLAYER_RADIUS > obs.minZ && z - PLAYER_RADIUS < obs.maxZ) {
      return false; // 碰撞
    }
  }
  return true; // 无碰撞
}

// ==================== 初始化 lil-gui 调参面板 ====================
function initGui() {
  gui = new GUI({ title: '展厅调参', width: 280 });

  const matFolder = gui.addFolder('材质');
  matFolder.add(mats.whiteWall, 'roughness', 0, 1, 0.01).name('墙面粗糙度');
  matFolder.add(mats.whiteWall, 'metalness', 0, 1, 0.01).name('墙面金属度');
  matFolder.add(mats.darkFloor, 'roughness', 0, 1, 0.01).name('地板粗糙度');
  matFolder.add(mats.pedestal, 'roughness', 0, 1, 0.01).name('展台粗糙度');
  matFolder.add(mats.glassCase, 'roughness', 0, 1, 0.01).name('玻璃粗糙度');
  matFolder.add(mats.glassCase, 'opacity', 0, 1, 0.01).name('玻璃透明度');
  matFolder.add(mats.glassCase, 'envMapIntensity', 0, 3, 0.1).name('玻璃反射强度');

  const lightFolder = gui.addFolder('灯光');
  lightFolder.add(ambient, 'intensity', 0, 1, 0.01).name('环境光强度');
  lightFolder.add(fillLight, 'intensity', 0, 40, 0.5).name('补光强度');

  const bloomFolder = gui.addFolder('Bloom 泛光');
  bloomFolder.add(bloomPass, 'strength', 0, 3, 0.1).name('泛光强度');
  bloomFolder.add(bloomPass, 'threshold', 0, 1, 0.01).name('亮度阈值');
  bloomFolder.add(bloomPass, 'radius', 0, 1, 0.01).name('扩散半径');

  const toneFolder = gui.addFolder('色调映射');
  toneFolder.add(renderer, 'toneMappingExposure', 0, 3, 0.05).name('曝光度');

  matFolder.close();
  lightFolder.close();
  toneFolder.close();
}

// ==================== 窗口自适应 ====================
function setWindow(container) {
  window.addEventListener('resize', () => {
    const w = container.clientWidth, h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  });
}

// ==================== 场景搭建：房间 ====================
function setRoom() {
  // 地面
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), mats.darkFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 地砖网格线
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x3d3c3a, transparent: true, opacity: 0.3, depthWrite: false
  });
  for (let gx = -ROOM_W / 2; gx <= ROOM_W / 2; gx += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.001, ROOM_D), lineMat);
    line.position.set(gx, 0.002, 0);
    scene.add(line);
  }
  for (let gz = -ROOM_D / 2; gz <= ROOM_D / 2; gz += 1) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.001, 0.012), lineMat);
    line.position.set(0, 0.002, gz);
    scene.add(line);
  }

  // 天花板
  const ceilMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0e8f0, roughness: 0, metalness: 0.05,
    transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = ROOM_H;
  scene.add(ceiling);

  // 四周外墙
  const outerWallH = 2.8, outerWallT = 0.08;
  [
    [0, -ROOM_D / 2, ROOM_W + 0.5, outerWallT],
    [0,  ROOM_D / 2, ROOM_W + 0.5, outerWallT],
    [-ROOM_W / 2, 0, outerWallT, ROOM_D + 0.5],
    [ ROOM_W / 2, 0, outerWallT, ROOM_D + 0.5],
  ].forEach(([x, z, wallW, wallD]) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, outerWallH, wallD), mats.outerWall);
    wall.position.set(x, outerWallH / 2, z);
    wall.receiveShadow = true;
    wall.userData.isOuterWall = true;
    scene.add(wall);
  });
}

// ==================== 场景搭建：展墙 ====================
function setExhibitWalls() {
  wallDefs.forEach(w => {
    const group = new THREE.Group();
    group.position.set(w.x, 0, w.z);
    group.rotation.y = w.rotY;

    const wallMesh = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_W, WALL_H, WALL_DEPTH), mats.whiteWall
    );
    wallMesh.position.y = WALL_H / 2;
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    wallMesh.userData.isExhibitWall = true;
    group.add(wallMesh);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_W + 0.08, WALL_H + 0.08, WALL_DEPTH * 0.35),
      mats.blackFrame
    );
    frame.position.y = WALL_H / 2;
    frame.position.z = WALL_DEPTH * 0.35;
    group.add(frame);

    scene.add(group);
  });
}

// ==================== 场景搭建：装饰 ====================
function setDecorations() {
  [[-3.8, -3.2], [3.8, -3.2], [-3.8, 3.2], [3.8, 3.2]].forEach(([cx, cz]) => {
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.38, ROOM_H, 48), mats.whiteWall
    );
    column.position.set(cx, ROOM_H / 2, cz);
    column.castShadow = true;
    column.receiveShadow = true;
    scene.add(column);
  });

  const trackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.25, metalness: 0.7 });
  wallDefs.forEach(w => {
    const track = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 8), trackMat);
    track.rotation.z = Math.PI / 2;
    track.position.set(w.x, ROOM_H - 0.12, w.z);
    scene.add(track);
  });

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const radius = 6.8;
    const ax = Math.cos(angle) * radius, az = Math.sin(angle) * radius;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.18);
    shape.lineTo(-0.12, -0.08);
    shape.lineTo(0, 0);
    shape.lineTo(0.12, -0.08);
    const arrow = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false }),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, depthWrite: false })
    );
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.set(ax, 0.003, az);
    arrow.rotation.z = angle + Math.PI / 2;
    scene.add(arrow);
  }

  [{ x: -9, z: -7 }, { x: 9, z: 7 }].forEach(p => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.4, 48),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.4, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, 0.004, p.z);
    scene.add(ring);
  });
}

// ==================== 加载 HDR 环境贴图 ====================
function loadHDR() {
  new RGBELoader().load(
    '../models/monochrome_studio_03_8k.hdr',
    texture => {
      texture.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = texture;
      console.log('HDR 环境贴图加载完成');
    },
    undefined,
    err => { console.warn('HDR 加载失败，瓷器釉面反射将不可用', err); }
  );
}

// ==================== 加载展品模型 ====================
function loadExhibits() {
  const modelPath = '../models/';
  const loader = new GLTFLoader();

  exhibitData.forEach((item, index) => {
    const group = new THREE.Group();
    let worldPos;

    if (item.wall >= 0) {
      const wall = wallDefs[item.wall];
      const isSide = wall.rotY > 0.1;

      let ox = wall.x, oz = wall.z;
      if (isSide) {
        ox += (wall.x > 0 ? -1.2 : 1.2);
      } else {
        oz += (wall.z > 0 ? -1.2 : 1.2);
      }
      worldPos = new THREE.Vector3(ox, 0.85, oz);
      group.position.set(ox, 0, oz);
      if (isSide) group.rotation.y = Math.PI / 2;

      const pedW = 0.55, pedH = 0.85, pedD = 0.55;
      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(pedW, pedH, pedD), mats.pedestal);
      pedestal.position.y = pedH / 2;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      pedestal.userData.isPedestal = true;
      group.add(pedestal);

      const caseW = 0.52, caseH = 0.7, caseD = 0.52;
      const glassCase = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseD), mats.glassCase);
      glassCase.position.y = pedH + caseH / 2;
      glassCase.userData.isGlassCase = true;
      group.add(glassCase);

      const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(caseW, caseH, caseD));
      const edgeLine = new THREE.LineSegments(edgeGeo,
        new THREE.LineBasicMaterial({ color: 0xddddd8, transparent: true, opacity: 0.35, depthTest: true }));
      edgeLine.position.copy(glassCase.position);
      edgeLine.userData.isGlassCase = true;
      group.add(edgeLine);

    } else {
      const [px, pz] = item.center;
      const pedW = 0.58, pedH = 1.0;
      worldPos = new THREE.Vector3(px, pedH, pz);
      group.position.set(px, 0, pz);

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(pedW, pedH, pedW), mats.pedestal);
      pedestal.position.y = pedH / 2;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      pedestal.userData.isPedestal = true;
      group.add(pedestal);

      const caseW = 0.54, caseH = 0.75;
      const glassCase = new THREE.Mesh(new THREE.BoxGeometry(caseW, caseH, caseW), mats.glassCase);
      glassCase.position.y = pedH + caseH / 2;
      glassCase.userData.isGlassCase = true;
      group.add(glassCase);
    }

    scene.add(group);

    loader.load(
      modelPath + item.file,
      gltf => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const maxDim = Math.max(
          box.max.x - box.min.x,
          box.max.y - box.min.y,
          box.max.z - box.min.z
        );
        if (maxDim > 0) {
          const scale = 0.5 / maxDim;
          model.scale.set(scale, scale, scale);
        }
        const baseH = item.wall >= 0 ? 0.85 : 1.0;
        const modelScale = model.scale.y || 1;
        const centerX = (box.min.x + box.max.x) / 2;
        const centerZ = (box.min.z + box.max.z) / 2;
        model.position.set(
          -centerX * modelScale,
          baseH - box.min.y * modelScale,
          -centerZ * modelScale
        );
        model.traverse(child => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        group.add(model);
        allExhibits.push({ group, model, data: item, worldPos });
        console.log(`展品 "${item.name}" 加载完成`);
      },
      undefined,
      err => {
        allExhibits.push({ group, model: null, data: item, worldPos });
        console.error(`展品 "${item.name}" 加载失败`, err);
      }
    );
  });
}

// ==================== 行走：走向展品 ====================
/** 计算站在展品前 1.5m（面向展品）的地面坐标，设为自动行走目标 */
function walkTo(exhibitIndex) {
  const exhibit = allExhibits[exhibitIndex];
  if (!exhibit) return;

  // 从展品向展厅中心方向退 1.5m，就是参观者站立位置
  const toCenter = exhibit.worldPos.clone().normalize().multiplyScalar(-1);
  const standPos = exhibit.worldPos.clone().add(toCenter.multiplyScalar(1.5));

  navTarget = { x: standPos.x, z: standPos.z };
  navTargetExhibit = exhibitIndex;
}

/** 返回入口：走到展厅入口（西南角附近） */
function goToEntrance() {
  navTarget = { x: -8.5, z: -6.5 };
  navTargetExhibit = null;
}

// ==================== 交互：事件绑定 ====================
function setupInteraction() {
  // 欢迎页"进入展厅"按钮
  const btnEnter = document.getElementById('btnEnter');
  if (btnEnter) {
    btnEnter.addEventListener('click', () => {
      document.getElementById('welcomeOverlay').classList.add('hide');
      // 点击进入后锁定鼠标
      controls.lock();
    });
  }

  // 点击画布锁定鼠标
  renderer.domElement.addEventListener('click', () => {
    if (!document.getElementById('welcomeOverlay').classList.contains('hide')) return;
    controls.lock();
  });

  // "回到入口"按钮
  const btnOverview = document.getElementById('btnOverview');
  if (btnOverview) {
    btnOverview.addEventListener('click', goToEntrance);
  }

  // 右侧展品导航栏
  const sidebar = document.getElementById('exhibitSidebar');
  if (sidebar) {
    exhibitData.forEach((item, i) => {
      const div = document.createElement('div');
      div.className = 'side-item';
      const num = i < 9 ? (i + 1) : 0;
      div.innerHTML =
        '<span class="side-num">' + num + '</span>' +
        '<span class="side-name">' + item.name.slice(0, 7) + '</span>';
      div.title = item.name;
      div.addEventListener('click', () => {
        const idx = allExhibits.findIndex(e => e && e.data === item);
        if (idx >= 0) walkTo(idx);
      });
      sidebar.appendChild(div);
    });
  }

  // WASD 键盘状态
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k in keys) { keys[k] = true; return; }

    // F键：打开/关闭展品详情面板
    if (k === 'f') {
      if (isPanelOpen()) {
        closeInfoPanel();
      } else {
        const nearest = getNearestExhibit();
        if (nearest >= 0) openInfoPanel(nearest);
      }
      return;
    }

    // 数字键走向展品
    const loaded = allExhibits.filter(e => e);
    const keyIndex = '1234567890'.indexOf(e.key);
    if (keyIndex >= 0 && keyIndex < loaded.length) {
      walkTo(allExhibits.indexOf(loaded[keyIndex]));
      return;
    }

    // Esc 关闭面板或回到入口
    if (e.key === 'Escape') {
      if (isPanelOpen()) { closeInfoPanel(); return; }
      goToEntrance();
    }
  });

  window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    if (k in keys) keys[k] = false;
  });

  // 详情面板关闭按钮
  const infoPanelClose = document.getElementById('infoPanelClose');
  if (infoPanelClose) {
    infoPanelClose.addEventListener('click', closeInfoPanel);
  }
}

// ==================== 动画循环 ====================
function startLoop() {
  let lastTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);

    const now = performance.now();
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    // 面板打开时冻结视角
    if (isPanelOpen() && frozenCameraQuat) {
      camera.quaternion.copy(frozenCameraQuat);
    }

    // 处理玩家移动（仅在鼠标锁定、欢迎页关闭、面板关闭时）
    const overlay = document.getElementById('welcomeOverlay');
    if (controls.isLocked && overlay.classList.contains('hide') && !isPanelOpen()) {
      updateMovement(dt);
    }

    // 到达自动行走目标时清除
    if (navTarget) {
      const dx = navTarget.x - camera.position.x;
      const dz = navTarget.z - camera.position.z;
      if (Math.sqrt(dx * dx + dz * dz) < 0.5) {
        navTarget = null;
        navTargetExhibit = null;
      }
    }

    updateDetailPanel();
    composer.render();
  }
  requestAnimationFrame(animate);
}

// ==================== 玩家移动（每帧调用） ====================
function updateMovement(dt) {
  // 详情面板打开时禁止移动
  if (isPanelOpen()) return;

  // 计算移动方向（以相机朝向为基准）
  let moveX = 0, moveZ = 0;

  if (navTarget) {
    // 自动行走模式：朝目标点走
    const dx = navTarget.x - camera.position.x;
    const dz = navTarget.z - camera.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 0.1) {
      moveX = dx / dist;
      moveZ = dz / dist;
    }
  } else {
    // 自由行走模式：用相机世界方向计算前后左右
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    // 只取水平分量（XZ平面），忽略俯仰
    const fx = forward.x, fz = forward.z;
    const rx = -fz, rz = fx;  // 右方向 = 前方向顺时针旋转90°

    if (keys.w) { moveX += fx; moveZ += fz; }
    if (keys.s) { moveX -= fx; moveZ -= fz; }
    if (keys.a) { moveX -= rx; moveZ -= rz; }
    if (keys.d) { moveX += rx; moveZ += rz; }
  }

  // 归一化并乘以速度和帧间隔
  const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
  if (len < 0.001) return;
  moveX = (moveX / len) * PLAYER_SPEED * dt;
  moveZ = (moveZ / len) * PLAYER_SPEED * dt;

  // X轴和Z轴分别检测碰撞（允许沿墙滑动）
  const newX = camera.position.x + moveX;
  const newZ = camera.position.z + moveZ;
  if (checkCollision(newX, camera.position.z)) camera.position.x = newX;
  if (checkCollision(camera.position.x, newZ)) camera.position.z = newZ;

  // 锁定高度
  camera.position.y = PLAYER_HEIGHT;
}

// ==================== 详情面板更新 ====================
function updateDetailPanel() {
  const dp = document.getElementById('detailPanel');
  const dpName = document.getElementById('dpName');
  const dpInfo = document.getElementById('dpInfo');
  const fHint = document.getElementById('fHint');

  let nearestIdx = -1, nearestDist = 3;
  allExhibits.forEach((ex, i) => {
    if (!ex) return;
    const dist = camera.position.distanceTo(ex.worldPos);
    if (dist < nearestDist) { nearestDist = dist; nearestIdx = i; }
  });

  // 检查是否靠近展品（2.8m内），且鼠标已锁定
  // 底部提示：靠近展品时显示（面板打开时隐藏，避免"按F查看"的重复提示）
  const near = nearestIdx >= 0 && nearestDist < 2.8;
  if (near) {
    dp.classList.add('show');
    dpName.textContent = allExhibits[nearestIdx].data.name;
    dpInfo.textContent = allExhibits[nearestIdx].data.dynasty;
    fHint.style.display = isPanelOpen() ? 'none' : '';
  } else {
    dp.classList.remove('show');
    fHint.style.display = 'none';
  }
  // 远离展品时自动关闭面板
  if (nearestIdx < 0 || nearestDist >= 5) {
    if (isPanelOpen()) closeInfoPanel();
  }
}

// ==================== 展品详情面板（按F键） ====================
let infoPanelIndex = -1;
let frozenCameraQuat = null;  // 面板打开时保存相机朝向，用于冻结视角

function isPanelOpen() {
  return document.getElementById('infoPanel').classList.contains('show');
}

/** 获取最近展品的索引（和updateDetailPanel一致的逻辑） */
function getNearestExhibit() {
  let nearestIdx = -1, nearestDist = 3;
  allExhibits.forEach((ex, i) => {
    if (!ex) return;
    const dist = camera.position.distanceTo(ex.worldPos);
    if (dist < nearestDist) { nearestDist = dist; nearestIdx = i; }
  });
  return nearestIdx;
}

/** 打开展品详情面板 */
function openInfoPanel(index) {
  if (index < 0 || index >= exhibitInfo.length) return;
  infoPanelIndex = index;

  const info = exhibitInfo[index];
  const data = exhibitData[index];
  const panel = document.getElementById('infoPanel');
  const imagesDiv = document.getElementById('infoPanelImages');
  const textDiv = document.getElementById('infoPanelText');

  // 单张图片
  imagesDiv.innerHTML =
    '<div><img src="../images/' + info.image + '" alt="' + data.name + '"><div class="img-label">' +
    info.label + '</div></div>';

  // 文字内容
  textDiv.innerHTML =
    '<h3>' + data.name + '</h3>' +
    '<span class="dynasty-tag">' + data.dynasty + '</span>' +
    '<div class="desc-text">' + info.text + '</div>';

  panel.classList.add('show');
  // 保存当前相机朝向，用于冻结视角
  frozenCameraQuat = camera.quaternion.clone();
}

/** 关闭展品详情面板 */
function closeInfoPanel() {
  document.getElementById('infoPanel').classList.remove('show');
  infoPanelIndex = -1;
  frozenCameraQuat = null;
}

// 关闭按钮事件（在 setupInteraction 中绑定）
// ...
