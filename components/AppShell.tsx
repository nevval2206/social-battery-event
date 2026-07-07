"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useAppState } from "@/hooks/useAppState";
import ControlPanel from "@/components/ControlPanel";
import EchoPlanner from "@/components/EchoPlanner";
import RouteGraphInfo from "@/components/RouteGraphInfo";
import NearbyList from "@/components/NearbyList";
import RejectedPanel from "@/components/RejectedPanel";
import EventGallery from "@/components/EventGallery";
import MunichAtlas from "@/components/MunichAtlas";
import AlgorithmPanel from "@/components/AlgorithmPanel";
import ComplexityPanel from "@/components/ComplexityPanel";
import EchoExplanationPanel from "@/components/EchoExplanationPanel";
import DsaLab from "@/components/DsaLab";
import RecommendationGraph from "@/components/RecommendationGraph";

const MapView = dynamic(() => import("@/components/MapView"), { ssr: false });

export default function AppShell() {
  const app = useAppState();
  const [isFullscreen, setIsFullscreen] = useState(false);

  return (
    <>
      <header>
        <div>
          <h1>Social Battery Event Recommender</h1>
          <p>Find nearby events, route to them, and explore the map.</p>
        </div>
      </header>

      <main>
        <div className="app-shell">
          <section className="board">
            <div className="topline">
              <div className="map-heading">
                <div className="map-kicker">Munich recommender</div>
                <h2 className="map-title">
                  Munich <span>Event</span> Map
                </h2>
                <p className="map-subtitle">Live map for search and routing.</p>
              </div>
              <div className="topline" aria-label="Algorithm metrics">
                <div className="metric">
                  <b>{app.result.candidateCount}</b>
                  <span>indexed candidates</span>
                </div>
                <div className="metric">
                  <b>{app.result.searchCount}</b>
                  <span>search matches</span>
                </div>
                <div className="metric">
                  <b>{app.result.validCount}</b>
                  <span>valid events</span>
                </div>
                <div className="metric">
                  <b>{app.result.rejected.length}</b>
                  <span>filtered out</span>
                </div>
                <div className="metric">
                  <b>O(n log k)</b>
                  <span>heap ranking</span>
                </div>
              </div>
            </div>

            <div className="map-grid">
              <div className={`map-wrap${isFullscreen ? " is-fullscreen" : ""}`}>
                <MapView {...app} />
                <button
                  className="map-action-button"
                  type="button"
                  title="Toggle full screen map"
                  aria-label="Toggle full screen map"
                  onClick={() => setIsFullscreen((value) => !value)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
                <div className="route-node-legend" aria-label="Route graph node legend">
                  <span>
                    <i className="legend-small-node" /> Blue node = road intersection choice
                  </span>
                  <span>
                    <i className="legend-checkpoint-node" /> Gold node = distance checkpoint
                  </span>
                </div>
                <MunichAtlas {...app} />
              </div>
              <aside className="map-sidebar">
                <ControlPanel {...app} />
                <RouteGraphInfo {...app} />
                <EchoPlanner {...app} />
                <NearbyList {...app} />
              </aside>
            </div>
          </section>

          <RejectedPanel result={app.result} />
          <EventGallery {...app} />
          <AlgorithmPanel result={app.result} />
          <RecommendationGraph {...app} />
          <EchoExplanationPanel />
          <ComplexityPanel result={app.result} />
          <DsaLab {...app} />
        </div>
      </main>
    </>
  );
}
