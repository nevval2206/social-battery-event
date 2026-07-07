"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_LOCATION, DIJKSTRA_TIME_LIMIT_SECONDS, GROUPS, INTERESTS } from "@/lib/constants";
import { SEED_EVENTS } from "@/lib/data/seedEvents";
import { defaultEchoFriends, MANUAL_LOCATIONS } from "@/lib/data/manualLocations";
import { distanceKm } from "@/lib/geo";
import { mergeEvents } from "@/lib/search";
import { recommend } from "@/lib/recommend";
import { runEchoPlanner } from "@/lib/echo";
import { loadNearbyEvents } from "@/lib/routing/nearbyEvents";
import { resolveTypedLocation } from "@/lib/routing/geocode";
import { computeRouteToEvent } from "@/lib/routing/selectEvent";
import { buildNearbyRoadGraph, fetchRoadGraph, type RoadNetwork, type RoadNode } from "@/lib/routing/roadGraph";
import { dijkstraReachable } from "@/lib/routing/pathfinding";
import {
  analyzeRouteGraph,
  fallbackRouteIntersections,
  fetchRouteIntersections,
  type RouteAnalysis,
  type RouteIntersection,
} from "@/lib/routing/routeAnalysis";
import type { EchoFriendInput, EchoResult, EventRecord, NamedLocation, RecommendResult, RoutePoint } from "@/types";

export type { GROUPS, INTERESTS };

export interface DijkstraSearchState {
  origin: { lat: number; lon: number };
  snap: { lat: number; lon: number } | null;
  reachable: Array<RoadNode & { distance: number }>;
  graph: RoadNetwork;
  limitSeconds: number;
}

export function useAppState() {
  const [events, setEvents] = useState<EventRecord[]>(SEED_EVENTS);
  const [showAllEvents, setShowAllEvents] = useState(false);

  const [battery, setBattery] = useState(40);
  const [budget, setBudget] = useState(25);
  const [radiusKm, setRadiusKm] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const [time, setTime] = useState("evening");
  const [mood, setMood] = useState("calm");
  const [group, setGroup] = useState<string>("small");
  const [interests, setInterests] = useState<Set<string>>(new Set(["music", "art", "food"]));
  const [manualLocationInput, setManualLocationInput] = useState("");

  const [location, setLocation] = useState<NamedLocation>(DEFAULT_LOCATION);
  const [locationIsLive, setLocationIsLive] = useState(false);
  const [locationStatus, setLocationStatus] = useState(
    'Click "Allow Current Location" to let the browser ask for permission and use your exact position on the map.',
  );

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeMode, setRouteMode] = useState("");
  const [routeAlgorithm, setRouteAlgorithm] = useState("");
  const [routeIntersections, setRouteIntersections] = useState<RouteIntersection[]>([]);
  const [routeAnalysis, setRouteAnalysis] = useState<RouteAnalysis | null>(null);

  const [selectedDijkstraPoint, setSelectedDijkstraPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [dijkstraSearchRunning, setDijkstraSearchRunning] = useState(false);
  const [nearbySearch, setNearbySearch] = useState<DijkstraSearchState | null>(null);

  const [echoFriends, setEchoFriends] = useState<EchoFriendInput[]>(defaultEchoFriends());
  const [feedback, setFeedback] = useState<Record<string, number>>({});

  const preferences = useMemo(
    () => ({ battery, budget, radiusKm, searchQuery, time, mood, group, interests }),
    [battery, budget, radiusKm, searchQuery, time, mood, group, interests],
  );

  const result: RecommendResult = useMemo(
    () => recommend(events, preferences, location, feedback, 6),
    [events, preferences, location, feedback],
  );

  const echoResult: EchoResult = useMemo(() => runEchoPlanner(echoFriends, events), [echoFriends, events]);

  const resetRouteAndDijkstra = useCallback(() => {
    setSelectedEventId(null);
    setRoutePoints([]);
    setRouteDistanceKm(null);
    setRouteMode("");
    setRouteAlgorithm("");
    setRouteIntersections([]);
    setRouteAnalysis(null);
    setNearbySearch(null);
    setSelectedDijkstraPoint(null);
    setDijkstraSearchRunning(false);
  }, []);

  const toggleInterest = useCallback((interest: string) => {
    setInterests((prev) => {
      const next = new Set(prev);
      if (next.has(interest)) next.delete(interest);
      else next.add(interest);
      return next;
    });
  }, []);

  const importMoreEvents = useCallback(async (silent = false) => {
    try {
      if (!silent) setLocationStatus("Importing Munich event pack from munich_events.json...");
      const response = await fetch("/munich_events.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`import returned ${response.status}`);
      const imported = (await response.json()) as EventRecord[];
      setEvents((prev) => mergeEvents(prev, imported.map((event) => ({ ...event, source: event.source || "imported" }))));
      if (!silent) setLocationStatus(`Imported ${imported.length} additional Munich events. Search and map indexes were rebuilt.`);
    } catch {
      if (!silent) setLocationStatus("Could not import munich_events.json.");
    }
  }, []);

  const importedOnce = useRef(false);
  useEffect(() => {
    if (importedOnce.current) return;
    importedOnce.current = true;
    void importMoreEvents(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPlacesFor = useCallback(async (nextLocation: NamedLocation, radius: number) => {
    const { events: nearby, status } = await loadNearbyEvents(nextLocation, radius);
    setEvents((prev) => [...prev.filter((event) => event.source !== "nearby" && event.source !== "generated nearby"), ...nearby]);
    setLocationStatus(status);
  }, []);

  const useCurrentLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationStatus("This browser does not support geolocation. Showing Munich center with all Munich events.");
      setLocation(DEFAULT_LOCATION);
      setLocationIsLive(false);
      resetRouteAndDijkstra();
      void loadPlacesFor(DEFAULT_LOCATION, radiusKm);
      return;
    }
    setLocationStatus("Requesting browser location permission...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const browserLocation: NamedLocation = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          label: "current location",
        };
        setLocation(browserLocation);
        setLocationIsLive(true);
        setLocationStatus("Current location enabled. Loading places around your exact position...");
        resetRouteAndDijkstra();
        void loadPlacesFor(browserLocation, radiusKm);
      },
      () => {
        setLocationStatus("Location permission was not granted. Showing Munich center with all Munich events.");
        setLocation(DEFAULT_LOCATION);
        setLocationIsLive(false);
        resetRouteAndDijkstra();
        void loadPlacesFor(DEFAULT_LOCATION, radiusKm);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 120000 },
    );
  }, [radiusKm, resetRouteAndDijkstra, loadPlacesFor]);

  const useTypedLocation = useCallback(async () => {
    if (!manualLocationInput.trim()) {
      setLocationStatus("Type a Munich location first.");
      return;
    }
    setLocationStatus("Looking up typed location...");
    try {
      const { location: nextLocation, status } = await resolveTypedLocation(manualLocationInput);
      setLocation(nextLocation);
      setLocationIsLive(false);
      resetRouteAndDijkstra();
      setLocationStatus(status);
      void loadPlacesFor(nextLocation, radiusKm);
    } catch {
      setLocationStatus("Location lookup failed. Try Munich, Schwabing, Marienplatz, Gasteig, Maxvorstadt, or Olympiapark.");
    }
  }, [manualLocationInput, radiusKm, resetRouteAndDijkstra, loadPlacesFor]);

  const selectEvent = useCallback(
    async (eventId: string) => {
      const event = events.find((item) => item.id === eventId);
      if (!event) return;
      setSelectedEventId(eventId);
      setRoutePoints([]);
      setRouteDistanceKm(null);
      setRouteMode("loading");
      setRouteAlgorithm("");
      setRouteIntersections([]);
      setRouteAnalysis(null);
      setNearbySearch(null);
      setSelectedDijkstraPoint(null);
      setLocationStatus("Finding an A* road route from your location to the selected event...");
      try {
        const route = await computeRouteToEvent(location, event);
        setRoutePoints(route.routePoints);
        setRouteDistanceKm(route.routeDistanceKm);
        setRouteMode(route.routeMode);
        setRouteAlgorithm(route.routeAlgorithm);
        setLocationStatus(`Route ready: ${route.routeMode}.`);

        const intersections = await fetchRouteIntersections(route.routePoints).catch(() => fallbackRouteIntersections(route.routePoints));
        setRouteIntersections(intersections);
        setRouteAnalysis(analyzeRouteGraph(route.routePoints, intersections, route.routeDistanceKm));
      } catch (error) {
        setRoutePoints([]);
        setRouteDistanceKm(null);
        setRouteMode("error");
        setRouteAlgorithm("");
        setLocationStatus(`Route error: ${(error as Error).message}`);
      }
    },
    [events, location],
  );

  const selectDijkstraPoint = useCallback((point: { lat: number; lon: number }) => {
    setSelectedDijkstraPoint(point);
    setNearbySearch(null);
    setLocationStatus("Dijkstra start selected. Press the Dijkstra search button to run a 5 minute reachable-area search.");
  }, []);

  const runNearbyDijkstraSearch = useCallback(async () => {
    if (!selectedDijkstraPoint) {
      setLocationStatus("Please click a point on the map first.");
      return;
    }
    setDijkstraSearchRunning(true);
    const origin = selectedDijkstraPoint;
    const candidates = result.events.filter((event) => event.capacity).filter((event) => distanceKm(origin, event) <= 2.5);
    setLocationStatus("Running Dijkstra search from the selected map point...");
    let graph: RoadNetwork;
    try {
      graph = await fetchRoadGraph(origin, candidates);
    } catch {
      graph = buildNearbyRoadGraph(origin, candidates);
    }
    const reachable = dijkstraReachable(graph, DIJKSTRA_TIME_LIMIT_SECONDS);
    setNearbySearch({
      origin,
      snap: graph.snappedOrigin ? { lat: graph.snappedOrigin.lat, lon: graph.snappedOrigin.lon } : null,
      reachable,
      graph,
      limitSeconds: DIJKSTRA_TIME_LIMIT_SECONDS,
    });
    const reachableEventCount = reachable.filter((node) => node.kind === "event").length;
    setLocationStatus(`Dijkstra found ${reachableEventCount} reachable event(s) within 5 minutes (${graph.source}).`);
    setDijkstraSearchRunning(false);
  }, [selectedDijkstraPoint, result.events]);

  const updateEchoFriend = useCallback((index: number, field: keyof EchoFriendInput, value: string) => {
    setEchoFriends((prev) => {
      const next = prev.slice();
      const current: Record<string, string | number> = { ...next[index] };
      current[field] = field === "social_battery" || field === "budget" || field === "walking_tolerance" ? Number(value) : value;
      next[index] = current as unknown as EchoFriendInput;
      return next;
    });
  }, []);

  const addEchoFriend = useCallback(() => {
    setEchoFriends((prev) => {
      if (prev.length >= 4) return prev;
      return [...prev, { name: `Friend ${prev.length + 1}`, location: "Marienplatz", social_battery: 50, budget: 20, interests: "music, art", walking_tolerance: 25 }];
    });
  }, []);

  const removeEchoFriend = useCallback((index?: number) => {
    setEchoFriends((prev) => {
      if (prev.length <= 2) return prev;
      if (index === undefined) return prev.slice(0, -1);
      return prev.filter((_, currentIndex) => currentIndex !== index);
    });
  }, []);

  const setFeedbackForEvent = useCallback((eventId: string, delta: number) => {
    setFeedback((prev) => ({ ...prev, [eventId]: (prev[eventId] || 0) + delta }));
  }, []);

  return {
    events,
    feedback,
    showAllEvents,
    setShowAllEvents,
    preferences,
    battery,
    setBattery,
    budget,
    setBudget,
    radiusKm,
    setRadiusKm,
    searchQuery,
    setSearchQuery,
    time,
    setTime,
    mood,
    setMood,
    group,
    setGroup,
    interests,
    toggleInterest,
    manualLocationInput,
    setManualLocationInput,
    location,
    locationIsLive,
    locationStatus,
    setLocationStatus,
    result,
    echoResult,
    echoFriends,
    updateEchoFriend,
    addEchoFriend,
    removeEchoFriend,
    selectedEventId,
    routePoints,
    routeDistanceKm,
    routeMode,
    routeAlgorithm,
    routeIntersections,
    routeAnalysis,
    selectedDijkstraPoint,
    dijkstraSearchRunning,
    nearbySearch,
    selectEvent,
    selectDijkstraPoint,
    runNearbyDijkstraSearch,
    useCurrentLocation,
    useTypedLocation,
    importMoreEvents,
    setFeedbackForEvent,
    manualLocations: MANUAL_LOCATIONS,
  };
}

export type AppState = ReturnType<typeof useAppState>;
