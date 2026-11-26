"use client";

import React, { useEffect } from "react";
import { Polyline, CircleMarker, useMap } from "react-leaflet";
import L from "leaflet";

interface RouteLayerProps {
  coordinates: [number, number][];
  origin: [number, number] | null;
}

export default function RouteLayer({ coordinates, origin }: RouteLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (coordinates && coordinates.length > 1) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, {
        paddingTopLeft: [60, 90],
        paddingBottomRight: [60, 120],
        maxZoom: 16,
        animate: true,
      });
    }
  }, [coordinates, map]);

  if (!coordinates || coordinates.length === 0) return null;

  return (
    <>
      {/* Outer Glow Line */}
      <Polyline
        positions={coordinates}
        pathOptions={{
          color: "#1B4EF5",
          weight: 10,
          opacity: 0.22,
          lineCap: "round",
          lineJoin: "round",
        }}
      />

      {/* Core Route Line */}
      <Polyline
        positions={coordinates}
        pathOptions={{
          color: "#1B4EF5",
          weight: 5,
          opacity: 0.95,
          lineCap: "round",
          lineJoin: "round",
        }}
      />

      {/* Titik Awal Rute */}
      {origin && (
        <CircleMarker
          center={origin}
          radius={7}
          pathOptions={{
            color: "#FFFFFF",
            weight: 2.5,
            fillColor: "#1B4EF5",
            fillOpacity: 1,
          }}
        />
      )}
    </>
  );
}
