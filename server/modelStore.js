// Simple in-memory store for ingested feature vectors and labels
const store = {
  rows: [] // each row: { x: [features], label: 0|1 }
};

function ingest(features, label=null) {
  // If label missing, store with label null (used for later prediction)
  store.rows.push({ x: features, label });
}

function all() { return store.rows; }

function clear() { store.rows = []; }

module.exports = { ingest, all, clear };
