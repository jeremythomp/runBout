import {
  getDownloadURL,
  getStorage,
  list,
  ref,
} from "@react-native-firebase/storage";

import {
  getSportBannerFolder,
  hashString,
  isBannerImagePath,
  normalizeSportKey,
  pickIndex,
} from "@/utils/eventBanner";

const bannerCache = new Map<string, Promise<string[]>>();

export async function listSportBanners(sportType: string): Promise<string[]> {
  const sportKey = normalizeSportKey(sportType);
  const cached = bannerCache.get(sportKey);

  if (cached) {
    return cached;
  }

  const request = (async () => {
    try {
      const folder = getSportBannerFolder(sportKey);
      const storage = getStorage();
      const folderRef = ref(storage, `Banners/${folder}`);
      const result = await list(folderRef);
      const imageItems = result.items.filter((item) =>
        isBannerImagePath(item.fullPath)
      );

      if (imageItems.length === 0) {
        return [];
      }

      return Promise.all(imageItems.map((item) => getDownloadURL(item)));
    } catch (error) {
      console.warn(`Failed to load banners for sport "${sportKey}":`, error);
      return [];
    }
  })();

  bannerCache.set(sportKey, request);
  return request;
}

export async function getBannerForEvent(event: {
  id: string;
  type: string;
}): Promise<string | undefined> {
  const banners = await listSportBanners(event.type);

  if (banners.length === 0) {
    return undefined;
  }

  const index = pickIndex(hashString(event.id), banners.length);
  return banners[index];
}
