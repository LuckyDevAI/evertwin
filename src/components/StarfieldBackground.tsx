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

  const isRed = r.colorVariant < 0.5;
  const mainColor = isRed ? `rgba(255,5,3,${alpha})` : `rgba(5,255,3,${alpha})`;
  const lightColor = isRed ? `rgba(255,120,100,${alpha})` : `rgba(100,255,120,${alpha})`;
  const darkColor = isRed ? `rgba(180,0,0,${alpha})` : `rgba(0,180,0,${alpha})`;
  const accentColor = isRed ? `rgba(5,255,3,${alpha})` : `rgba(255,5,3,${alpha})`;
  const skinColor = `rgba(230,200,170,${alpha})`;
  const eyeWhite = `rgba(255,255,255,${alpha})`;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(rot) * 0.1);
  ctx.globalAlpha = alpha;

  // Glow aura
  const glowColor = isRed ? 'rgba(255,5,3,' : 'rgba(5,255,3,';
  ctx.shadowColor = isRed ? 'rgb(255,5,3)' : 'rgb(5,255,3)';
  ctx.shadowBlur = s * 1.2;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;

  const armWave = Math.sin(time * 2 + r.variant) * 0.3;
  const legWalk = Math.sin(time * 1.5 + r.variant) * 0.15;
  const breathe = Math.sin(time * 1.2) * s * 0.02;

  // --- Legs ---
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = s * 0.18;
  ctx.lineCap = "round";
  // Left leg
  ctx.beginPath();
  ctx.moveTo(-s * 0.15, s * 1.8);
  ctx.lineTo(-s * 0.2 + Math.sin(legWalk) * s * 0.1, s * 3.2);
  ctx.stroke();
  // Right leg
  ctx.beginPath();
  ctx.moveTo(s * 0.15, s * 1.8);
  ctx.lineTo(s * 0.2 + Math.sin(legWalk + Math.PI) * s * 0.1, s * 3.2);
  ctx.stroke();

  // Feet
  ctx.fillStyle = darkColor;
  ctx.beginPath();
  ctx.ellipse(-s * 0.2 + Math.sin(legWalk) * s * 0.1, s * 3.3, s * 0.15, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.2 + Math.sin(legWalk + Math.PI) * s * 0.1, s * 3.3, s * 0.15, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Torso ---
  ctx.fillStyle = mainColor;
  // Rounded torso
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, -s * 1.2 + breathe);
  ctx.quadraticCurveTo(-s * 0.4, s * 0.5, -s * 0.2, s * 1.8);
  ctx.lineTo(s * 0.2, s * 1.8);
  ctx.quadraticCurveTo(s * 0.4, s * 0.5, s * 0.35, -s * 1.2 + breathe);
  ctx.closePath();
  ctx.fill();

  // Chest plate / detail
  ctx.fillStyle = lightColor;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.2, s * 0.15, s * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chest glow core
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, s * 0.2, s * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // --- Arms ---
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = s * 0.14;
  ctx.lineCap = "round";

  // Left arm
  const lElbowX = -s * 0.55;
  const lElbowY = s * 0.2 + Math.sin(armWave) * s * 0.3;
  const lHandX = -s * 0.65;
  const lHandY = lElbowY + s * 0.6;
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, -s * 0.8);
  ctx.quadraticCurveTo(lElbowX, lElbowY, lHandX, lHandY);
  ctx.stroke();

  // Right arm
  const rElbowX = s * 0.55;
  const rElbowY = s * 0.2 + Math.sin(armWave + Math.PI) * s * 0.3;
  const rHandX = s * 0.65;
  const rHandY = rElbowY + s * 0.6;
  ctx.beginPath();
  ctx.moveTo(s * 0.35, -s * 0.8);
  ctx.quadraticCurveTo(rElbowX, rElbowY, rHandX, rHandY);
  ctx.stroke();

  // Hands (skin-colored circles)
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(lHandX, lHandY, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(rHandX, rHandY, s * 0.1, 0, Math.PI * 2);
  ctx.fill();

  // --- Neck ---
  ctx.fillStyle = skinColor;
  ctx.fillRect(-s * 0.08, -s * 2.0, s * 0.16, s * 0.8);

  // --- Head (rounded) ---
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.ellipse(0, -s * 3.0, s * 0.35, s * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair / helmet
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.ellipse(0, -s * 3.3, s * 0.37, s * 0.3, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-s * 0.37, -s * 3.3, s * 0.74, s * 0.15);

  // Eyes
  const eyeGlow = Math.sin(time * 3 + r.baseX) > 0 ? 1 : 0.6;
  // Eye whites
  ctx.fillStyle = eyeWhite;
  ctx.beginPath();
  ctx.ellipse(-s * 0.13, -s * 3.0, s * 0.1, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.13, -s * 3.0, s * 0.1, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pupils (glowing accent color)
  ctx.fillStyle = accentColor.replace(`${alpha}`, `${alpha * eyeGlow}`);
  ctx.beginPath();
  ctx.arc(-s * 0.13, -s * 2.95, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.13, -s * 2.95, s * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Mouth (small smile)
  ctx.strokeStyle = `rgba(180,100,80,${alpha * 0.8})`;
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.arc(0, -s * 2.7, s * 0.1, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Antenna
  ctx.strokeStyle = lightColor;
  ctx.lineWidth = s * 0.03;
  ctx.beginPath();
  ctx.moveTo(0, -s * 3.75);
  ctx.lineTo(0, -s * 4.3);
  ctx.stroke();
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, -s * 4.4, s * 0.06, 0, Math.PI * 2);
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
