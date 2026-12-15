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

    // Draw the dim background once per resize. Only the falling trails change.
    const backdrop = document.createElement("canvas");
    const base = backdrop.getContext("2d");
    if (!base) return;
    let streams: { head: number; speed: number; trail: string[] }[] = [];
    let rows = 0;

    function randomStream(head: number) {
      return {
        head,
        speed: 0.3 + Math.random() * 0.6,
        trail: Array.from({ length: 9 + Math.floor(Math.random() * 19) }, glyph),
      };
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.globalAlpha = 1;
      ctx.drawImage(backdrop, 0, 0, canvas.clientWidth, canvas.clientHeight);
      streams.forEach((stream, column) => {
        stream.head += stream.speed;
        const row = Math.floor(stream.head);
        if (row > rows + stream.trail.length) {
          streams[column] = randomStream(-Math.random() * 24);
          return;
        }
        // Keep each glyph in place as the highlight travels down the column.
        for (let i = 0; i < stream.trail.length; i++) {
          const y = row - i;
          if (y < 0 || y >= rows) continue;
          ctx.fillStyle = i === 0 ? "#99fff5" : "#51e9ce";
          ctx.globalAlpha = 0.06 + 0.34 * (1 - i / stream.trail.length) ** 2;
          const x = column * cell;
          ctx.clearRect(x, y * cell, cell, cell);
          ctx.fillText(stream.trail[y % stream.trail.length], x + 1, y * cell + 13);
        }
      });
    };

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = backdrop.width = Math.round(width * scale);
      canvas.height = backdrop.height = Math.round(height * scale);
      for (const context of [ctx, base]) {
        context.scale(scale, scale);
        context.font = "13px monospace";
      }
      rows = Math.ceil(height / cell);
      const columns = Math.ceil(width / cell);
      base.fillStyle = "#51e9ce";
      for (let x = 0; x < columns; x++) {
        for (let y = 0; y < rows; y++) {
          if (Math.random() < 0.48) continue;
          base.globalAlpha = 0.035 + Math.random() * 0.05;
          base.fillText(glyph(), x * cell + 1, y * cell + 13);
        }
      }
      streams = Array.from({ length: columns }, () => randomStream(Math.random() * (rows + 35) - 16));
      draw();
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
