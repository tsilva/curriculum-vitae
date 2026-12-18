"use client";

import { useEffect, useRef } from "react";
import styles from "./Hero.module.css";

const chars = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF";
const cell = 16;
const glyph = () => chars[Math.floor(Math.random() * chars.length)];

export function MatrixRain({ running }: { running: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const step = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Keep the dim glyphs, not a second full-resolution canvas. Each trail
    // advances at most one row per tick, exposing just one backdrop cell.
    let backdrop: ({ char: string; alpha: number } | null)[][] = [];
    let streams: { head: number; speed: number; trail: string[] }[] = [];
    let rows = 0;

    function randomStream(head: number) {
      return {
        head,
        speed: 0.3 + Math.random() * 0.6,
        trail: Array.from({ length: 9 + Math.floor(Math.random() * 19) }, glyph),
      };
    }

    const draw = (initial = false) => {
      streams.forEach((stream, column) => {
        const previous = Math.floor(stream.head);
        stream.head += stream.speed;
        const row = Math.floor(stream.head);
        if (!initial && row === previous) return;
        if (row > rows + stream.trail.length) {
          streams[column] = randomStream(-Math.random() * 24);
          return;
        }
        const x = column * cell;
        const tail = row - stream.trail.length;
        const first = Math.max(0, tail);
        const last = Math.min(row, rows - 1);
        if (first > last) return;
        ctx.clearRect(x, first * cell, cell, (last - first + 1) * cell);
        const exposed = backdrop[column][tail];
        if (exposed) {
          ctx.fillStyle = "#51e9ce";
          ctx.globalAlpha = exposed.alpha;
          ctx.fillText(exposed.char, x + 1, tail * cell + 13);
        }
        // Keep each glyph in place as the highlight travels down the column.
        for (let y = last; y > tail && y >= 0; y--) {
          const i = row - y;
          ctx.fillStyle = i === 0 ? "#99fff5" : "#51e9ce";
          ctx.globalAlpha = 0.06 + 0.34 * (1 - i / stream.trail.length) ** 2;
          ctx.fillText(stream.trail[y % stream.trail.length], x + 1, y * cell + 13);
        }
      });
    };

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      // Align cell boundaries to device pixels for partial clears at fractional zoom.
      const scale = Math.round(Math.min(window.devicePixelRatio, 2) * cell) / cell;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.scale(scale, scale);
      ctx.font = "13px monospace";
      rows = Math.ceil(height / cell);
      const columns = Math.ceil(width / cell);
      ctx.fillStyle = "#51e9ce";
      backdrop = Array.from({ length: columns }, (_, x) =>
        Array.from({ length: rows }, (_, y) => {
          if (Math.random() < 0.48) return null;
          const alpha = 0.035 + Math.random() * 0.05;
          const char = glyph();
          ctx.globalAlpha = alpha;
          ctx.fillText(char, x * cell + 1, y * cell + 13);
          return { char, alpha };
        })
      );
      streams = Array.from({ length: columns }, () => randomStream(Math.random() * (rows + 35) - 16));
      draw(true);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    step.current = draw;
    return () => {
      observer.disconnect();
      step.current = null;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => step.current?.(), 100);
    return () => window.clearInterval(timer);
  }, [running]);

  return <canvas ref={canvasRef} className={styles.rain} aria-hidden="true" />;
}
