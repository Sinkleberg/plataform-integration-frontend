// src/components/PulsarCanvas.tsx
import { useEffect, useRef } from 'react';

interface PulsarCanvasProps {
  darkMode?: boolean;
  compact?: boolean;
  highlightIndex?: number | null;
}

/**
 * Plot cientifico em linhas capilares inspirado na capa Factory Records.
 * Representa o despacho assincrono de eventos em camadas sobrepostas.
 */
export function PulsarCanvas({
  darkMode = true,
  compact = false,
  highlightIndex = null,
}: PulsarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;

    const rows = compact ? 14 : 28;
    const width = 920;
    const height = compact ? 150 : 300;
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const drawFrame = (timePhase: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);

      const bgColor = darkMode ? '#0D0E10' : '#F4F3EE';
      const strokeBase = darkMode ? 'rgba(244, 244, 242, 0.78)' : 'rgba(17, 18, 20, 0.8)';
      const strokeMuted = darkMode ? 'rgba(244, 244, 242, 0.25)' : 'rgba(17, 18, 20, 0.22)';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      const padX = 16;
      const topOffset = compact ? 28 : 54;
      const usableHeight = height - topOffset - 16;
      const stepY = usableHeight / rows;
      const samples = 130;
      const stepX = (width - padX * 2) / samples;

      for (let r = 0; r < rows; r += 1) {
        const baselineY = topOffset + r * stepY;
        const isHighlighted = highlightIndex !== null && r % 5 === highlightIndex;

        ctx.beginPath();
        for (let i = 0; i <= samples; i += 1) {
          const x = padX + i * stepX;
          const norm = (i / samples) * 2 - 1; // -1..1
          const envelope = Math.exp(-Math.pow(norm * 3.1, 2));

          // Multi-peak deterministic pulse with gentle phase drift
          const p1 = Math.sin(norm * 19 + r * 0.9 + timePhase) * 0.5 + 0.5;
          const p2 = Math.cos(norm * 31 - r * 1.4 + timePhase * 0.7) * 0.5 + 0.5;
          const ridge = Math.pow(p1 * 0.65 + p2 * 0.35, 2.2);
          const harmonic = Math.sin((r * 0.45 + norm * 8) * Math.PI) * 0.15 + 0.85;
          const amplitude = envelope * ridge * harmonic * (compact ? 26 : 54);
          const y = baselineY - amplitude;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        // Fill underneath to occlude previous traces cleanly
        ctx.lineTo(width - padX, baselineY + 24);
        ctx.lineTo(padX, baselineY + 24);
        ctx.closePath();
        ctx.fillStyle = bgColor;
        ctx.fill();

        // Stroke the ridge line alone
        ctx.beginPath();
        for (let i = 0; i <= samples; i += 1) {
          const x = padX + i * stepX;
          const norm = (i / samples) * 2 - 1;
          const envelope = Math.exp(-Math.pow(norm * 3.1, 2));
          const p1 = Math.sin(norm * 19 + r * 0.9 + timePhase) * 0.5 + 0.5;
          const p2 = Math.cos(norm * 31 - r * 1.4 + timePhase * 0.7) * 0.5 + 0.5;
          const ridge = Math.pow(p1 * 0.65 + p2 * 0.35, 2.2);
          const harmonic = Math.sin((r * 0.45 + norm * 8) * Math.PI) * 0.15 + 0.85;
          const amplitude = envelope * ridge * harmonic * (compact ? 26 : 54);
          const y = baselineY - amplitude;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        ctx.strokeStyle =
          highlightIndex !== null ? (isHighlighted ? strokeBase : strokeMuted) : strokeBase;
        ctx.lineWidth = isHighlighted ? 1.75 : 1.05;
        ctx.stroke();
      }

      ctx.restore();
    };

    drawFrame(0);

    if (prefersReduced) {
      return undefined;
    }

    const tick = () => {
      phase += 0.008;
      drawFrame(phase);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [darkMode, compact, highlightIndex]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Diagrama de despacho assíncrono Solid Queue"
      className="w-full h-auto block select-none"
    />
  );
}
