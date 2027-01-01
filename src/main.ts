import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bayPose, CameraRig, outsidePose, overviewPose, seatPose } from './camera';
import { CarriageView } from './carriage';
import { carCenterX, CARS, CLASS_NAME, UPHOLSTERY } from './config';
import { buildEnds } from './ends';
import { TRAIN, type Bay } from './model';
import { buildScenery, buildSky } from './scenery';
import type { SeatView } from './seat';
import './style.css';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('scene');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc7d7e2, 90, 430);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 1200);
const rig = new CameraRig(camera);

scene.add(new THREE.HemisphereLight(0xdcecff, 0x6d6450, 0.9));
const sun = new THREE.DirectionalLight(0xfff0d8, 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4;
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 9, bottom: -9, near: 1, far: 60 });
scene.add(sun, sun.target);

const sky = buildSky();
const scenery = buildScenery();
const cars = TRAIN.map((c) => new CarriageView(c));
scene.add(sky, scenery.group, buildEnds(), ...cars.map((c) => c.group));

const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: 0xffd257 }),
);
outline.visible = false;
scene.add(outline);

type View =
  | { mode: 'overview' }
  | { mode: 'outside' }
  | { mode: 'bay'; bay: Bay }
  | { mode: 'seat'; seat: SeatView };
let view: View = { mode: 'overview' };
let car = 4;
let paused = false;
const look = { yaw: 0, pitch: 0 };
const picked = new Set<SeatView>();

function targetPose() {
  if (view.mode === 'outside') return outsidePose(camera.aspect);
  if (view.mode === 'bay') return bayPose(view.bay, camera.aspect);
  if (view.mode === 'seat') return seatPose(view.seat.seat, camera.aspect, look.yaw, look.pitch);
  return overviewPose(car, camera.aspect);
}

function go(next: View, duration?: number) {
  view = next;
  look.yaw = look.pitch = 0;
  outline.visible = false;
  $('tooltip').hidden = true;
  rig.fly(targetPose(), duration);
  refreshUi();
}

function goToCar(next: number) {
  if (next < 0 || next >= CARS.length) {
    flash('Non ci sono altre carrozze');
    return;
  }
  car = next;
  go({ mode: 'overview' }, 1.5);
}

const where = (s: SeatView) => `posto ${s.seat.row}${s.seat.letter}`;
let hintTimer = 0;

const HINTS = {
  overview: 'Clicca un gruppo di posti',
  bay: 'Clicca un posto libero per sederti',
  seat: 'Trascina per guardarti intorno',
  outside: 'Vista esterna del treno',
};

function flash(text: string) {
  $('hint').textContent = text;
  clearTimeout(hintTimer);
  hintTimer = window.setTimeout(refreshUi, 2200);
}

function refreshUi() {
  const carData = TRAIN[car];
  const free = carData.bays.flatMap((b) => b.seats).filter((s) => s.state === 'free').length;
  $('subtitle').textContent = `Carrozza ${car + 1} · ${CLASS_NAME[carData.kind]} · ${free} posti liberi`;
  $('car-label').textContent = `Carrozza ${car + 1} di ${CARS.length}`;
  $<HTMLButtonElement>('prev').disabled = car === 0;
  $<HTMLButtonElement>('next').disabled = car === CARS.length - 1;
  $('back').hidden = view.mode === 'overview';
  $('outside').hidden = view.mode !== 'overview';
  const { fabric, cover } = UPHOLSTERY[carData.kind];
  const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
  $('legend-free').style.background = hex(fabric);
  $('legend-free').style.boxShadow = `inset 0 5px ${hex(cover)}`;
  $('hint').textContent = HINTS[view.mode];

  $('panel').hidden = view.mode !== 'seat';
  if (view.mode === 'seat') {
    const { seat } = view.seat;
    $('seat-name').textContent = `Carrozza ${seat.car + 1}, ${where(view.seat)}`;
    $('seat-info').textContent = `${seat.window ? 'Finestrino' : 'Corridoio'} · ${seat.facing === 1 ? 'nel senso di marcia' : 'contrario al senso di marcia'}`;
    $('toggle').textContent = seat.state === 'picked' ? 'Deseleziona posto' : 'Seleziona posto';
  }

  $('summary').hidden = picked.size === 0;
  $('summary').textContent = `Posti selezionati ${[...picked].map((s) => `C${s.seat.car + 1} ${s.seat.row}${s.seat.letter}`).join(', ')}`;
}

function setPicked(s: SeatView, on: boolean) {
  s.setState(on ? 'picked' : 'free');
  if (on) picked.add(s);
  else picked.delete(s);
  refreshUi();
}

$('outside').onclick = () => go({ mode: 'outside' }, 2);
$('back').onclick = () => go({ mode: 'overview' });
$('prev').onclick = () => goToCar(car - 1);
$('next').onclick = () => goToCar(car + 1);
$('toggle').onclick = () => {
  if (view.mode === 'seat') setPicked(view.seat, view.seat.seat.state !== 'picked');
};
$('pause').onclick = () => {
  paused = !paused;
  $('pause').setAttribute('aria-pressed', String(paused));
  $('pause').textContent = paused ? 'Muovi paesaggio' : 'Ferma paesaggio';
};
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && view.mode !== 'overview') go({ mode: 'overview' });
  if (e.key === 'ArrowLeft') goToCar(car - 1);
  if (e.key === 'ArrowRight') goToCar(car + 1);
});

let lastWheel = 0;
let wheelSum = 0;
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const now = performance.now();
  if (now - lastWheel > 250) wheelSum = 0;
  lastWheel = now;
  if (!Number.isFinite(wheelSum)) return;
  wheelSum += e.deltaY * (e.deltaMode === 1 ? 33 : 1);
  if (Math.abs(wheelSum) >= 40) {
    goToCar(car + Math.sign(wheelSum));
    wheelSum = Infinity;
  }
}, { passive: false });

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pick(e: PointerEvent) {
  pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const current = cars[car];
  const seatHit = raycaster.intersectObjects(current.seats.map((s) => s.hit), false)[0];
  const bayHit = raycaster.intersectObjects(current.bayHits, false)[0];
  const seat = seatHit?.object.userData.seat as SeatView | undefined;
  const bay = seat ? current.car.bays[seat.seat.bay] : (bayHit?.object.userData.bay as Bay | undefined);
  return { seat, bay };
}

let down: { x: number; y: number; lastX: number; lastY: number; dragged: boolean } | null = null;

canvas.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, dragged: false };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (down) {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.dragged = true;
    if (down.dragged && view.mode === 'seat' && !rig.busy) {
      look.yaw = THREE.MathUtils.clamp(look.yaw - (e.clientX - down.lastX) * 0.004, -2.4, 2.4);
      look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - down.lastY) * 0.003, -0.6, 0.8);
      rig.jump(targetPose());
    }
    down.lastX = e.clientX;
    down.lastY = e.clientY;
    return;
  }
  const { seat, bay } = pick(e);
  const tip = $('tooltip');
  let text = '';
  outline.visible = false;
  canvas.style.cursor = view.mode === 'seat' ? 'grab' : 'default';
  if (view.mode === 'overview' || (view.mode === 'bay' && bay && bay !== view.bay)) {
    if (bay) {
      outline.position.set(carCenterX(car) + bay.x, 0.68, bay.z);
      outline.scale.set(bay.sizeX - 0.04, 1.34, bay.sizeZ);
      outline.visible = true;
      const free = bay.seats.filter((s) => s.state === 'free').length;
      text = free === 1 ? '1 posto libero' : `${free} posti liberi`;
      canvas.style.cursor = 'pointer';
    }
  } else if (view.mode === 'bay' && seat) {
    const state = seat.seat.blocked ? 'non disponibile' : { free: 'libero', taken: 'occupato', picked: 'selezionato' }[seat.seat.state];
    text = `${where(seat)} · ${state}`;
    canvas.style.cursor = seat.seat.state === 'taken' ? 'not-allowed' : 'pointer';
  }
  tip.hidden = !text;
  tip.textContent = text;
  tip.style.left = `${e.clientX}px`;
  tip.style.top = `${e.clientY}px`;
});

canvas.addEventListener('pointercancel', () => (down = null));
canvas.addEventListener('pointerup', (e) => {
  const click = down && !down.dragged;
  down = null;
  if (!click || rig.busy || e.button !== 0) return;
  const { seat, bay } = pick(e);
  if (view.mode === 'overview') {
    if (bay) go({ mode: 'bay', bay });
  } else if (view.mode === 'bay') {
    if (bay && bay !== view.bay) go({ mode: 'bay', bay }, 0.9);
    else if (seat?.seat.state === 'taken') flash(seat.seat.blocked ? 'Posto non disponibile' : 'Posto occupato');
    else if (seat) {
      if (seat.seat.state === 'free') setPicked(seat, true);
      go({ mode: 'seat', seat }, 1.6);
    }
  }
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  rig.jump(targetPose());
}
addEventListener('resize', resize);

const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.1);
  rig.update(dt);

  const focus = camera.position.x;
  scenery.update(paused ? 0 : dt, focus);
  sky.position.copy(camera.position);
  const lit = view.mode === 'outside' ? carCenterX(0) + 20 : carCenterX(car);
  sun.target.position.set(lit, 0, 0);
  sun.position.set(lit + 8, 18, 9);

  const seated = view.mode === 'seat' && camera.position.y < 2.2;
  const outside = view.mode === 'outside' && !rig.busy;
  for (const [i, c] of cars.entries()) {
    c.ceiling.visible = seated;
    c.roof.visible = outside;
    c.interior.visible = !outside && Math.abs(i - car) <= 1;
    if (c.interior.visible) for (const s of c.seats) s.update(timer.getElapsed(), !seated);
  }
  renderer.render(scene, camera);
});

resize();
refreshUi();
