export type ViewAngle = { yaw: number; pitch: number };

export const clampPitch = (pitch: number) => Math.max(-0.9, Math.min(0.9, pitch));
export const wrapYaw = (yaw: number) => Math.atan2(Math.sin(yaw), Math.cos(yaw));

export function dragView(start: ViewAngle, dx: number, dy: number): ViewAngle {
  return { yaw: start.yaw + dx * 0.011, pitch: clampPitch(start.pitch - dy * 0.009) };
}
