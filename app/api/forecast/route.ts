import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const FORECAST_API_URL =
  process.env.FORECAST_API_URL || "http://localhost:8000";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const stationId = searchParams.get("station_id");
    const horizonMinutes = searchParams.get("horizon_minutes") || "60";

    if (!stationId) {
      return NextResponse.json(
        { error: "station_id is required" },
        { status: 400 }
      );
    }

    const url = `${FORECAST_API_URL}/forecast?station_id=${stationId}&horizon_minutes=${horizonMinutes}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Forecast API returned ${response.status}`);
    }

    const data = await response.json();

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Error fetching forecast:", error);
    return NextResponse.json(
      {
        error: "Failed to fetch forecast data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
