export function uid(prefix = ""): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const t = Date.now().toString(36).slice(-4);
  return `${prefix}${t}${rand}`;
}

export const MODEL_PSEUDONYMS = [
  "Falcon",
  "Cobalt",
  "Nimbus",
  "Onyx",
  "Vesper",
  "Quartz",
  "Halcyon",
  "Zephyr",
  "Cinder",
  "Auric",
];
