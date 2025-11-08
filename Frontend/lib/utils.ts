import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { SynapseType } from "./types";

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format relative time (e.g., "2 hours ago")
export function formatRelativeTime(date: string | Date): string {
  const now = new Date();
  const then = new Date(date);
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  if (seconds < 2592000) return `${Math.floor(seconds / 604800)}w ago`;
  return `${Math.floor(seconds / 2592000)}mo ago`;
}

// Format full date (e.g., "January 15, 2024")
export function formatFullDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Truncate text
export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length) + "...";
}

// Get icon for synapse type
export function getSynapseIcon(type: SynapseType): string {
  const icons: Record<SynapseType, string> = {
    note: "📝",
    article: "📰",
    product: "🛍️",
    video: "🎥",
    image: "🖼️",
    todo: "✅",
  };
  return icons[type] || "📄";
}

// Get color for synapse type
export function getSynapseColor(type: SynapseType): string {
  const colors: Record<SynapseType, string> = {
    note: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    article: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    product:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    video: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    image:
      "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
    todo: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  };
  return (
    colors[type] ||
    "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400"
  );
}

// Extract domain from URL
export function extractDomain(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return domain.replace("www.", "");
  } catch {
    return url;
  }
}

// Format price
export function formatPrice(price: string): string {
  // If it already has currency symbol, return as is
  if (price.includes("$") || price.includes("€") || price.includes("£")) {
    return price;
  }
  // Try to parse as number
  const num = parseFloat(price);
  if (!isNaN(num)) {
    return `$${num.toFixed(2)}`;
  }
  return price;
}

// Get YouTube embed URL
export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${videoId}`;
}

// Get Vimeo embed URL
export function getVimeoEmbedUrl(videoId: string): string {
  return `https://player.vimeo.com/video/${videoId}`;
}

// Email validation
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
