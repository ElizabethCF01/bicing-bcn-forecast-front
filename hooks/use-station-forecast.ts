import { useState, useEffect } from "react";

export interface ForecastDataPoint {
  eta: string;
  bikes_available: number;
  docks_available: number;
}

export interface StationForecast {
  station_id: number;
  horizon_minutes: number;
  forecast: ForecastDataPoint[];
  issued_at: string;
}

interface UseStationForecastOptions {
  stationId: number | null;
  horizonMinutes?: number;
  enabled?: boolean;
}

export function useStationForecast({
  stationId,
  horizonMinutes = 60,
  enabled = true,
}: UseStationForecastOptions) {
  const [forecast, setForecast] = useState<StationForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !stationId) {
      setForecast(null);
      return;
    }

    const fetchForecast = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/forecast?station_id=${stationId}&horizon_minutes=${horizonMinutes}`
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch forecast: ${response.statusText}`);
        }

        const data: StationForecast = await response.json();
        setForecast(data);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch forecast data";
        setError(errorMessage);
        setForecast(null);
      } finally {
        setLoading(false);
      }
    };

    fetchForecast();
  }, [stationId, horizonMinutes, enabled]);

  return { forecast, loading, error };
}
