// Only the left arc of the winding drum is visible on A2 003. The axle is
// foreshortened, so rotating a circular crop would also turn its supports.
// Each station follows one painted tooth: [y, left winding, tooth tip, inner rim].
const arc = [
  [680,1594,1702,1672], [693,1572,1681,1672], [704,1560,1662,1672],
  [716,1553,1648,1672], [735,1543,1632,1672], [759,1534,1621,1660],
  [783,1528,1612,1649], [808,1525,1608,1642], [837,1527,1608,1641],
  [867,1532,1610,1644], [891,1540,1615,1650], [916,1558,1623,1661],
  [940,1611,1636,1672]
];
const left = 1524, top = 680, width = 1672-left, height = 941-top;
const crops = new WeakMap();
const mix = (a,b,t) => a+(b-a)*t;
const limit = x => Math.max(0,Math.min(1,x));

function station(y) {
  const i = arc.findIndex(p=>p[0]>y)-1;
  const t = (y-arc[i][0])/(arc[i+1][0]-arc[i][0]);
  const at = k => mix(arc[i][k],arc[i+1][k],t);
  return {i,t,edge:at(1),tooth:at(2),rim:at(3)};
}

// Sample the neighbouring teeth in their own local coordinates. Both
// samples describe the same phase (one pitch apart), not a second gear.
function row(index) {
  const i = Math.floor(index);
  if (i<0 || i>=arc.length-1) return null;
  const y = mix(arc[i][0],arc[i+1][0],index-i);
  return {...station(y), offset:(Math.round(y)-top)*width};
}

function pixel(line, x, target) {
  if (!line) return -1;
  const u = limit((target.tooth-x)/(target.tooth-target.edge));
  const col = Math.round(x + mix(line.tooth-target.tooth,line.edge-target.edge,u));
  return col>=left && col<1672 ? (line.offset+col-left)*4 : -1;
}

export function windDrum(ctx, turns) {
  let crop = crops.get(ctx);
  if (!crop) {
    const frame = ctx.getImageData(left,top,width,height);
    crop = {frame, original:frame.data.slice()};
    crops.set(ctx,crop);
  }
  const {frame, original} = crop;
  const phase = turns % 1;
  frame.data.set(original);
  if (phase !== 0) {
    for (let y=694; y<940; y++) {
      const target = station(y);
      const next = row(target.i+target.t+phase);
      const prev = row(target.i+target.t+phase-1);
      for (let x=Math.ceil(target.edge); x<target.rim; x++) {
        const a = pixel(next,x,target), b = pixel(prev,x,target);
        if (a<0 && b<0) continue;
        const i = ((y-top)*width + x-left)*4;
        const fade = limit(Math.min(x-target.edge,target.rim-x,y-694,940-y)/5);
        for (let k=0; k<3; k++) {
          const c = a<0 ? original[b+k] : b<0 ? original[a+k] : mix(original[a+k],original[b+k],phase);
          frame.data[i+k] = mix(original[i+k],c,fade);
        }
      }
    }
  }
  ctx.putImageData(frame,left,top);
}
