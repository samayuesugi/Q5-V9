import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/theme";

export function AnimatedBackground() {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (theme !== "dark") return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);
    resize();

    const particleColors = ["#7C6FA0", "#A89CC8", "#9B8BBF"];
    const shootingStarColor = (a: number) => `rgba(168,156,200,${a * 0.7})`;

    const particles = Array.from({ length: 160 }, () => {
      const depth = 0.1 + Math.random() * 0.9;
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        radius: depth * 2.0 + 0.2,
        color: particleColors[Math.floor(Math.random() * particleColors.length)],
        opacity: Math.random(),
        speed: Math.random() * 0.018 + 0.004,
        direction: Math.random() > 0.5 ? 1 : -1,
        depth,
      };
    });

    let tMX = canvas.width / 2, tMY = canvas.height / 2;
    let cMX = canvas.width / 2, cMY = canvas.height / 2;
    const onMove = (e: MouseEvent) => { tMX = e.clientX; tMY = e.clientY; };
    window.addEventListener("mousemove", onMove);

    let ss = { x: 0, y: 0, progress: 0, active: false };

    const draw = () => {
      cMX += (tMX - cMX) * 0.06;
      cMY += (tMY - cMY) * 0.06;
      const cx = canvas.width / 2, cy = canvas.height / 2;
      const nx = (cMX - cx) / cx, ny = (cMY - cy) / cy;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p) => {
        p.opacity += p.speed * p.direction;
        if (p.opacity >= 1) p.direction = -1;
        if (p.opacity <= 0.2) p.direction = 1;
        ctx.beginPath();
        ctx.arc(p.x + nx * 28 * p.depth, p.y + ny * 28 * p.depth, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      if (!ss.active && Math.random() < 0.004) {
        ss = { x: Math.random() * canvas.width * 0.7, y: Math.random() * canvas.height * 0.5, progress: 0, active: true };
      }
      if (ss.active) {
        ss.progress += 4;
        const len = 120;
        const alpha = Math.max(0, 1 - ss.progress / len);
        ctx.beginPath();
        ctx.moveTo(ss.x + ss.progress, ss.y + ss.progress * 0.2);
        ctx.lineTo(ss.x + ss.progress - len * 0.6, ss.y + (ss.progress - len * 0.6) * 0.2);
        ctx.strokeStyle = shootingStarColor(alpha);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (ss.progress > len + 60) ss.active = false;
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(animId);
    };
  }, [theme]);

  if (theme !== "dark") {
    return <div className="fixed inset-0 z-[-1] pointer-events-none" style={{ background: "#ffffff" }} />;
  }

  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none" style={{ background: "#000000" }}>
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}
