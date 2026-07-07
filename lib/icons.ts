import L from "leaflet";
import { escapeHtml } from "@/lib/render/eventImage";
import type { Landmark } from "@/types";

export function createPinIcon(className: string) {
  return L.divIcon({
    className: "",
    html: `<div class="event-pin ${className}"></div>`,
    iconSize: [46, 46],
    iconAnchor: [23, 42],
    popupAnchor: [0, -38],
  });
}

export function createUserIcon() {
  return L.divIcon({
    className: "",
    html: '<div class="user-pin"></div>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function landmarkSketch(type: string): string {
  const style = 'fill="none" stroke="#f0c95d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
  const accent = 'stroke="#d8e8f4" stroke-width="1.5" stroke-linecap="round" opacity=".82"';
  const sketches: Record<string, string> = {
    tower: `<path d="M17 42h24M21 38h16M23 38V21l5-8 5 8v17" ${style}/><path d="M23 25h10M25 31h6" ${accent}/><circle cx="28" cy="20" r="2.4" fill="#f0c95d"/>`,
    church: `<path d="M15 42h26M18 42V25l10-8 10 8v17M22 22V12h6v5M34 22V12h6v13" ${style}/><path d="M25 42V32a3 3 0 0 1 6 0v10M22 27h12" ${accent}/>`,
    palace: `<path d="M12 42h32M15 38h26M17 38V24h22v14M14 24l14-10 14 10" ${style}/><path d="M22 30h2M28 30h2M34 30h2M21 38V26M35 38V26" ${accent}/>`,
    castle: `<path d="M14 42h28V22h-6v-8h-6v8h-4v-8h-6v8h-6v20Z" ${style}/><path d="M24 42V33a4 4 0 0 1 8 0v9M18 27h4M34 27h4" ${accent}/>`,
    museum: `<path d="M11 24h34L28 13 11 24ZM15 28h26M14 42h28M18 28v14M25 28v14M32 28v14M39 28v14" ${style}/><path d="M21 22h14" ${accent}/>`,
    stadium: `<ellipse cx="28" cy="29" rx="19" ry="12" ${style}/><ellipse cx="28" cy="29" rx="10" ry="5" ${accent} fill="none"/><path d="M11 29h34M28 17v24M16 22l24 14M40 22 16 36" ${accent}/>`,
    park: `<path d="M28 12c8 5 13 11 13 18 0 8-6 13-13 13s-13-5-13-13c0-7 5-13 13-18Z" ${style}/><path d="M28 20v24M20 29l8 6 8-8M22 37l6 3 7-5" ${accent}/>`,
  };
  return `<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M12 46h32" stroke="#f6f0e7" stroke-width="1.2" opacity=".22"/>${sketches[type] || sketches.tower}</svg>`;
}

export function createLandmarkIcon(landmark: Landmark) {
  return L.divIcon({
    className: "",
    html: `<div class="landmark-pin">${landmarkSketch(landmark.icon)}<span>${escapeHtml(landmark.short)}</span></div>`,
    iconSize: [82, 92],
    iconAnchor: [31, 62],
    popupAnchor: [0, -58],
  });
}

export function createNearbySearchIcon() {
  return L.divIcon({
    className: "",
    html: '<div class="nearby-search-marker"></div>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function createDijkstraStartIcon() {
  return L.divIcon({
    className: "",
    html: '<div class="user-pin" style="background:#38bdf8"></div>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function createDijkstraSnapIcon() {
  return L.divIcon({
    className: "",
    html: '<div class="nearby-search-marker" style="background:#f0c95d;width:14px;height:14px"></div>',
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}
