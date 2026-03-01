import { useEffect, useRef } from "react";

interface Robot {
  x: number; y: number; baseX: number; baseY: number;
  size: number; opacity: number; speed: number;
  driftX: number; driftY: number; rotation: number; rotSpeed: number;
  variant: number; colorScheme: number; // 0-3 for 4 color schemes
}

// 4 color schemes inspired by reference: blue/orange, green/purple, yellow/red, teal/pink
const COLOR_SCHEMES = [
  { body: [30, 120, 255], accent: [255, 160, 30], glow: 'rgb(30,120,255)' },
  { body: [220, 40, 40], accent: [255, 220, 30], glow: 'rgb(220,40,40)' },
  { body: [255, 220, 30], accent: [220, 40, 40], glow: 'rgb(255,220,30)' },
  { body: [30, 210, 200], accent: [240, 80, 150], glow: 'rgb(30,210,200)' },
];

const drawRobot = (ctx: CanvasRenderingContext2D, r: Robot, time: number, canvasW: number) => {
  const totalW = canvasW + r.size * 8;
  const drift = ((time * r.speed * 30 + r.baseX) % totalW + totalW) % totalW;
  const x = canvasW + r.size * 4 - drift;
  const y = r.baseY + Math.cos(time * r.speed * 0.6 + r.baseX * 0.005) * 15 * r.driftY;
  const rot = time * r.rotSpeed;
  const s = r.size;
  const flicker = Math.sin(time * r.speed * 1.5 + r.baseX) * 0.15 + 0.85;
  const alpha = r.opacity * flicker;

  const scheme = COLOR_SCHEMES[r.colorScheme % 4];
  const [br, bg, bb] = scheme.body;
  const [ar, ag, ab] = scheme.accent;

  const bodyColor = `rgba(${br},${bg},${bb},${alpha})`;
  
  const bodyDark = `rgba(${br*0.6|0},${bg*0.6|0},${bb*0.6|0},${alpha})`;
  const accentColor = `rgba(${ar},${ag},${ab},${alpha})`;
  const accentLight = `rgba(${Math.min(ar+40,255)},${Math.min(ag+40,255)},${Math.min(ab+40,255)},${alpha * 0.8})`;
  const metalColor = `rgba(180,190,210,${alpha * 0.6})`;
  const eyeColor = `rgba(0,255,255,${alpha})`;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(rot) * 0.06);
  ctx.globalAlpha = alpha;

  // Glow aura
  ctx.shadowColor = scheme.glow;
  ctx.shadowBlur = s * 1.5;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const armWave = Math.sin(time * 1.8 + r.variant) * 0.25;
  const legWalk = Math.sin(time * 1.5 + r.variant) * 0.12;
  const breathe = Math.sin(time * 1.2) * s * 0.015;

  // --- Legs (armored) ---
  // Left leg
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  const llx = -s * 0.18 + Math.sin(legWalk) * s * 0.08;
  ctx.moveTo(-s * 0.22, s * 1.6);
  ctx.lineTo(-s * 0.12, s * 1.6);
  ctx.lineTo(llx + s * 0.08, s * 3.0);
  ctx.lineTo(llx - s * 0.12, s * 3.0);
  ctx.closePath();
  ctx.fill();
  // Left knee accent
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(-s * 0.17 + Math.sin(legWalk) * s * 0.04, s * 2.2, s * 0.08, s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Right leg
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  const rlx = s * 0.18 + Math.sin(legWalk + Math.PI) * s * 0.08;
  ctx.moveTo(s * 0.12, s * 1.6);
  ctx.lineTo(s * 0.22, s * 1.6);
  ctx.lineTo(rlx + s * 0.12, s * 3.0);
  ctx.lineTo(rlx - s * 0.08, s * 3.0);
  ctx.closePath();
  ctx.fill();
  // Right knee accent
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(s * 0.17 + Math.sin(legWalk + Math.PI) * s * 0.04, s * 2.2, s * 0.08, s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Feet (boots)
  ctx.fillStyle = bodyDark;
  ctx.beginPath();
  ctx.ellipse(llx, s * 3.1, s * 0.14, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(rlx, s * 3.1, s * 0.14, s * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Torso (armored, muscular) ---
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-s * 0.38, -s * 1.0 + breathe);
  ctx.quadraticCurveTo(-s * 0.42, s * 0.3, -s * 0.25, s * 1.6);
  ctx.lineTo(s * 0.25, s * 1.6);
  ctx.quadraticCurveTo(s * 0.42, s * 0.3, s * 0.38, -s * 1.0 + breathe);
  ctx.closePath();
  ctx.fill();

  // Chest plate (accent panels like armor)
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, -s * 0.6);
  ctx.lineTo(0, s * 0.1);
  ctx.lineTo(s * 0.25, -s * 0.6);
  ctx.closePath();
  ctx.fill();

  // Abs / belly accent
  ctx.fillStyle = accentLight;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.6, s * 0.12, s * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belt / waist line
  ctx.fillStyle = metalColor;
  ctx.fillRect(-s * 0.28, s * 1.3, s * 0.56, s * 0.12);

  // --- Shoulders (pauldrons) ---
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(-s * 0.42, -s * 0.85, s * 0.14, s * 0.1, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.42, -s * 0.85, s * 0.14, s * 0.1, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // --- Arms (armored) ---
  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = "round";

  // Left arm
  const lElbowX = -s * 0.55;
  const lElbowY = s * 0.1 + Math.sin(armWave) * s * 0.25;
  const lHandX = -s * 0.6;
  const lHandY = lElbowY + s * 0.55;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.75);
  ctx.quadraticCurveTo(lElbowX, lElbowY, lHandX, lHandY);
  ctx.stroke();

  // Right arm
  const rElbowX = s * 0.55;
  const rElbowY = s * 0.1 + Math.sin(armWave + Math.PI) * s * 0.25;
  const rHandX = s * 0.6;
  const rHandY = rElbowY + s * 0.55;
  ctx.beginPath();
  ctx.moveTo(s * 0.42, -s * 0.75);
  ctx.quadraticCurveTo(rElbowX, rElbowY, rHandX, rHandY);
  ctx.stroke();

  // Hands (metallic fists)
  ctx.fillStyle = metalColor;
  ctx.beginPath();
  ctx.arc(lHandX, lHandY, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rHandX, rHandY, s * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // --- Neck ---
  ctx.fillStyle = metalColor;
  ctx.fillRect(-s * 0.07, -s * 1.7, s * 0.14, s * 0.7);

  // --- Head (helmet) ---
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, -s * 2.6, s * 0.32, s * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Helmet visor / face plate
  ctx.fillStyle = bodyDark;
  ctx.beginPath();
  ctx.ellipse(0, -s * 2.5, s * 0.22, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (glowing cyan circles)
  const eyeGlow = Math.sin(time * 3 + r.baseX) > 0 ? 1 : 0.7;
  ctx.fillStyle = eyeColor.replace(`${alpha}`, `${alpha * eyeGlow}`);
  ctx.beginPath();
  ctx.arc(-s * 0.1, -s * 2.55, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.1, -s * 2.55, s * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Helmet crest / top accent
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(0, -s * 2.95, s * 0.08, s * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();

  // Antenna
  ctx.strokeStyle = metalColor;
  ctx.lineWidth = s * 0.025;
  ctx.beginPath();
  ctx.moveTo(0, -s * 3.0);
  ctx.lineTo(0, -s * 3.5);
  ctx.stroke();
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(0, -s * 3.55, s * 0.04, 0, Math.PI * 2);
  ctx.fill();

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

      // Create robots scattered across the canvas
      const robotCount = Math.max(2, Math.floor((canvas.width * canvas.height) / 960000));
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

      for (const robot of robots) {
        drawRobot(ctx, robot, time, canvas.width);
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
