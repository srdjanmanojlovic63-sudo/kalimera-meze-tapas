/** Små matematikhjälpare som används överallt. Ren TypeScript utan beroenden. */

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export interface V3 { x: number; y: number; z: number }

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const sat = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const invLerp = (a: number, b: number, v: number) => sat((v - a) / (b - a));
export const smooth = (a: number, b: number, v: number) => {
  const t = sat((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Bildfrekvensoberoende exponentiell utjämning. */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));

export function wrapAngle(a: number): number {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
export const angleDiff = (from: number, to: number) => wrapAngle(to - from);
export const lerpAngle = (a: number, b: number, t: number) => a + angleDiff(a, b) * t;
export const dampAngle = (a: number, b: number, rate: number, dt: number) => a + angleDiff(a, b) * (1 - Math.exp(-rate * dt));

export const dist2 = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);
export const distSq2 = (ax: number, az: number, bx: number, bz: number) => (ax - bx) ** 2 + (az - bz) ** 2;
export const dist3 = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export const v3 = (x = 0, y = 0, z = 0): V3 => ({ x, y, z });
export const copy3 = (a: V3): V3 => ({ x: a.x, y: a.y, z: a.z });

/** Framåtriktning för yaw. Yaw 0 tittar mot -z (norr), positiv yaw vrider åt vänster (motsols). */
export const fwdX = (yaw: number) => -Math.sin(yaw);
export const fwdZ = (yaw: number) => -Math.cos(yaw);
/** Yaw som pekar från (ax,az) mot (bx,bz). */
export const yawTo = (ax: number, az: number, bx: number, bz: number) => Math.atan2(-(bx - ax), -(bz - az));

export function dirFrom(yaw: number, pitch: number, out: V3 = v3()): V3 {
  const cp = Math.cos(pitch);
  out.x = -Math.sin(yaw) * cp;
  out.y = Math.sin(pitch);
  out.z = -Math.cos(yaw) * cp;
  return out;
}

/** Kortaste avståndet från punkt till linjesegment i XZ, plus parametern t. */
export function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number): { d: number; t: number } {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? sat(((px - ax) * dx + (pz - az) * dz) / l2) : 0;
  return { d: Math.hypot(px - ax - dx * t, pz - az - dz * t), t };
}

export const round = (v: number, d = 2) => {
  const k = 10 ** d;
  return Math.round(v * k) / k;
};

/** 12 345 kr */
export function kr(n: number): string {
  const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (n < 0 ? '-' : '') + s + ' kr';
}
