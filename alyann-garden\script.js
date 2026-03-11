const relationshipStartDate = new Date("2026-02-09T00:00:00");
const DAY_MS = 24 * 60 * 60 * 1000;
const CYCLE_SECONDS = 60;

const messages = [
  "Je sais toujours pas comment j'ai reussi a te pecho... mais je prends.",
  "Statistiquement je pense que je suis ton meilleur choix.",
  "Je t'aime meme quand tu voles la couette.",
  "Si on etait dans un RPG tu serais mon loot legendaire.",
  "Ton sourire est mon cheat code.",
  "Je crois que j'ai gagne a la loterie sans ticket.",
  "Je t'aime meme quand tu fais semblant d'avoir raison.",
  "Tu es mon endroit prefere.",
  "Je te garde. Desole.",
  "Je t'aime plus que les grasses matinees.",
  "Merci d'etre aussi belle.",
  "Je suis tombe amoureux et j'ai pas essaye de me relever.",
  "Je t'aime meme quand tu choisis le film.",
  "Tu es mon bug prefere dans la matrice.",
  "Je t'aime meme quand tu piques mes hoodies.",
  "Tu rends mes journees beaucoup trop faciles a aimer.",
  "J'avoue parfois je te regarde et je me demande comment j'ai eu autant de chance.",
  "Mon endroit prefere reste toujours pres de toi.",
  "Meme dans une autre vie je pense que je te choisirais.",
  "Je crois que mon plan c'est de t'aimer tres longtemps."
];

const seasonMap = {
  spring: { label: "Printemps", daySky: "#b8efd0", nightSky: "#0f1b2e", dayGround: "#73b16c", nightGround: "#345040" },
  summer: { label: "Ete", daySky: "#93d0ff", nightSky: "#0a1834", dayGround: "#65af57", nightGround: "#2f4e38" },
  autumn: { label: "Automne", daySky: "#f6c38f", nightSky: "#24141f", dayGround: "#9a7446", nightGround: "#4b3525" },
  winter: { label: "Hiver", daySky: "#c9dcf3", nightSky: "#101a2f", dayGround: "#8fa1b2", nightGround: "#4f6177" }
};

const dom = {
  sceneContainer: document.getElementById("scene-container"),
  intro: document.getElementById("intro"),
  introText: document.getElementById("intro-text"),
  uiLayer: document.getElementById("ui-layer"),
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds"),
  messageText: document.getElementById("message-text"),
  loveMeter: document.getElementById("love-meter"),
  seasonLabel: document.getElementById("season-label"),
  musicToggle: document.getElementById("music-toggle"),
  bgMusic: document.getElementById("bg-music"),
  secretMessage: document.getElementById("secret-message"),
  birthdayBanner: document.getElementById("birthday-banner"),
  hundredBanner: document.getElementById("hundred-banner"),
  treasurePanel: document.getElementById("treasure-panel"),
  treasureClose: document.getElementById("treasure-close")
};

let scene, camera, renderer, clock, raycaster, pointer;
let ground, ambientLight, sunLight, moonLight, fillLight, goldenLight;

const skyTemp = new THREE.Color();
const groundTemp = new THREE.Color();

const state = {
  days: 0,
  stage: 0,
  season: "spring",
  dayFactor: 1,
  flowers: [],
  newFlower: null,
  orbs: [],
  particles: { stars: [], butterflies: [], fireflies: [], leaves: [], snow: [] },
  constellation: { lines: [], nodes: [], progress: 0 },
  tree: { group: null, meshes: [], streak: 0, last: 0 },
  chest: { group: null, meshes: [], lid: null, opened: false, clickable: false },
  birthday: { started: false, active: false, start: 0, lastBurst: 0, bursts: [], petals: [] },
  hundred: { started: false, active: false, start: 0 }
};

const assets = {};

init();

function init() {
  recalcMeta();
  updateLoveAndMessage();
  updateSeasonLabel();

  initScene();
  buildGarden();

  setupMusic();
  setupInteractions();
  startIntro();

  updateCounter();
  setInterval(updateCounter, 1000);

  maybeTriggerSpecialEvents();
  animate();
}

function recalcMeta(now = new Date()) {
  const diff = Math.max(0, now.getTime() - relationshipStartDate.getTime());
  state.days = Math.floor(diff / DAY_MS);
  state.stage = getStage(state.days);
  state.season = getSeason(now);
}

function getStage(days) {
  if (days <= 30) return 0;
  if (days < 100) return 1;
  if (days < 365) return 2;
  return 3;
}

function getSeason(date) {
  // Systeme des saisons: selection automatique suivant le mois courant.
  const m = date.getMonth();
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "autumn";
  return "winter";
}

function updateLoveAndMessage() {
  dom.messageText.textContent = messages[state.days % messages.length];
  dom.loveMeter.textContent = `Niveau d'amour : infini + ${(state.days * 0.18).toFixed(2)}`;
}

function updateSeasonLabel() {
  dom.seasonLabel.textContent = `Saison actuelle : ${seasonMap[state.season].label}`;
}

function updateCounter() {
  // Logique du timer: calcul en direct du temps ecoule depuis le 9 fevrier 2026.
  const now = new Date();
  const diff = Math.max(0, now.getTime() - relationshipStartDate.getTime());

  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff % DAY_MS) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  dom.days.textContent = String(days);
  dom.hours.textContent = String(hours).padStart(2, "0");
  dom.minutes.textContent = String(minutes).padStart(2, "0");
  dom.seconds.textContent = String(seconds).padStart(2, "0");

  if (days !== state.days) {
    state.days = days;
    state.stage = getStage(days);
    state.season = getSeason(now);
    updateLoveAndMessage();
    updateSeasonLabel();
    buildGarden();
    if (days === 100 && !state.hundred.started) startHundredEvent();
  }
}
function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1326");
  scene.fog = new THREE.Fog("#0b1326", 16, 36);

  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 5.8, 13.5);
  camera.lookAt(0, 1.6, 0);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  dom.sceneContainer.appendChild(renderer.domElement);

  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();
  pointer = new THREE.Vector2();

  ambientLight = new THREE.HemisphereLight("#f4ecff", "#2a4735", 0.86);
  scene.add(ambientLight);

  sunLight = new THREE.DirectionalLight("#ffe8c8", 1.25);
  sunLight.position.set(7, 13, 5);
  scene.add(sunLight);

  moonLight = new THREE.DirectionalLight("#b4c9ff", 0.32);
  moonLight.position.set(-8, 10, -7);
  scene.add(moonLight);

  fillLight = new THREE.PointLight("#ffacd8", 0.5, 35);
  fillLight.position.set(0, 5, 2);
  scene.add(fillLight);

  goldenLight = new THREE.PointLight("#ffd36f", 0, 26);
  goldenLight.position.set(0, 4, -1.5);
  scene.add(goldenLight);

  createAssets();
  createGround();
  createParticles();
  createConstellation();

  window.addEventListener("resize", onResize);
}

function createAssets() {
  assets.stemGeo = new THREE.CylinderGeometry(0.05, 0.07, 1, 6);
  assets.blossomGeo = new THREE.SphereGeometry(0.18, 9, 9);
  assets.petalGeo = new THREE.SphereGeometry(0.12, 8, 8);
  assets.stemMat = new THREE.MeshStandardMaterial({ color: "#4f9265", roughness: 0.85, metalness: 0.02 });
  assets.centerMat = new THREE.MeshStandardMaterial({ color: "#ffd890", roughness: 0.5, metalness: 0.05 });
  assets.petalMats = [
    new THREE.MeshStandardMaterial({ color: "#ff99c9", roughness: 0.42, metalness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: "#f8a7f1", roughness: 0.44, metalness: 0.08 }),
    new THREE.MeshStandardMaterial({ color: "#ffb2d8", roughness: 0.45, metalness: 0.06 }),
    new THREE.MeshStandardMaterial({ color: "#ffd1e8", roughness: 0.48, metalness: 0.04 })
  ];

  assets.treeTrunkGeo = new THREE.CylinderGeometry(0.34, 0.52, 3.4, 9);
  assets.treeTopGeo = new THREE.SphereGeometry(1.5, 16, 12);
  assets.treeTrunkMat = new THREE.MeshStandardMaterial({ color: "#7f5237", roughness: 0.9 });
  assets.treeTopMat = new THREE.MeshStandardMaterial({ color: "#88b86f", roughness: 0.75 });

  assets.chestBaseGeo = new THREE.BoxGeometry(1.2, 0.6, 0.8);
  assets.chestLidGeo = new THREE.BoxGeometry(1.2, 0.28, 0.8);
  assets.chestBaseMat = new THREE.MeshStandardMaterial({ color: "#966f43", roughness: 0.72, metalness: 0.12 });
  assets.chestBandMat = new THREE.MeshStandardMaterial({ color: "#f8cf7a", roughness: 0.3, metalness: 0.8 });
}

function createGround() {
  ground = new THREE.Mesh(
    new THREE.CircleGeometry(12, 64),
    new THREE.MeshStandardMaterial({ color: "#6ba86b", roughness: 0.92, metalness: 0.02 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
}

function createParticles() {
  createStars(120);
  createButterflies(16);
  createFireflies(44);
  createLeaves(52);
  createSnow(70);
}

function buildGarden() {
  // Croissance du jardin: une fleur est creee pour chaque jour passe ensemble.
  clearGarden();

  const radiusByStage = [4.8, 6.8, 8.9, 10.8];
  const radius = radiusByStage[state.stage];
  ground.scale.set(radius / 12, radius / 12, radius / 12);

  const count = Math.max(0, state.days);
  const lowDetail = count > 350;

  for (let i = 0; i < count; i += 1) {
    const isLatest = i === count - 1;
    const position = isLatest ? new THREE.Vector3(0, 0, 2.4) : flowerPosition(i, radius);
    createFlower(i, position, lowDetail, isLatest);
  }

  if (state.stage >= 2) createOrbs(state.stage === 2 ? 14 : 22, radius + 0.4);
  if (state.stage >= 3) createLargeTree();
}

function clearGarden() {
  for (const flower of state.flowers) scene.remove(flower);
  state.flowers = [];
  state.newFlower = null;

  for (const orb of state.orbs) scene.remove(orb);
  state.orbs = [];

  if (state.tree.group) scene.remove(state.tree.group);
  state.tree.group = null;
  state.tree.meshes = [];
  state.tree.streak = 0;

  if (state.stage < 3 && state.chest.group) {
    scene.remove(state.chest.group);
    state.chest.group = null;
    state.chest.meshes = [];
    state.chest.lid = null;
    state.chest.opened = false;
    state.chest.clickable = false;
    dom.treasurePanel.classList.remove("show");
  }
}

function createFlower(i, position, lowDetail, animateGrowth) {
  const flower = new THREE.Group();
  flower.position.copy(position);

  const h = 0.6 + seeded(i + 102) * 0.9;
  const stem = new THREE.Mesh(assets.stemGeo, assets.stemMat);
  stem.scale.y = h;
  stem.position.y = h * 0.5;
  flower.add(stem);

  const bloom = new THREE.Group();
  bloom.position.y = h;
  bloom.add(new THREE.Mesh(assets.blossomGeo, assets.centerMat));

  if (!lowDetail) {
    const mat = assets.petalMats[Math.floor(seeded(i + 106) * assets.petalMats.length)];
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(assets.petalGeo, mat);
      petal.position.set(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18);
      petal.scale.set(1.2, 0.7, 1.2);
      bloom.add(petal);
    }
  }

  flower.add(bloom);
  flower.userData.growth = animateGrowth ? 0.02 : 1;

  if (animateGrowth) {
    state.newFlower = { group: flower, start: performance.now(), duration: 3400 };
  }

  state.flowers.push(flower);
  scene.add(flower);
}

function createOrbs(count, radius) {
  for (let i = 0; i < count; i += 1) {
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? "#ffd7aa" : "#f7adf0",
        emissive: i % 2 === 0 ? "#ffce79" : "#f59ce9",
        emissiveIntensity: 0.5,
        roughness: 0.35,
        metalness: 0.2
      })
    );

    const a = (i / count) * Math.PI * 2;
    orb.position.set(Math.cos(a) * radius, 0.5 + seeded(i + 202) * 0.8, Math.sin(a) * radius);
    orb.userData = { baseY: orb.position.y, offset: seeded(i + 203) * Math.PI * 2, speed: 0.7 + seeded(i + 204) * 0.5 };
    state.orbs.push(orb);
    scene.add(orb);
  }
}

function flowerPosition(i, radius) {
  const a = seeded(i + 300) * Math.PI * 2;
  const d = Math.pow(seeded(i + 301), 0.74) * (radius - 0.4);
  return new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d);
}

function seeded(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
function createLargeTree() {
  const g = new THREE.Group();
  g.position.set(-2.9, 0, -3.6);

  const trunk = new THREE.Mesh(assets.treeTrunkGeo, assets.treeTrunkMat);
  trunk.position.y = 1.7;
  trunk.userData.hit = "tree";

  const top1 = new THREE.Mesh(assets.treeTopGeo, assets.treeTopMat);
  top1.position.set(0, 3.8, 0);
  top1.userData.hit = "tree";

  const top2 = new THREE.Mesh(assets.treeTopGeo, assets.treeTopMat);
  top2.scale.set(0.75, 0.68, 0.75);
  top2.position.set(-1.1, 3.2, 0.2);
  top2.userData.hit = "tree";

  const top3 = new THREE.Mesh(assets.treeTopGeo, assets.treeTopMat);
  top3.scale.set(0.72, 0.66, 0.72);
  top3.position.set(1.1, 3.15, -0.2);
  top3.userData.hit = "tree";

  g.add(trunk, top1, top2, top3);
  scene.add(g);
  state.tree.group = g;
  state.tree.meshes = [trunk, top1, top2, top3];
}

function createTreasureChest() {
  if (state.chest.group) return;

  const g = new THREE.Group();
  g.position.set(2.6, 0.42, 2);

  const base = new THREE.Mesh(assets.chestBaseGeo, assets.chestBaseMat);
  base.userData.hit = "chest";

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.82), assets.chestBandMat);
  band.position.y = 0.06;
  band.userData.hit = "chest";

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.3, -0.36);

  const lid = new THREE.Mesh(assets.chestLidGeo, assets.chestBaseMat);
  lid.position.set(0, 0.12, 0.36);
  lid.userData.hit = "chest";

  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.82), assets.chestBandMat);
  lidBand.position.set(0, 0.05, 0.36);
  lidBand.userData.hit = "chest";

  lidPivot.add(lid, lidBand);
  g.add(base, band, lidPivot);
  scene.add(g);

  state.chest.group = g;
  state.chest.meshes = [base, band, lid, lidBand];
  state.chest.lid = lidPivot;
  state.chest.clickable = true;
}

function setupInteractions() {
  window.addEventListener("pointerdown", onPointer);
  dom.treasureClose.addEventListener("click", () => dom.treasurePanel.classList.remove("show"));
}

function onPointer(e) {
  const t = e.target;
  if (t.closest("#music-toggle") || t.closest("#treasure-panel")) return;

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects([...state.tree.meshes, ...state.chest.meshes], false);
  if (!hits.length) return;

  const type = hits[0].object.userData.hit;
  if (type === "tree") onTreeClick();
  if (type === "chest" && state.chest.clickable) {
    state.chest.opened = true;
    dom.treasurePanel.classList.add("show");
  }
}

function onTreeClick() {
  const now = performance.now();
  state.tree.streak = now - state.tree.last <= 900 ? state.tree.streak + 1 : 1;
  state.tree.last = now;
  if (state.tree.streak >= 5) {
    state.tree.streak = 0;
    show(dom.secretMessage, 3600);
  }
}

function setupMusic() {
  const audio = dom.bgMusic;
  audio.volume = 0.5;
  audio.muted = true;

  dom.musicToggle.addEventListener("click", async () => {
    if (audio.paused) {
      try {
        audio.muted = false;
        await audio.play();
        dom.musicToggle.textContent = "Pause musique";
      } catch (_e) {
        dom.musicToggle.textContent = "Musique indisponible";
      }
    } else {
      audio.pause();
      dom.musicToggle.textContent = "Lancer la musique";
    }
  });
}

function startIntro() {
  setTimeout(() => dom.introText.classList.add("visible"), 1200);
  setTimeout(() => {
    dom.intro.classList.add("hide");
    dom.sceneContainer.classList.add("ready");
    dom.uiLayer.classList.add("ready");
  }, 5200);
}

function maybeTriggerSpecialEvents() {
  const today = new Date();
  if (today.getMonth() === 1 && today.getDate() === 19 && !state.birthday.started) startBirthdayEvent();
  if (state.days === 100 && !state.hundred.started) startHundredEvent();
}

function startBirthdayEvent() {
  // Evenement anniversaire: feux d'artifice + explosion de petales, puis apparition du coffre.
  state.birthday.started = true;
  state.birthday.active = true;
  state.birthday.start = clock.elapsedTime;
  state.birthday.lastBurst = -999;
  show(dom.birthdayBanner, 9000);
  spawnPetals();
  setTimeout(createTreasureChest, 5000);
}

function startHundredEvent() {
  state.hundred.started = true;
  state.hundred.active = true;
  state.hundred.start = clock.elapsedTime;
  show(dom.hundredBanner, 10000);
}

function show(el, ms) {
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), ms);
}

function createStars(n) {
  const geo = new THREE.SphereGeometry(0.05, 6, 6);
  for (let i = 0; i < n; i += 1) {
    const m = new THREE.MeshBasicMaterial({ color: "#d9ecff", transparent: true, opacity: 0 });
    const star = new THREE.Mesh(geo, m);
    star.position.set((seeded(i + 1) - 0.5) * 28, 6 + seeded(i + 2) * 8, -6 - seeded(i + 3) * 15);
    star.userData = { speed: 1.5 + seeded(i + 4) * 2, off: seeded(i + 5) * Math.PI * 2 };
    scene.add(star);
    state.particles.stars.push(star);
  }
}

function createButterflies(n) {
  const wingGeo = new THREE.SphereGeometry(0.08, 8, 6);
  const bodyGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.18, 6);
  for (let i = 0; i < n; i += 1) {
    const g = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({ color: i % 2 ? "#ffe4a8" : "#ffd2f5", roughness: 0.4, metalness: 0.05 });
    const left = new THREE.Mesh(wingGeo, wingMat);
    left.scale.set(1.55, 0.55, 0.5);
    left.position.x = -0.08;
    const right = new THREE.Mesh(wingGeo, wingMat);
    right.scale.set(1.55, 0.55, 0.5);
    right.position.x = 0.08;
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: "#3f3450", roughness: 0.9 }));
    body.rotation.z = Math.PI / 2;
    g.add(left, right, body);
    scene.add(g);
    state.particles.butterflies.push({ g, left, right, r: 2 + seeded(i + 11) * 6, s: 0.32 + seeded(i + 12) * 0.45, h: 1.4 + seeded(i + 13) * 1.9, o: seeded(i + 14) * Math.PI * 2 });
  }
}
function createFireflies(n) {
  const geo = new THREE.SphereGeometry(0.045, 6, 6);
  for (let i = 0; i < n; i += 1) {
    const m = new THREE.MeshStandardMaterial({ color: "#ffe9a3", emissive: "#ffd66f", emissiveIntensity: 0, roughness: 0.35, metalness: 0.05 });
    const fly = new THREE.Mesh(geo, m);
    scene.add(fly);
    state.particles.fireflies.push({ mesh: fly, r: 1 + seeded(i + 21) * 8.2, s: 0.25 + seeded(i + 22) * 0.38, h: 0.6 + seeded(i + 23) * 2.2, o: seeded(i + 24) * Math.PI * 2 });
  }
}

function createLeaves(n) {
  const geo = new THREE.PlaneGeometry(0.17, 0.11);
  const colors = ["#f0af73", "#c97139", "#f9cd85"];
  for (let i = 0; i < n; i += 1) {
    const leaf = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.84, side: THREE.DoubleSide }));
    leaf.position.set((seeded(i + 31) - 0.5) * 20, seeded(i + 32) * 8, (seeded(i + 33) - 0.5) * 16);
    leaf.rotation.x = -Math.PI / 2;
    scene.add(leaf);
    state.particles.leaves.push({ mesh: leaf, speed: 0.65 + seeded(i + 34) * 0.85, drift: 0.25 + seeded(i + 35) * 0.4, off: seeded(i + 36) * Math.PI * 2 });
  }
}

function createSnow(n) {
  const geo = new THREE.SphereGeometry(0.05, 6, 6);
  for (let i = 0; i < n; i += 1) {
    const flake = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#f6fbff", transparent: true, opacity: 0.9 }));
    flake.position.set((seeded(i + 41) - 0.5) * 21, seeded(i + 42) * 9, (seeded(i + 43) - 0.5) * 18);
    scene.add(flake);
    state.particles.snow.push({ mesh: flake, speed: 0.32 + seeded(i + 44) * 0.32, sway: 0.2 + seeded(i + 45) * 0.28, off: seeded(i + 46) * Math.PI * 2 });
  }
}

function createConstellation() {
  const z = -11;
  const segs = [
    [-5.4, 9.2, -4.9, 10.1], [-4.9, 10.1, -4.4, 9.2], [-5.2, 9.65, -4.6, 9.65],
    [-3.9, 10.1, -3.9, 9.2], [-3.9, 9.2, -3.3, 9.2],
    [-2.8, 10.1, -2.4, 9.6], [-2.0, 10.1, -2.4, 9.6], [-2.4, 9.6, -2.4, 9.2],
    [-1.7, 9.2, -1.2, 10.1], [-1.2, 10.1, -0.7, 9.2], [-1.5, 9.65, -0.9, 9.65],
    [-0.2, 9.2, -0.2, 10.1], [-0.2, 10.1, 0.4, 9.2], [0.4, 9.2, 0.4, 10.1],
    [0.9, 9.2, 0.9, 10.1], [0.9, 10.1, 1.5, 9.2], [1.5, 9.2, 1.5, 10.1]
  ];

  const seen = new Map();
  for (const [x1, y1, x2, y2] of segs) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, y1, z), new THREE.Vector3(x2, y2, z)]),
      new THREE.LineBasicMaterial({ color: "#d0e5ff", transparent: true, opacity: 0 })
    );
    line.visible = false;
    scene.add(line);
    state.constellation.lines.push(line);

    for (const p of [[x1, y1], [x2, y2]]) {
      const key = `${p[0].toFixed(2)}:${p[1].toFixed(2)}`;
      if (seen.has(key)) continue;
      seen.set(key, true);
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 6),
        new THREE.MeshStandardMaterial({ color: "#ebf4ff", emissive: "#cde2ff", emissiveIntensity: 0, transparent: true, opacity: 0 })
      );
      node.position.set(p[0], p[1], z);
      scene.add(node);
      state.constellation.nodes.push(node);
    }
  }
}

function spawnFirework() {
  const origin = new THREE.Vector3((Math.random() - 0.5) * 8, 5.6 + Math.random() * 2.4, -2.5 - Math.random() * 7);
  const colors = ["#ffd66f", "#ff9fd6", "#a9c8ff", "#ffeeb2"];

  for (let i = 0; i < 34; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 6, 6),
      new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)], transparent: true, opacity: 1 })
    );

    const dir = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
    const vel = dir.multiplyScalar(1.7 + Math.random() * 2.2);
    mesh.position.copy(origin);
    scene.add(mesh);
    state.birthday.bursts.push({ mesh, vel, life: 0, max: 1.2 + Math.random() * 1.4 });
  }
}

function spawnPetals() {
  for (let i = 0; i < 84; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.08),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? "#ffb5db" : "#ffd8f0", side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
    );
    mesh.position.set((Math.random() - 0.5) * 1.5, 0.5 + Math.random() * 0.4, 1.7 + (Math.random() - 0.5));
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    state.birthday.petals.push({ mesh, vel: new THREE.Vector3((Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 2), life: 0, max: 3.5 + Math.random() * 1.5, spin: (Math.random() - 0.5) * 6 });
  }
}

function updateBirthday(elapsed, delta) {
  if (state.birthday.active) {
    const age = elapsed - state.birthday.start;
    if (age > 9.8) state.birthday.active = false;
    if (elapsed - state.birthday.lastBurst > 0.9 && age < 8.6) {
      state.birthday.lastBurst = elapsed;
      spawnFirework();
    }
  }

  for (let i = state.birthday.bursts.length - 1; i >= 0; i -= 1) {
    const p = state.birthday.bursts[i];
    p.life += delta;
    p.vel.y -= 1.7 * delta;
    p.mesh.position.addScaledVector(p.vel, delta);
    p.mesh.material.opacity = Math.max(0, 1 - p.life / p.max);
    if (p.life >= p.max) {
      scene.remove(p.mesh);
      state.birthday.bursts.splice(i, 1);
    }
  }

  for (let i = state.birthday.petals.length - 1; i >= 0; i -= 1) {
    const p = state.birthday.petals[i];
    p.life += delta;
    p.vel.y -= 0.45 * delta;
    p.mesh.position.addScaledVector(p.vel, delta);
    p.mesh.rotation.z += p.spin * delta;
    p.mesh.material.opacity = Math.max(0, 1 - p.life / p.max);
    if (p.life >= p.max) {
      scene.remove(p.mesh);
      state.birthday.petals.splice(i, 1);
    }
  }

  if (state.chest.lid) {
    const target = state.chest.opened ? -1.04 : 0;
    state.chest.lid.rotation.x += (target - state.chest.lid.rotation.x) * 0.09;
  }
}
function updateFlowers(elapsed) {
  if (state.newFlower) {
    const p = Math.min(1, (performance.now() - state.newFlower.start) / state.newFlower.duration);
    const eased = p * p * (3 - 2 * p);
    state.newFlower.group.userData.growth = Math.max(0.02, eased);
    if (p >= 1) {
      state.newFlower.group.userData.growth = 1;
      state.newFlower = null;
    }
  }

  if (state.hundred.active && elapsed - state.hundred.start > 10.5) state.hundred.active = false;

  const t = elapsed - state.hundred.start;
  if (state.hundred.active) {
    const fade = Math.max(0.18, 1 - t / 10.5);
    goldenLight.intensity = 2.4 * fade;
  } else {
    goldenLight.intensity += (0 - goldenLight.intensity) * 0.06;
  }

  for (let i = 0; i < state.flowers.length; i += 1) {
    const f = state.flowers[i];
    const growth = f.userData.growth ?? 1;
    let bloom = 1;
    if (state.hundred.active) bloom += 0.34 * Math.max(0, Math.sin(t * 8 - i * 0.18));
    const sxz = Math.max(0.05, growth * (0.58 + 0.42 * bloom));
    const sy = Math.max(0.05, growth * bloom);
    f.scale.set(sxz, sy, sxz);
  }
}

function updateParticles(elapsed, delta) {
  for (const orb of state.orbs) {
    orb.position.y = orb.userData.baseY + Math.sin(elapsed * orb.userData.speed + orb.userData.offset) * 0.18;
    orb.material.emissiveIntensity = 0.42 + 0.25 * Math.sin(elapsed * 2 + orb.userData.offset);
  }

  const showButterflies = state.dayFactor > 0.48 && (state.season === "spring" || state.season === "summer");
  for (const b of state.particles.butterflies) {
    b.g.visible = showButterflies;
    if (!showButterflies) continue;
    const t = elapsed * b.s + b.o;
    b.g.position.set(Math.cos(t) * b.r, b.h + Math.sin(t * 1.7) * 0.34, Math.sin(t * 0.7) * b.r * 0.78);
    b.g.rotation.y = t;
    const flap = Math.sin(elapsed * 13 + b.o) * 0.7;
    b.left.rotation.y = flap;
    b.right.rotation.y = -flap;
  }

  const night = Math.max(0, 1 - state.dayFactor * 1.25);
  const fireBoost = state.season === "summer" ? 1.25 : 0.75;
  for (const f of state.particles.fireflies) {
    const visible = night > 0.08;
    f.mesh.visible = visible;
    if (!visible) continue;
    const t = elapsed * f.s + f.o;
    f.mesh.position.set(Math.cos(t) * f.r, f.h + Math.sin(t * 1.3) * 0.26, Math.sin(t * 0.8) * f.r * 0.75);
    f.mesh.material.emissiveIntensity = (0.55 + Math.sin(elapsed * 6 + f.o) * 0.35) * fireBoost * night * 2.3;
  }

  const autumn = state.season === "autumn";
  for (const l of state.particles.leaves) {
    l.mesh.visible = autumn;
    if (!autumn) continue;
    l.mesh.position.y -= l.speed * delta;
    l.mesh.position.x += Math.sin(elapsed + l.off) * l.drift * delta;
    l.mesh.rotation.z += 0.8 * delta;
    if (l.mesh.position.y < 0.05) {
      l.mesh.position.y = 7 + Math.random() * 2;
      l.mesh.position.x = (Math.random() - 0.5) * 20;
      l.mesh.position.z = (Math.random() - 0.5) * 16;
    }
  }

  const winter = state.season === "winter";
  for (const s of state.particles.snow) {
    s.mesh.visible = winter;
    if (!winter) continue;
    s.mesh.position.y -= s.speed * delta;
    s.mesh.position.x += Math.sin(elapsed + s.off) * s.sway * delta;
    if (s.mesh.position.y < 0) {
      s.mesh.position.y = 8.4;
      s.mesh.position.x = (Math.random() - 0.5) * 21;
      s.mesh.position.z = (Math.random() - 0.5) * 18;
    }
  }

  for (const st of state.particles.stars) {
    const sparkle = 0.55 + 0.45 * Math.sin(elapsed * st.userData.speed + st.userData.off);
    const opacity = Math.max(0, night) * sparkle;
    st.material.opacity = opacity;
    st.visible = opacity > 0.02;
  }
}

function updateConstellation(delta) {
  const target = state.dayFactor < 0.4 ? 1 : 0;
  state.constellation.progress += (target - state.constellation.progress) * Math.min(1, delta * 3.2);

  const count = Math.floor(state.constellation.lines.length * state.constellation.progress);
  for (let i = 0; i < state.constellation.lines.length; i += 1) {
    const line = state.constellation.lines[i];
    const targetOpacity = i < count ? 0.9 : 0;
    line.material.opacity += (targetOpacity - line.material.opacity) * 0.15;
    line.visible = line.material.opacity > 0.02;
  }

  for (const node of state.constellation.nodes) {
    const opacity = Math.max(0, (1 - state.dayFactor) * 1.2) * (0.35 + state.constellation.progress * 0.9);
    node.material.opacity = opacity;
    node.material.emissiveIntensity = opacity * 1.3;
    node.visible = opacity > 0.02;
  }
}

function updateDayNight(elapsed) {
  // Cycle jour/nuit: transition continue sur 60 secondes.
  const p = (elapsed % CYCLE_SECONDS) / CYCLE_SECONDS;
  state.dayFactor = 0.5 + 0.5 * Math.sin(p * Math.PI * 2 - Math.PI / 2);

  const palette = seasonMap[state.season];
  skyTemp.set(palette.nightSky).lerp(new THREE.Color(palette.daySky), state.dayFactor);
  scene.background.copy(skyTemp);
  scene.fog.color.copy(skyTemp);

  groundTemp.set(palette.nightGround).lerp(new THREE.Color(palette.dayGround), state.dayFactor);
  ground.material.color.copy(groundTemp);

  ambientLight.intensity = 0.46 + state.dayFactor * 0.55;
  sunLight.intensity = 0.24 + state.dayFactor * 1.3;
  moonLight.intensity = 0.22 + (1 - state.dayFactor) * 1.08;
  fillLight.intensity = 0.26 + state.dayFactor * 0.48;
}

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  updateDayNight(elapsed);
  updateFlowers(elapsed);
  updateParticles(elapsed, delta);
  updateConstellation(delta);
  updateBirthday(elapsed, delta);

  renderer.render(scene, camera);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
