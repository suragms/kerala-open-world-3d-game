import { deadzone } from "./gamepad";
/** Vehicle damage model (Phase 2 polish). */
export interface VehicleHealth {
  health: number;        // 0..100
  damaged: boolean;      // smoke visible below 60
  onFire: boolean;       // fire particles below 30
  destroyed: boolean;    // unusable at 0
}
export function createVehicleHealth(): VehicleHealth {
  return { health: 100, damaged: false, onFire: false, destroyed: false };
}
export function applyVehicleDamage(state: VehicleHealth, impact: number) {
  if (state.destroyed) return;
  state.health = Math.max(0, state.health - impact * 0.5);
  state.damaged = state.health < 60;
  state.onFire = state.health < 30;
  state.destroyed = state.health <= 0;
}
/** Drift: returns a yaw-rate multiplier when handbrake is engaged above threshold speed. */
export function driftBoost(speed: number, handbrake: boolean, threshold = 8) {
  if (!handbrake || Math.abs(speed) < threshold) return 1;
  return 1.5;
}
/** Gear display: returns a 1-based gear index from speed (m/s) for the HUD. */
export function currentGear(speed: number, maxGear = 5): number {
  const abs = Math.abs(speed);
  const bands = [0, 4, 8, 13, 19, 28];
  for (let g = 1; g <= maxGear; g++) if (abs < bands[g]) return g;
  return maxGear;
}
/** Fuel consumption per second (m/s) at given throttle. */
export function fuelBurn(accelerator: number, speed: number): number {
  return 0.08 + Math.max(0, accelerator) * 0.45 + Math.max(0, Math.abs(speed) - 12) * 0.05;
}
export function bicycleThrottle(speed:number,accelerator:number,brake:number,dt:number){
  if(![speed,accelerator,brake,dt].every(Number.isFinite)||dt<=0)return Math.max(0,Number.isFinite(speed)?speed:0);
  return Math.max(0,Math.min(25/3.6,speed+(brake>0?-6*Math.min(1,brake):1.8*Math.max(0,Math.min(1,accelerator))-.18*speed)*dt));
}
export function mouseSteering(position: number, neutral: number, sensitivity: number, zone: number) {
  return deadzone(Math.max(-1, Math.min(1, (position - neutral) * sensitivity)), zone);
}
export function smoothSteering(current: number, target: number, speed: number, dt: number, assist = true) {
  const limit = assist ? 1 / (1 + Math.abs(speed) * 0.045) : 1;
  return current + (target * limit - current) * (1 - Math.exp(-dt * (target === 0 ? 5 : 7)));
}
export function vehicleThrottle(speed: number, accelerator: number, brake: number, reverse: boolean, handbrake: boolean, dt: number, health?: VehicleHealth) {
  if (![speed,accelerator,brake,dt].every(Number.isFinite) || dt<=0) return Number.isFinite(speed)?speed:0;
  accelerator=Math.max(0,Math.min(1,accelerator));brake=Math.max(0,Math.min(1,brake));
  const direction = reverse ? -1 : 1;
  if(speed*direction<-.15 && accelerator){accelerator=0;brake=Math.max(brake,1);}
  if(brake || handbrake)accelerator=0;
  // Drifting reduces rear grip: handbrake above threshold speed allows yaw to build.
  const drift = driftBoost(speed, handbrake);
  const drag=accelerator?.14:.85,decay=Math.exp(-drag*dt),force=accelerator*direction*(reverse?4:7.5);
  let next=speed*decay+force/drag*(1-decay);
  if (brake || handbrake) {
    const amount = (brake * 13 + Number(handbrake) * 20) * dt;
    next = Math.sign(next) * Math.max(0, Math.abs(next) - amount);
  }
  // Damaged vehicles lose top speed and acceleration.
  const damageFactor = health ? Math.max(0.4, health.health / 100) : 1;
  next *= damageFactor;
  return Math.abs(next) < 0.035 ? 0 : Math.max(-7, Math.min(28, next));
}
export function vehicleAttitude(pitch:number,roll:number,targetPitch:number,targetRoll:number,speed:number,braking:boolean,dt:number) {
  const blend=1-Math.exp(-Math.max(0,dt)*6);
  return {pitch:pitch+(Math.max(-.32,Math.min(.32,targetPitch+(braking&&Math.abs(speed)>1?.025:0)))-pitch)*blend,
    roll:roll+(Math.max(-.22,Math.min(.22,targetRoll))-roll)*blend};
}
