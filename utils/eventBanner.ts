const SPORT_FOLDER_MAP: Record<string, string> = {
  "circuit-training": "Circuit_Training",
};

const IMAGE_EXTENSIONS = /\.(jpe?g|png|webp|gif)$/i;

export function normalizeSportKey(type: string): string {
  return type.toLowerCase().replace(/\s+/g, "-");
}

export function getSportBannerFolder(sportKey: string): string {
  return SPORT_FOLDER_MAP[sportKey] ?? sportKey;
}

export function hashString(value: string): number {
  let hash = 5381;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }

  return Math.abs(hash);
}

export function pickIndex(hash: number, length: number): number {
  if (length <= 0) {
    return 0;
  }

  return hash % length;
}

export function isBannerImagePath(path: string): boolean {
  return IMAGE_EXTENSIONS.test(path);
}
