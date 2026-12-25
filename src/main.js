import * as THREE from 'three';
import { LANDMARKS, ATMOSPHERES } from './palace/landmarks.js';
import { buildForbiddenCity } from './palace/architecture.js';
import { PalaceAtmosphere } from './palace/atmosphere.js';
import { PalaceSoundscape } from './palace/audio.js';
import { composePostcard } from './palace/postcard.js';

// =========================================================================
// 1. Progressive Light-Dismiss Fallback for <dialog closedby="any">
// =========================================================================
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close();
    });
  }
}

// =========================================================================
// 2. Three.js Renderer, Scene & Forbidden City World Setup
// =========================================================================
const canvas = document.getElementById('palace-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 1600);

const palace = buildForbiddenCity(scene);
const atmosphere = new PalaceAtmosphere(scene, palace);
const soundscape = new PalaceSoundscape();

// =========================================================================
// 3. Tour State & Smooth Camera Controller
// =========================================================================
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  entered: false,
  currentIndex: 0,
  mode: 'tour', // 'tour' | 'walk' | 'aerial'
  atmosphere: 'snow',
  autoTour: false,
  autoTourTimer: 0,

  // Tour orbit adjustments around current landmark
  orbitYaw: 0,
  orbitPitch: 0,
  orbitZoom: 1,

  // Aerial camera orbit around center of Forbidden City (frames Wumen -> Shenwumen + all 4 Corner Towers)
  aerialYaw: 0.56,
  aerialPitch: 0.56,
  aerialDist: 385,

  // Free walk camera state
  walkPos: new THREE.Vector3(0, 2.5, 250),
  walkYaw: 0, // 0 faces north (-Z)
  walkPitch: -0.02,

  // Smoothed camera vectors
  camPos: new THREE.Vector3(0, 15.5, 282),
  camTarget: new THREE.Vector3(0, 15, 212)
};

camera.position.copy(state.camPos);
camera.lookAt(state.camTarget);

// DOM references
const entranceStage = document.getElementById('entrance-stage');
const btnEnter = document.getElementById('btn-enter-palace');
const hallCaption = document.getElementById('hall-caption');
const captionTitle = document.getElementById('caption-title');
const captionCounter = document.getElementById('caption-counter');
const captionSubtitle = document.getElementById('caption-subtitle');
const captionTip = document.getElementById('caption-tip');
const walkHud = document.getElementById('walk-hud');
const axisBar = document.getElementById('axis-bar');
const axisTrack = document.getElementById('axis-track');
const btnPrevStop = document.getElementById('btn-prev-stop');
const btnNextStop = document.getElementById('btn-next-stop');
const btnAutoTour = document.getElementById('btn-auto-tour');
const btnSound = document.getElementById('btn-sound');
const btnPostcard = document.getElementById('btn-postcard');
const btnCodex = document.getElementById('btn-codex');
const codexDialog = document.getElementById('codex-dialog');
const postcardDialog = document.getElementById('postcard-dialog');
const srAnnouncer = document.getElementById('sr-announcer');

function announce(msg) {
  if (!srAnnouncer) return;
  srAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    srAnnouncer.textContent = msg;
  });
}

// =========================================================================
// 4. Build Central Axis Stop Buttons & UI Sync
// =========================================================================
const stopButtons = LANDMARKS.map((lm, idx) => {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'axis-stop-btn';
  btn.textContent = lm.shortName;
  btn.addEventListener('click', () => {
    stopAutoTour();
    if (state.mode === 'walk') {
      setViewMode('tour');
    }
    goToLandmark(idx, true);
  });
  li.appendChild(btn);
  axisTrack.appendChild(li);
  return btn;
});

function syncCaptionAndAxis() {
  const lm = LANDMARKS[state.currentIndex];
  captionTitle.textContent = lm.name;
  captionCounter.textContent = `${state.currentIndex + 1} / ${LANDMARKS.length}`;
  captionSubtitle.textContent = lm.subtitle;
  captionTip.textContent = lm.detailPrompt;

  stopButtons.forEach((btn, idx) => {
    if (idx === state.currentIndex) {
      btn.setAttribute('aria-current', 'location');
      btn.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    } else {
      btn.removeAttribute('aria-current');
    }
  });
}

function populateCodex(lm) {
  document.getElementById('codex-title').textContent = `${lm.name} · ${lm.subtitle}`;
  const img = document.getElementById('codex-image');
  img.src = lm.artwork;
  img.alt = lm.artworkAlt;
  document.getElementById('codex-poem').textContent = lm.poem;
  document.getElementById('codex-summary').textContent = lm.summary;
  document.getElementById('codex-era').textContent = lm.era;
  document.getElementById('codex-roof').textContent = lm.roofGrade;
  document.getElementById('codex-beasts').textContent = lm.beasts;

  const list = document.getElementById('codex-highlights');
  list.innerHTML = '';
  for (const point of lm.highlights) {
    const li = document.createElement('li');
    li.textContent = point;
    list.appendChild(li);
  }
}

function goToLandmark(index, playChime = false) {
  const next = (index + LANDMARKS.length) % LANDMARKS.length;
  state.currentIndex = next;
  state.orbitYaw = 0;
  state.orbitPitch = 0;
  state.orbitZoom = 1;
  state.autoTourTimer = 0;

  if (state.mode === 'aerial') {
    setViewMode('tour');
  }
  syncCaptionAndAxis();
  if (playChime) {
    soundscape.playArrivalChime();
  }
  announce(`已抵达${LANDMARKS[next].name}，${LANDMARKS[next].subtitle}`);
}

function enterPalace() {
  if (state.entered) return;
  state.entered = true;
  entranceStage.classList.add('is-leaving');
  const finishHide = () => {
    entranceStage.hidden = true;
  };
  if (reducedMotion) {
    finishHide();
  } else {
    setTimeout(finishHide, 420);
  }
  hallCaption.hidden = false;
  axisBar.hidden = false;
  syncCaptionAndAxis();
  announce('已步入紫禁城，当前位于午门前广场');
}

function setAtmosphere(id) {
  if (!ATMOSPHERES[id]) return;
  state.atmosphere = id;
  atmosphere.applyPreset(id);

  // Keep desktop and mobile radio controls synchronized
  for (const input of document.querySelectorAll('input[name="atmosphere"], input[name="mobile-atmosphere"]')) {
    input.checked = input.value === id;
  }
  announce(`已切换至${ATMOSPHERES[id].title}`);
}

function setViewMode(mode) {
  state.mode = mode;
  atmosphere.setAerialView(mode === 'aerial');
  for (const input of document.querySelectorAll('input[name="viewmode"], input[name="mobile-viewmode"]')) {
    input.checked = input.value === mode;
  }

  if (mode !== 'tour') {
    stopAutoTour();
  }

  if (!state.entered) {
    enterPalace();
  }

  if (mode === 'walk') {
    // Place visitor at eye-level right in front of the active landmark along the central axis
    const lm = LANDMARKS[state.currentIndex];
    const startZ = Math.min(265, lm.position[2] + 34);
    const groundY = palace.getWalkHeightAt(0, startZ);
    state.walkPos.set(0, groundY + 2.35, startZ);
    state.walkYaw = 0;
    state.walkPitch = -0.02;
    walkHud.hidden = false;
    announce('已切换至自由漫步模式，可使用方向键行走');
  } else if (mode === 'aerial') {
    walkHud.hidden = true;
    announce('已切换至紫禁城中轴俯瞰全景');
  } else {
    walkHud.hidden = true;
    announce('已切换至中轴导览模式');
  }
}

function startAutoTour() {
  if (!state.entered) enterPalace();
  if (state.mode !== 'tour') setViewMode('tour');
  state.autoTour = true;
  state.autoTourTimer = 0;
  btnAutoTour.textContent = '暂停漫游';
  announce('开始自动中轴漫游');
}

function stopAutoTour() {
  if (!state.autoTour) return;
  state.autoTour = false;
  btnAutoTour.textContent = '自动漫游';
}

// =========================================================================
// 5. Event Wiring (Controls, Pointer Drag, Raycasting, Keyboard)
// =========================================================================
btnEnter.addEventListener('click', enterPalace);

btnPrevStop.addEventListener('click', () => {
  stopAutoTour();
  goToLandmark(state.currentIndex - 1, true);
});

btnNextStop.addEventListener('click', () => {
  stopAutoTour();
  goToLandmark(state.currentIndex + 1, true);
});

btnAutoTour.addEventListener('click', () => {
  if (state.autoTour) {
    stopAutoTour();
    announce('已暂停自动漫游');
  } else {
    startAutoTour();
  }
});

for (const input of document.querySelectorAll('input[name="atmosphere"], input[name="mobile-atmosphere"]')) {
  input.addEventListener('change', (e) => {
    if (e.target.checked) setAtmosphere(e.target.value);
  });
}

for (const input of document.querySelectorAll('input[name="viewmode"], input[name="mobile-viewmode"]')) {
  input.addEventListener('change', (e) => {
    if (e.target.checked) setViewMode(e.target.value);
  });
}

btnSound.addEventListener('click', () => {
  const on = soundscape.toggle();
  btnSound.setAttribute('aria-pressed', String(on));
  announce(on ? '宫廷雅乐已开启' : '宫廷雅乐已静音');
});

btnCodex.addEventListener('click', () => {
  populateCodex(LANDMARKS[state.currentIndex]);
  codexDialog.showModal();
});

btnPostcard.addEventListener('click', () => {
  renderer.render(scene, camera);
  const lm = LANDMARKS[state.currentIndex];
  const atm = ATMOSPHERES[state.atmosphere];
  const dataUrl = composePostcard(renderer.domElement, lm, atm);
  const preview = document.getElementById('postcard-preview');
  const dl = document.getElementById('postcard-download');
  preview.src = dataUrl;
  dl.href = dataUrl;
  dl.download = `forbidden-city-${lm.id}-${atm.id}.png`;
  postcardDialog.showModal();
});

// Pointer drag orbit/look + direct 3D landmark raycast click
let dragging = false;
let pointerDownPos = { x: 0, y: 0 };
let lastPointer = { x: 0, y: 0 };
let dragDist = 0;

const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragDist = 0;
  pointerDownPos = { x: e.clientX, y: e.clientY };
  lastPointer = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastPointer.x;
  const dy = e.clientY - lastPointer.y;
  dragDist += Math.hypot(dx, dy);
  lastPointer = { x: e.clientX, y: e.clientY };

  if (state.mode === 'tour') {
    state.orbitYaw = THREE.MathUtils.clamp(state.orbitYaw - dx * 0.005, -1.25, 1.25);
    state.orbitPitch = THREE.MathUtils.clamp(state.orbitPitch + dy * 0.004, -0.35, 0.52);
  } else if (state.mode === 'aerial') {
    state.aerialYaw -= dx * 0.0055;
    state.aerialPitch = THREE.MathUtils.clamp(state.aerialPitch + dy * 0.0045, 0.18, 1.25);
  } else if (state.mode === 'walk') {
    state.walkYaw -= dx * 0.0042;
    state.walkPitch = THREE.MathUtils.clamp(state.walkPitch - dy * 0.0038, -0.55, 0.72);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (!dragging) return;
  dragging = false;
  try {
    canvas.releasePointerCapture(e.pointerId);
  } catch {
    // ignore if already released
  }

  // Short click (not drag): check if user clicked a 3D palace hall directly!
  if (dragDist < 7 && state.entered && state.mode !== 'walk') {
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(palace.interactiveGroups, true);
    if (hits.length > 0) {
      let obj = hits[0].object;
      while (obj && !obj.userData?.landmarkId) {
        obj = obj.parent;
      }
      const hitId = obj?.userData?.landmarkId;
      if (hitId) {
        const idx = LANDMARKS.findIndex((l) => l.id === hitId);
        if (idx >= 0) {
          stopAutoTour();
          if (idx === state.currentIndex && state.mode === 'tour') {
            populateCodex(LANDMARKS[idx]);
            codexDialog.showModal();
          } else {
            goToLandmark(idx, true);
          }
        }
      }
    }
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (state.mode === 'tour') {
      state.orbitZoom = THREE.MathUtils.clamp(state.orbitZoom + e.deltaY * 0.0006, 0.62, 1.55);
    } else if (state.mode === 'aerial') {
      state.aerialDist = THREE.MathUtils.clamp(state.aerialDist + e.deltaY * 0.22, 160, 560);
    }
  },
  { passive: false }
);

// Keyboard navigation & WASD Free Stroll
const keys = new Set();

window.addEventListener('keydown', (e) => {
  if (codexDialog.open || postcardDialog.open) return;
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

  const code = e.code;
  keys.add(code);

  if (!state.entered && (code === 'Enter' || code === 'Space')) {
    e.preventDefault();
    enterPalace();
    return;
  }

  if (state.mode !== 'walk') {
    if (code === 'ArrowRight') {
      stopAutoTour();
      goToLandmark(state.currentIndex + 1, true);
    } else if (code === 'ArrowLeft') {
      stopAutoTour();
      goToLandmark(state.currentIndex - 1, true);
    } else if (code === 'Space' && state.entered) {
      e.preventDefault();
      if (state.autoTour) stopAutoTour();
      else startAutoTour();
    }
  }

  if (code === 'Digit1') setAtmosphere('snow');
  if (code === 'Digit2') setAtmosphere('dawn');
  if (code === 'Digit3') setAtmosphere('sunset');
  if (code === 'Digit4') setAtmosphere('night');
  if (code === 'KeyI' && state.entered) {
    populateCodex(LANDMARKS[state.currentIndex]);
    codexDialog.showModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  const activeStop = stopButtons[state.currentIndex];
  if (activeStop && state.entered) {
    activeStop.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
  }
});

// =========================================================================
// 6. Main Real-Time Animation Loop
// =========================================================================
const clock = new THREE.Clock();
const desiredPos = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const forwardVec = new THREE.Vector3();
const rightVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.06);
  const elapsed = clock.elapsedTime;

  if (!state.entered) {
    // Gentle ceremonial reveal framing Meridian Gate before user enters
    const swayX = reducedMotion ? 0 : Math.sin(elapsed * 0.24) * 6.5;
    desiredPos.set(swayX, 15.5, 282);
    desiredTarget.set(0, 14.5, 212);
  } else if (state.mode === 'tour') {
    if (state.autoTour) {
      state.autoTourTimer += dt;
      if (!reducedMotion) {
        state.orbitYaw = Math.sin(state.autoTourTimer * 0.36) * 0.28;
      }
      if (state.autoTourTimer >= 8.5) {
        goToLandmark(state.currentIndex + 1, true);
      }
    }

    const lm = LANDMARKS[state.currentIndex];
    const baseEye = new THREE.Vector3(...lm.cameraPos);
    const baseTarget = new THREE.Vector3(...lm.cameraTarget);
    const offset = baseEye.clone().sub(baseTarget).multiplyScalar(state.orbitZoom);

    // Apply interactive yaw & pitch around landmark target
    const sph = new THREE.Spherical().setFromVector3(offset);
    sph.theta += state.orbitYaw;
    sph.phi = THREE.MathUtils.clamp(sph.phi - state.orbitPitch, 0.22, Math.PI * 0.485);
    offset.setFromSpherical(sph);

    desiredTarget.copy(baseTarget);
    desiredPos.copy(baseTarget).add(offset);
    desiredPos.y = Math.max(desiredPos.y, 2.2);
  } else if (state.mode === 'aerial') {
    const center = new THREE.Vector3(0, 8, -72);
    const sph = new THREE.Spherical(
      state.aerialDist,
      Math.PI * 0.5 - state.aerialPitch,
      state.aerialYaw
    );
    desiredTarget.copy(center);
    desiredPos.copy(center).add(new THREE.Vector3().setFromSpherical(sph));
  } else if (state.mode === 'walk') {
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 26 : 13.5) * dt;
    forwardVec.set(-Math.sin(state.walkYaw), 0, -Math.cos(state.walkYaw));
    rightVec.set(Math.cos(state.walkYaw), 0, -Math.sin(state.walkYaw));

    if (keys.has('KeyW') || keys.has('ArrowUp')) state.walkPos.addScaledVector(forwardVec, speed);
    if (keys.has('KeyS') || keys.has('ArrowDown')) state.walkPos.addScaledVector(forwardVec, -speed);
    if (keys.has('KeyD') || keys.has('ArrowRight')) state.walkPos.addScaledVector(rightVec, speed);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) state.walkPos.addScaledVector(rightVec, -speed);

    // Keep strolling visitor safely inside the Forbidden City palace bounds
    state.walkPos.x = THREE.MathUtils.clamp(state.walkPos.x, -86, 86);
    state.walkPos.z = THREE.MathUtils.clamp(state.walkPos.z, -408, 272);

    const floorY = palace.getWalkHeightAt(state.walkPos.x, state.walkPos.z);
    state.walkPos.y = THREE.MathUtils.lerp(state.walkPos.y, floorY + 2.35, Math.min(1, dt * 8));

    desiredPos.copy(state.walkPos);
    desiredTarget.set(
      state.walkPos.x - Math.sin(state.walkYaw) * Math.cos(state.walkPitch) * 20,
      state.walkPos.y + Math.sin(state.walkPitch) * 20,
      state.walkPos.z - Math.cos(state.walkYaw) * Math.cos(state.walkPitch) * 20
    );

    // Auto-highlight nearest landmark along the central axis while strolling
    let nearestIdx = state.currentIndex;
    let bestDist = Infinity;
    for (let i = 0; i < LANDMARKS.length; i++) {
      const d = Math.abs(state.walkPos.z - LANDMARKS[i].position[2]);
      if (d < bestDist) {
        bestDist = d;
        nearestIdx = i;
      }
    }
    if (nearestIdx !== state.currentIndex) {
      state.currentIndex = nearestIdx;
      syncCaptionAndAxis();
    }
  }

  const damp = state.mode === 'walk' ? Math.min(1, dt * 14) : Math.min(1, dt * 4.2);
  state.camPos.lerp(desiredPos, damp);
  state.camTarget.lerp(desiredTarget, damp);

  camera.position.copy(state.camPos);
  camera.lookAt(state.camTarget);

  atmosphere.update(dt, elapsed, camera.position);
  renderer.render(scene, camera);
}

animate();
