"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { LANDMARKS } from "@/lib/data/landmarks";
import { BAVARIA_BOUNDS, DEFAULT_LOCATION, MUNICH_VIEW_BOUNDS } from "@/lib/constants";
import { distanceKm } from "@/lib/geo";
import { escapeHtml, eventImage } from "@/lib/render/eventImage";
import {
  createDijkstraSnapIcon,
  createDijkstraStartIcon,
  createLandmarkIcon,
  createPinIcon,
  createUserIcon,
} from "@/lib/icons";
import { pointAtRouteDistance, routeDistanceFromPoints, sampleRouteNodes } from "@/lib/routing/routeGeometry";
import type { RouteAnalysis } from "@/lib/routing/routeAnalysis";
import type { AppState } from "@/hooks/useAppState";
import type { RankedEvent, RoutePoint } from "@/types";

function renderRouteGraphNodes(routePoints: RoutePoint[], routeAnalysis: RouteAnalysis | null, routeDistanceKm: number | null, layer: L.LayerGroup) {
  if (!routePoints.length) return;
  const totalKm = routeAnalysis?.totalKm ?? routeDistanceKm ?? routeDistanceFromPoints(routePoints);
  const totalMeters = totalKm * 1000;
  const checkpointCount = Math.floor(totalMeters / 500);
  const checkpointMeters = new Set(Array.from({ length: checkpointCount }, (_, index) => (index + 1) * 500));
  const sampledNodes = sampleRouteNodes(routePoints);

  sampledNodes.forEach((point) => {
    const meter = Math.round(point.distanceKm * 1000);
    if (meter > 0 && Math.abs(meter - Math.round(meter / 500) * 500) <= 18) return;
    L.circleMarker([point.lat, point.lon], {
      radius: 2.4,
      color: "rgba(246,240,231,.95)",
      weight: 1,
      fillColor: "#38bdf8",
      fillOpacity: 0.92,
      interactive: false,
      bubblingMouseEvents: false,
      pane: "routeNodePane",
    }).addTo(layer);
  });

  (routeAnalysis?.nodes || []).forEach((point) => {
    const meter = Math.round(point.distanceKm * 1000);
    if (meter > 0 && checkpointMeters.has(Math.round(meter / 500) * 500)) return;
    L.circleMarker([point.lat, point.lon], {
      radius: point.type === "endpoint" ? 5.6 : 4.3,
      color: "rgba(246,240,231,.95)",
      weight: 1.5,
      fillColor: point.type === "endpoint" ? "#f0c95d" : "#8fc7e8",
      fillOpacity: 0.95,
      interactive: false,
      bubblingMouseEvents: false,
      pane: "routeNodePane",
    }).addTo(layer);
  });

  for (let meter = 500; meter <= checkpointCount * 500; meter += 500) {
    const point = pointAtRouteDistance(routePoints, meter / 1000);
    if (!point) continue;
    const label = meter < 1000 ? `${meter} m` : `${(meter / 1000).toFixed(meter >= 10000 ? 0 : 1)} km`;
    L.marker([point.lat, point.lon], {
      interactive: false,
      keyboard: false,
      bubblingMouseEvents: false,
      pane: "routeNodePane",
      icon: L.divIcon({
        className: "",
        html: `<div class="route-checkpoint-node">${label}</div>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      }),
    }).addTo(layer);
  }
}

function popupHtml(
  event: { id: string; name: string; cost: number; time: string; group: string; tags: string[]; energy: string; capacity: boolean },
  distance: number,
  isRecommended: boolean,
  recommendation?: RankedEvent,
): string {
  const scoreText = recommendation ? `${recommendation.scoring.total}%` : "event";
  const scoreBreakdown = recommendation
    ? Object.entries(recommendation.scoring.components)
        .filter(([, value]) => Math.abs(value) > 0.05)
        .map(([name, value]) => `${name}: ${value.toFixed(1)}`)
        .join(" · ")
    : "";
  const why = recommendation?.scoring.matches?.length
    ? `Matches ${recommendation.scoring.matches.join(", ")}`
    : "Available event near the selected location";
  return `
    <div class="popup-thumb" style="background-image:linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.62)), url('${eventImage(event as never)}')"></div>
    <strong class="popup-title">${escapeHtml(event.name)}</strong>
    <span class="popup-score">${scoreText}</span>
    <div class="popup-meta">${distance.toFixed(2)} km away · $${event.cost} · ${event.time} · ${event.group} group</div>
    <div class="tags">${event.tags.map((tag) => `<span>${tag}</span>`).join("")}</div>
    <div class="popup-detail">${escapeHtml(why)}. ${scoreBreakdown ? `Score = ${escapeHtml(scoreBreakdown)}. ` : ""}Energy level is ${event.energy}. ${event.capacity ? "Capacity is available." : "This event is currently full."}</div>
    <button class="primary route-trigger" data-event-id="${event.id}" type="button">${isRecommended ? "Show recommended route" : "Show route"}</button>
  `;
}

export default function MapView(app: AppState) {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<Record<string, L.LayerGroup>>({});
  const hasFitRef = useRef(false);
  const lastFitEventIdRef = useRef<string | null>(null);
  const appRef = useRef(app);
  appRef.current = app;

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;
    // Reset per-map-instance fit state here (not just on component mount): React Strict
    // Mode's dev-only double-invoke destroys and recreates this effect's map once before
    // the "real" instance survives, but a plain useRef flag would persist across that
    // cycle and skip the initial fitBounds() call on the real map.
    hasFitRef.current = false;
    lastFitEventIdRef.current = null;
    const map = L.map(mapElRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
      preferCanvas: true,
      maxBounds: BAVARIA_BOUNDS,
      maxBoundsViscosity: 0.85,
      minZoom: 9,
    }).setView([DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lon], 13);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
    }).addTo(map);
    L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(map);

    const eventLayer = L.layerGroup().addTo(map);
    const landmarkLayer = L.layerGroup().addTo(map);
    const routeLayer = L.layerGroup().addTo(map);
    const routeNodeLayer = L.layerGroup().addTo(map);
    const userLayer = L.layerGroup().addTo(map);
    const nearbyLayer = L.layerGroup().addTo(map);
    layersRef.current = { eventLayer, landmarkLayer, routeLayer, routeNodeLayer, userLayer, nearbyLayer };

    map.createPane("routePane")!.style.zIndex = "650";
    map.createPane("routeNodePane")!.style.zIndex = "651";
    map.createPane("dijkstraPane")!.style.zIndex = "652";

    map.on("popupopen", () => {
      document.querySelectorAll(".route-trigger").forEach((button) => {
        button.addEventListener(
          "click",
          () => {
            const id = (button as HTMLElement).dataset.eventId;
            if (id) void appRef.current.selectEvent(id);
          },
          { once: true },
        );
      });
    });
    map.on("click", (event) => appRef.current.selectDijkstraPoint({ lat: event.latlng.lat, lon: event.latlng.lng }));

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers.eventLayer) return;

    Object.values(layers).forEach((layer) => layer.clearLayers());

    const { result, events, selectedEventId, showAllEvents, location, locationIsLive, routePoints, selectedDijkstraPoint, nearbySearch } = app;
    const rankedIds = new Set(result.ranked.map((item) => item.event.id));
    const rankedById = new Map(result.ranked.map((item) => [item.event.id, item]));
    const selectedEvent = events.find((event) => event.id === selectedEventId);
    const routeIsActive = Boolean(selectedEventId);
    const dijkstraIsActive = Boolean(nearbySearch);

    let visible;
    if (dijkstraIsActive && nearbySearch) {
      visible = nearbySearch.reachable.filter((node) => node.kind === "event" && node.event).map((node) => node.event!);
    } else {
      visible = (routeIsActive && selectedEvent ? [selectedEvent] : showAllEvents ? result.events.filter((event) => event.capacity) : result.ranked.map((item) => item.event).filter((event) => event.capacity))
        .concat(selectedEvent && !rankedIds.has(selectedEvent.id) ? [selectedEvent] : [])
        .filter((event, index, list) => list.findIndex((item) => item.id === event.id) === index)
        .slice(0, 80);
    }

    const bounds = L.latLngBounds([]);
    const userLatLng: [number, number] = [location.lat, location.lon];
    L.marker(userLatLng, { icon: createUserIcon(), keyboard: false })
      .bindTooltip(locationIsLive ? "You" : "Munich center", { direction: "right" })
      .addTo(layers.userLayer);
    bounds.extend(userLatLng);

    if (selectedDijkstraPoint && !dijkstraIsActive) {
      L.marker([selectedDijkstraPoint.lat, selectedDijkstraPoint.lon], { icon: createDijkstraStartIcon(), keyboard: false, pane: "dijkstraPane" })
        .bindTooltip("Selected Dijkstra start point", { direction: "top" })
        .addTo(layers.nearbyLayer);
      bounds.extend([selectedDijkstraPoint.lat, selectedDijkstraPoint.lon]);
    }

    if (!routeIsActive && !dijkstraIsActive) {
      LANDMARKS.forEach((landmark) => {
        L.marker([landmark.lat, landmark.lon], { icon: createLandmarkIcon(landmark), keyboard: true, title: landmark.name })
          .bindPopup(`<strong>${escapeHtml(landmark.name)}</strong><br><span style="color:#5b676d">${escapeHtml(landmark.note)}</span>`)
          .addTo(layers.landmarkLayer);
        bounds.extend([landmark.lat, landmark.lon]);
      });
    }

    visible.forEach((event) => {
      const isRecommended = rankedIds.has(event.id);
      const isSelected = event.id === selectedEventId;
      const className = isSelected ? "selected" : isRecommended ? "recommended" : "";
      const marker = L.marker([event.lat, event.lon], { icon: createPinIcon(className), title: event.name, keyboard: true })
        .bindPopup(popupHtml(event, distanceKm(location, event), isRecommended, rankedById.get(event.id)), {
          offset: [0, -28],
          maxWidth: 330,
        })
        .on("click", (leafletEvent) => {
          L.DomEvent.stop(leafletEvent);
          marker.openPopup();
          void app.selectEvent(event.id);
        })
        .addTo(layers.eventLayer);
      if (isSelected) setTimeout(() => marker.openPopup(), 0);
      bounds.extend(marker.getLatLng());
    });

    if (routePoints.length && !dijkstraIsActive) {
      const routeLatLngs: [number, number][] = routePoints.map((point) => [point.lat, point.lon]);
      L.polyline(routeLatLngs, { color: "#082f49", weight: 11, opacity: 0.34, pane: "routePane" }).addTo(layers.routeLayer);
      L.polyline(routeLatLngs, { color: "#38bdf8", weight: 6, opacity: 0.98, lineCap: "round", lineJoin: "round", pane: "routePane" }).addTo(layers.routeLayer);
      routeLatLngs.forEach((point) => bounds.extend(point));
      renderRouteGraphNodes(routePoints, app.routeAnalysis, app.routeDistanceKm, layers.routeNodeLayer);
    }

    if (dijkstraIsActive && nearbySearch) {
      const originLatLng: [number, number] = [nearbySearch.origin.lat, nearbySearch.origin.lon];
      const roadNodes = nearbySearch.reachable.filter((node) => node.kind === "road" || node.kind === "junction");
      const reachableIds = new Set(nearbySearch.reachable.map((node) => node.id));
      roadNodes.forEach((node) => {
        (nearbySearch.graph.adjacency.get(node.id) || []).forEach((edge) => {
          if (!reachableIds.has(edge.id) || edge.id <= node.id) return;
          const other = nearbySearch.graph.nodes[edge.id];
          if (!other) return;
          L.polyline(
            [
              [node.lat, node.lon],
              [other.lat, other.lon],
            ],
            { color: "#24a7a8", weight: 2.4, opacity: 0.44, interactive: false, pane: "dijkstraPane" },
          ).addTo(layers.nearbyLayer);
        });
      });
      nearbySearch.reachable.forEach((node) => {
        L.circleMarker([node.lat, node.lon], {
          radius: node.kind === "event" ? 5 : 3,
          color: "#e2f4f6",
          weight: 1,
          fillColor: node.kind === "event" ? "#38bdf8" : "#24a7a8",
          fillOpacity: 0.86,
          interactive: false,
          pane: "dijkstraPane",
        }).addTo(layers.nearbyLayer);
      });
      L.marker(originLatLng, { icon: createDijkstraStartIcon(), keyboard: false, pane: "dijkstraPane" })
        .bindTooltip("Clicked start point", { direction: "top" })
        .addTo(layers.nearbyLayer);
      if (nearbySearch.snap) {
        L.marker([nearbySearch.snap.lat, nearbySearch.snap.lon], { icon: createDijkstraSnapIcon(), keyboard: false, pane: "dijkstraPane" })
          .bindTooltip("Snapped road node", { direction: "top" })
          .addTo(layers.nearbyLayer);
      }
      bounds.extend(originLatLng);
      if (nearbySearch.snap) bounds.extend([nearbySearch.snap.lat, nearbySearch.snap.lon]);
    }

    if (!hasFitRef.current) {
      const firstBounds = bounds.isValid() ? bounds : L.latLngBounds(MUNICH_VIEW_BOUNDS);
      map.fitBounds(firstBounds.pad(0.12), { maxZoom: 14 });
      hasFitRef.current = true;
    } else if (selectedEventId && selectedEventId !== lastFitEventIdRef.current && bounds.isValid()) {
      map.fitBounds(bounds.pad(0.18), { maxZoom: 15, animate: true });
      lastFitEventIdRef.current = selectedEventId;
    }

    setTimeout(() => map.invalidateSize(), 0);
  }, [
    app,
    app.result,
    app.events,
    app.selectedEventId,
    app.showAllEvents,
    app.location,
    app.locationIsLive,
    app.routePoints,
    app.routeAnalysis,
    app.selectedDijkstraPoint,
    app.nearbySearch,
  ]);

  return <div id="realMap" ref={mapElRef} />;
}
