import * as d3 from 'https://cdn.jsdelivr.net/npm/d3@7/+esm';

export function createVisualizer(rootSelector) {
  const root = d3.select(rootSelector);
  const width = 900, height = 600;

  const svg = root.append('svg').attr('width', width).attr('height', height);
  const group = svg.append('g').attr('transform', `translate(${width/2},${height/2})`);

  function update(model) {
    const shapes = group.selectAll('.shape').data(model.shapes, d => d.id);

    const enter = shapes.enter().append('g').attr('class', 'shape');

    enter.append('path').attr('class', 'shape-path');
    enter.append('text').attr('class', 'shape-label').attr('y', d => -d.size - 8).attr('text-anchor', 'middle').text(d => d.id);

    shapes.merge(enter).each(function(d, i) {
      const g = d3.select(this);
      const angle = (i / model.shapes.length) * Math.PI * 2;
      const x = Math.cos(angle) * 200;
      const y = Math.sin(angle) * 200;

      g.transition().duration(700).attr('transform', `translate(${x},${y})`);

      const path = g.select('.shape-path');
      path.transition().duration(700)
        .attr('d', shapePathFor(d))
        .attr('fill', d.color)
        .attr('opacity', 0.9);

      g.select('.shape-label').text(`${d.id} ${Math.round(d.value*100)/100}`);
    });

    shapes.exit().remove();
  }

  function shapePathFor(d) {
    const s = d.size;
    switch(d.type) {
      case 'circle': return d3.symbol().type(d3.symbolCircle).size(s*s)();
      case 'triangle': return d3.symbol().type(d3.symbolTriangle).size(s*s)();
      case 'hexagon': return hexPath(s);
      case 'wave': return wavePath(s);
      case 'ring': return ringPath(s);
      case 'star': return starPath(s);
      case 'comet': return cometPath(s);
      case 'spiral': return spiralPath(s);
      case 'magnet': return magnetPath(s);
      default: return d3.symbol().type(d3.symbolCircle).size(s*s)();
    }
  }

  function hexPath(s) {
    const r = s/2;
    let p = '';
    for (let i=0;i<6;i++) { const a = (Math.PI/3)*i; const x = r*Math.cos(a); const y = r*Math.sin(a); p += (i===0? 'M':'L')+x+','+y; }
    return p+'Z';
  }

  function wavePath(s){ const w=s; return `M ${-w} ${0} C ${-w/2} ${-w} ${w/2} ${w} ${w} 0 C ${w/2} ${-w} ${-w/2} ${w} ${-w} 0 Z`; }
  function ringPath(s){ return d3.symbol().type(d3.symbolCircle).size((s*0.8)*(s*0.8))(); }
  function starPath(s){ return d3.symbol().type(d3.symbolStar).size(s*s)(); }
  function cometPath(s){ return `M ${-s} 0 Q ${-s/2} ${-s*1.2} ${s} 0 L ${s/4} ${s/6} Q ${-s/4} ${0} ${-s} 0 Z`; }
  function spiralPath(s){ return d3.symbol().type(d3.symbolDiamond).size(s*s)(); }
  function magnetPath(s){
    const r = s/2;
    // simple horseshoe shape
    return `M ${-r} ${-r} A ${r} ${r} 0 0 1 ${r} ${-r} L ${r*0.6} ${-r*0.2} A ${r*0.6} ${r*0.6} 0 0 0 ${-r*0.6} ${-r*0.2} Z`;
  }

  return { update };
}
