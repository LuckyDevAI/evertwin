import { useEffect, useRef } from "react";

interface Floater {
  x: number; y: number; baseX: number; baseY: number;
  size: number; opacity: number; speed: number;
  driftX: number; driftY: number; rotation: number; rotSpeed: number;
  variant: number; colorScheme: number; // 0-3 for 4 brand color schemes
}

// 4 brand color schemes: vivid red, vivid green, vivid blue, gold (no purple/pink/fuchsia)
const COLOR_SCHEMES = [
  { core: [255, 5, 3], ring: [255, 80, 60], glow: 'rgba(255,5,3,0.35)' },
  { core: [5, 255, 3], ring: [80, 255, 80], glow: 'rgba(5,255,3,0.30)' },
  { core: [3, 5, 255], ring: [50, 80, 255], glow: 'rgba(3,5,255,0.35)' },
  { core: [255, 215, 0], ring: [255, 235, 120], glow: 'rgba(255,215,0,0.25)' },
];

const roundedRectPath = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const drawNeuralCore = (ctx: CanvasRenderingContext2D, f: Floater, time: number, canvasW: number) => {
  const totalW = canvasW + f.size * 8;
  const drift = ((time * f.speed * 30 + f.baseX) % totalW + totalW) % totalW;
  const x = canvasW + f.size * 4 - drift;
  const y = f.baseY + Math.cos(time * f.speed * 0.6 + f.baseX * 0.005) * 15 * f.driftY;
  const rot = time * f.rotSpeed;
  const s = f.size;
  const flicker = Math.sin(time * f.speed * 1.5 + f.baseX) * 0.15 + 0.85;
  const alpha = f.opacity * flicker;

  const scheme = COLOR_SCHEMES[f.colorScheme % 4];
  const [cr, cg, cb] = scheme.core;
  const [rr, rg, rb] = scheme.ring;

  const breathe = Math.sin(time * 1.2 + f.variant) * s * 0.06;
  const rotation = Math.sin(rot) * 0.05;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;

  // Outer glow aura
  ctx.shadowColor = scheme.glow;
  ctx.shadowBlur = s * 2.2;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  // Outer ring: rounded-square frame
  const ringSize = s * 2.8 + breathe;
  ctx.strokeStyle = `rgba(${rr},${rg},${rb},${alpha * 0.9})`;
  ctx.lineWidth = s * 0.12;
  roundedRectPath(ctx, -ringSize / 2, -ringSize / 2, ringSize, ringSize, s * 0.5);
  ctx.stroke();

  // Corner accents (small rounded squares at corners)
  ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha * 0.85})`;
  const cornerSize = s * 0.35;
  const cornerOffset = ringSize / 2 - s * 0.15;
  [
    [-cornerOffset, -cornerOffset],
    [cornerOffset - cornerSize, -cornerOffset],
    [-cornerOffset, cornerOffset - cornerSize],
    [cornerOffset - cornerSize, cornerOffset - cornerSize],
  ].forEach(([cx, cy]) => {
    roundedRectPath(ctx, cx, cy, cornerSize, cornerSize, s * 0.1);
    ctx.fill();
  });

  // Inner glass square
  const innerSize = s * 1.5 + breathe * 0.5;
  ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha * 0.18})`;
  ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha * 0.45})`;
  ctx.lineWidth = s * 0.08;
  roundedRectPath(ctx, -innerSize / 2, -innerSize / 2, innerSize, innerSize, s * 0.35);
  ctx.fill();
  ctx.stroke();

  // Central glowing core
  const corePulse = 0.85 + Math.sin(time * 2.5 + f.variant) * 0.15;
  ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha * corePulse})`;
  roundedRectPath(ctx, -s * 0.45, -s * 0.45, s * 0.9, s * 0.9, s * 0.22);
  ctx.fill();

  // Reset shadow for fine details
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Orbiting data dots
  const orbitRadius = s * 1.9;
  const orbitAngle = time * 0.8 + f.variant;
  ctx.fillStyle = `rgba(${rr},${rg},${rb},${alpha * 0.9})`;
  for (let i = 0; i < 3; i++) {
    const angle = orbitAngle + (i * Math.PI * 2) / 3;
    const dotX = Math.cos(angle) * orbitRadius;
    const dotY = Math.sin(angle) * orbitRadius * 0.5;
    ctx.beginPath();
    ctx.arc(dotX, dotY, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Connecting neural lines from core to corners
  ctx.strokeStyle = `rgba(${rr},${rg},${rb},${alpha * 0.35})`;
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  const cornerPoints = [
    [-ringSize / 2 + s * 0.2, -ringSize / 2 + s * 0.2],
    [ringSize / 2 - s * 0.2, -ringSize / 2 + s * 0.2],
    [-ringSize / 2 + s * 0.2, ringSize / 2 - s * 0.2],
    [ringSize / 2 - s * 0.2, ringSize / 2 - s * 0.2],
  ];
  cornerPoints.forEach(([cx, cy]) => {
    ctx.moveTo(0, 0);
    ctx.lineTo(cx, cy);
  });
  ctx.stroke();

  ctx.restore();
};

const StarfieldBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let stars: { x: number; y: number; size: number; opacity: number; speed: number; hue: number; driftX: number; driftY: number; baseX: number; baseY: number }[] = [];
    let floaters: Floater[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = document.documentElement.scrollHeight;
    };

    const createStars = () => {
      const count = Math.floor((canvas.width * canvas.height) / 16000);
      stars = Array.from({ length: count }, () => {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        return {
          x, y, baseX: x, baseY: y,
          size: Math.random() * 3 + 1,
          opacity: Math.random() * 0.8 + 0.2,
          speed: Math.random() * 0.5 + 0.1,
          hue: Math.random() > 0.5 ? 180 : 220,
          driftX: (Math.random() - 0.5) * 0.3,
          driftY: (Math.random() - 0.5) * 0.15,
        };
      });

      // Create floating neural cores scattered across the canvas
      const floaterCount = Math.max(2, Math.floor((canvas.width * canvas.height) / 960000));
      floaters = Array.from({ length: floaterCount }, () => ({
        x: 0, y: 0,
        baseX: Math.random() * canvas.width,
        baseY: Math.random() * canvas.height,
        size: 18 + Math.random() * 20,
        opacity: 0.6 + Math.random() * 0.35,
        speed: 0.2 + Math.random() * 0.4,
        driftX: (Math.random() - 0.5) * 0.8,
        driftY: (Math.random() - 0.5) * 0.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: 0.3 + Math.random() * 0.5,
        variant: Math.random() * Math.PI * 2,
        colorScheme: Math.floor(Math.random() * 4),
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const time = Date.now() * 0.001;

      for (const star of stars) {
        star.x = star.baseX + Math.sin(time * star.speed + star.baseY * 0.01) * 8 * star.driftX;
        star.y = star.baseY + Math.cos(time * star.speed * 0.7 + star.baseX * 0.01) * 6 * star.driftY;

        const flicker = Math.sin(time * star.speed * 2 + star.baseX) * 0.3 + 0.7;
        const alpha = star.opacity * flicker;
        ctx.fillStyle = `hsla(${star.hue}, 80%, 70%, ${alpha})`;
        ctx.fillRect(Math.floor(star.x), Math.floor(star.y), star.size, star.size);
      }

      for (const floater of floaters) {
        drawNeuralCore(ctx, floater, time, canvas.width);
      }

      animationId = requestAnimationFrame(draw);
    };

    resize();
    createStars();
    draw();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      createStars();
    });
    resizeObserver.observe(document.documentElement);

    window.addEventListener("resize", () => { resize(); createStars(); });

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0"
      style={{ width: "100%", height: "100%" }}
    />
  );
};

export default StarfieldBackground;
