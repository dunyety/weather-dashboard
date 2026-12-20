"use client";
import { useEffect, useState } from "react";

// Open-Meteo weather codes -> plain-language labels
const CODES = {
  0: "Clear sky", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Freezing fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Light showers", 81: "Showers", 82: "Heavy showers",
  85: "Snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Severe thunderstorm with hail",
};
const label = (c) => CODES[c] ?? "Unknown";

export default function Home() {
  const [query, setQuery] = useState("Lisbon");
  const [unit, setUnit] = useState("celsius");
  const [place, setPlace] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(name, u = unit) {
    setLoading(true);
    setError("");
    try {
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`
      ).then((r) => r.json());
      if (!geo.results?.length) throw new Error(`No city found for “${name}”. Try a different spelling.`);
      const p = geo.results[0];

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&timezone=auto&temperature_unit=${u}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("The weather service didn’t respond. Try again in a moment.");
      setPlace(p);
      setData(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load("Lisbon"); /* eslint-disable-next-line */ }, []);

  const deg = unit === "celsius" ? "°C" : "°F";
  const day = (iso, i) =>
    i === 0 ? "Today" : new Date(iso + "T12:00").toLocaleDateString("en", { weekday: "short", day: "numeric" });

  return (
    <main className="wrap">
      <form
        className="search"
        onSubmit={(e) => { e.preventDefault(); if (query.trim()) load(query.trim()); }}
      >
        <label htmlFor="city" className="sr">City</label>
        <input id="city" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search for a city" />
        <button type="submit">Show weather</button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            const next = unit === "celsius" ? "fahrenheit" : "celsius";
            setUnit(next);
            if (place) load(place.name, next);
          }}
          aria-label={`Switch to ${unit === "celsius" ? "Fahrenheit" : "Celsius"}`}
        >
          {unit === "celsius" ? "Use °F" : "Use °C"}
        </button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {loading && !data && <p>Loading…</p>}

      {data && place && (
        <>
          <section className={loading ? "now dim" : "now"}>
            <p className="place">
              {place.name}{place.admin1 ? `, ${place.admin1}` : ""}, {place.country}
            </p>
            <p className="temp">{Math.round(data.current.temperature_2m)}{deg}</p>
            <p className="cond">{label(data.current.weather_code)}</p>
            <dl className="facts">
              <div><dt>Feels like</dt><dd>{Math.round(data.current.apparent_temperature)}{deg}</dd></div>
              <div><dt>Humidity</dt><dd>{data.current.relative_humidity_2m}%</dd></div>
              <div><dt>Wind</dt><dd>{Math.round(data.current.wind_speed_10m)} km/h</dd></div>
            </dl>
          </section>

          <h2>Next 7 days</h2>
          <ul className="days">
            {data.daily.time.map((t, i) => (
              <li key={t}>
                <span className="d">{day(t, i)}</span>
                <span className="c">{label(data.daily.weather_code[i])}</span>
                <span className="r">{data.daily.precipitation_probability_max[i] ?? 0}% rain</span>
                <span className="t">
                  {Math.round(data.daily.temperature_2m_max[i])}{deg}
                  <span className="lo"> / {Math.round(data.daily.temperature_2m_min[i])}{deg}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="src">Data: Open-Meteo. No API key needed.</p>
        </>
      )}
    </main>
  );
}
