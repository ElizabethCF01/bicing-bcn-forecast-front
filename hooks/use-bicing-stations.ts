"use client";

import { useState, useEffect } from "react";
import axios from "axios";

export interface BicingStation {
  id: string;
  type: string;
  latitude: number;
  longitude: number;
  streetName: string;
  streetNumber: string;
  slots: number;
  bikes: number;
  type_bicing: number;
  electrical_bikes: number;
  mechanical_bikes: number;
  status: number;
  disponibilidad: number;
  icon: string;
  transition_start: string;
  transition_end: string;
  obcn: string;
}

export interface BicingApiResponse {
  url_icon: string;
  url_icon2: string;
  url_icon3: string;
  url_icon4: string;
  url_icon5: string;
  estacions_icon: string;
  parametros_filtro: any[];
  stations: BicingStation[];
}

export interface Station {
  id: number;
  name: string;
  bikes: number;
  electricalBikes: number;
  mechanicalBikes: number;
  docks: number;
  prediction: "high" | "medium" | "low";
  lat: number;
  lng: number;
  status: number;
  type: string;
}

export function useBicingStations() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const fetchStations = async () => {
      try {
        // Only show loading spinner on initial load
        if (stations.length === 0) {
          setLoading(true);
        } else {
          setIsRefreshing(true);
        }
        setError(null);

        const response = await axios.get<BicingApiResponse>("/api/stations");

        // Transform API data to our format
        const transformedStations: Station[] = response.data.stations
          .filter((station) => station.status === 1) // Only active stations
          .map((station) => {
            // Calculate prediction based on availability percentage
            let prediction: "high" | "medium" | "low";
            if (station.disponibilidad >= 60) {
              prediction = "high";
            } else if (station.disponibilidad >= 30) {
              prediction = "medium";
            } else {
              prediction = "low";
            }

            return {
              id: parseInt(station.id),
              name: `${station.streetName}${
                station.streetNumber ? " " + station.streetNumber : ""
              }`,
              bikes: station.bikes,
              electricalBikes: station.electrical_bikes,
              mechanicalBikes: station.mechanical_bikes,
              docks: station.slots,
              prediction,
              lat: station.latitude,
              lng: station.longitude,
              status: station.status,
              type: station.type,
            };
          });

        setStations(transformedStations);
      } catch (err) {
        console.error("Error fetching Bicing stations:", err);
        setError("Failed to load station data. Please try again later.");
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };

    fetchStations();

    // Refresh data every 2 minutes instead of 1 minute to reduce server load
    const interval = setInterval(fetchStations, 120000);

    return () => clearInterval(interval);
  }, []); // Remove dependency to prevent infinite loops

  return { stations, loading, error, isRefreshing };
}
