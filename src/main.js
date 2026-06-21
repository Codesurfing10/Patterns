import { getCombinedData } from './dataProviders.js';
import { mapToShapes } from './processing.js';
import { createVisualizer } from './visualization.js';
import { analyzeHistory } from './patterns.js';

const viz = createVisualizer('#viz');

const metricsList = document.getElementById('metrics-list');
const alertsList = document.getElementById('alerts');

let history = [];

async function tick() {
  const useSim = document.getElementById('use-sim').checked;
  const keys = { 
    weather: document.getElementById('key-weather')?.value || '', 
    nasa: document.getElementById('key-nasa')?.value || '' 
  };
  try {
    const raw = await getCombinedData({ useSim, keys });
    if (!raw || !raw.values) {
      console.error('Invalid data from getCombinedData');
      return;
    }
    const model = mapToShapes(raw);
    if (!model || !model.shapes) {
      console.error('Invalid model from mapToShapes');
      return;
    }
    viz.update(model);
    updateMetrics(model);
    // store full model for richer pattern analysis
    history.push(model);
    if (history.length > 200) history.shift();
    const analysis = analyzeHistory(history, { window: 30 });
    renderAnalysis(analysis);

    // Optionally send to server for ingestion
    const useServer = document.getElementById('use-server')?.checked || false;
    const serverUrl = (document.getElementById('server-url')?.value || '').trim();
    if (useServer && serverUrl) {
      try {
        const features = model.shapes.map(s => s.value);
        const label = model.metrics.influence > 0.7 ? 1 : null; // weak auto-label heuristic
        fetch((serverUrl.replace(/\/$/, '') + '/api/ingest'), {
          method: 'POST', headers: { 'Content-Type':'application/json' },
          body: JSON.stringify({ features, label })
        });
      } catch (err) { console.warn('server ingest failed', err); }
    }
  } catch (err) {
    console.error('fetch error', err);
  }
}

// Ensure DOM is ready before attaching listeners
function initControls() {
  const refreshBtn = document.getElementById('refresh');
  const trainBtn = document.getElementById('train-model');
  
  if (refreshBtn) {
    refreshBtn.addEventListener('click', tick);
  }
  
  if (trainBtn) {
    trainBtn.addEventListener('click', async () => {
      const serverUrl = (document.getElementById('server-url')?.value || '').trim();
      if (!serverUrl) return alert('Set server URL first');
      try {
        const res = await fetch(serverUrl.replace(/\/$/, '') + '/api/train', { method: 'POST' });
        const j = await res.json();
        alert('Train response: ' + JSON.stringify(j));
      } catch (err) { alert('Train failed: '+err); }
    });
  }
}

// Start polling
setInterval(tick, 5000);
tick();

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initControls);
} else {
  initControls();
}

function updateMetrics(model) {
  if (!metricsList) return;
  metricsList.innerHTML = '';
  const m = model.metrics || {};
  const lines = [ `timestamp: ${model.timestamp || 'N/A'}`, `influence: ${Math.round((m.influence || 0)*100)/100}` ];
  for (const l of lines) {
    const el = document.createElement('div'); 
    el.textContent = l; 
    metricsList.appendChild(el);
  }
}

function renderAnalysis(analysis) {
  if (!alertsList) return;
  alertsList.innerHTML = '';
  if (analysis && analysis.alerts) {
    for (const a of analysis.alerts) {
      const li = document.createElement('li'); 
      li.textContent = a; 
      alertsList.appendChild(li);
    }
  }

  // show cluster info
  if (analysis && analysis.cluster) {
    const clusterDiv = document.getElementById('cluster-info') || document.createElement('div');
    clusterDiv.id = 'cluster-info';
    clusterDiv.textContent = `Cluster: k=${analysis.cluster.k}, label=${analysis.cluster.label}`;
    if (alertsList.parentElement) {
      alertsList.parentElement.appendChild(clusterDiv);
    }
  }
}
