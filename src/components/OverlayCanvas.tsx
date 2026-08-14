import React, { useEffect, useRef, useState } from 'react';
import { ActionCommand } from '../types/tutor';

/**
 * Animated Overlay Canvas
 * - Shapes are drawn progressively with a visible mouse pointer cursor tracing the path
 * - Text is typed character by character
 * - Actions are queued and executed sequentially
 * 
 * Architecture: All animation logic uses refs (not state) to avoid re-renders
 * that would clear the canvas. State is only used for the cursor visual element.
 */
export const OverlayCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actionQueueRef = useRef<ActionCommand[]>([]);
  const isAnimatingRef = useRef(false);
  const cursorRef = useRef({ x: -100, y: -100 }); // Ref for animation calculations

  // State ONLY for rendering the cursor DOM element
  const [cursorState, setCursorState] = useState<{ x: number; y: number; visible: boolean }>({
    x: -100, y: -100, visible: false,
  });

  /** Update cursor position (both ref for calculations and state for rendering) */
  const updateCursor = (x: number, y: number, visible: boolean) => {
    cursorRef.current.x = x;
    cursorRef.current.y = y;
    setCursorState({ x, y, visible });
  };

  const hideCursor = () => {
    setCursorState(prev => ({ ...prev, visible: false }));
  };

  // ─── Animation Helpers (all use refs, no state deps) ───

  /** Smoothly move the drawing cursor to a target position */
  const animateCursorTo = (targetX: number, targetY: number, durationMs: number = 400): Promise<void> => {
    return new Promise((resolve) => {
      const startX = cursorRef.current.x < 0 ? targetX : cursorRef.current.x;
      const startY = cursorRef.current.y < 0 ? targetY : cursorRef.current.y;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const cx = startX + (targetX - startX) * ease;
        const cy = startY + (targetY - startY) * ease;
        updateCursor(cx, cy, true);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };

  /** Draw a line progressively with the cursor tracing it */
  const animateLine = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, durationMs: number = 800): Promise<void> => {
    return new Promise((resolve) => {
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const cx = x1 + (x2 - x1) * ease;
        const cy = y1 + (y2 - y1) * ease;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        updateCursor(cx, cy, true);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };

  /** Draw a circle arc progressively with cursor tracing */
  const animateCircle = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string, durationMs: number = 1000): Promise<void> => {
    return new Promise((resolve) => {
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const currentAngle = t * 2 * Math.PI;

        const curX = cx + radius * Math.cos(currentAngle - Math.PI / 2);
        const curY = cy + radius * Math.sin(currentAngle - Math.PI / 2);

        ctx.beginPath();
        ctx.arc(cx, cy, radius, -Math.PI / 2, currentAngle - Math.PI / 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;

        updateCursor(curX, curY, true);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };

  /** Draw a rectangle by tracing its perimeter */
  const animateRectangle = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, fill: boolean = false, durationMs: number = 1000): Promise<void> => {
    return new Promise((resolve) => {
      const perimeter = 2 * (w + h);
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const dist = t * perimeter;

        let curX = x, curY = y;
        if (dist <= w) {
          curX = x + dist; curY = y;
        } else if (dist <= w + h) {
          curX = x + w; curY = y + (dist - w);
        } else if (dist <= 2 * w + h) {
          curX = x + w - (dist - w - h); curY = y + h;
        } else {
          curX = x; curY = y + h - (dist - 2 * w - h);
        }

        ctx.beginPath();
        ctx.moveTo(x, y);
        if (dist >= w) { ctx.lineTo(x + w, y); } else { ctx.lineTo(x + dist, y); }
        if (dist > w) {
          if (dist >= w + h) { ctx.lineTo(x + w, y + h); } else { ctx.lineTo(x + w, y + (dist - w)); }
        }
        if (dist > w + h) {
          if (dist >= 2 * w + h) { ctx.lineTo(x, y + h); } else { ctx.lineTo(x + w - (dist - w - h), y + h); }
        }
        if (dist > 2 * w + h) {
          ctx.lineTo(x, y + h - (dist - 2 * w - h));
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = fill ? 1.5 : 3;
        ctx.lineCap = 'round';
        ctx.stroke();

        if (fill) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.2;
          ctx.fillRect(x, y, w * Math.min(t * 1.5, 1), h * Math.min(t * 1.5, 1));
          ctx.globalAlpha = 1;
        }

        updateCursor(curX, curY, true);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };

  /** Draw an arrow (line + arrowhead) with cursor tracing */
  const animateArrow = async (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, durationMs: number = 800): Promise<void> => {
    await animateLine(ctx, x1, y1, x2, y2, color, durationMs * 0.8);

    const headLength = 16;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLength * Math.cos(angle - Math.PI / 6), y2 - headLength * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLength * Math.cos(angle + Math.PI / 6), y2 - headLength * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  /** Draw a triangle by tracing between 3 vertices */
  const animateTriangle = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, color: string, durationMs: number = 1000): Promise<void> => {
    return new Promise((resolve) => {
      const p1p2 = Math.hypot(x2 - x1, y2 - y1);
      const p2p3 = Math.hypot(x3 - x2, y3 - y2);
      const p3p1 = Math.hypot(x1 - x3, y1 - y3);
      const perimeter = p1p2 + p2p3 + p3p1;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(elapsed / durationMs, 1);
        const dist = t * perimeter;

        let curX = x1, curY = y1;
        if (dist <= p1p2) {
          const ratio = dist / (p1p2 || 1);
          curX = x1 + (x2 - x1) * ratio;
          curY = y1 + (y2 - y1) * ratio;
        } else if (dist <= p1p2 + p2p3) {
          const ratio = (dist - p1p2) / (p2p3 || 1);
          curX = x2 + (x3 - x2) * ratio;
          curY = y2 + (y3 - y2) * ratio;
        } else {
          const ratio = (dist - p1p2 - p2p3) / (p3p1 || 1);
          curX = x3 + (x1 - x3) * ratio;
          curY = y3 + (y1 - y3) * ratio;
        }

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        if (dist >= p1p2) {
          ctx.lineTo(x2, y2);
        } else {
          ctx.lineTo(x1 + (x2 - x1) * (dist / (p1p2 || 1)), y1 + (y2 - y1) * (dist / (p1p2 || 1)));
        }

        if (dist > p1p2) {
          if (dist >= p1p2 + p2p3) {
            ctx.lineTo(x3, y3);
          } else {
            const r = (dist - p1p2) / (p2p3 || 1);
            ctx.lineTo(x2 + (x3 - x2) * r, y2 + (y3 - y2) * r);
          }
        }

        if (dist > p1p2 + p2p3) {
          const r = (dist - p1p2 - p2p3) / (p3p1 || 1);
          ctx.lineTo(x3 + (x1 - x3) * r, y3 + (y1 - y3) * r);
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;

        updateCursor(curX, curY, true);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });
  };

  /** Type text character by character */
  const animateText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, charDelayMs: number = 25): Promise<void> => {
    return new Promise((resolve) => {
      ctx.font = '700 20px Inter, system-ui, sans-serif';
      const fullWidth = ctx.measureText(text).width;
      const paddingX = 14;
      const pillWidth = fullWidth + (paddingX * 2);
      const pillHeight = 38;
      const pillX = x - paddingX;
      const pillY = y - 26;

      let charIndex = 0;
      const typeNext = () => {
        if (charIndex <= text.length) {
          const partial = text.substring(0, charIndex);

          ctx.save();
          // Solid background pill to cover previous text frame cleanly
          ctx.fillStyle = '#0f172a'; // Opaque dark slate background
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.shadowColor = color;
          ctx.shadowBlur = 8;

          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 10);
          } else {
            ctx.rect(pillX, pillY, pillWidth, pillHeight);
          }
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Draw typed text so far
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 20px Inter, system-ui, sans-serif';
          ctx.fillText(partial, x, y);

          // Blinking cursor bar while typing
          const partialWidth = ctx.measureText(partial).width;
          if (charIndex < text.length) {
            ctx.fillStyle = color;
            ctx.fillRect(x + partialWidth + 2, pillY + 8, 2, pillHeight - 16);
          }

          ctx.restore();

          updateCursor(x + partialWidth + 6, y, true);
          charIndex++;
          setTimeout(typeNext, charDelayMs);
        } else {
          // Final clean render of complete text (no cursor bar)
          ctx.save();
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.shadowColor = color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 10);
          } else {
            ctx.rect(pillX, pillY, pillWidth, pillHeight);
          }
          ctx.fill();
          ctx.stroke();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 20px Inter, system-ui, sans-serif';
          ctx.fillText(text, x, y);
          ctx.restore();

          resolve();
        }
      };

      updateCursor(x, y, true);
      setTimeout(typeNext, 100);
    });
  };

  // ─── Action Queue Processor ───

  const processQueue = async () => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    const canvas = canvasRef.current;
    if (!canvas) { isAnimatingRef.current = false; return; }
    const ctx = canvas.getContext('2d');
    if (!ctx) { isAnimatingRef.current = false; return; }

    while (actionQueueRef.current.length > 0) {
      const action = actionQueueRef.current.shift()!;
      const color = action.color || '#38bdf8';

      try {
        switch (action.type) {
          case 'circle': {
            const cx = action.x ?? canvas.width / 2;
            const cy = action.y ?? canvas.height / 2;
            const r = action.radius ?? 80;
            await animateCursorTo(cx, cy - r, 400);
            await animateCircle(ctx, cx, cy, r, color, action.duration ?? 1000);
            break;
          }
          case 'line': {
            const x1 = action.x ?? 100;
            const y1 = action.y ?? 100;
            const x2 = action.x2 ?? x1 + 200;
            const y2 = action.y2 ?? y1;
            await animateCursorTo(x1, y1, 400);
            await animateLine(ctx, x1, y1, x2, y2, color, action.duration ?? 800);
            break;
          }
          case 'arrow': {
            const ax1 = action.x ?? 150;
            const ay1 = action.y ?? 150;
            const ax2 = action.x2 ?? ax1 + 140;
            const ay2 = action.y2 ?? ay1 + 100;
            await animateCursorTo(ax1, ay1, 400);
            await animateArrow(ctx, ax1, ay1, ax2, ay2, color, action.duration ?? 800);
            break;
          }
          case 'rectangle': {
            const rx = action.x ?? 200;
            const ry = action.y ?? 200;
            const rw = action.width ?? 180;
            const rh = action.height ?? 100;
            await animateCursorTo(rx, ry, 400);
            await animateRectangle(ctx, rx, ry, rw, rh, color, false, action.duration ?? 1000);
            break;
          }
          case 'triangle': {
            const tx1 = action.x ?? 200;
            const ty1 = action.y ?? 350;
            const tx2 = action.x2 ?? tx1 + 100;
            const ty2 = action.y2 ?? ty1 - 150;
            const tx3 = action.x3 ?? tx1 + 200;
            const ty3 = action.y3 ?? ty1;
            await animateCursorTo(tx1, ty1, 400);
            await animateTriangle(ctx, tx1, ty1, tx2, ty2, tx3, ty3, color, action.duration ?? 1000);
            break;
          }
          case 'highlight': {
            const hx = action.x ?? 200;
            const hy = action.y ?? 200;
            const hw = action.width ?? 220;
            const hh = action.height ?? 50;
            await animateCursorTo(hx, hy, 400);
            await animateRectangle(ctx, hx, hy, hw, hh, color, true, action.duration ?? 800);
            break;
          }
          case 'text': {
            const tx = action.x ?? 200;
            const ty = action.y ?? 200;
            const content = action.content || 'AI Tutor Note';
            await animateCursorTo(tx, ty, 400);
            await animateText(ctx, content, tx, ty, color, 45);
            break;
          }
          case 'cursor_move': {
            if (action.x !== undefined && action.y !== undefined) {
              await animateCursorTo(action.x, action.y, action.duration ?? 600);
            }
            break;
          }
          case 'clear': {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            break;
          }
          default:
            break;
        }
      } catch (err) {
        console.error('Animation error:', err);
      }

      // Pause between actions
      await new Promise(r => setTimeout(r, 200));
    }

    // Hide cursor after done
    setTimeout(hideCursor, 2000);
    isAnimatingRef.current = false;
  };

  // ─── Setup (runs ONCE — empty deps) ───

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set initial canvas size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // Resize handler — only runs on actual window resize, NOT state changes
    const handleResize = () => {
      if (canvasRef.current) {
        // Save current canvas content before resize
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvasRef.current.width;
        tempCanvas.height = canvasRef.current.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (tempCtx) {
          tempCtx.drawImage(canvasRef.current, 0, 0);
        }

        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;

        // Restore canvas content after resize
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.drawImage(tempCanvas, 0, 0);
        }
      }
    };

    window.addEventListener('resize', handleResize);

    // Register overlay IPC listeners (once with cleanup)
    let cleanupDraw: (() => void) | undefined;
    let cleanupClear: (() => void) | undefined;
    let cleanupMove: (() => void) | undefined;

    if (window.overlayAPI) {
      cleanupDraw = window.overlayAPI.onDrawAction((action: ActionCommand) => {
        // Queue deduplication: avoid adding identical consecutive action commands
        const lastAction = actionQueueRef.current[actionQueueRef.current.length - 1];
        if (
          lastAction &&
          lastAction.type === action.type &&
          lastAction.content === action.content &&
          lastAction.x === action.x &&
          lastAction.y === action.y
        ) {
          return;
        }

        actionQueueRef.current.push(action);
        processQueue();
      });

      cleanupClear = window.overlayAPI.onClearCanvas(() => {
        actionQueueRef.current = [];
        isAnimatingRef.current = false;
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
        hideCursor();
      });

      cleanupMove = window.overlayAPI.onMoveTeachingCursor((data) => {
        updateCursor(data.x, data.y, true);
        setTimeout(hideCursor, 3500);
      });
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (cleanupDraw) cleanupDraw();
      if (cleanupClear) cleanupClear();
      if (cleanupMove) cleanupMove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', pointerEvents: 'none' }}>
      {/* 2D Canvas Layer */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
        }}
      />

      {/* Mouse Pointer Cursor — arrow shape with glow */}
      {cursorState.visible && (
        <div
          style={{
            position: 'absolute',
            left: cursorState.x,
            top: cursorState.y,
            width: 28,
            height: 34,
            transform: 'translate(-2px, -1px)',
            transition: 'left 0.04s linear, top 0.04s linear',
            pointerEvents: 'none',
            zIndex: 99999,
            filter: 'drop-shadow(0 0 8px rgba(56, 189, 248, 0.8)) drop-shadow(0 0 20px rgba(56, 189, 248, 0.4))',
          }}
        >
          <svg
            width="28"
            height="34"
            viewBox="0 0 28 34"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M2 1L2 26L8.5 19.5L14 31L18 29L12.5 17.5L21 17.5L2 1Z"
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}
    </div>
  );
};
