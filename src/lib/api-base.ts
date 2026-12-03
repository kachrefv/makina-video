declare global {
  interface Window {
    makinaVideo?: {
      isElectron: boolean;
      apiBase: string;
      openExternal: (url: string) => Promise<void>;
    };
  }
}

export function apiUrl(path: string): string {
  if (typeof window === "undefined") return path;
  const base = window.makinaVideo?.apiBase ?? "";
  return base ? `${base}${path}` : path;
}
