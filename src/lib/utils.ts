import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getYoutubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") && u.pathname === "/watch") {
      const vid = u.searchParams.get("v");
      if (vid) return `https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&controls=1`;
    }
    if (u.hostname === "youtu.be") {
      const vid = u.pathname.slice(1);
      if (vid) return `https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&controls=1`;
    }
    if (u.hostname.includes("youtube.com") && u.pathname.startsWith("/embed/")) {
      const vid = u.pathname.split("/embed/")[1];
      if (vid) return `https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&controls=1`;
    }
  } catch {}
  return null;
}
