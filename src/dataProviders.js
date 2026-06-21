// Lightweight data provider module. Exposes getCombinedData(options)
// For production, replace simulator with real API calls and provide keys.

export async function getCombinedData({ useSim = true, keys = {} } = {}) {
  if (useSim) return simulateData();

  try {
    return await fetchRealData(keys);
  } catch (err) {
    console.warn('Real data fetch failed; falling back to simulation', err);
    return simulateData();
  }
}

async function fetchRealData(keys) {
  // Use Open-Meteo (no API key) to sample a few global locations
  const sampleLocations = [
    { name: 'New York', lat: 40.7128, lon: -74.0060 },
    { name: 'London', lat: 51.5074, lon: -0.1278 },
    { name: 'Tokyo', lat: 35.6762, lon: 139.6503 },
    { name: 'Sydney', lat: -33.8688, lon: 151.2093 },
    { name: 'Rio', lat: -22.9068, lon: -43.1729 },
    { name: 'CapeTown', lat: -33.9249, lon: 18.4241 }
  ];

  const fetches = sampleLocations.map(loc => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current_weather=true`;
    return fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error('Open-Meteo fetch failed'))).then(j => ({ loc, j }));
  });

  const results = await Promise.allSettled(fetches);
  const good = results.filter(r => r.status === 'fulfilled').map(r => r.value).slice(0, sampleLocations.length);

  // If no good results, fallback
  if (good.length === 0) throw new Error('No Open-Meteo results');

  const temps = good.map(r => r.j.current_weather.temperature);
  const winds = good.map(r => r.j.current_weather.windspeed);

  const meanTemp = temps.reduce((s, x) => s + x, 0) / temps.length;
  const meanWind = winds.reduce((s, x) => s + x, 0) / winds.length;

  // Normalizations
  const storms = clamp(winds.filter(w => w >= 15).length / winds.length, 0, 1);
  const temperature = clamp((meanTemp + 30) / 80, 0, 1); // map -30..50C -> 0..1
  const jetstream = clamp(meanWind / 60, 0, 1); // rough proxy
  const ocean_current = 0.25; // placeholder: replace with ocean-current API or model
  const tides = 0.15; // placeholder

  let space_weather = 0.05;
  let comet_activity = 0.0;
  let solar_wind = 0.05;
  let gravity_anomaly = 0.01;

  // Optional: NASA DONKI CME data (requires API key)
  if (keys && keys.nasa) {
    try {
      const end = new Date();
      const start = new Date(end.getTime() - 7 * 24 * 3600 * 1000);
      const s = start.toISOString().slice(0,10);
      const e = end.toISOString().slice(0,10);
      const url = `https://api.nasa.gov/DONKI/CME?startDate=${s}&endDate=${e}&api_key=${keys.nasa}`;
      const res = await fetch(url);
      if (res.ok) {
        const arr = await res.json();
        space_weather = clamp(arr.length / 5, 0, 1);
        comet_activity = clamp(arr.filter(x => x['note'] && x.note.toLowerCase().includes('comet')).length / 3, 0, 1);
        solar_wind = clamp(arr.length / 8, 0, 1);
      }
    } catch (err) {
      console.warn('NASA DONKI fetch failed', err);
    }
  }

  // Try to fetch geomagnetic K-index (planetary Kp) and normalize to 0..1
  let magnetic_field = 0.1;
  try {
    const kp = await fetchGeomagneticIndex();
    if (kp !== null) magnetic_field = clamp(kp / 9, 0, 1);
  } catch (err) {
    // ignore
  }

  return {
    timestamp: new Date().toISOString(),
    values: {
      storms: clamp(storms, 0, 1),
      temperature: clamp(temperature, 0, 1),
      jetstream: clamp(jetstream, 0, 1),
      ocean_current: clamp(ocean_current, 0, 1),
      tides: clamp(tides, 0, 1),
      space_weather: clamp(space_weather, 0, 1),
      comet_activity: clamp(comet_activity, 0, 1),
      solar_wind: clamp(solar_wind, 0, 1),
      gravity_anomaly: clamp(gravity_anomaly, 0, 1),
      magnetic_field: magnetic_field
    }
  };
}

function simulateData() {
  // Simulate a realistic vector of influences with small random walks
  const now = Date.now();
  const base = {
    storms: 0.2 + 0.5 * Math.abs(Math.sin(now / 1000 / 60)),
    temperature: 0.4 + 0.3 * Math.sin(now / 1000 / 30),
    jetstream: 0.3 + 0.3 * Math.cos(now / 1000 / 45),
    ocean_current: 0.2 + 0.4 * Math.abs(Math.cos(now / 1000 / 80)),
    tides: 0.1 + 0.3 * Math.abs(Math.sin(now / 1000 / 20)),
    space_weather: 0.05 + 0.5 * Math.random(),
    comet_activity: Math.random() * 0.2,
    solar_wind: 0.05 + 0.6 * Math.random(),
    gravity_anomaly: 0.02 * Math.sin(now / 1000 / 300),
    magnetic_field: 0.1 + 0.4 * Math.abs(Math.sin(now / 1000 / 120))
  };

  // Add small random jitter
  for (const k of Object.keys(base)) base[k] = clamp(base[k] + (Math.random() - 0.5) * 0.05, 0, 1);

  return {
    timestamp: new Date().toISOString(),
    values: base
  };
}

async function fetchGeomagneticIndex() {
  const candidates = [
    'https://services.swpc.noaa.gov/products/planetary-k-index.json',
    'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json',
    'https://services.swpc.noaa.gov/json/planetary_k_index.json'
  ];
  for (const url of candidates) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const j = await res.json();
      if (Array.isArray(j) && j.length > 0) {
        const last = j[j.length-1];
        if (Array.isArray(last) && last.length >= 2) {
          const kp = parseFloat(last[1]);
          if (!Number.isNaN(kp)) return kp;
        }
        if (last && (last.kp || last.Kp || last.value)) {
          const kp = parseFloat(last.kp || last.Kp || last.value);
          if (!Number.isNaN(kp)) return kp;
        }
      }
    } catch (err) {
      // try next
    }
  }
  return null;
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
