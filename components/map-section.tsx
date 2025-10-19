"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bike, MapPin, Navigation, Loader2, AlertCircle } from "lucide-react";
import { useState, useMemo } from "react";
import { useBicingStations, type Station } from "@/hooks/use-bicing-stations";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import dynamic from "next/dynamic";
import { StationForecast } from "@/components/station-forecast";
import { useGeolocation } from "@/hooks/use-geolocation";
import { calculateDistance, formatDistance } from "@/lib/distance";

// Lazy load the map component to improve initial page load
const ReactLeafletMap = dynamic(
  () =>
    import("@/components/react-leaflet-map").then((mod) => ({
      default: mod.ReactLeafletMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-muted/50">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading map...</p>
        </div>
      </div>
    ),
  }
);

export function MapSection() {
  const { stations, loading, error, isRefreshing } = useBicingStations();
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const {
    coordinates: userLocation,
    loading: locationLoading,
    error: locationError,
    requestLocation,
  } = useGeolocation();

  // Calculate nearby stations based on user location
  const nearbyStations = useMemo(() => {
    if (!userLocation) {
      return stations.slice(0, 15);
    }

    const stationsWithDistance = stations.map((station) => ({
      ...station,
      distance: calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        station.lat,
        station.lng
      ),
    }));

    return stationsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 15);
  }, [stations, userLocation]);

  return (
    <section className="py-24 px-4">
      <div className="container mx-auto">
        <div className="text-center mb-12 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold text-balance">
            Explore stations
          </h2>
          <p className="text-xl text-muted-foreground text-pretty max-w-2xl mx-auto">
            Interactive map of Barcelona's Bicing stations with real-time
            availability and AI-powered predictions.
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center space-y-4">
              <Loader2 className="w-12 h-12 mx-auto animate-spin text-primary" />
              <p className="text-lg font-medium text-muted-foreground">
                Loading Bicing stations...
              </p>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-6">
            {/* React Leaflet Map */}
            <div className="lg:col-span-2">
              <Card className="p-0 overflow-hidden h-[600px] bg-muted/50 border-border relative">
                {isRefreshing && (
                  <div className="absolute top-4 right-4 z-[1000] bg-background/95 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg">
                    <div className="flex items-center gap-2 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-muted-foreground">Updating...</span>
                    </div>
                  </div>
                )}
                <ReactLeafletMap
                  stations={stations}
                  onStationClick={(station) => setSelectedStation(station)}
                  className="w-full h-full rounded-lg"
                  userLocation={userLocation}
                />
              </Card>
            </div>

            {/* Station list and forecast */}
            <div className="space-y-4">
              {/* Forecast for selected station */}
              {selectedStation && (
                <StationForecast
                  stationId={selectedStation.id}
                  stationName={selectedStation.name}
                  horizonMinutes={60}
                />
              )}
              <Card className="p-4 bg-card border-border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg text-card-foreground">
                    {userLocation ? "Nearest stations" : "Nearby stations"}
                  </h3>
                  <Button
                    size="sm"
                    variant={userLocation ? "default" : "ghost"}
                    onClick={requestLocation}
                    disabled={locationLoading}
                  >
                    {locationLoading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Navigation className="w-4 h-4 mr-2" />
                    )}
                    My location
                  </Button>
                </div>

                {locationError && (
                  <Alert variant="destructive" className="mb-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      {locationError}
                    </AlertDescription>
                  </Alert>
                )}

                {userLocation && (
                  <div className="mb-3 p-2 bg-accent/10 border border-accent/20 rounded-md">
                    <p className="text-xs text-accent font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Showing stations near you
                    </p>
                  </div>
                )}

                <div className="space-y-3 max-h-[480px] overflow-y-auto scroll-smooth">
                  {nearbyStations.map((station) => (
                    <Card
                      key={station.id}
                      className={`p-4 hover:shadow-md transition-all cursor-pointer border-border ${
                        selectedStation?.id === station.id
                          ? "bg-primary/5 border-primary/30 shadow-md"
                          : "bg-muted/50 hover:bg-muted/70"
                      }`}
                      onClick={() => setSelectedStation(station)}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-card-foreground text-sm">
                            {station.name}
                          </h4>
                          {"distance" in station && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {formatDistance(station.distance as number)}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant={
                            station.prediction === "high"
                              ? "success"
                              : station.prediction === "medium"
                              ? "warning"
                              : "destructive"
                          }
                          className="text-xs"
                        >
                          {station.prediction === "high"
                            ? "High"
                            : station.prediction === "medium"
                            ? "Medium"
                            : "Low"}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-accent">
                          <Bike className="w-4 h-4" />
                          <span className="font-semibold">{station.bikes}</span>
                          <span className="text-muted-foreground">bikes</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <MapPin className="w-4 h-4" />
                          <span className="font-semibold">{station.docks}</span>
                          <span>docks</span>
                        </div>
                      </div>

                      {station.electricalBikes > 0 && (
                        <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                          <span>⚡ {station.electricalBikes}</span>
                          <span>• 🔧 {station.mechanicalBikes}</span>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
