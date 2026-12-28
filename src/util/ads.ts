// AdSense is loaded on demand instead of from index.html, so ads only
// appear on screens that have rendered publisher content (see HomeView.vue).
export function createAdsLoader({
  client,
  enabled,
}: {
  client?: string;
  enabled: boolean;
}) {
  let requested = false;

  function loadAds(): void {
    if (requested || !client || !enabled) return;
    requested = true;

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    document.head.appendChild(script);
  }

  /** Whether the AdSense script was added to this page. */
  const adsLoaded = () => requested;

  /**
   * For a screen that turns out to have no content: the script can't be removed
   * once added, so only a fresh load is free of ads.
   */
  function reloadIfAdsLoaded(): void {
    if (adsLoaded()) window.location.reload();
  }

  return { loadAds, adsLoaded, reloadIfAdsLoaded };
}

export const { loadAds, adsLoaded, reloadIfAdsLoaded } = createAdsLoader({
  client: import.meta.env.VITE_ADSENSE_CLIENT,
  enabled: import.meta.env.PROD,
});
