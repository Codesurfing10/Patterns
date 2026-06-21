const express = require('express');
const bodyParser = require('body-parser');
const tf = require('@tensorflow/tfjs-node');
const store = require('./modelStore');

const app = express();
app.use(bodyParser.json({ limit: '2mb' }));

let model = null;

app.post('/api/ingest', (req, res) => {
  const { features, label } = req.body;
  if (!Array.isArray(features)) return res.status(400).json({ error: 'features required' });
  store.ingest(features, typeof label === 'number' ? label : null);
  res.json({ ok: true });
});

app.get('/api/data', (req, res) => {
  res.json({ rows: store.all() });
});

app.post('/api/clear', (req, res) => { store.clear(); res.json({ ok: true }); });

app.post('/api/train', async (req, res) => {
  const rows = store.all().filter(r => r.label !== null);
  if (rows.length < 20) return res.status(400).json({ error: 'Not enough labeled rows (need 20+)' });

  const xs = rows.map(r => r.x);
  const ys = rows.map(r => [r.label]);

  const xTensor = tf.tensor2d(xs);
  const yTensor = tf.tensor2d(ys);

  const inputDim = xs[0].length;
  const m = tf.sequential();
  m.add(tf.layers.dense({ units: 32, activation: 'relu', inputShape: [inputDim] }));
  m.add(tf.layers.dense({ units: 16, activation: 'relu' }));
  m.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

  m.compile({ optimizer: tf.train.adam(0.01), loss: 'binaryCrossentropy', metrics: ['accuracy'] });

  await m.fit(xTensor, yTensor, { epochs: 40, batchSize: 16 });

  model = m;
  res.json({ ok: true, trained: true, rows: rows.length });
});

app.post('/api/predict', async (req, res) => {
  const { features } = req.body;
  if (!Array.isArray(features)) return res.status(400).json({ error: 'features required' });
  if (!model) return res.status(400).json({ error: 'Model not trained' });
  const t = tf.tensor2d([features]);
  const p = model.predict(t);
  const v = (await p.array())[0][0];
  res.json({ score: v });
});

app.get('/api/status', (req, res) => {
  res.json({ model: !!model, rows: store.all().length });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Patterns server listening on ${port}`));
