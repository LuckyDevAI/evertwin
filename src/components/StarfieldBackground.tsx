import { useEffect, useRef } from "react";

interface Robot {
  x: number; y: number; baseX: number; baseY: number;
  size: number; opacity: number; speed: number;
  driftX: number; driftY: number; rotation: number; rotSpeed: number;
  variant: number; colorVariant: number;
}

const drawRobot = (ctx: CanvasRenderingContext2D, r: Robot, time: number) => {
  const x = r.baseX + Math.sin(time * r.speed + r.baseY * 0.005) * 20 * r.driftX;
  const y = r.baseY + Math.cos(time * r.speed * 0.6 + r.baseX * 0.005) * 15 * r.driftY;
  const rot = time * r.rotSpeed;
  const s = r.size;
  const flicker = Math.sin(time * r.speed * 1.5 + r.baseX) * 0.2 + 0.8;
  const alpha = r.opacity * flicker;

  // Vivid red or vivid green based on colorVariant
  const isRed = r.colorVariant < 0.5;
  const bodyColor = isRed ? `rgba(255,5,3,${alpha})` : `rgba(5,255,3,${alpha})`;
  const headColor = isRed ? `rgba(255,60,50,${alpha})` : `rgba(50,255,60,${alpha})`;
  const armColor = bodyColor;
  const antennaStroke = isRed ? `rgba(255,100,80,${alpha})` : `rgba(80,255,100,${alpha})`;
  const antennaTip = isRed ? `rgba(5,255,3,${alpha})` : `rgba(255,5,3,${alpha})`;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(rot) * 0.15);
  ctx.globalAlpha = alpha;

  // Body (5x taller)
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-s * 0.4, -s * 2.0, s * 0.8, s * 6.0);

  // Head
  ctx.fillStyle = headColor;
  ctx.fillRect(-s * 0.3, -s * 5.5, s * 0.6, s * 3.5);

  // Eyes (scaled up)
  const eyeGlow = Math.sin(time * 3 + r.baseX) > 0 ? 1 : 0.5;
  ctx.fillStyle = `hsla(50, 100%, 80%, ${alpha * eyeGlow})`;
  ctx.fillRect(-s * 0.18, -s * 4.5, s * 0.25, s * 0.4);
  ctx.fillRect(s * 0.08, -s * 4.5, s * 0.25, s * 0.4);
  // Pupils
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.fillRect(-s * 0.12, -s * 4.35, s * 0.12, s * 0.2);
  ctx.fillRect(s * 0.14, -s * 4.35, s * 0.12, s * 0.2);

  // Antenna
  ctx.strokeStyle = antennaStroke;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -s * 5.5);
  ctx.lineTo(0, -s * 7.5);
  ctx.stroke();
  ctx.fillStyle = antennaTip;
  ctx.beginPath();
  ctx.arc(0, -s * 7.8, s * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Arms (waving) with hands
  const armWave = Math.sin(time * 2 + r.variant) * 0.4;
  ctx.strokeStyle = armColor;
  ctx.lineWidth = s * 0.08;
  const lHandX = -s * 0.6;
  const lHandY = s * 1.0 + Math.sin(armWave) * s * 0.2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, s * 1.0);
  ctx.lineTo(lHandX, lHandY);
  ctx.stroke();
  // Left hand
  ctx.fillStyle = armColor;
  ctx.beginPath();
  ctx.arc(lHandX, lHandY, s * 0.12, 0, Math.PI * 2);
  ctx.fill();

  const rHandX = s * 0.6;
  const rHandY = s * 1.0 + Math.sin(armWave + 1) * s * 0.2;
  ctx.beginPath();
  ctx.moveTo(s * 0.4, s * 1.0);
  ctx.lineTo(rHandX, rHandY);
  ctx.stroke();
  // Right hand
  ctx.fillStyle = armColor;
  ctx.beginPath();
  ctx.arc(rHandX, rHandY, s * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, s * 4.0);
  ctx.lineTo(-s * 0.2, s * 6.0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(s * 0.15, s * 4.0);
  ctx.lineTo(s * 0.2, s * 6.0);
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
    let robots: Robot[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = document.documentElement.scrollHeight;
    };

    const createStars = () => {
      const count = Math.floor((canvas.width * canvas.height) / 8000);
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

      // Create robots scattered across the canvas
      const robotCount = Math.max(3, Math.floor((canvas.width * canvas.height) / 480000));
      robots = Array.from({ length: robotCount }, () => ({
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
        colorVariant: Math.random(),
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

      for (const robot of robots) {
        drawRobot(ctx, robot, time);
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
