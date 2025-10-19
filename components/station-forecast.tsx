"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bike, Clock, Loader2, AlertCircle } from "lucide-react";
import { useStationForecast } from "@/hooks/use-station-forecast";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface StationForecastProps {
  stationId: number | null;
  stationName?: string;
  horizonMinutes?: number;
}

export function StationForecast({
  stationId,
  stationName,
  horizonMinutes = 60,
}: StationForecastProps) {
  const { forecast, loading, error } = useStationForecast({
    stationId,
    horizonMinutes,
    enabled: !!stationId,
  });

  if (!stationId) {
    return null;
  }

  if (loading) {
    return (
      <Card className="p-4 bg-card border-border">
        <div className="flex items-center justify-center py-8">
          <div className="text-center space-y-3">
            <Loader2 className="w-6 h-6 mx-auto animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading forecast...
            </p>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-4 bg-card border-border">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-sm">{error}</AlertDescription>
        </Alert>
      </Card>
    );
  }

  if (!forecast || forecast.forecast.length === 0) {
    return null;
  }

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getAvailabilityLevel = (bikes: number, docks: number) => {
    const total = bikes + docks;
    if (total === 0) return "unavailable";
    const percentage = (bikes / total) * 100;
    if (percentage >= 60) return "high";
    if (percentage >= 30) return "medium";
    return "low";
  };

  const getAvailabilityVariant = (level: string) => {
    switch (level) {
      case "high":
        return "success";
      case "medium":
        return "warning";
      case "low":
        return "destructive";
      default:
        return "outline";
    }
  };

  const getAvailabilityLabel = (level: string) => {
    switch (level) {
      case "high":
        return "High";
      case "medium":
        return "Medium";
      case "low":
        return "Low";
      default:
        return "N/A";
    }
  };

  return (
    <Card className="p-4 bg-card border-border">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg text-card-foreground">
              AI Forecast
            </h3>
            {stationName && (
              <p className="text-sm text-muted-foreground">{stationName}</p>
            )}
          </div>
          <Badge variant="outline" className="text-xs">
            <Clock className="w-3 h-3 mr-1" />
            {horizonMinutes}min
          </Badge>
        </div>

        <div className="space-y-2">
          {forecast.forecast.map((point, index) => {
            const level = getAvailabilityLevel(
              point.bikes_available,
              point.docks_available
            );
            return (
              <div
                key={index}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted/70 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium text-card-foreground min-w-[60px]">
                    {formatTime(point.eta)}
                  </div>
                  <div className="flex items-center gap-2">
                    <Bike className="w-4 h-4 text-accent" />
                    <span className="text-sm font-semibold text-accent">
                      {point.bikes_available}
                    </span>
                    <span className="text-xs text-muted-foreground">bikes</span>
                  </div>
                </div>
                <Badge
                  variant={getAvailabilityVariant(level)}
                  className="text-xs"
                >
                  {getAvailabilityLabel(level)}
                </Badge>
              </div>
            );
          })}
        </div>

        {forecast.issued_at && (
          <p className="text-xs text-muted-foreground text-center pt-2 border-t border-border">
            Forecast issued at {formatTime(forecast.issued_at)}
          </p>
        )}
      </div>
    </Card>
  );
}
