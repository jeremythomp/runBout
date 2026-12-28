import { getBannerForEvent } from "@/services/BannerService";
import { useEffect, useState } from "react";

interface EventBannerInput {
  id: string;
  type: string;
}

export function useEventBanner(
  event: EventBannerInput | null | undefined
): {
  bannerUrl: string | undefined;
  loading: boolean;
} {
  const eventId = event?.id;
  const eventType = event?.type;
  const [bannerUrl, setBannerUrl] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!eventId || !eventType) {
      setBannerUrl(undefined);
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    getBannerForEvent({ id: eventId, type: eventType })
      .then((url) => {
        if (isMounted) {
          setBannerUrl(url);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [eventId, eventType]);

  return { bannerUrl, loading };
}
