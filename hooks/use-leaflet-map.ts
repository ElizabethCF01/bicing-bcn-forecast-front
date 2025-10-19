"use client";

import { useEffect, useRef, useState } from "react";

interface Station {
  id: number;
  name: string;
  bikes: number;
  docks: number;
  prediction: "high" | "medium" | "low";
  lat: number;
  lng: number;
}

interface UseLeafletMapProps {
  stations: Station[];
  onStationClick?: (station: Station) => void;
}

export function useLeafletMap({
  stations,
  onStationClick,
}: UseLeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Dynamic import to avoid SSR issues
    const initializeMap = async () => {
      if (typeof window === "undefined" || !mapRef.current) return;

      // Avoid reinitialization if the map already exists
      if (mapInstanceRef.current) return;

      try {
        // Dynamic import for Leaflet
        // @ts-ignore
        const leafletModule = await import("leaflet");
        const L = leafletModule.default;

        // Fix for default markers in Leaflet with webpack
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
          iconUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
          shadowUrl:
            "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
        });

        // Barcelona center coordinates
        const barcelonaCenter: [number, number] = [41.3851, 2.1734];

        // Initialize map
        const map = L.map(mapRef.current).setView(barcelonaCenter, 13);

        // Add tile layer
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        mapInstanceRef.current = map;
        setIsLoaded(true);

        return map;
      } catch (error) {
        console.error("Error initializing map:", error);
      }
    };

    initializeMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    const addStationMarkers = async () => {
      try {
        // @ts-ignore
        const leafletModule = await import("leaflet");
        const L = leafletModule.default;

        // Clear existing markers
        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];

        // Create custom icons for different prediction levels
        const createCustomIcon = (prediction: string) => {
          const color =
            prediction === "high"
              ? "#10b981"
              : prediction === "medium"
              ? "#f59e0b"
              : "#ef4444";

          return L.divIcon({
            html: `
              <div style="
                width: 30px;
                height: 30px;
                background-color: ${color};
                border: 3px solid white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                font-size: 14px;
                color: white;
                font-weight: bold;
              ">
                🚲
              </div>
            `,
            className: "custom-bike-marker",
            iconSize: [30, 30],
            iconAnchor: [15, 15],
          });
        };

        // Add markers for each station
        stations.forEach((station) => {
          const marker = L.marker([station.lat, station.lng], {
            icon: createCustomIcon(station.prediction),
          }).addTo(mapInstanceRef.current!);

          // Add popup
          marker.bindPopup(`
            <div style="min-width: 200px;">
              <h3 style="margin: 0 0 8px 0; font-weight: bold;">${
                station.name
              }</h3>
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span>🚲 Bikes:</span>
                <strong>${station.bikes}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span>📍 Docks:</span>
                <strong>${station.docks}</strong>
              </div>
              <div style="
                padding: 4px 8px;
                border-radius: 12px;
                text-align: center;
                color: white;
                font-size: 12px;
                background-color: ${
                  station.prediction === "high"
                    ? "#10b981"
                    : station.prediction === "medium"
                    ? "#f59e0b"
                    : "#ef4444"
                };
              ">
                Availability ${
                  station.prediction === "high"
                    ? "High"
                    : station.prediction === "medium"
                    ? "Medium"
                    : "Low"
                }
              </div>
            </div>
          `);

          // Add click handler
          if (onStationClick) {
            marker.on("click", () => onStationClick(station));
          }

          markersRef.current.push(marker);
        });
      } catch (error) {
        console.error("Error adding station markers:", error);
      }
    };

    addStationMarkers();
  }, [stations, isLoaded, onStationClick]);

  return { mapRef, isLoaded };
}
