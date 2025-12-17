import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

document.body.style.margin = '0';
document.body.style.overflow = 'hidden';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1a1a1a');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const app = document.querySelector('#app');
app ? app.appendChild(renderer.domElement) : document.body.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(0, 25, 90);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.1;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.panSpeed = 2.0;
controls.zoomSpeed = 2.0;
controls.rotateSpeed = 0.7;

const textureLoader = new THREE.TextureLoader();
const exrLoader = new EXRLoader();
exrLoader.load('/textures/qwantani_dusk_2_puresky_2k.exr', (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    scene.background = texture;
});

const dirLight = new THREE.DirectionalLight(0xffffff, 2);
dirLight.position.set(100, 200, 100);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 4096;
dirLight.shadow.mapSize.height = 4096;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 2000;
dirLight.shadow.camera.left = -1000;
dirLight.shadow.camera.right = 1000;
dirLight.shadow.camera.top = 1000;
dirLight.shadow.camera.bottom = -1000;
dirLight.shadow.bias = -0.0001;
scene.add(dirLight);

const gltfLoader = new GLTFLoader();
const shipsData = [];

gltfLoader.load('/models/statue_of_liberty.glb', (gltf) => {
    const model = gltf.scene;
    model.position.set(0, 2.0, 0);
    model.traverse(c => { if(c.isMesh) { c.castShadow = true; c.receiveShadow = true; }});
    scene.add(model);
});

gltfLoader.load('/models/low_poly_island.glb', (gltf) => {
    const island = gltf.scene;
    island.scale.set(600, 600, 600);
    island.position.set(0, -25.0, 0);
    island.traverse(c => { if(c.isMesh) { c.castShadow = true; c.receiveShadow = true; }});
    scene.add(island);
});

gltfLoader.load('/models/liberty_ship.glb', (gltf) => {
    const baseShip = gltf.scene;
    baseShip.scale.set(300, 300, 300);
    baseShip.traverse(c => { if(c.isMesh) { c.castShadow = true; c.receiveShadow = true; }});

    const positions = [
        { x: 450, z: 450 }, { x: -500, z: 400 }, { x: 550, z: -400 },
        { x: -480, z: -480 }, { x: 600, z: 100 }, { x: -550, z: 150 }, { x: 0, z: -600 }
    ];

    positions.forEach(pos => {
        const ship = baseShip.clone();
        ship.position.set(pos.x, -16.0, pos.z);
        ship.rotation.y = Math.random() * Math.PI * 2;
        scene.add(ship);
        shipsData.push({
            mesh: ship,
            initialY: -16.0,
            phase: Math.random() * 100,
            speed: 0.04 + Math.random() * 0.06
        });
    });
});

// --- МАТЕРІАЛ ДЛЯ П'ЄДЕСТАЛУ  ---
const stoneColor = textureLoader.load('/textures/Wall/plastered_wall_03_diff_1k.jpg');
const stoneDisp = textureLoader.load('/textures/Wall/plastered_wall_03_disp_1k.jpg');
const stoneAO = textureLoader.load('/textures/Wall/plastered_wall_03_ao_1k.jpg');
const stoneARM = textureLoader.load('/textures/Wall/plastered_wall_03_arm_1k.jpg');

[stoneColor, stoneDisp, stoneAO, stoneARM].forEach(tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
});

const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneColor,
    displacementMap: stoneDisp,
    displacementScale: 0.2,
    aoMap: stoneAO,
    aoMapIntensity: 1.5,
    roughnessMap: stoneARM,
    metalnessMap: stoneARM,
    roughness: 1,
    metalness: 0
});

// --- МАТЕРІАЛ ДЛЯ ЗІРКИ ---
const tilesDiff = textureLoader.load('/textures/Wall/Star/stone_tiles_02_diff_1k.jpg');
const tilesDisp = textureLoader.load('/textures/Wall/Star/stone_tiles_02_disp_1k.jpg');
const tilesAO = textureLoader.load('/textures/Wall/Star/stone_tiles_02_ao_1k.jpg');
const tilesARM = textureLoader.load('/textures/Wall/Star/stone_tiles_02_arm_1k.jpg');

[tilesDiff, tilesDisp, tilesAO, tilesARM].forEach(tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
});

const starMat = new THREE.MeshStandardMaterial({
    map: tilesDiff,
    displacementMap: tilesDisp,
    displacementScale: 0.15,
    aoMap: tilesAO,
    aoMapIntensity: 1.0,
    roughnessMap: tilesARM,
    metalnessMap: tilesARM,
    roughness: 1,
    metalness: 0
});


const starShape = new THREE.Shape();
const pts = 11, outR = 26, inR = 17;
for (let i = 0; i < pts * 2; i++) {
    const a = (i / (pts * 2)) * Math.PI * 2;
    const r = (i % 2 === 0) ? outR : inR;
    i === 0 ? starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
}
starShape.closePath();

const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 7, bevelEnabled: false }), starMat);
starMesh.rotation.x = -Math.PI / 2;
starMesh.position.y = -14.0;
starMesh.receiveShadow = true;
starMesh.castShadow = true;
scene.add(starMesh);

const pedestal = new THREE.Mesh(new THREE.BoxGeometry(12, 8, 12, 64, 64, 64), stoneMat);
pedestal.position.y = -3.0;
pedestal.receiveShadow = true;
pedestal.castShadow = true;
scene.add(pedestal);

const podium = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.5, 1, 64, 64), stoneMat);
podium.position.y = 1.5;
podium.receiveShadow = true;
podium.castShadow = true;
scene.add(podium);

const waterGeometry = new THREE.PlaneGeometry(50000, 50000, 100, 100);
const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0x0033bb,
    roughness: 0.1,
    metalness: 0.2,
    transparent: true,
    opacity: 0.85
});
const water = new THREE.Mesh(waterGeometry, waterMaterial);
water.rotation.x = -Math.PI / 2;
water.position.y = -15;
water.receiveShadow = true;
scene.add(water);


// --- СНІГ ---
const snowTexture = textureLoader.load('/textures/snow.png');

const pCount = 400000;
const pPos = new Float32Array(pCount * 3);
const pRnd = new Float32Array(pCount);
for(let i=0; i<pCount; i++) {
    pPos[i*3] = (Math.random()-0.5)*2500; pPos[i*3+1] = Math.random()*300; pPos[i*3+2] = (Math.random()-0.5)*2500;
    pRnd[i] = Math.random();
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('aRandom', new THREE.BufferAttribute(pRnd, 1));

const pMat = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uTexture: { value: snowTexture }
    },
    vertexShader: `
        uniform float uTime;
        attribute float aRandom;
        varying float vAlpha;
        void main() {
            vec3 pos = position;
            pos.y -= uTime * 2.0;
            pos.y = mod(pos.y, 300.0);
            pos.x += cos(uTime * 0.5 + aRandom * 5.0) * 0.5;
            vec4 mv = modelViewMatrix * vec4(pos, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (10.0 * aRandom + 4.0) * (10.0 / -mv.z);
            vAlpha = 0.8 + 0.2 * sin(uTime + aRandom * 10.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D uTexture;
        varying float vAlpha;
        void main() {
            vec4 texColor = texture2D(uTexture, gl_PointCoord);
            if (texColor.a < 0.01) discard;
            gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * texColor.a);
        }
    `,
    transparent: true,
    depthWrite: false
});

scene.add(new THREE.Points(pGeo, pMat));

const clock = new THREE.Clock();
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    pMat.uniforms.uTime.value = t;

    water.position.y = -15 + Math.sin(t * 0.5) * 0.3;

    shipsData.forEach(d => {
        const s = d.mesh;
        s.translateZ(d.speed);
        const time = t + d.phase;
        s.rotation.z = (Math.sin(time) * 0.06) + (Math.cos(time * 1.2) * 0.03);
        s.rotation.x = Math.sin(time * 0.7) * 0.03;
        s.position.y = d.initialY + Math.sin(time * 1.5) * 0.15;

        if (Math.hypot(s.position.x, s.position.z) < 420) {
            let da = Math.atan2(s.position.x, s.position.z) - s.rotation.y;
            while (da > Math.PI) da -= Math.PI * 2;
            while (da < -Math.PI) da += Math.PI * 2;
            s.rotation.y += da * 0.02;
        }
    });

    controls.update();
    renderer.render(scene, camera);
}
animate();