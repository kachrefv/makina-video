"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Locale = "fr" | "en";

const LOCALE_KEY = "mk-video-locale";

const DICT = {
  fr: {
    "brand.video": "video",
    "theme.toggleAria": "Basculer le thème",
    "theme.toggleTitle": "Clair / Sombre",
    "lang.toggleAria": "Changer la langue",
    "login.heroTitle1": "Générez des vidéos ",
    "login.heroTitleHighlight": "cinéma",
    "login.heroTitle2": " avec Seedance.",
    "login.heroDesc": "Connectez votre jeton API OpenRouter pour créer des vidéos haute fidélité, contrôler les images de début et fin, et activer l'audio natif.",
    "login.feature1": "Texte → Vidéo",
    "login.feature2": "Image → Vidéo",
    "login.feature3": "Audio natif",
    "login.feature4": "OpenRouter Seedance",
    "login.title": "Connexion OpenRouter",
    "login.subtitle": "Entrez votre jeton API OpenRouter pour accéder au studio vidéo.",
    "login.tokenLabel": "Jeton API OpenRouter",
    "login.tokenHint": "Protégé localement (cookie HttpOnly sur le web, stockage chiffré sur ordinateur).",
    "login.tokenPlaceholder": "sk-or-v1-...",
    "login.submit": "Accéder au studio",
    "login.getKey": "Obtenir une clé sur openrouter.ai/keys",
    "login.errEmpty": "Veuillez entrer votre jeton API OpenRouter.",
    "empty.headline": "Commencez à créer ou déposez un contenu multimédia",
    "empty.dropTitle": "Déposez vos images ici",
    "empty.dropSub": "Images de début, fin ou référence visuelle pour Seedance",
    "composer.placeholder": "Que voulez-vous créer ?",
    "composer.modeVideo": "Vidéo",
    "composer.attachTitle": "Ajouter un média",
    "composer.uploadImage": "Importer une image",
    "composer.addUrl": "Coller une URL d'image",
    "composer.urlPlaceholder": "https://exemple.com/image.jpg",
    "composer.urlAdd": "Ajouter",
    "composer.urlInvalid": "Entrez une URL https:// valide",
    "composer.audioOn": "Audio activé",
    "composer.audioOff": "Audio coupé",
    "composer.send": "Générer",
    "composer.roleFirst": "Début",
    "composer.roleLast": "Fin",
    "composer.roleRef": "Référence",
    "composer.maxAttachments": "Maximum 4 images jointes",
    "composer.frameConflictHint": "Mode images clés : les références style sont désactivées pour cette requête.",
    "settings.model": "Modèle Seedance",
    "settings.aspectRatio": "Format",
    "settings.resolution": "Résolution",
    "settings.duration": "Durée",
    "settings.count": "Variantes",
    "settings.seed": "Seed (optionnel)",
    "settings.seedPlaceholder": "Aléatoire",
    "gallery.all": "Toutes",
    "gallery.active": "En cours",
    "gallery.completed": "Terminées",
    "gallery.clearFailed": "Effacer les échecs",
    "gallery.statusPending": "En file d'attente",
    "gallery.statusProcessing": "Génération en cours",
    "gallery.statusFailed": "Échec",
    "gallery.reuse": "Réutiliser",
    "gallery.retry": "Réessayer",
    "gallery.download": "Télécharger MP4",
    "gallery.delete": "Supprimer",
    "gallery.copyPrompt": "Copier le prompt",
    "gallery.copied": "Copié",
    "header.activeJobs": "{count} en cours",
    "header.unlimited": "Illimité",
    "header.signOut": "Déconnexion",
    "key.title": "Clé API OpenRouter",
    "key.subtitle": "Détails de votre jeton actif et solde de crédits.",
    "key.label": "Libellé",
    "key.usage": "Utilisation totale",
    "key.remaining": "Solde restant",
    "key.tier": "Compte",
    "key.freeTier": "Palier gratuit",
    "key.paidTier": "Crédits actifs",
    "key.refresh": "Actualiser",
    "key.change": "Changer de clé",
    "key.saveNew": "Valider",
    "key.cancel": "Annuler",
    "key.signOut": "Se déconnecter",
  },
  en: {
    "brand.video": "video",
    "theme.toggleAria": "Toggle theme",
    "theme.toggleTitle": "Light / Dark",
    "lang.toggleAria": "Switch language",
    "login.heroTitle1": "Generate ",
    "login.heroTitleHighlight": "cinema",
    "login.heroTitle2": " videos with Seedance.",
    "login.heroDesc": "Connect your OpenRouter API token to create high-fidelity videos, control first and last frames, and generate native audio.",
    "login.feature1": "Text → Video",
    "login.feature2": "Image → Video",
    "login.feature3": "Native Audio",
    "login.feature4": "OpenRouter Seedance",
    "login.title": "OpenRouter Sign In",
    "login.subtitle": "Enter your OpenRouter API token to open the video studio.",
    "login.tokenLabel": "OpenRouter API Token",
    "login.tokenHint": "Stored securely (HttpOnly cookie on web, OS-encrypted storage on desktop).",
    "login.tokenPlaceholder": "sk-or-v1-...",
    "login.submit": "Enter studio",
    "login.getKey": "Get a key at openrouter.ai/keys",
    "login.errEmpty": "Please enter your OpenRouter API token.",
    "empty.headline": "Start creating or drop media here",
    "empty.dropTitle": "Drop your images here",
    "empty.dropSub": "First frame, last frame, or visual reference for Seedance",
    "composer.placeholder": "What would you like to create?",
    "composer.modeVideo": "Video",
    "composer.attachTitle": "Add media",
    "composer.uploadImage": "Upload image",
    "composer.addUrl": "Paste image URL",
    "composer.urlPlaceholder": "https://example.com/image.jpg",
    "composer.urlAdd": "Add",
    "composer.urlInvalid": "Enter a valid https:// URL",
    "composer.audioOn": "Audio enabled",
    "composer.audioOff": "Audio muted",
    "composer.send": "Generate",
    "composer.roleFirst": "Start",
    "composer.roleLast": "End",
    "composer.roleRef": "Reference",
    "composer.maxAttachments": "Maximum 4 attached images",
    "composer.frameConflictHint": "Keyframe mode: style references are disabled for this request.",
    "settings.model": "Seedance Model",
    "settings.aspectRatio": "Aspect Ratio",
    "settings.resolution": "Resolution",
    "settings.duration": "Duration",
    "settings.count": "Variants",
    "settings.seed": "Seed (optional)",
    "settings.seedPlaceholder": "Random",
    "gallery.all": "All",
    "gallery.active": "Active",
    "gallery.completed": "Completed",
    "gallery.clearFailed": "Clear failed",
    "gallery.statusPending": "Queued",
    "gallery.statusProcessing": "Generating",
    "gallery.statusFailed": "Failed",
    "gallery.reuse": "Reuse",
    "gallery.retry": "Retry",
    "gallery.download": "Download MP4",
    "gallery.delete": "Delete",
    "gallery.copyPrompt": "Copy prompt",
    "gallery.copied": "Copied",
    "header.activeJobs": "{count} running",
    "header.unlimited": "Unlimited",
    "header.signOut": "Sign out",
    "key.title": "OpenRouter API Key",
    "key.subtitle": "Active token details and remaining credit limit.",
    "key.label": "Label",
    "key.usage": "Total usage",
    "key.remaining": "Remaining",
    "key.tier": "Account",
    "key.freeTier": "Free tier",
    "key.paidTier": "Active credits",
    "key.refresh": "Refresh",
    "key.change": "Switch key",
    "key.saveNew": "Verify & save",
    "key.cancel": "Cancel",
    "key.signOut": "Sign out",
  },
} as const;

export type TranslationKey = keyof typeof DICT.fr;

type I18nCtx = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("fr");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_KEY);
      if (saved === "en" || saved === "fr") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {}
  }, []);

  function setLocale(next: Locale) {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_KEY, next);
      document.documentElement.lang = next;
    } catch {}
  }

  function t(key: TranslationKey, vars?: Record<string, string | number>) {
    let str: string = DICT[locale][key] ?? DICT.fr[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  return <Ctx.Provider value={{ locale, setLocale, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
