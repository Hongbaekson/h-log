"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { brainKindColors, brainTopics, type BrainOverview } from "@/lib/brain";
import { brainUnit, prepareBrainLayout, type BrainLayout, type PositionedBrainNode } from "@/lib/brain-layout";
import { createLayoutRequests } from "@/lib/brain-layout-worker";

export type BrainSceneHandle = { reset: () => void; fit: () => void; zoom: (factor: number) => void };
type Props = {
  graph: BrainOverview; matches: BrainOverview; query: string; selectedId: string | null; layout: BrainLayout;
  spread: number; color: "kind" | "topic"; labels: boolean; paused: boolean;
  apiRef: RefObject<BrainSceneHandle | null>; onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void; onUnavailable: () => void;
};
type Point = { x: number; y: number; z: number; scale: number };
type SceneNode = PositionedBrainNode & {
  radius: number; floatPhase: number; floatAmp: number; floatSpeed: number;
  point: Point; button: HTMLButtonElement; order: number;
  label: string; labelWidth?: number; diameter: number; priority: number; dimmed: boolean;
};
type SceneEdge = { from: SceneNode; to: SceneNode; rate: number; phase: number };
const flatColors = {experience:"#9a978b",solution:"#77776b",reflection:"#626544",learning:"#b0ac9e",question:"#8f8d80"};
type Batch = { positions: Float32Array; colors: Float32Array; sizes: Float32Array; count: number };

// Ported from the local UI: screen-space soft strips and additive point sprites.
// It consumes only the public graph; no embedded snapshot or file loader is used.
function createPainter(gl: WebGLRenderingContext) {
  const shaders: WebGLShader[] = [];
  const handles: WebGLBuffer[] = [];
  const program = gl.createProgram()!;
  const dispose = () => { shaders.forEach(shader => gl.deleteShader(shader)); handles.forEach(buffer => gl.deleteBuffer(buffer)); gl.deleteProgram(program); };
  try {
    const sources = [
      `attribute vec2 a_position; attribute vec4 a_color; attribute float a_size; varying vec4 v_color;
       void main() { gl_Position = vec4(a_position, 0.0, 1.0); gl_PointSize = a_size; v_color = a_color; }`,
      `precision mediump float; uniform bool u_points; uniform bool u_soft; varying vec4 v_color;
       void main() {
         if (u_points) {
           vec2 delta = gl_PointCoord - vec2(0.5, 0.5);
           float dist = length(delta) * 2.0;
           float core = smoothstep(0.55, 0.0, dist);
           float halo = smoothstep(1.0, 0.25, dist) * 0.35;
           float alpha = u_soft ? core + halo : 1.0 - smoothstep(0.88, 1.0, dist);
           gl_FragColor = vec4(v_color.rgb, v_color.a * alpha);
         } else { gl_FragColor = v_color; }
       }`,
    ];
    sources.forEach((source, index) => {
      const shader = gl.createShader(index === 0 ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER)!;
      shaders.push(shader);
      gl.shaderSource(shader, source); gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("Graph shader compilation failed");
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Graph program linking failed");
    const attributes = ["a_position", "a_color", "a_size"].map(name => gl.getAttribLocation(program, name));
    const pointsUniform = gl.getUniformLocation(program, "u_points");
    const softUniform = gl.getUniformLocation(program, "u_soft");
    const buffers = attributes.map(() => { const handle = gl.createBuffer()!; handles.push(handle); return {handle, byteLength:0}; });
    const maxPointSize = Math.min(96, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1] || 64);
    const colorCache = new Map<string, number[]>();
    let width = 1, height = 1, dpr = 1;
    function batch(capacity: number): Batch {
      return {positions:new Float32Array(capacity * 2), colors:new Float32Array(capacity * 4), sizes:new Float32Array(capacity), count:0};
    }
    const lines = batch(4096), points = batch(2048);
    function rgbFor(color: string) {
      let rgb = colorCache.get(color);
      if (!rgb) {
        rgb = [1,3,5].map(offset => parseInt(color.slice(offset, offset + 2),16) / 255);
        colorCache.set(color,rgb);
      }
      return rgb;
    }
    function vertex(batch: Batch, x: number, y: number, rgb: number[], alpha: number, size = 1) {
      if (batch.count >= batch.sizes.length) {
        const positions = new Float32Array(batch.positions.length * 2), colors = new Float32Array(batch.colors.length * 2), sizes = new Float32Array(batch.sizes.length * 2);
        positions.set(batch.positions); colors.set(batch.colors); sizes.set(batch.sizes);
        Object.assign(batch, {positions, colors, sizes});
      }
      const i = batch.count++;
      batch.positions[i*2] = x / width * 2 - 1;
      batch.positions[i*2+1] = 1 - y / height * 2;
      batch.colors[i*4] = rgb[0];
      batch.colors[i*4+1] = rgb[1];
      batch.colors[i*4+2] = rgb[2];
      batch.colors[i*4+3] = alpha;
      batch.sizes[i] = Math.min(maxPointSize, Math.max(1,size * dpr));
    }
    function strip(a: Point, b: Point, nx: number, ny: number, lo: number, hi: number, rgb: number[], lowAlpha: number, highAlpha: number) {
      vertex(lines,a.x+nx*lo,a.y+ny*lo,rgb,lowAlpha);
      vertex(lines,b.x+nx*lo,b.y+ny*lo,rgb,lowAlpha);
      vertex(lines,a.x+nx*hi,a.y+ny*hi,rgb,highAlpha);
      vertex(lines,a.x+nx*hi,a.y+ny*hi,rgb,highAlpha);
      vertex(lines,b.x+nx*lo,b.y+ny*lo,rgb,lowAlpha);
      vertex(lines,b.x+nx*hi,b.y+ny*hi,rgb,highAlpha);
    }
    function line(a: Point, b: Point, color: string, alpha: number, stroke: number) {
      const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx,dy) || 1;
      const nx = -dy / length, ny = dx / length, half = stroke * .5, rgb = rgbFor(color);
      strip(a,b,nx,ny,-half-.65,-half,rgb,0,alpha);
      strip(a,b,nx,ny,-half,half,rgb,alpha,alpha);
      strip(a,b,nx,ny,half,half+.65,rgb,alpha,0);
    }
    function drawBatch(batch: Batch, asPoints: boolean) {
      if (!batch.count) return;
      gl.uniform1i(pointsUniform,asPoints ? 1 : 0);
      [batch.positions,batch.colors,batch.sizes].forEach((data,i) => {
        const components = [2,4,1][i], buffer = buffers[i];
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer.handle);
        if (buffer.byteLength < data.byteLength) { buffer.byteLength = data.byteLength; gl.bufferData(gl.ARRAY_BUFFER,buffer.byteLength,gl.DYNAMIC_DRAW); }
        gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,batch.count*components));
        gl.enableVertexAttribArray(attributes[i]); gl.vertexAttribPointer(attributes[i],components,gl.FLOAT,false,0,0);
      });
      gl.drawArrays(asPoints ? gl.POINTS : gl.TRIANGLES,0,batch.count);
    }
    return {
      dispose, line,
      point: (p: Point, color: string, alpha: number, size: number) => vertex(points,p.x,p.y,rgbFor(color),alpha,Math.min(maxPointSize,size)),
      begin: (w: number, h: number, ratio: number, flat: boolean) => {
        width = w; height = h; dpr = ratio; lines.count = points.count = 0;
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        if (flat) gl.clearColor(244/255,243/255,237/255,1); else gl.clearColor(10/255,10/255,10/255,1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program); gl.uniform1i(softUniform,flat ? 0 : 1);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,flat ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); gl.disable(gl.DEPTH_TEST);
      },
      finish: () => { drawBatch(lines,false); drawBatch(points,true); },
    };
  } catch (error) { dispose(); throw error; }
}

export default function BrainScene(props: Props) {
  const [loading, setLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLCanvasElement>(null);
  const targetsRef = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const refresh = useRef<(() => void) | null>(null);
  useEffect(() => { live.current = props; });
  const { graph, matches, query, apiRef, layout, spread, color, labels, paused, selectedId } = props;
  useEffect(() => { refresh.current?.(); }, [layout,spread,color,labels,paused,selectedId,matches]);
  const nodeTargets = useMemo(() => graph.nodes.map(node =>
    <button type="button" className="mem-node-target" hidden data-node={node.id} key={node.id}
      aria-label={`${node.title} 읽기`} aria-pressed={selectedId === node.id} />
  ), [graph,selectedId]);
  const sceneMatches = useRef(matches);
  const lastFilter = useRef({ graph, query });
  useEffect(() => {
    const typing = graph === lastFilter.current.graph && query !== lastFilter.current.query;
    lastFilter.current = { graph, query };
    function applyMatches() { sceneMatches.current = matches; refresh.current?.(); }
    // The results and keyboard selection already reflect this keystroke. Only defer the canvas.
    if (typing && query && matches.nodes.length) {
      const timer = window.setTimeout(applyMatches, 80);
      return () => window.clearTimeout(timer);
    }
    applyMatches();
  }, [graph, matches, query]);

  useEffect(() => {
    const canvas = canvasRef.current!, labelCanvas = labelsRef.current!, targets = targetsRef.current!;
    const gl = canvas.getContext("webgl",{alpha:false,antialias:false,depth:false,powerPreference:"high-performance"});
    const ctx = labelCanvas.getContext("2d");
    if (!gl || !ctx) { live.current.onUnavailable(); return; }
    let painter: ReturnType<typeof createPainter>;
    try { painter = createPainter(gl); } catch { live.current.onUnavailable(); return; }
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const buttons = new Map([...targets.querySelectorAll<HTMLButtonElement>("[data-node]")].map(button => [button.dataset.node!,button]));
    const font = getComputedStyle(canvas).fontFamily;
    let nodes: SceneNode[] = [], byId = new Map<string,SceneNode>();
    let depthOrder: SceneNode[] = [], labelOrder: SceneNode[] = [];
    let projectionDirty = true, labelsDirty = true, wasMoving = false, labelsWereOn = false;
    let lastSelection: string | null = null, lastHover: string | null = null;
    let lastColor: Props["color"] | undefined;
    const focus = new Set<string>();
    let totalWeight = 0, sparkleBucket = -1, sparkle: string | undefined;
    const layouts = createLayoutRequests(() => new Worker(new URL("./brain-layout.worker.ts", import.meta.url)));
    let appliedEdges: SceneEdge[] = [];
    let appliedLayout: BrainLayout = live.current.layout;
    let input: ReturnType<typeof prepareBrainLayout> | undefined;
    let previousLayout = "", previousSpread = 0, resetRequested = false;
    let hovered: string | null = null, frame = 0, disposed = false, lastFrame = 0;
    const initialCamera = {zoom:1,targetZoom:1,rotX:Math.atan2(.2,1.5),rotY:0,panX:0,panY:0};
    const state = {width:1,height:1,dpr:1,...initialCamera,now:0};
    let graphRadius=1, cameraDistance=1;
    const pointers = new Map<number,{x:number;y:number}>();
    let dragging = false, dragged: string | null = null, panning = false, moved = false, downX = 0, downY = 0;
    const moving = () => !reducedMotion.matches && !live.current.paused;
    const flat = () => appliedLayout !== "brain";
    const color = (node: SceneNode) => live.current.color === "topic" ? brainTopics[node.topic].color : brainKindColors[node.kind];
    const viewMatrix = () => ({cy:Math.cos(state.rotY),sy:Math.sin(state.rotY),cx:Math.cos(state.rotX),sx:Math.sin(state.rotX)});
    function project(node: SceneNode, view: ReturnType<typeof viewMatrix>, p: Point, animated: boolean) {
      if (flat()) {
        p.x=state.width*.5+state.panX+node.x*state.zoom; p.y=state.height*.5+state.panY+node.y*state.zoom;
        p.z=0; p.scale=state.zoom;
        return p;
      }
      let {x,y,z}=node;
      if (animated) {
        const amp=node.floatAmp, phase=node.floatPhase, t=state.now*.00046*node.floatSpeed;
        x+=Math.sin(t*1.08+phase)*amp; y+=Math.cos(t*.86+phase*1.17)*amp; z+=Math.sin(t*.62+phase*1.71)*amp;
      }
      const x1=x*view.cy-z*view.sy, z1=x*view.sy+z*view.cy, y1=y*view.cx-z1*view.sx, z2=y*view.sx+z1*view.cx;
      const depth=cameraDistance-z2, scale=depth>1 ? state.height/(2*Math.tan(25*Math.PI/180))/depth*state.zoom : 0;
      p.x=state.width*.5+state.panX+x1*scale; p.y=state.height*.5+state.panY-y1*scale;
      p.z=depth; p.scale=scale;
      return p;
    }
    function setHover(id: string | null) {
      if (id === hovered) return;
      hovered = id; live.current.onHover(id); requestDraw();
    }
    function resetCamera() {
      for (const key of Object.keys(initialCamera) as (keyof typeof initialCamera)[]) {
        if (state[key] !== initialCamera[key]) projectionDirty=true;
      }
      Object.assign(state,initialCamera);
    }
    function syncLayout() {
      const options = live.current;
      const matches = sceneMatches.current;
      if (matches !== options.matches) {
        layouts.cancel();
        resetRequested = true;
        return;
      }
      if (!resetRequested && input?.graph === matches && previousLayout === options.layout && previousSpread === options.spread) return;
      if (input?.graph !== matches) {
        input = prepareBrainLayout(matches);
        nodes = [];
        projectionDirty = true;
        byId.clear();
        depthOrder = []; labelOrder = [];
        appliedEdges = [];
        buttons.forEach(button => { if (!button.hidden) button.hidden = true; });
        setHover(null);
      }
      if (previousLayout !== options.layout) resetCamera();
      previousLayout = options.layout; previousSpread = options.spread; resetRequested = false;
      const current = () => !disposed && live.current.matches === matches &&
        live.current.layout === options.layout && live.current.spread === options.spread;
      setLoading(true);
      canvas.setAttribute("aria-busy","true");
      layouts.run(input,options.layout,options.spread, positioned => {
        if (!current()) { resetRequested = true; requestDraw(); return; }
        nodes = positioned.map((node,order) => ({...node,order,button:buttons.get(node.id)!,
          point:{x:NaN,y:NaN,z:0,scale:0},label:node.title.length>38 ? `${node.title.slice(0,35)}...` : node.title,
          diameter:0, priority:0, dimmed:false,
          radius:node.kind === "reflection" ? 12 : node.kind === "solution" ? 9 : 7.5,
          floatPhase:brainUnit(node.id,8)*Math.PI*2,floatAmp:0,floatSpeed:.78+brainUnit(node.id,10)*.44,
        }));
        const radii=nodes.map(node=>Math.hypot(node.x,node.y,node.z)).sort((a,b)=>a-b);
        graphRadius=Math.max(1,radii.at(-1) ?? 1);
        cameraDistance=Math.max(30,radii[Math.floor(radii.length*.85)] ?? 1)*Math.hypot(.2,1.5);
        nodes.forEach(node=>{node.floatAmp=.013*graphRadius*(node.kind === "reflection" ? .5 : 1);});
        byId = new Map(nodes.map(node => [node.id,node]));
        appliedLayout = options.layout;
        depthOrder = nodes.slice();
        appliedEdges = matches.edges.map(({from,to,relation}) => {
          const seed = `${from}|${to}|${relation}`;
          return {from:byId.get(from)!,to:byId.get(to)!,rate:.0003+brainUnit(seed,11)*.0005,phase:brainUnit(seed,12)*Math.PI*2};
        });
        totalWeight = nodes.reduce((sum,node) => sum+Math.max(1,node.degree),0);
        sparkleBucket = -1;
        projectionDirty = labelsDirty = true;
        canvas.dataset.layout = appliedLayout;
        canvas.setAttribute("aria-busy","false");
        setHover(null);
        setLoading(false);
        requestDraw();
      }, () => {
        if (current()) live.current.onUnavailable();
        else { resetRequested = true; requestDraw(); }
      });
    }
    function updateProjection(animated: boolean, isFlat: boolean) {
      const reproject = projectionDirty || animated || wasMoving;
      if (!reproject) return false;
      const view = viewMatrix();
      for (const node of nodes) {
        const {point,button} = node, oldX=point.x, oldY=point.y;
        project(node,view,point,animated);
        const hidden=!point.scale || point.x<12 || point.x>state.width-12 || point.y<12 || point.y>state.height-12;
        const wasHidden=button.hidden;
        const becameVisible=wasHidden && !hidden;
        if (wasHidden !== hidden) button.hidden=hidden;
        if (Number.isNaN(oldX) || becameVisible || (!hidden && (oldX!==point.x || oldY!==point.y))) {
          button.style.transform=`translate(${point.x-12}px, ${point.y-12}px)`;
        }
      }
      if (!isFlat) depthOrder.sort((a,b) => b.point.z-a.point.z || a.order-b.order);
      projectionDirty=false;
      wasMoving=animated;
      return true;
    }
    function updateLabelOrder(selected: string | null, isFlat: boolean) {
      if (lastSelection !== selected) {
        focus.clear();
        if (selected) {
          focus.add(selected);
          for (const {from,to} of graph.edges) {
            if (from===selected) focus.add(to);
            if (to===selected) focus.add(from);
          }
        }
        lastSelection=selected;
        labelsDirty=true;
      }
      const updateLabels = labelsDirty || lastHover!==hovered;
      if (!updateLabels) return false;
      labelOrder=[];
      for (const node of nodes) {
        const active=node.id===selected, hover=node.id===hovered, important=node.kind==="reflection";
        node.dimmed=Boolean(selected && !focus.has(node.id) && !hover);
        if (isFlat || active || hover || important || node.degree>=8) {
          node.priority=(active ? 1000 : hover ? 980 : important ? 180 : 125)+node.degree*9+(node.dimmed ? 0 : 1000);
          labelOrder.push(node);
        }
      }
      labelsDirty=false; lastHover=hovered;
      return true;
    }
    function draw() {
      const options = live.current, selected = options.selectedId, isFlat=flat();
      const animated = nodes.length>0 && !isFlat && moving();
      // A worker request can wake a stationary scene before it has new coordinates.
      if (!animated && !wasMoving && !projectionDirty && !labelsDirty && selected===lastSelection &&
          hovered===lastHover && labelsWereOn===options.labels && lastColor===options.color) return;
      lastColor=options.color;
      painter.begin(state.width,state.height,state.dpr,isFlat); ctx!.clearRect(0,0,state.width,state.height);
      const reproject=updateProjection(animated,isFlat);
      const updateLabels=updateLabelOrder(selected,isFlat);
      appliedEdges.forEach(({from,to,rate,phase}) => {
        const a=from.point, b=to.point;
        if (!a.scale || !b.scale) return;
        const active=from.id===selected || to.id===selected || from.id===hovered || to.id===hovered;
        const pulse=animated && !selected ? 1+.22*Math.sin(state.now*rate+phase) : 1;
        const lineColor=isFlat ? active ? "#33332c" : "#b8b4a4" : "#c4c2b5";
        const alpha=(active ? isFlat ? .9 : .65 : selected ? .025 : isFlat ? .55 : .22)*pulse;
        painter.line(a,b,lineColor,alpha,isFlat && active ? 1.6 : 1);
      });
      const bucket=Math.floor(state.now/900);
      if (animated && !selected && bucket!==sparkleBucket) {
        sparkleBucket=bucket;
        let target=brainUnit(`sparkle.${bucket}`,13)*totalWeight;
        sparkle=nodes.find(node => (target-=Math.max(1,node.degree)) <= 0)?.id;
      }
      const age=(state.now%900)/1000, gain=.8*(1-Math.exp(-6*age))*Math.exp(-1.4*age);
      depthOrder.forEach(node => {
        const p=node.point, active=node.id===selected, hover=node.id===hovered, dimmed=node.dimmed;
        if (!p.scale) return;
        const boost=dimmed ? .1 : selected ? 1.7 : animated && node.id === sparkle ? 1+gain : 1;
        const breathe=animated ? 1+.10*Math.sin(state.now*.0009+node.floatPhase) : 1;
        const diameter=isFlat ? node.radius*1.4*p.scale : Math.max(2,node.radius*240/p.z*state.zoom*breathe*Math.min(boost,1.6));
        node.diameter=diameter;
        if (isFlat) {
          const nodeColor=options.color === "topic" ? color(node) : flatColors[node.kind];
          painter.point(p,hover ? "#33332c" : "#f4f3ed",dimmed ? .1 : 1,diameter+3);
          painter.point(p,nodeColor,dimmed ? .1 : 1,diameter);
          if (active) {
            ctx!.strokeStyle="#727d2d"; ctx!.lineWidth=1.5; ctx!.beginPath();
            ctx!.arc(p.x,p.y,diameter/2+8,0,Math.PI*2); ctx!.stroke();
          }
        } else {
          const fade=Math.max(0,Math.min(1,(p.z-.8*graphRadius)/(2.8*graphRadius)));
          const opacity=(1-fade*fade*(3-2*fade))*boost;
          painter.point(p,color(node),opacity*.14,diameter*2.4);
          painter.point(p,color(node),opacity,diameter);
        }
      });
      painter.finish();
      if (options.labels && (updateLabels || !labelsWereOn || (!isFlat && reproject))) {
        labelOrder.sort((a,b) => b.priority-a.priority || b.point.z-a.point.z || a.order-b.order);
      }
      labelsWereOn=options.labels;
      if (!options.labels) return;
      const occupied: {x:number;y:number;width:number}[] = [];
      const limit=isFlat ? nodes.length : selected ? 12 : 7;
      ctx!.font=`${isFlat ? "" : "500 "}11px ${font}`;
      labelOrder.forEach(node => {
        const {point:p,diameter,dimmed,label:text}=node;
        const active=node.id === selected || node.id === hovered;
        if (!p.scale || (!active && occupied.length>=limit)) return;
        node.labelWidth ??= ctx!.measureText(text).width+8;
        const box={x:p.x+(isFlat ? diameter/2+6 : 10),y:p.y-6,width:node.labelWidth};
        if (!active && (box.x<0 || box.x+box.width>state.width || box.y<0 || box.y+18>state.height || occupied.some(other => box.x<other.x+other.width && box.x+box.width>other.x && box.y<other.y+18 && box.y+18>other.y))) return;
        occupied.push(box);
        ctx!.save(); ctx!.globalAlpha=dimmed ? .12 : .9;
        ctx!.shadowColor=isFlat ? "#f4f3ed" : "#0a0a0a"; ctx!.shadowBlur=isFlat ? 3 : 6;
        ctx!.fillStyle=isFlat ? active ? "#14140f" : "#616157" : "#b3b3a8";
        ctx!.fillText(text,box.x,p.y+3); ctx!.restore();
      });
    }
    function requestDraw() { if (!disposed && !frame && !document.hidden) frame=requestAnimationFrame(animate); }
    function animate(now: number) {
      frame=0; syncLayout();
      const dt=(lastFrame ? Math.min(34,Math.max(8,now-lastFrame)) : 16.67)/16.67;
      lastFrame=now; state.now=now;
      const previousZoom=state.zoom;
      state.zoom+=(state.targetZoom-state.zoom)*(moving() ? Math.min(1,.16*dt) : 1);
      if (state.zoom!==previousZoom) projectionDirty=true;
      if (nodes.length && !flat() && !dragging && moving()) state.rotY+=Math.PI*2/3600*.35*dt;
      draw(); if (nodes.length && !flat() && moving() || Math.abs(state.targetZoom-state.zoom)>.0001) requestDraw();
    }
    function resize() {
      projectionDirty=true;
      const rect=canvas.getBoundingClientRect();
      state.width=Math.max(1,rect.width); state.height=Math.max(1,rect.height); state.dpr=Math.min(1.75,window.devicePixelRatio || 1);
      canvas.width=Math.floor(state.width*state.dpr); canvas.height=Math.floor(state.height*state.dpr);
      const labelDpr=Math.min(1.5,window.devicePixelRatio || 1);
      labelCanvas.width=Math.floor(state.width*labelDpr); labelCanvas.height=Math.floor(state.height*labelDpr);
      ctx!.setTransform(labelDpr,0,0,labelDpr,0,0); requestDraw();
    }
    function zoom(factor: number) { state.targetZoom=Math.max(.18,Math.min(2.8,state.targetZoom*factor)); requestDraw(); }
    function reset() {
      sceneMatches.current = live.current.matches;
      resetRequested = true;
      resetCamera();
      requestDraw();
    }
    function fit() {
      if (!nodes.length) return;
      state.zoom=1; state.panX=state.panY=0;
      projectionDirty=true;
      const view=viewMatrix();
      const animated=!flat() && moving();
      const points=nodes.map(node => project(node,view,{x:0,y:0,z:0,scale:0},animated));
      const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
      const scale=Math.max(.18,Math.min(1.8,(state.width-100)/Math.max(1,maxX-minX),(state.height-240)/Math.max(1,maxY-minY)));
      state.zoom=state.targetZoom=scale;
      state.panX=-( (minX+maxX)/2-state.width*.5)*scale;
      state.panY=-( (minY+maxY)/2-state.height*.5)*scale;
      requestDraw();
    }
    function nearest(x: number,y: number) {
      let best: SceneNode | null=null, distance=Infinity;
      for (const node of nodes) {
        const p=node.point; if (!p.scale) continue;
        const d=Math.hypot(p.x-x,p.y-y);
        const hitRadius=flat() ? Math.max(12,node.radius*p.scale) : 14;
        if (d<hitRadius && d<distance) { best=node; distance=d; }
      }
      return best;
    }
    function pointerDown(event: PointerEvent) {
      if (event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      dragging=true; moved=pointers.size>1; downX=event.clientX; downY=event.clientY;
      panning=event.ctrlKey || pointers.size>1;
      const rect=canvas.getBoundingClientRect();
      dragged=flat() && !panning ? nearest(event.clientX-rect.left,event.clientY-rect.top)?.id ?? null : null;
      panning ||= flat() && !dragged;
      setHover(null); canvas.focus({preventScroll:true});
    }
    function pointerMove(event: PointerEvent) {
      const previous=pointers.get(event.pointerId);
      if (dragging && previous) {
        projectionDirty=true;
        const before=[...pointers.values()];
        pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
        if (pointers.size>1) {
          const after=[...pointers.values()];
          const oldDistance=Math.hypot(before[0].x-before[1].x,before[0].y-before[1].y);
          if (oldDistance>0) zoom(Math.hypot(after[0].x-after[1].x,after[0].y-after[1].y)/oldDistance);
          state.panX+=(event.clientX-previous.x)/2; state.panY+=(event.clientY-previous.y)/2;
          moved=true;
        } else {
          const dx=event.clientX-previous.x,dy=event.clientY-previous.y;
          moved ||= Math.abs(event.clientX-downX)+Math.abs(event.clientY-downY)>4;
          if (panning) { state.panX+=dx; state.panY+=dy; }
          else if (dragged) {
            const node=byId.get(dragged), p=node?.point;
            if (node && p) {
              node.x+=dx/p.scale; node.y+=dy/p.scale;
            }
          } else { state.rotY+=dx*.006; state.rotX=Math.max(-1.2,Math.min(1.2,state.rotX+dy*.004)); }
        }
        canvas.style.cursor="grabbing"; requestDraw(); return;
      }
      const rect=canvas.getBoundingClientRect(), hit=nearest(event.clientX-rect.left,event.clientY-rect.top);
      setHover(hit?.id ?? null); canvas.style.cursor=event.ctrlKey ? "move" : hit ? flat() ? "grab" : "pointer" : "grab";
    }
    function pointerEnd(event: PointerEvent) {
      if (!pointers.has(event.pointerId)) return;
      pointers.delete(event.pointerId);
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (event.type === "pointerup" && !event.ctrlKey && !moved) {
        const rect=canvas.getBoundingClientRect();
        live.current.onSelect(nearest(event.clientX-rect.left,event.clientY-rect.top)?.id ?? null);
      }
      dragging=pointers.size>0; dragged=null;
      if (!dragging) panning=false;
      canvas.style.cursor="default"; requestDraw();
    }
    function pointerLeave() { if (!dragging) setHover(null); }
    function wheel(event: WheelEvent) { event.preventDefault(); zoom(Math.exp(-event.deltaY*.0012)); }
    function keyDown(event: KeyboardEvent) {
      if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-","Home","Escape"].includes(event.key)) event.preventDefault(); else return;
      projectionDirty=true;
      if (event.key === "Home") fit();
      else if (event.key === "+" || event.key === "=") zoom(1.2);
      else if (event.key === "-") zoom(1/1.2);
      else if (event.key === "Escape") live.current.onSelect(null);
      else if (flat() || event.ctrlKey) { state.panX+=event.key === "ArrowLeft" ? -25 : event.key === "ArrowRight" ? 25 : 0; state.panY+=event.key === "ArrowUp" ? -25 : event.key === "ArrowDown" ? 25 : 0; }
      else { state.rotY+=event.key === "ArrowLeft" ? -.08 : event.key === "ArrowRight" ? .08 : 0; state.rotX+=event.key === "ArrowUp" ? -.08 : event.key === "ArrowDown" ? .08 : 0; }
      requestDraw();
    }
    function focusNode(event: FocusEvent) { setHover((event.target as HTMLElement).dataset.node ?? null); }
    function contextLost(event: Event) { event.preventDefault(); live.current.onUnavailable(); }
    function fontsChanged() {
      for (const node of nodes) node.labelWidth=undefined;
      labelsDirty=true;
      requestDraw();
    }
    function visibilityChanged() { if (document.hidden) { cancelAnimationFrame(frame); frame=0; } else { lastFrame=0; requestDraw(); } }
    canvas.addEventListener("pointerdown",pointerDown); canvas.addEventListener("pointermove",pointerMove);
    canvas.addEventListener("pointerup",pointerEnd); canvas.addEventListener("pointercancel",pointerEnd); canvas.addEventListener("pointerleave",pointerLeave);
    canvas.addEventListener("wheel",wheel,{passive:false}); canvas.addEventListener("keydown",keyDown); canvas.addEventListener("webglcontextlost",contextLost);
    targets.addEventListener("focusin",focusNode); targets.addEventListener("focusout",pointerLeave);
    document.fonts.addEventListener("loadingdone",fontsChanged);
    reducedMotion.addEventListener("change",requestDraw); document.addEventListener("visibilitychange",visibilityChanged);
    const observer=new ResizeObserver(resize); observer.observe(canvas);
    refresh.current=requestDraw; apiRef.current={reset,fit,zoom};
    resize();
    return () => {
      disposed=true; layouts.cancel(); cancelAnimationFrame(frame); observer.disconnect(); refresh.current=null; apiRef.current=null;
      canvas.removeEventListener("pointerdown",pointerDown); canvas.removeEventListener("pointermove",pointerMove);
      canvas.removeEventListener("pointerup",pointerEnd); canvas.removeEventListener("pointercancel",pointerEnd); canvas.removeEventListener("pointerleave",pointerLeave);
      canvas.removeEventListener("wheel",wheel); canvas.removeEventListener("keydown",keyDown); canvas.removeEventListener("webglcontextlost",contextLost);
      targets.removeEventListener("focusin",focusNode); targets.removeEventListener("focusout",pointerLeave);
      document.fonts.removeEventListener("loadingdone",fontsChanged);
      reducedMotion.removeEventListener("change",requestDraw); document.removeEventListener("visibilitychange",visibilityChanged);
      painter.dispose();
    };
  }, [graph,apiRef]);

  return <>
    <canvas id="mem-canvas" ref={canvasRef} tabIndex={0} aria-label={props.layout === "brain"
      ? "Second Brain 그래프. 드래그와 방향키로 회전, Ctrl과 드래그로 이동, 스크롤과 두 손가락으로 확대. 더하기와 빼기로 확대·축소, Home으로 전체 보기"
      : "Second Brain 평면 그래프. 드래그와 방향키로 이동, 노드를 끌어 위치 조정, 스크롤과 두 손가락으로 확대. 더하기와 빼기로 확대·축소, Home으로 전체 보기"} />
    {loading && <p className="mem-loading" role="status" style={{pointerEvents:"none"}}>기억의 연결을 펼치는 중…</p>}
    <canvas id="mem-label-canvas" ref={labelsRef} aria-hidden="true" />
    <div className="mem-node-targets" ref={targetsRef} aria-label="그래프 노드" onClick={event => {
      if (event.target instanceof HTMLButtonElement) props.onSelect(event.target.dataset.node!);
    }}>{nodeTargets}</div>
  </>;
}
