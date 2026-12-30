import type { Lang } from "../i18n.ts";

// Keyed FR/EN catalog for the activation banners (install + push) and the
// install block in preferences. Same structural-parity convention as
// notifications-copy.ts: one entry per key carries both locales side by side.
export const activationCopy = {
  bannerInstallText: { fr: "Installez Tidykinly sur votre écran d’accueil.", en: "Install Tidykinly on your home screen." },
  bannerInstallAction: { fr: "Installer", en: "Install" },
  bannerInstallIos: { fr: "Sur iPhone ou iPad : touchez Partager, puis « Sur l’écran d’accueil ».", en: "On iPhone or iPad: tap Share, then “Add to Home Screen”." },
  bannerInstallBrowser: { fr: "Depuis le menu du navigateur : « Installer l’application » ou « Ajouter à l’écran d’accueil ».", en: "From the browser menu: “Install app” or “Add to Home screen”." },
  bannerInstallDone: { fr: "Installation lancée. L’icône ouvrira Tidykinly en plein écran.", en: "Install prompted. The icon will open Tidykinly full-screen." },
  bannerPushText: { fr: "Activez les notifications sur cet appareil.", en: "Enable notifications on this device." },
  bannerPushAction: { fr: "Activer", en: "Enable" },
  bannerPushDone: { fr: "Notifications activées sur cet appareil.", en: "Notifications enabled on this device." },
  bannerPushError: { fr: "Impossible d’activer les notifications sur cet appareil. Réessayez depuis les préférences.", en: "Could not enable notifications on this device. Please try again from preferences." },
  bannerLater: { fr: "Plus tard", en: "Later" },
  bannerNever: { fr: "Ne plus afficher", en: "Don’t show again" },
  bannerInstallConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours installer l’application depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still install the app from your preferences." },
  bannerPushConfirm: { fr: "C’est noté : ce bandeau ne réapparaîtra pas sur cet appareil. Vous pourrez toujours activer les notifications depuis vos préférences.", en: "Noted: this banner won’t show again on this device. You can still enable notifications from your preferences." },
  bannerInstallLabel: { fr: "Installer l’application", en: "Install the app" },
  bannerPushLabel: { fr: "Activer les notifications", en: "Enable notifications" },
  prefsInstallTitle: { fr: "Installer l’application", en: "Install the app" },
  prefsInstallHelp: { fr: "Ajoutez Tidykinly à l’écran d’accueil : l’icône ouvre l’application en plein écran.", en: "Add Tidykinly to the home screen: the icon opens the app full-screen." },
  prefsInstallStatusInstalled: { fr: "Installée sur cet appareil", en: "Installed on this device" },
  prefsInstallStatusNot: { fr: "Non installée sur cet appareil", en: "Not installed on this device" },
  prefsInstallButton: { fr: "Installer l’application", en: "Install the app" },
} as const;

export type ActivationCopyKey = keyof typeof activationCopy;

export function activationText(lang: Lang, key: ActivationCopyKey): string {
  return activationCopy[key][lang];
}
