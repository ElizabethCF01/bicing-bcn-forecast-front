"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Loader2 } from "lucide-react";
import type { Station } from "@/hooks/use-bicing-stations";
import type { Coordinates } from "@/hooks/use-geolocation";

interface ReactLeafletMapProps {
  stations: Station[];
  onStationClick?: (station: Station) => void;
  className?: string;
  userLocation?: Coordinates | null;
}

export function ReactLeafletMap({
  stations,
  onStationClick,
  className,
  userLocation,
}: ReactLeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());
  const userMarkerRef = useRef<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const initializingRef = useRef(false);
  const [currentZoom, setCurrentZoom] = useState(13);
  const [visibleStationCount, setVisibleStationCount] = useState(0);

  // Calculate max markers based on zoom level
  const getMaxMarkersByZoom = useCallback((zoom: number) => {
    if (zoom >= 16) return 500; // Very zoomed in - show all nearby
    if (zoom >= 14) return 200; // Zoomed in - show many
    if (zoom >= 12) return 100; // Medium zoom - show moderate amount
    if (zoom >= 10) return 50;  // Zoomed out - show fewer
    return 30; // Very zoomed out - show minimal
  }, []);

  // Filter stations by map bounds and zoom
  const getVisibleStations = useCallback((map: any, allStations: Station[], zoom: number) => {
    if (!map) return allStations;

    const bounds = map.getBounds();
    const maxMarkers = getMaxMarkersByZoom(zoom);

    // Filter stations within visible bounds
    const stationsInBounds = allStations.filter((station) => {
      return bounds.contains([station.lat, station.lng]);
    });

    // If we have too many stations in bounds, prioritize by availability
    if (stationsInBounds.length > maxMarkers) {
      // Sort by prediction (high first) and bikes available
      return stationsInBounds
        .sort((a, b) => {
          const predictionValue = { high: 3, medium: 2, low: 1 };
          const aPriority = predictionValue[a.prediction] * 100 + a.bikes;
          const bPriority = predictionValue[b.prediction] * 100 + b.bikes;
          return bPriority - aPriority;
        })
        .slice(0, maxMarkers);
    }

    // If not enough stations in bounds, add nearby ones
    if (stationsInBounds.length < maxMarkers) {
      const center = map.getCenter();
      const stationsOutOfBounds = allStations.filter(
        (station) => !bounds.contains([station.lat, station.lng])
      );

      // Calculate distance from center and sort
      const stationsWithDistance = stationsOutOfBounds.map((station) => ({
        station,
        distance: Math.sqrt(
          Math.pow(station.lat - center.lat, 2) +
          Math.pow(station.lng - center.lng, 2)
        ),
      }));

      stationsWithDistance.sort((a, b) => a.distance - b.distance);

      const additionalStations = stationsWithDistance
        .slice(0, maxMarkers - stationsInBounds.length)
        .map((item) => item.station);

      return [...stationsInBounds, ...additionalStations];
    }

    return stationsInBounds;
  }, [getMaxMarkersByZoom]);

  useEffect(() => {
    const initializeMap = async () => {
      if (typeof window === "undefined" || !mapRef.current) return;

      // Avoid reinitialization if the map already exists or is initializing
      if (mapInstanceRef.current || initializingRef.current) return;

      initializingRef.current = true;

      try {
        // @ts-ignore
        const leafletModule = await import("leaflet");
        const L = leafletModule.default || leafletModule;

        // Fix for default icons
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

        // Listen to zoom and move events
        map.on('zoomend moveend', () => {
          setCurrentZoom(map.getZoom());
        });

        mapInstanceRef.current = map;
        setIsLoaded(true);
      } catch (error) {
        console.error("Error initializing map:", error);
        initializingRef.current = false;
      }
    };

    initializeMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        initializingRef.current = false;
      }
      // Clear all markers
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    const updateStationMarkers = async () => {
      try {
        // @ts-ignore
        const leafletModule = await import("leaflet");
        const L = leafletModule.default || leafletModule;

        const map = mapInstanceRef.current;

        // Get stations to display based on zoom and bounds
        const visibleStations = getVisibleStations(map, stations, currentZoom);
        const visibleStationIds = new Set(visibleStations.map((s) => s.id));

        setVisibleStationCount(visibleStations.length);

        // Remove markers that are no longer visible or don't exist
        markersRef.current.forEach((marker, stationId) => {
          if (!visibleStationIds.has(stationId)) {
            marker.remove();
            markersRef.current.delete(stationId);
          }
        });

        // Helper function to check if station data has changed
        const hasStationChanged = (
          station: Station,
          existingMarker: any
        ): boolean => {
          const stationData = existingMarker._stationData;
          if (!stationData) return true;

          return (
            stationData.bikes !== station.bikes ||
            stationData.electricalBikes !== station.electricalBikes ||
            stationData.mechanicalBikes !== station.mechanicalBikes ||
            stationData.docks !== station.docks ||
            stationData.prediction !== station.prediction ||
            stationData.lat !== station.lat ||
            stationData.lng !== station.lng
          );
        };

        // Helper function to create marker icon
        const createMarkerIcon = (prediction: string, zoom: number) => {
          const color =
            prediction === "high"
              ? "#10b981"
              : prediction === "medium"
              ? "#f59e0b"
              : "#ef4444";

          // Adjust marker size based on zoom
          const size = zoom >= 14 ? 30 : zoom >= 12 ? 24 : 20;
          const iconSize = zoom >= 14 ? 18 : zoom >= 12 ? 14 : 12;

          return L.divIcon({
            html: `
              <div style="
                width: ${size}px;
                height: ${size}px;
                background-color: ${color};
                border: 3px solid white;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                font-size: ${iconSize}px;
                color: white;
                font-weight: bold;
              ">
                <svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path></svg>
              </div>
            `,
            className: "custom-bike-marker",
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          });
        };

        // Helper function to create popup content
        const createPopupContent = (station: Station) => {
          const color =
            station.prediction === "high"
              ? "#10b981"
              : station.prediction === "medium"
              ? "#f59e0b"
              : "#ef4444";

          return `
            <div style="min-width: 220px;">
              <h3 style="margin: 0 0 10px 0; font-weight: bold; font-size: 14px;">${
                station.name
              }</h3>
              <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px;">
                <span>🚲 Total bikes:</span>
                <strong>${station.bikes}</strong>
              </div>
              ${
                station.electricalBikes > 0
                  ? `
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 12px; color: #666;">
                <span>⚡ Electric:</span>
                <span>${station.electricalBikes}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 12px; color: #666;">
                <span>🔧 Mechanical:</span>
                <span>${station.mechanicalBikes}</span>
              </div>
              `
                  : ""
              }
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 13px;">
                <span>📍 Free docks:</span>
                <strong>${station.docks}</strong>
              </div>
              <div style="
                padding: 6px 10px;
                border-radius: 12px;
                text-align: center;
                color: white;
                font-size: 12px;
                font-weight: 600;
                background-color: ${color};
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
          `;
        };

        // Update or add markers for visible stations
        visibleStations.forEach((station) => {
          const existingMarker = markersRef.current.get(station.id);

          // If marker doesn't exist, create it
          if (!existingMarker) {
            const marker = L.marker([station.lat, station.lng], {
              icon: createMarkerIcon(station.prediction, currentZoom),
            }).addTo(map);

            marker.bindPopup(createPopupContent(station));

            if (onStationClick) {
              marker.on("click", () => onStationClick(station));
            }

            // Store station data on the marker for comparison
            (marker as any)._stationData = { ...station };
            markersRef.current.set(station.id, marker);
          }
          // If marker exists but data changed, update it
          else if (hasStationChanged(station, existingMarker)) {
            const markerData = (existingMarker as any)._stationData;
            // Update position if changed
            if (
              markerData.lat !== station.lat ||
              markerData.lng !== station.lng
            ) {
              existingMarker.setLatLng([station.lat, station.lng]);
            }

            // Update icon if prediction changed or zoom changed significantly
            if (markerData.prediction !== station.prediction) {
              existingMarker.setIcon(createMarkerIcon(station.prediction, currentZoom));
            }

            // Update popup content
            existingMarker.setPopupContent(createPopupContent(station));

            // Update click handler if it changed
            if (onStationClick) {
              existingMarker.off("click");
              existingMarker.on("click", () => onStationClick(station));
            }

            // Update stored station data
            (existingMarker as any)._stationData = { ...station };
          }
        });
      } catch (error) {
        console.error("Error updating station markers:", error);
      }
    };

    updateStationMarkers();
  }, [stations, isLoaded, onStationClick, currentZoom, getVisibleStations]);

  // Handle user location marker
  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    const updateUserLocationMarker = async () => {
      try {
        const leafletModule = await import("leaflet");
        const L = leafletModule.default || leafletModule;

        // Remove existing user marker if any
        if (userMarkerRef.current) {
          userMarkerRef.current.remove();
          userMarkerRef.current = null;
        }

        // Add user marker if location is available
        if (userLocation) {
          const userIcon = L.divIcon({
            html: `
              <div style="
                position: relative;
                width: 40px;
                height: 40px;
              ">
                <!-- Outer pulse ring -->
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  width: 40px;
                  height: 40px;
                  background-color: rgba(59, 130, 246, 0.3);
                  border-radius: 50%;
                  animation: pulse 2s ease-out infinite;
                "></div>
                <!-- Inner dot -->
                <div style="
                  position: absolute;
                  top: 50%;
                  left: 50%;
                  transform: translate(-50%, -50%);
                  width: 16px;
                  height: 16px;
                  background-color: #3b82f6;
                  border: 3px solid white;
                  border-radius: 50%;
                  box-shadow: 0 2px 10px rgba(0,0,0,0.4);
                "></div>
              </div>
              <style>
                @keyframes pulse {
                  0% {
                    transform: translate(-50%, -50%) scale(0.8);
                    opacity: 1;
                  }
                  100% {
                    transform: translate(-50%, -50%) scale(2);
                    opacity: 0;
                  }
                }
              </style>
            `,
            className: "user-location-marker",
            iconSize: [40, 40],
            iconAnchor: [20, 20],
          });

          const marker = L.marker(
            [userLocation.latitude, userLocation.longitude],
            { icon: userIcon }
          ).addTo(mapInstanceRef.current);

          marker.bindPopup(`
            <div style="padding: 8px; text-align: center;">
              <strong>Your Location</strong>
            </div>
          `);

          userMarkerRef.current = marker;

          // Center map on user location
          mapInstanceRef.current.setView(
            [userLocation.latitude, userLocation.longitude],
            14,
            { animate: true }
          );
        }
      } catch (error) {
        console.error("Error updating user location marker:", error);
      }
    };

    updateUserLocationMarker();

    return () => {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
    };
  }, [userLocation, isLoaded]);

  return (
    <div className={className}>
      <div
        ref={mapRef}
        className="w-full h-full"
        style={{
          minHeight: "600px",
          background: "#f0f0f0",
        }}
      />

      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/80 backdrop-blur-sm">
          <div className="text-center space-y-4">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
            <p className="text-lg font-medium text-muted-foreground">
              Loading map...
            </p>
          </div>
        </div>
      )}

      {/* Zoom level indicator - helpful for debugging */}
      {isLoaded && (
        <div className="absolute bottom-4 left-4 z-[1000] bg-background/95 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground">
              Showing {visibleStationCount} of {stations.length} stations
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-muted-foreground">
              Zoom: {currentZoom}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
