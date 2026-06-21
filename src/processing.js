// Convert normalized input channels into geometric shape descriptors

export function mapToShapes(data) {
  // data: { timestamp, values: { storms, temperature, jetstream, ocean_current, tides, space_weather, comet_activity, solar_wind, gravity_anomaly, magnetic_field } }
  const v = data.values;

  // Define mapping rules: each category becomes a shape with size & color intensity
  const shapes = [];

  shapes.push(makeShape('storms', 'hexagon', v.storms));
  shapes.push(makeShape('temperature', 'circle', v.temperature));
  shapes.push(makeShape('jetstream', 'triangle', v.jetstream));
  shapes.push(makeShape('ocean_current', 'wave', v.ocean_current));
  shapes.push(makeShape('tides', 'ring', v.tides));
  shapes.push(makeShape('space_weather', 'star', v.space_weather));
  shapes.push(makeShape('comet_activity', 'comet', v.comet_activity));
  shapes.push(makeShape('solar_wind', 'spiral', v.solar_wind));
  shapes.push(makeShape('gravity_anomaly', 'distort', v.gravity_anomaly));
  shapes.push(makeShape('magnetic_field', 'magnet', v.magnetic_field ?? 0));

  // Compute an overall influence score for metrics
  const influence = Object.values(v).reduce((s, x) => s + x, 0) / Object.keys(v).length;

  return { timestamp: data.timestamp, shapes, metrics: { influence } };
}

function makeShape(id, type, value) {
  // size scaled from value, colorHue mapped to type
  const size = 20 + value * 120; // px
  const hue = typeToHue(type);
  const color = `hsl(${hue}, ${40 + value * 50}%, ${40 - value * 10}%)`;
  return { id, type, value, size, color };
}

function typeToHue(type) {
  const mapping = {
    hexagon: 200,
    circle: 10,
    triangle: 260,
    wave: 180,
    ring: 210,
    star: 50,
    comet: 280,
    spiral: 330,
    distort: 120,
    magnet: 140
  };
  return mapping[type] ?? 200;
}
