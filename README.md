# Patterns

This project is a demo static site that combines environmental and celestial data into visual "influence shapes" and exposes a simple pattern-detection dashboard. It includes:

- A simulated data provider (replaceable by real APIs such as tides.weather, OpenWeatherMap, NASA SWPC)
- Processing that maps channels into geometric shapes with color/size representing influence
- A D3-based visualization and a small metrics/alerts panel
- Instructions to deploy to GitHub Pages

Purpose: provide an extendable, client-side framework that you can plug real-time feeds into (or run the built-in simulator) and visualize combined effects as geometric patterns.

Quickstart
1. Open `index.html` in a static server or run locally using a simple server (recommended):

```bash
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

2. Toggle "Use simulated data" to use the built-in generator. To integrate real APIs, edit `src/dataProviders.js` and implement fetch calls. You may need a small proxy for CORS depending on the API.

Deployment to GitHub Pages

1. Commit and push this repository to GitHub.
2. In the repository settings -> Pages, select the `main` branch and the `/ (root)` directory (or `/docs` if you move files there). Save and wait for the site to publish.

Notes and next steps
- To integrate tides.weather and other feeds you'll need API access keys and may need a server-side proxy to avoid CORS restrictions.
- The visualization and processing are intentionally modular; you can add more channels, tune mapping rules in `src/processing.js`, and add ML-based pattern recognition in `src/main.js`.

Real API integrations included

- Open-Meteo (no API key required): the app samples a set of global coordinates to build aggregated metrics (temperature, wind as a jetstream proxy, and a simple storms score). This runs client-side by default.
- NASA DONKI (optional): if you paste a NASA API key into the "NASA / Space Weather API key" input, the app will fetch recent CME notifications and use them to raise `space_weather`, `solar_wind`, and `comet_activity` signals.
 - Geomagnetic K-index (optional): the app attempts to fetch planetary K-index from NOAA SWPC public endpoints and normalizes it into a `magnetic_field` variable (0..1). If unavailable, the simulator provides a proxy.

Notes about CORS and reliability

- Many public APIs allow client-side fetches, but some require server-side proxies or CORS configuration. If an API fetch fails due to CORS, either add a small proxy or fetch server-side and forward results to the frontend.
- The code gracefully falls back to the local simulator when real API calls fail.

Pattern recognition enhancements

- Added a small `src/patterns.js` module that performs:
	- moving-window anomaly detection using z-scores and standard deviation thresholds
	- a lightweight k-means clustering over recent shape vectors (k chosen adaptively)
- The UI shows alerts and a cluster label for recent frames. You can extend `src/patterns.js` to use more advanced approaches (DBSCAN, dynamic time warping, TensorFlow models, etc.).

What I can do next

- Wire additional APIs for tides and ocean currents (these often need specialized endpoints or paid datasets). Tell me which APIs you prefer and I'll add them.
- Add a GitHub Actions workflow to auto-deploy to GitHub Pages.
- Improve pattern recognition with an ML model (I can add a small TensorFlow.js example or server-side training pipeline).

-
Server-side training and model serving

I added a minimal Node.js server in `/server` that provides endpoints to collect feature vectors, train a small neural network, and serve predictions. Key endpoints:

- `POST /api/ingest` — append a feature vector (and optional label) to the training store
- `POST /api/train` — train a small neural network on labeled rows (requires 20+ labeled rows)
- `POST /api/predict` — run the trained model on a feature vector and return a score
- `GET /api/status` and `GET /api/data` — view stored rows and model status

To run the server locally:

```bash
cd server
npm install
npm start
# Server listens on http://localhost:3000 by default
```

Client-side changes

- The UI now has a "Enable server-side training" toggle and `Server URL` input. When enabled the client will POST feature vectors to the server for ingestion. Use the "Train Server Model" button to start training once enough labeled rows exist.

Security and next steps

- The server implementation is intentionally minimal and uses an in-memory store; for production you should add persistent storage, authentication, rate limiting, and input validation.
- I can add a GitHub Actions workflow to deploy the server (e.g., to Render, Fly, or Heroku) and wire secure secrets for API keys.

If you want, I can now:
- Implement specific API integrations (please provide API keys or tell me which APIs you prefer), or
- Add a deploy workflow to publish automatically to GitHub Pages.
