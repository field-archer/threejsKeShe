var scene = new THREE.Scene();

//创建天空盒
var skyBox = new THREE.SphereGeometry(250, 50, 50);
var textureLoader = new THREE.TextureLoader();
var skyTexture = textureLoader.load('lilienstein_8k.png');
var skyMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.BackSide,
    map:skyTexture
});
var skyMesh = new THREE.Mesh(skyBox, skyMaterial);
scene.add(skyMesh);


//创建一个地面
var groundGeometry = new THREE.PlaneBufferGeometry(1000, 1000, 1, 1);
var grassTexture = new THREE.TextureLoader().load("grass.jpg");
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(10, 10);
var groundMaterial = new THREE.MeshLambertMaterial({
    map: grassTexture,
});
var groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
groundMesh.translateY(-20);
scene.add(groundMesh);
groundMesh.rotateX(-Math.PI / 2);

//****************************************************
var waterGeometry = new THREE.PlaneBufferGeometry(100, 1000, 1, 1);
// 加载水纹理贴图
var row =30;
var col =600;
var A=0.5;
var S = 1;
var dir1 = new THREE.Vector2(1,1);
var dir2 = new THREE.Vector2(1,0);
var f =1;
var time =0
var water_geometry = new THREE.PlaneGeometry(30,600,row, col);
water_geometry.rotateX(Math.PI/2);
var waterTexture = new THREE.TextureLoader().load("water2.png");
waterTexture.wrapS = THREE.RepeatWrapping;
waterTexture.wrapT = THREE.RepeatWrapping;
var water_material = new THREE.MeshPhongMaterial({
    //color:0x111199,
    //wireframe:true,
    side:THREE.DoubleSide,
    //depthTest: false,
    //transparent:true,
    //opacity:0.6,
    map: waterTexture
});
var water_mesh = new THREE.Mesh(water_geometry,water_material)
water_mesh.translateY(-20);
water_mesh.translateX(-100);
scene.add(water_mesh);
//water_mesh.rotateX(-Math.PI / 2);
water_mesh.translateY(1);


//****************************************************
let loader = new THREE.TGALoader();
var treeTexture = loader.load("tree.tga");
// 批量创建表示雨滴的精灵模型
for (let i = 0; i < 100; i++) {
    var spriteMaterial = new THREE.SpriteMaterial({
    map:treeTexture,//设置精灵纹理贴图
    });
    // 创建精灵模型对象
    var sprite = new THREE.Sprite(spriteMaterial);
    scene.add(sprite);
    // 控制精灵大小,
    sprite.scale.set(20, 20, 1); //// 只需要设置x、y两个分量就可以
    var k1 = Math.random() - 0.5;
    var y = -15;
    var k2 = Math.random() - 0.5;
    // 设置精灵模型位置，在整个空间上上随机分布
    sprite.position.set(500 * k1, y,500*k2)
}

//点光源
var point = new THREE.PointLight(0xffffff);
point.position.set(0, 2, 0); //点光源位置
scene.add(point); //点光源添加到场景中
//环境光
var ambient = new THREE.AmbientLight(0x888888);
scene.add(ambient);

var width = window.innerWidth; //窗口宽度
var height = window.innerHeight; //窗口高度
/**透视投影相机对象*/
var camera = new THREE.PerspectiveCamera(60, width / height, 1, 3000);
camera.position.set(0, 100, 0); //设置相机位置


//着色器火焰
var geometry = new THREE.PlaneGeometry(300,300,1, 1);
var material = new THREE.RawShaderMaterial({ 
    uniforms: {
        iTime: { value: 1.0 },
        iResolution: { value: new THREE.Vector2(width * 1.0, height * 1.0)},
        //iMouse: { value: m1 },
        //modelMatrix: { value: new THREE.Matrix4() },
        //viewMatrix:{value: new THREE.Matrix4()},
        planePosition:{value: new THREE.Vector3()},
        planeDirection:{value:new THREE.Vector3()}
    },
    side:THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    vertexShader: document.getElementById('vertexShader').textContent,
    fragmentShader: document.getElementById('fragmentShader').textContent, 
});

var plane = new THREE.Mesh(geometry, material);
plane.rotateX(-Math.PI); 
scene.add(plane);


/**
 * 创建渲染器对象
 */
var renderer = new THREE.WebGLRenderer();
renderer.setSize(width, height); //设置渲染区域尺寸
renderer.setClearColor(0xb9d3ff, 1); //设置背景颜色
document.body.appendChild(renderer.domElement); //body元素中插入canvas对象


var next = 0;

function render() {
    renderer.render(scene, camera); //执行渲染操作
    requestAnimationFrame(render);
    plane.material.uniforms.iTime.value += 0.01;
    plane.material.uniforms.planePosition.value=plane.position;
    plane.material.uniforms.planeDirection.value = camera.position.sub(plane.position);
    waterTexture.offset.y -=0.001;
    wave(row,col,dir1,dir2,f,time+=0.1);
}





function wave(row,col,dir1,dir2,f,time){
    for(var i =0;i<row+1;i++)
    {
        for(var j=0;j<col+1;j++)
        {
            var height = A*Math.sin((dir1.x*i+dir1.y*j)*f+time);
            height += A*Math.sin((dir2.x*i+dir2.y*j)*f+time)
            ball_height =height+0.5;

            water_geometry.vertices[i*col+j].y=height;
        }
    }
    water_geometry.verticesNeedUpdate=true;
    water_geometry.computeVertexNormals(true);
}
render();
//创建控件对象  相机对象camera作为参数   控件可以监听鼠标的变化，改变相机对象的属性
var controls = new THREE.OrbitControls(camera,renderer.domElement);
//监听鼠标事件，触发渲染函数，更新canvas画布渲染效果
// controls.addEventListener('change', render);
