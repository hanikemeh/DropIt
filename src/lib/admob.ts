import { AdMob, BannerAdOptions, BannerAdSize, BannerAdPosition, AdOptions, RewardAdPluginEvents } from "@capacitor-community/admob";
import { Capacitor } from "@capacitor/core";

const BANNER_ID = "ca-app-pub-4402226782693369/3997753629";
const REWARDED_ID_TEST = "ca-app-pub-3940256099942544/5224354917";

export async function initAdMob() {
  if (!Capacitor.isNativePlatform()) return;
  await AdMob.initialize({ initializeForTesting: false });
}

export async function showBannerAd() {
  if (!Capacitor.isNativePlatform()) return;
  const options: BannerAdOptions = {
    adId: BANNER_ID,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
  };
  await AdMob.showBanner(options).catch(() => {});
}

export async function hideBannerAd() {
  if (!Capacitor.isNativePlatform()) return;
  await AdMob.hideBanner().catch(() => {});
}

export async function showRewardedAd(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  return new Promise((resolve) => {
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => resolve(true));
    const options: AdOptions = { adId: REWARDED_ID_TEST };
    AdMob.prepareRewardVideoAd(options)
      .then(() => AdMob.showRewardVideoAd())
      .catch(() => resolve(false));
  });
}
