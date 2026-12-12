"use client";

import { useEffect, useRef } from "react";
import { Podium } from "@/components/Podium";
import { EndOfCompHighlights } from "@/components/EndOfCompHighlights";

const COLORS = ["#ffd700", "#34e0a1", "#7c5cff", "#38bdf8", "#f43f5e"];
const GRAVITY = 0.05;
const DRAG = 0.985;

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
};

/**
 * Shown on the leaderboard once the competition's over: a looping fireworks
 * show, the winner's name in marquee lights, and a podium for the top 3.
 *
 * Deliberately NOT gated on prefers-reduced-motion — same reasoning as
 * WeightChart's line draw-in and the nudge chip animations. iOS Safari
 * reports reduced-motion whenever Low Power Mode is on, which plenty of
 * people leave on all the time for battery life, not because they want a
 * one-off end-of-competition celebration to silently never fire.
 */
export function WinnerCelebration({
  top3,
  goalAchievers,
  slacker,
}: {
  top3: { rank: number; fullName: string; percentChange: number | null }[];
  goalAchievers: { fullName: string }[];
  slacker: { fullName: string; longestGapDays: number } | null;
}) {
  const winnerName = top3[0]?.fullName ?? "";
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const sparks: Spark[] = [];
    let rafId: number | null = null;
    let launchTimeout: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    function explode(x: number, y: number) {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = 40 + Math.floor(Math.random() * 30);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
        const speed = 2 + Math.random() * 3.5;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          life: 1,
        });
      }
    }

    function tick() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vy += GRAVITY;
        s.vx *= DRAG;
        s.vy *= DRAG;
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.012;

        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.beginPath();
        ctx.fillStyle = s.color;
        ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (sparks.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function scheduleLaunch() {
      if (stopped || !canvas) return;
      launchTimeout = setTimeout(() => {
        if (!canvas) return;
        const x = canvas.width * (0.2 + Math.random() * 0.6);
        const y = canvas.height * (0.15 + Math.random() * 0.35);
        explode(x, y);
        if (rafId === null) rafId = requestAnimationFrame(tick);
        scheduleLaunch();
      }, 700 + Math.random() * 900);
    }

    scheduleLaunch();

    return () => {
      stopped = true;
      window.removeEventListener("resize", resize);
      if (launchTimeout) clearTimeout(launchTimeout);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[90]"
      />
      <div className="marquee-frame glass rounded-2xl px-6 py-8 text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-muted">The Hungry Games</p>
        <p className="animate-winner-glow mt-2 text-3xl font-bold text-gradient sm:text-4xl">
          🏆 {winnerName} wins! 🏆
        </p>
        <Podium top3={top3} />
        <EndOfCompHighlights goalAchievers={goalAchievers} slacker={slacker} />
      </div>
    </>
  );
}
