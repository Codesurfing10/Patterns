// Simple pattern recognition utilities: anomaly detection (z-score + moving window) and k-means clustering

export function analyzeHistory(models, options = {}) {
  // models: array of model objects { timestamp, shapes, metrics }
  const recent = models.slice(-Math.max(10, options.window || 20));
  const influences = recent.map(m => m.metrics.influence);

  const avg = mean(influences);
  const sd = stddev(influences, avg);
  const last = influences[influences.length-1];
  const z = sd === 0 ? 0 : (last - avg) / sd;

  const alerts = [];
  if (z > 2.5) alerts.push(`Spike detected (z=${round(z)})`);
  if (sd > (options.variabilityThreshold || 0.12)) alerts.push(`High variability (std=${round(sd)})`);

  // clustering over shape vectors
  const vecs = recent.map(m => m.shapes.map(s => s.value));
  const k = Math.min(3, Math.max(2, Math.floor(vecs.length/5) || 2));
  const clusterResult = kmeans(vecs, k);
  const lastLabel = clusterResult.assignments[clusterResult.assignments.length - 1];

  return { alerts, cluster: { k, label: lastLabel, centers: clusterResult.centers } };
}

function mean(a){ return a.reduce((s,x)=>s+x,0)/a.length; }
function stddev(a, m){ return Math.sqrt(a.reduce((s,x)=>s+(x-m)*(x-m),0)/a.length); }
function round(v){ return Math.round(v*100)/100; }

function kmeans(data, k = 3, iters = 20) {
  if (data.length === 0) return { centers: [], assignments: [] };
  const dim = data[0].length;
  // init centers randomly from data
  const centers = [];
  const used = new Set();
  while (centers.length < k) {
    const idx = Math.floor(Math.random()*data.length);
    if (!used.has(idx)) { centers.push(data[idx].slice()); used.add(idx); }
  }

  let assignments = new Array(data.length).fill(0);
  for (let iter=0; iter<iters; iter++) {
    // assign
    for (let i=0;i<data.length;i++) {
      let best = 0; let bestD = Infinity;
      for (let c=0;c<centers.length;c++) {
        const d = distSquared(data[i], centers[c]); if (d<bestD){bestD=d;best=c}
      }
      assignments[i]=best;
    }
    // recompute centers
    const sums = Array.from({length:k}, ()=>Array(dim).fill(0));
    const counts = Array(k).fill(0);
    for (let i=0;i<data.length;i++){ const a=assignments[i]; counts[a]++; for (let j=0;j<dim;j++) sums[a][j]+=data[i][j]; }
    for (let c=0;c<k;c++){
      if (counts[c]===0) continue;
      for (let j=0;j<dim;j++) centers[c][j]=sums[c][j]/counts[c];
    }
  }
  return { centers, assignments };
}

function distSquared(a,b){ let s=0; for(let i=0;i<a.length;i++){ const d=a[i]-b[i]; s+=d*d;} return s; }
