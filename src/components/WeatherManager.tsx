import { useState, useEffect, useCallback, useRef } from "react";
import { Cloud, CloudRain, CloudSnow, Sun, CloudLightning, CloudDrizzle, Wind, Droplets, Thermometer, MapPin, RefreshCcw, Loader2, CloudFog, CloudSun, Star, ChevronLeft, Plus, Trash2, Search, X, GripVertical, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PREF_KEYS, savePreference, loadPreference } from "@/lib/userPreferences";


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

interface FavoriteCity {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
}

const MAX_FAVORITE_CITIES = 3;

const DEFAULT_CITIES: FavoriteCity[] = [
  { name: "Roma", latitude: 41.9028, longitude: 12.4964, country: "Italia" },
  { name: "Milano", latitude: 45.4642, longitude: 9.19, country: "Italia" },
  { name: "Napoli", latitude: 40.8518, longitude: 14.2681, country: "Italia" },
];

const STORAGE_KEY = "weather_favorite_cities";
const DEFAULT_CITY_KEY = "weather_default_city";

const loadFavoriteCities = (): FavoriteCity[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return DEFAULT_CITIES;
};

const saveFavoriteCities = (cities: FavoriteCity[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cities));
  void savePreference(PREF_KEYS.weather, {
    cities,
    defaultCityKey: localStorage.getItem(DEFAULT_CITY_KEY),
  }).catch(() => {});
};

const loadDefaultCityKey = (): string | null => {
  return localStorage.getItem(DEFAULT_CITY_KEY);
};

const saveDefaultCityKey = (key: string | null) => {
  if (key) localStorage.setItem(DEFAULT_CITY_KEY, key);
  else localStorage.removeItem(DEFAULT_CITY_KEY);
  void savePreference(PREF_KEYS.weather, {
    cities: loadFavoriteCities(),
    defaultCityKey: key,
  }).catch(() => {});
};


const cityKey = (c: FavoriteCity) => `${c.latitude}_${c.longitude}`;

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

const fetchWeatherForCoords = async (latitude: number, longitude: number): Promise<{ current: CurrentWeather; daily: DailyForecast[] }> => {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=7`
  );
  if (!res.ok) throw new Error("Errore nel recupero dati meteo");
  const data = await res.json();

  return {
    current: {
      temperature: Math.round(data.current.temperature_2m),
      apparentTemperature: Math.round(data.current.apparent_temperature),
      humidity: data.current.relative_humidity_2m,
      windSpeed: Math.round(data.current.wind_speed_10m),
      weatherCode: data.current.weather_code,
      isDay: data.current.is_day === 1,
    },
    daily: data.daily.time.map((date: string, i: number) => ({
      date,
      temperatureMax: Math.round(data.daily.temperature_2m_max[i]),
      temperatureMin: Math.round(data.daily.temperature_2m_min[i]),
      weatherCode: data.daily.weather_code[i],
      precipitationSum: data.daily.precipitation_sum[i],
      windSpeedMax: Math.round(data.daily.wind_speed_10m_max[i]),
    })),
  };
};

// Mini weather card for favorite cities list
const CityWeatherCard = ({ city, onSelect }: { city: FavoriteCity; onSelect: () => void }) => {
  const [temp, setTemp] = useState<number | null>(null);
  const [code, setCode] = useState<number>(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetchWeatherForCoords(city.latitude, city.longitude)
      .then(({ current }) => {
        setTemp(current.temperature);
        setCode(current.weatherCode);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [city.latitude, city.longitude]);

  const info = getWeatherInfo(code);
  const Icon = info.icon;

  return (
    <button
      onClick={onSelect}
      className="flex items-center justify-between w-full p-3 rounded-xl border border-border bg-card hover:bg-secondary/50 transition-colors"
    >
      <div className="flex items-center gap-3">
        <Star className="h-4 w-4 text-primary/40" />
        <div className="text-left">
          <div className="text-sm font-medium">{city.name}</div>
          <div className="text-xs text-muted-foreground">{city.country}</div>
        </div>
      </div>
      {loaded && temp !== null ? (
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          <span className="text-lg font-bold">{temp}°</span>
        </div>
      ) : (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      )}
    </button>
  );
};

// Full weather detail view
const WeatherDetail = ({ weather, onBack }: { weather: WeatherData; onBack?: () => void }) => {
  const currentInfo = getWeatherInfo(weather.current.weatherCode);
  const CurrentIcon = currentInfo.icon;

  return (
    <div className="space-y-6">
      {onBack && (
        <Button variant="ghost" size="sm" onClick={onBack} className="mb-2">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Torna alle città
        </Button>
      )}

      {/* Current Weather */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <MapPin className="h-4 w-4" />
          {weather.locationName}
        </div>

        <div className="flex items-center gap-6">
          <CurrentIcon className="h-16 w-16 text-primary flex-shrink-0" />
          <div>
            <div className="text-5xl font-bold tracking-tight">{weather.current.temperature}°</div>
            <div className="text-sm text-muted-foreground mt-1">{currentInfo.label}</div>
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
              <div key={day.date} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <div className="w-24 text-sm font-medium capitalize">{formatDay(day.date)}</div>
                <div className="flex items-center gap-2 flex-1 justify-center">
                  <DayIcon className="h-5 w-5 text-primary" />
                  <span className="text-xs text-muted-foreground hidden sm:inline">{dayInfo.label}</span>
                </div>
                {day.precipitationSum > 0 ? (
                  <div className="flex items-center gap-1 text-xs text-primary w-16">
                    <Droplets className="h-3 w-3" />
                    {day.precipitationSum.toFixed(1)}mm
                  </div>
                ) : (
                  <div className="w-16" />
                )}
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

// City search result type
interface GeoSearchResult {
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
}

const WeatherManager = () => {
  const [localWeather, setLocalWeather] = useState<WeatherData | null>(null);
  const [selectedCity, setSelectedCity] = useState<FavoriteCity | null>(null);
  const [cityWeather, setCityWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cityLoading, setCityLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favoriteCities, setFavoriteCities] = useState<FavoriteCity[]>(loadFavoriteCities);
  const [editing, setEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragNodeRef = useRef<number | null>(null);
  const [defaultCityId, setDefaultCityId] = useState<string | null>(loadDefaultCityKey);

  // Pull the account-wide weather setup (favourite cities + default city)
  useEffect(() => {
    let alive = true;
    (async () => {
      const cloud = await loadPreference<{ cities?: FavoriteCity[]; defaultCityKey?: string | null }>(
        PREF_KEYS.weather,
      );
      if (!alive || !cloud) return;
      if (Array.isArray(cloud.cities) && cloud.cities.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cloud.cities));
        setFavoriteCities(cloud.cities);
      }
      if (cloud.defaultCityKey) {
        localStorage.setItem(DEFAULT_CITY_KEY, cloud.defaultCityKey);
        setDefaultCityId(cloud.defaultCityKey);
      }
    })().catch(() => {});
    return () => { alive = false; };
  }, []);



  const getDefaultCity = useCallback((): FavoriteCity | null => {
    if (defaultCityId) {
      const found = favoriteCities.find(c => cityKey(c) === defaultCityId);
      if (found) return found;
    }
    return favoriteCities.length > 0 ? favoriteCities[0] : null;
  }, [defaultCityId, favoriteCities]);

  const fetchFallbackCity = useCallback(async () => {
    const city = getDefaultCity();
    if (!city) return;
    try {
      const { current, daily } = await fetchWeatherForCoords(city.latitude, city.longitude);
      setLocalWeather({ current, daily, locationName: `${city.name}, ${city.country}` });
    } catch {
      setError("Impossibile recuperare i dati meteo. Riprova.");
    }
  }, [getDefaultCity]);

  const fetchLocalWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 10000 });
      });
      const { latitude, longitude } = position.coords;

      let locationName = "La tua posizione";
      try {
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1`);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData.results?.[0]) locationName = `${geoData.results[0].name}, ${geoData.results[0].country}`;
        }
      } catch { /* fallback */ }

      const { current, daily } = await fetchWeatherForCoords(latitude, longitude);
      setLocalWeather({ current, daily, locationName });
    } catch {
      // Fallback to first favorite city
      await fetchFallbackCity();
    } finally {
      setLoading(false);
    }
  }, [fetchFallbackCity]);

  useEffect(() => {
    fetchLocalWeather();
  }, [fetchLocalWeather]);

  const handleSelectCity = async (city: FavoriteCity) => {
    setSelectedCity(city);
    setCityLoading(true);
    try {
      const { current, daily } = await fetchWeatherForCoords(city.latitude, city.longitude);
      setCityWeather({ current, daily, locationName: `${city.name}, ${city.country}` });
    } catch {
      setCityWeather(null);
    } finally {
      setCityLoading(false);
    }
  };

  const handleRemoveCity = (cityName: string) => {
    const updated = favoriteCities.filter(c => c.name !== cityName);
    setFavoriteCities(updated);
    saveFavoriteCities(updated);
  };

  const handleSearchCity = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5&language=it`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data.results || []);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleAddCity = (result: GeoSearchResult) => {
    if (favoriteCities.length >= MAX_FAVORITE_CITIES) return;
    const exists = favoriteCities.some(c => c.latitude === result.latitude && c.longitude === result.longitude);
    if (exists) return;
    const newCity: FavoriteCity = {
      name: result.name,
      latitude: result.latitude,
      longitude: result.longitude,
      country: result.country,
    };
    const updated = [...favoriteCities, newCity];
    setFavoriteCities(updated);
    saveFavoriteCities(updated);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleResetDefaults = () => {
    setFavoriteCities(DEFAULT_CITIES);
    saveFavoriteCities(DEFAULT_CITIES);
    setDefaultCityId(null);
    saveDefaultCityKey(null);
  };

  const handleSetDefault = (city: FavoriteCity) => {
    const key = cityKey(city);
    const newKey = defaultCityId === key ? null : key;
    setDefaultCityId(newKey);
    saveDefaultCityKey(newKey);
  };

  const handleDragStart = (index: number) => {
    dragNodeRef.current = index;
    setDragIndex(index);
  };

  const handleDragEnter = (index: number) => {
    if (dragNodeRef.current === null) return;
    setDragOverIndex(index);
  };

  const handleDragEnd = () => {
    if (dragNodeRef.current === null || dragOverIndex === null || dragNodeRef.current === dragOverIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      dragNodeRef.current = null;
      return;
    }
    const updated = [...favoriteCities];
    const [removed] = updated.splice(dragNodeRef.current, 1);
    updated.splice(dragOverIndex, 0, removed);
    setFavoriteCities(updated);
    saveFavoriteCities(updated);
    setDragIndex(null);
    setDragOverIndex(null);
    dragNodeRef.current = null;
  };

  // Show city detail view
  if (selectedCity) {
    if (cityLoading) {
      return (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Caricamento meteo di {selectedCity.name}...</span>
        </div>
      );
    }
    if (cityWeather) {
      return <WeatherDetail weather={cityWeather} onBack={() => { setSelectedCity(null); setCityWeather(null); }} />;
    }
  }

  // Main view
  return (
    <div className="space-y-6">
      {/* Local weather */}
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Caricamento meteo...</span>
        </div>
      ) : error ? (
        <div className="text-center py-8 space-y-4">
          <Cloud className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchLocalWeather}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            Riprova
          </Button>
        </div>
      ) : localWeather ? (
        <WeatherDetail weather={localWeather} />
      ) : null}

      {/* Favorite Cities */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold flex items-center gap-2">
            <Star className="h-5 w-5 text-primary" />
            Città preferite ({favoriteCities.length}/{MAX_FAVORITE_CITIES})
          </h3>
          <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)}>
            {editing ? <X className="h-4 w-4 mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
            {editing ? "Chiudi" : "Modifica"}
          </Button>
        </div>

        {editing && (
          <div className="mb-4 space-y-3">
            {/* Search bar */}
            <div className="flex gap-2">
              <Input
                placeholder="Cerca città..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearchCity()}
                className="flex-1"
              />
              <Button size="sm" onClick={handleSearchCity} disabled={searching}>
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>

            {/* Search results */}
            {favoriteCities.length >= MAX_FAVORITE_CITIES && (
              <p className="text-xs text-muted-foreground text-center">Hai raggiunto il massimo di {MAX_FAVORITE_CITIES} città. Rimuovine una per aggiungerne un'altra.</p>
            )}
            {searchResults.length > 0 && favoriteCities.length < MAX_FAVORITE_CITIES && (
              <div className="space-y-1 border border-border rounded-xl p-2">
                {searchResults.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => handleAddCity(r)}
                    className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-secondary/50 transition-colors text-sm"
                  >
                    <span>{r.name}{r.admin1 ? `, ${r.admin1}` : ""}, {r.country}</span>
                    <Plus className="h-4 w-4 text-primary" />
                  </button>
                ))}
              </div>
            )}

            <Button variant="outline" size="sm" onClick={handleResetDefaults} className="w-full text-xs">
              <RefreshCcw className="h-3 w-3 mr-1" />
              Ripristina città predefinite
            </Button>
          </div>
        )}

        <div className="grid gap-2">
          {favoriteCities.map((city, index) => {
            const isDefault = defaultCityId ? cityKey(city) === defaultCityId : index === 0;
            return (
              <div
                key={`${city.name}-${city.latitude}`}
                className={`flex items-center gap-1 transition-all ${editing ? "cursor-grab active:cursor-grabbing" : ""} ${dragOverIndex === index ? "border-t-2 border-primary" : ""} ${dragIndex === index ? "opacity-40" : ""} ${isDefault && !editing ? "ring-1 ring-primary/30 rounded-xl" : ""}`}
                draggable={editing}
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragOver={(e) => e.preventDefault()}
                onDragEnd={handleDragEnd}
              >
                {editing && (
                  <GripVertical className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                )}
                {editing && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 flex-shrink-0 ${isDefault ? "text-primary" : "text-muted-foreground"}`}
                    onClick={() => handleSetDefault(city)}
                    title={isDefault ? "Città predefinita" : "Imposta come predefinita"}
                  >
                    <Home className={`h-4 w-4 ${isDefault ? "fill-primary" : ""}`} />
                  </Button>
                )}
                <div className="flex-1">
                  <CityWeatherCard city={city} onSelect={() => !editing && handleSelectCity(city)} />
                </div>
                {editing && (
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive flex-shrink-0" onClick={() => handleRemoveCity(city.name)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            );
          })}
          {favoriteCities.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nessuna città preferita. Cerca e aggiungi una città!</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default WeatherManager;
