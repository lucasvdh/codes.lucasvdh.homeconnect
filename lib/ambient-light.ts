"use strict";

export const AMBIENT_ENABLED = "BSH.Common.Setting.AmbientLightEnabled";
export const AMBIENT_COLOR = "BSH.Common.Setting.AmbientLightColor";
export const AMBIENT_CUSTOM_COLOR = "BSH.Common.Setting.AmbientLightCustomColor";

// Keep in step with the homeconnect_ambient_light_color values.
const COLORS = new Set([
  "CustomColor",
  ...Array.from({ length: 9 }, (_, i) => `Color${32 + i}`),
]);

export function decodeAmbientColor(value: unknown): string | null {
  const member = typeof value === "string" ? value.split(".").pop() : null;
  return member && COLORS.has(member) ? member : null;
}

export interface AmbientLight {
  isOn(): boolean;
  isWritable(feature: string): boolean;
  write(feature: string, value: unknown): Promise<void>;
  sleep(ms: number): Promise<void>;
}

export type AmbientColor = { preset: string } | { hex: string };

const POLL_MS = 250;
const POLLS = 12;

// The appliance keeps a colour setting unavailable while the light is off (and the custom colour
// while a preset is active), and reports it available a moment after the write that changes that.
async function writeWhenAvailable(light: AmbientLight, feature: string, value: unknown): Promise<void> {
  for (let poll = 0; poll < POLLS && !light.isWritable(feature); poll++) {
    await light.sleep(POLL_MS);
  }
  await light.write(feature, value);
}

export async function setAmbientColor(light: AmbientLight, color: AmbientColor): Promise<void> {
  if ("hex" in color && !/^#[0-9a-f]{6}$/i.test(color.hex)) {
    throw new Error(`not an RGB colour: ${color.hex}`);
  }
  if (!light.isOn()) await light.write(AMBIENT_ENABLED, true);
  if ("preset" in color) {
    await writeWhenAvailable(light, AMBIENT_COLOR, color.preset);
  } else {
    await writeWhenAvailable(light, AMBIENT_COLOR, "CustomColor");
    await writeWhenAvailable(light, AMBIENT_CUSTOM_COLOR, color.hex.toLowerCase());
  }
}
