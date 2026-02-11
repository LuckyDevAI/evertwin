import { useState, useEffect } from "react";
import { Cloud, CloudRain, CloudSnow, Sun, CloudLightning, CloudDrizzle, Wind, Droplets, Thermometer, MapPin, RefreshCcw, Loader2, CloudFog, CloudSun } from "lucide-react";
import { Button } from "@/components/ui/button";


interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
}

interface DailyForecast {
  date: string;
  temperatureMax: number;
  temperatureMin: number;
  weatherCode: number;
  precipitationSum: number;
  windSpeedMax: number;
}

interface WeatherData {
  current: CurrentWeather;
  daily: DailyForecast[];
  locationName: string;
}

const WMO_CODES: Record<number, { label: string; icon: typeof Sun }> = {
  0: { label: "Sereno", icon: Sun },
  1: { label: "Prevalentemente sereno", icon: CloudSun },
  2: { label: "Parzialmente nuvoloso", icon: CloudSun },
  3: { label: "Coperto", icon: Cloud },
  45: { label: "Nebbia", icon: CloudFog },
  48: { label: "Nebbia con brina", icon: CloudFog },
  51: { label: "Pioggerella leggera", icon: CloudDrizzle },
  53: { label: "Pioggerella moderata", icon: CloudDrizzle },
  55: { label: "Pioggerella intensa", icon: CloudDrizzle },
  61: { label: "Pioggia leggera", icon: CloudRain },
  63: { label: "Pioggia moderata", icon: CloudRain },
  65: { label: "Pioggia intensa", icon: CloudRain },
  71: { label: "Neve leggera", icon: CloudSnow },
  73: { label: "Neve moderata", icon: CloudSnow },
  75: { label: "Neve intensa", icon: CloudSnow },
  80: { label: "Rovesci leggeri", icon: CloudRain },
  81: { label: "Rovesci moderati", icon: CloudRain },
  82: { label: "Rovesci violenti", icon: CloudRain },
  85: { label: "Rovesci di neve leggeri", icon: CloudSnow },
  86: { label: "Rovesci di neve intensi", icon: CloudSnow },
  95: { label: "Temporale", icon: CloudLightning },
  96: { label: "Temporale con grandine leggera", icon: CloudLightning },
  99: { label: "Temporale con grandine forte", icon: CloudLightning },
};

const getWeatherInfo = (code: number) => {
  return WMO_CODES[code] || { label: "Sconosciuto", icon: Cloud };
};

const formatDay = (dateStr: string): string => {
  const date = new Date(dateStr + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (date.getTime() === today.getTime()) return "Oggi";
  if (date.getTime() === tomorrow.getTime()) return "Domani";

  return date.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
};

const WeatherManager = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async () => {
    setLoading(true);
    setError(null);

    try {
      // Get user location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
        });
      });

      const { latitude, longitude } = position.coords;

      // Reverse geocoding for location name
      let locationName = "La tua posizione";
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1`
        );
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData.results?.[0]) {
            locationName = `${geoData.results[0].name}, ${geoData.results[0].country}`;
          }
        }
      } catch {
        // fallback name is fine
      }

      // Fetch weather
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=7`
      );

      if (!res.ok) throw new Error("Errore nel recupero dati meteo");

      const data = await res.json();

      const current: CurrentWeather = {
        temperature: Math.round(data.current.temperature_2m),
        apparentTemperature: Math.round(data.current.apparent_temperature),
        humidity: data.current.relative_humidity_2m,
        windSpeed: Math.round(data.current.wind_speed_10m),
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day === 1,
      };

      const daily: DailyForecast[] = data.daily.time.map((date: string, i: number) => ({
        date,
        temperatureMax: Math.round(data.daily.temperature_2m_max[i]),
        temperatureMin: Math.round(data.daily.temperature_2m_min[i]),
        weatherCode: data.daily.weather_code[i],
        precipitationSum: data.daily.precipitation_sum[i],
        windSpeedMax: Math.round(data.daily.wind_speed_10m_max[i]),
      }));

      setWeather({ current, daily, locationName });
    } catch (err: any) {
      if (err.code === 1) {
        setError("Permesso di geolocalizzazione negato. Abilita la posizione per vedere il meteo.");
      } else {
        setError("Impossibile recuperare i dati meteo. Riprova.");
      }
      console.error("Weather error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Caricamento meteo...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 space-y-4">
        <Cloud className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" size="sm" onClick={fetchWeather}>
          <RefreshCcw className="h-4 w-4 mr-2" />
          Riprova
        </Button>
      </div>
    );
  }

  if (!weather) return null;

  const currentInfo = getWeatherInfo(weather.current.weatherCode);
  const CurrentIcon = currentInfo.icon;

  return (
    <div className="space-y-6">
      {/* Current Weather */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />
            {weather.locationName}
          </div>
          <Button variant="ghost" size="sm" onClick={fetchWeather}>
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-6">
          <CurrentIcon className="h-16 w-16 text-primary flex-shrink-0" />
          <div>
            <div className="text-5xl font-bold tracking-tight">
              {weather.current.temperature}°
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {currentInfo.label}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <Thermometer className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">Percepita</div>
              <div className="text-sm font-medium">{weather.current.apparentTemperature}°</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">Umidità</div>
              <div className="text-sm font-medium">{weather.current.humidity}%</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Wind className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="text-xs text-muted-foreground">Vento</div>
              <div className="text-sm font-medium">{weather.current.windSpeed} km/h</div>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Forecast */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h3 className="font-display text-lg font-semibold mb-4">Previsioni 7 giorni</h3>
        <div className="space-y-3">
          {weather.daily.map((day) => {
            const dayInfo = getWeatherInfo(day.weatherCode);
            const DayIcon = dayInfo.icon;

            return (
              <div
                key={day.date}
                className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
              >
                <div className="w-24 text-sm font-medium capitalize">
                  {formatDay(day.date)}
                </div>
                <div className="flex items-center gap-2 flex-1 justify-center">
                  <DayIcon className="h-5 w-5 text-primary" />
                  <span className="text-xs text-muted-foreground hidden sm:inline">
                    {dayInfo.label}
                  </span>
                </div>
                {day.precipitationSum > 0 && (
                  <div className="flex items-center gap-1 text-xs text-primary w-16">
                    <Droplets className="h-3 w-3" />
                    {day.precipitationSum.toFixed(1)}mm
                  </div>
                )}
                {day.precipitationSum === 0 && <div className="w-16" />}
                <div className="text-sm text-right w-20">
                  <span className="font-semibold">{day.temperatureMax}°</span>
                  <span className="text-muted-foreground ml-1">{day.temperatureMin}°</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WeatherManager;
