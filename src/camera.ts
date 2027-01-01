import * as THREE from 'three';
import { carCenterX, DIM } from './config';
import { END_LENGTH } from './ends';
import type { Bay, Seat } from './model';

export interface Pose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  fov: number;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function lookPose(position: THREE.Vector3, target: THREE.Vector3, fov: number, up = v(0, 1, 0)): Pose {
  const m = new THREE.Matrix4().lookAt(position, target, up);
  return { position, quaternion: new THREE.Quaternion().setFromRotationMatrix(m), fov };
}

export function overviewPose(car: number, aspect: number): Pose {
  const fov = 35;
  const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const x = carCenterX(car);
  const portrait = aspect < 0.9;
  const length = DIM.carLength * 0.54;
  const dist = portrait ? Math.max(length / half * 1.35, 3 / (half * aspect)) : Math.max(length / (half * aspect), 5 / half);
  const tilt = 0.12;
  const position = v(x, Math.cos(tilt) * dist, Math.sin(tilt) * dist);
  if (portrait) position.set(x - Math.sin(tilt) * dist, Math.cos(tilt) * dist, 0);
  return lookPose(position, v(x, 0.5, 0), fov, portrait ? v(1, 0, 0) : v(0, 1, 0));
}

export function bayPose(bay: Bay, aspect: number): Pose {
  const x = carCenterX(bay.car) + bay.x;
  const target = v(x, 0.7, bay.z * 0.9);
  const offset = v(-1.25, 3.1, -bay.side * (bay.z ? 2.15 : 0.7));
  offset.multiplyScalar(Math.max(1, 1.15 / aspect));
  return lookPose(target.clone().add(offset), target, 45);
}

export function outsidePose(aspect: number): Pose {
  const tip = carCenterX(0) + DIM.carLength / 2 + DIM.carGap + END_LENGTH;
  const target = v(tip - 11, 0.7, 0);
  const offset = v(15, 3.4, 13).multiplyScalar(Math.max(1, 1.2 / aspect));
  return lookPose(target.clone().add(offset), target, 42);
}

export const LOOK = { yaw: 0, pitch: -0.24 };

export function seatPose(seat: Seat, aspect: number, yaw = 0, pitch = 0): Pose {
  const eye = v(carCenterX(seat.car) + seat.x - seat.facing * 0.07, 1.22, seat.z);
  const side = Math.sign(seat.z);
  const toWindow = (seat.window ? 0.62 : 0.52) * side * seat.facing;
  const base = seat.facing === 1 ? 0 : Math.PI;
  const heading = base + toWindow + yaw;
  const p = THREE.MathUtils.clamp(LOOK.pitch + pitch, -1, 0.7);
  const dir = v(Math.cos(heading) * Math.cos(p), Math.sin(p), Math.sin(heading) * Math.cos(p));
  return lookPose(eye, eye.clone().add(dir), aspect < 0.9 ? 85 : 68);
}

export class CameraRig {
  private from: Pose | null = null;
  private to: Pose | null = null;
  private t = 0;
  private duration = 1;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(readonly camera: THREE.PerspectiveCamera) {}

  get busy() {
    return this.to !== null;
  }

  jump(pose: Pose) {
    this.to = null;
    this.apply(pose);
  }

  fly(pose: Pose, duration = 1.3) {
    this.from = { position: this.camera.position.clone(), quaternion: this.camera.quaternion.clone(), fov: this.camera.fov };
    this.to = pose;
    this.t = 0;
    this.duration = this.reduced ? 0.01 : duration;
  }

  update(dt: number) {
    if (!this.from || !this.to) return;
    this.t = Math.min(1, this.t + dt / this.duration);
    const k = this.t < 0.5 ? 4 * this.t ** 3 : 1 - (-2 * this.t + 2) ** 3 / 2;
    this.apply({
      position: this.from.position.clone().lerp(this.to.position, k),
      quaternion: this.from.quaternion.clone().slerp(this.to.quaternion, k),
      fov: THREE.MathUtils.lerp(this.from.fov, this.to.fov, k),
    });
    if (this.t === 1) this.to = null;
  }

  private apply(p: Pose) {
    this.camera.position.copy(p.position);
    this.camera.quaternion.copy(p.quaternion);
    this.camera.fov = p.fov;
    this.camera.updateProjectionMatrix();
  }
}
