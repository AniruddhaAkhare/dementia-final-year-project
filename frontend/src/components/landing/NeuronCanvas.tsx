import React, { useEffect, useRef } from 'react';

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulsePhase: number;
}

interface Pulse {
  fromIdx: number;
  toIdx: number;
  progress: number;
  speed: number;
  color: string;
}

export const NeuronCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const stateRef = useRef<{ nodes: Node[]; pulses: Pulse[]; edges: [number, number][] }>({
    nodes: [], pulses: [], edges: [],
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      initNodes();
    };

    const W = () => canvas.offsetWidth;
    const H = () => canvas.offsetHeight;

    const initNodes = () => {
      const count = Math.max(50, Math.floor((W() * H()) / 14000));
      stateRef.current.nodes = Array.from({ length: count }, () => ({
        x: Math.random() * W(),
        y: Math.random() * H(),
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() * 2 + 1.5,
        pulsePhase: Math.random() * Math.PI * 2,
      }));
      buildEdges();
    };

    const buildEdges = () => {
      const { nodes } = stateRef.current;
      const maxDist = Math.min(W(), H()) * 0.22;
      const edges: [number, number][] = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          if (Math.hypot(dx, dy) < maxDist) edges.push([i, j]);
        }
      }
      stateRef.current.edges = edges;
    };

    const spawnPulse = () => {
      const { edges } = stateRef.current;
      if (!edges.length) return;
      const edge = edges[Math.floor(Math.random() * edges.length)];
      const reversed = Math.random() > 0.5;
      const colors = ['rgba(99,102,241,0.9)', 'rgba(59,130,246,0.9)', 'rgba(6,182,212,0.85)', 'rgba(255,255,255,0.8)'];
      stateRef.current.pulses.push({
        fromIdx: reversed ? edge[1] : edge[0],
        toIdx: reversed ? edge[0] : edge[1],
        progress: 0,
        speed: 0.008 + Math.random() * 0.012,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    };

    let frameCount = 0;
    const draw = () => {
      const { nodes, edges, pulses } = stateRef.current;
      const w = W(), h = H();
      ctx.clearRect(0, 0, w, h);

      frameCount++;
      if (frameCount % 60 === 0 && pulses.length < 12) spawnPulse();

      // Move nodes
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        n.pulsePhase += 0.02;
      });

      // Rebuild edges periodically
      if (frameCount % 180 === 0) buildEdges();

      // Draw edges
      edges.forEach(([i, j]) => {
        const a = nodes[i], b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        const maxDist = Math.min(w, h) * 0.22;
        const alpha = Math.max(0, (1 - dist / maxDist) * 0.15);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(99,102,241,${alpha})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      // Draw pulses (lightning)
      for (let pi = pulses.length - 1; pi >= 0; pi--) {
        const p = pulses[pi];
        p.progress += p.speed;
        if (p.progress >= 1) { pulses.splice(pi, 1); continue; }

        const from = nodes[p.fromIdx];
        const to = nodes[p.toIdx];
        if (!from || !to) { pulses.splice(pi, 1); continue; }

        const cx = from.x + (to.x - from.x) * p.progress;
        const cy = from.y + (to.y - from.y) * p.progress;

        // Trail
        const trailSteps = 8;
        for (let t = 0; t < trailSteps; t++) {
          const tp = Math.max(0, p.progress - t * 0.04);
          const tx = from.x + (to.x - from.x) * tp;
          const ty = from.y + (to.y - from.y) * tp;
          const trailAlpha = (1 - t / trailSteps) * 0.6;
          ctx.beginPath();
          ctx.arc(tx, ty, 1.5, 0, Math.PI * 2);
          ctx.fillStyle = p.color.replace('0.9)', `${trailAlpha})`).replace('0.85)', `${trailAlpha})`).replace('0.8)', `${trailAlpha})`);
          ctx.fill();
        }

        // Head glow
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, 12);
        gradient.addColorStop(0, p.color);
        gradient.addColorStop(1, 'rgba(99,102,241,0)');
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Head bright dot
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
      }

      // Draw nodes
      nodes.forEach((n) => {
        const breathe = 1 + Math.sin(n.pulsePhase) * 0.25;

        // Outer glow
        const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 4 * breathe);
        glow.addColorStop(0, 'rgba(99,102,241,0.25)');
        glow.addColorStop(1, 'rgba(99,102,241,0)');
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 4 * breathe, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Core
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * breathe, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(148,163,250,0.85)';
        ctx.fill();
      });

      animRef.current = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    animRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ display: 'block' }}
    />
  );
};
