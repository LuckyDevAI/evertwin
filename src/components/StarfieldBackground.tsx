import { useEffect, useRef } from "react";

interface Robot {
  x: number; y: number;
  vx: number; vy: number;
  size: number; opacity: number;
  color1: string; color2: string; color3: string;
  armPhase: number; legPhase: number;
  walkSpeed: number;
}

const ROBOT_PALETTES = [
  { c1: "hsl(0, 100%, 50%)",   c2: "hsl(120, 100%, 50%)",  c3: "hsl(0, 85%, 40%)" },    // red/green vivid
  { c1: "hsl(120, 100%, 50%)", c2: "hsl(0, 100%, 50%)",    c3: "hsl(120, 85%, 35%)" },   // green/red vivid
  { c1: "hsl(50, 95%, 55%)",   c2: "hsl(0, 100%, 50%)",    c3: "hsl(50, 80%, 45%)" },    // yellow/red
  { c1: "hsl(0, 100%, 50%)",   c2: "hsl(45, 95%, 60%)",    c3: "hsl(0, 70%, 40%)" },     // red/gold
  { c1: "hsl(120, 100%, 50%)", c2: "hsl(45, 95%, 55%)",    c3: "hsl(120, 70%, 35%)" },   // green/gold
];

const drawRobot = (ctx: CanvasRenderingContext2D, r: Robot, time: number) => {
  const s = r.size;
  const walkCycle = time * r.walkSpeed * 4;
  const armSwing = Math.sin(walkCycle) * 0.5;
  const legSwing = Math.sin(walkCycle) * 0.4;
  const bounce = Math.abs(Math.sin(walkCycle)) * s * 0.05;

  ctx.save();
  ctx.translate(r.x, r.y - bounce);
  ctx.scale(1, 10);
  ctx.globalAlpha = r.opacity;

  // Determine facing direction
  const facingRight = r.vx >= 0;
  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // Legs
  ctx.strokeStyle = r.color3;
  ctx.lineWidth = s * 0.12;
  ctx.lineCap = "round";
  // Left leg
  ctx.beginPath();
  ctx.moveTo(-s * 0.12, s * 0.35);
  ctx.lineTo(-s * 0.12 + Math.sin(legSwing) * s * 0.15, s * 0.7);
  ctx.stroke();
  // Right leg
  ctx.beginPath();
  ctx.moveTo(s * 0.12, s * 0.35);
  ctx.lineTo(s * 0.12 + Math.sin(-legSwing) * s * 0.15, s * 0.7);
  ctx.stroke();

  // Feet
  ctx.fillStyle = r.color2;
  ctx.fillRect(-s * 0.12 + Math.sin(legSwing) * s * 0.15 - s * 0.06, s * 0.67, s * 0.14, s * 0.06);
  ctx.fillRect(s * 0.12 + Math.sin(-legSwing) * s * 0.15 - s * 0.06, s * 0.67, s * 0.14, s * 0.06);

  // Body (torso)
  ctx.fillStyle = r.color1;
  const bodyX = -s * 0.25;
  const bodyY = -s * 0.05;
  const bodyW = s * 0.5;
  const bodyH = s * 0.42;
  ctx.beginPath();
  ctx.moveTo(bodyX + s * 0.05, bodyY);
  ctx.lineTo(bodyX + bodyW - s * 0.05, bodyY);
  ctx.quadraticCurveTo(bodyX + bodyW, bodyY, bodyX + bodyW, bodyY + s * 0.05);
  ctx.lineTo(bodyX + bodyW, bodyY + bodyH - s * 0.05);
  ctx.quadraticCurveTo(bodyX + bodyW, bodyY + bodyH, bodyX + bodyW - s * 0.05, bodyY + bodyH);
  ctx.lineTo(bodyX + s * 0.05, bodyY + bodyH);
  ctx.quadraticCurveTo(bodyX, bodyY + bodyH, bodyX, bodyY + bodyH - s * 0.05);
  ctx.lineTo(bodyX, bodyY + s * 0.05);
  ctx.quadraticCurveTo(bodyX, bodyY, bodyX + s * 0.05, bodyY);
  ctx.fill();

  // Belt / mid detail
  ctx.fillStyle = r.color2;
  ctx.fillRect(-s * 0.22, s * 0.18, s * 0.44, s * 0.08);

  // Chest emblem (circle)
  ctx.fillStyle = r.color2;
  ctx.beginPath();
  ctx.arc(0, s * 0.08, s * 0.07, 0, Math.PI * 2);
  ctx.fill();

  // Arms
  ctx.strokeStyle = r.color1;
  ctx.lineWidth = s * 0.1;
  // Left arm
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, s * 0.02);
  ctx.lineTo(-s * 0.38, s * 0.02 + Math.sin(-armSwing) * s * 0.25);
  ctx.stroke();
  // Left hand
  ctx.fillStyle = r.color2;
  ctx.beginPath();
  ctx.arc(-s * 0.38, s * 0.02 + Math.sin(-armSwing) * s * 0.25, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  // Right arm
  ctx.beginPath();
  ctx.strokeStyle = r.color1;
  ctx.moveTo(s * 0.28, s * 0.02);
  ctx.lineTo(s * 0.38, s * 0.02 + Math.sin(armSwing) * s * 0.25);
  ctx.stroke();
  // Right hand
  ctx.fillStyle = r.color2;
  ctx.beginPath();
  ctx.arc(s * 0.38, s * 0.02 + Math.sin(armSwing) * s * 0.25, s * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = r.color1;
  ctx.beginPath();
  ctx.arc(0, -s * 0.22, s * 0.18, 0, Math.PI * 2);
  ctx.fill();

  // Head accent (top circle/sensor)
  ctx.fillStyle = r.color2;
  ctx.beginPath();
  ctx.arc(0, -s * 0.38, s * 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (glowing)
  const eyeBlink = Math.sin(time * 3 + r.x) > 0.95 ? 0 : 1;
  ctx.fillStyle = `hsla(190, 100%, 85%, ${r.opacity * eyeBlink})`;
  ctx.beginPath();
  ctx.arc(-s * 0.07, -s * 0.22, s * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.07, -s * 0.22, s * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Eye glow
  if (eyeBlink) {
    ctx.shadowColor = "hsla(190, 100%, 70%, 0.8)";
    ctx.shadowBlur = s * 0.15;
    ctx.fillStyle = `hsla(190, 100%, 90%, ${r.opacity * 0.6})`;
    ctx.beginPath();
    ctx.arc(-s * 0.07, -s * 0.22, s * 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.07, -s * 0.22, s * 0.025, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Ear pieces
  ctx.fillStyle = r.color2;
  ctx.beginPath();
  ctx.arc(-s * 0.18, -s * 0.22, s * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.18, -s * 0.22, s * 0.04, 0, Math.PI * 2);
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

      const robotCount = Math.max(1, Math.floor((canvas.width * canvas.height) / 1200000));
      const palette = ROBOT_PALETTES;
      robots = Array.from({ length: robotCount }, () => {
        const p = palette[Math.floor(Math.random() * palette.length)];
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.3 + Math.random() * 0.6;
        return {
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 22 + Math.random() * 18,
          opacity: 0.7 + Math.random() * 0.25,
          color1: p.c1, color2: p.c2, color3: p.c3,
          armPhase: Math.random() * Math.PI * 2,
          legPhase: Math.random() * Math.PI * 2,
          walkSpeed: speed,
        };
      });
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

      // Move and draw robots
      for (const robot of robots) {
        robot.x += robot.vx;
        robot.y += robot.vy;

        // Wrap around edges
        if (robot.x > canvas.width + 50) robot.x = -50;
        if (robot.x < -50) robot.x = canvas.width + 50;
        if (robot.y > canvas.height + 50) robot.y = -50;
        if (robot.y < -50) robot.y = canvas.height + 50;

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
