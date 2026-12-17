import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SceneId } from '../config/tripData';

export interface MovementInput {
  dx: number;
  dz: number;
}

interface ControlsHUDProps {
  scene: SceneId;
  inputRef: React.MutableRefObject<MovementInput>;
  showJoystick: boolean;
  actionLabel?: string | null;
  onAction?: () => void;
  secondaryActionLabel?: string | null;
  onSecondaryAction?: () => void;
  canCarry?: boolean;
  isCarrying?: boolean;
  onToggleCarry?: () => void;
  isHugging?: boolean;
  onToggleHug?: () => void;
  nextLabel?: string | null;
  onNext?: () => void;
  hintText?: string | null;
}

export function ControlsHUD({
  scene,
  inputRef,
  showJoystick,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  canCarry = false,
  isCarrying = false,
  onToggleCarry,
  isHugging = false,
  onToggleHug,
  nextLabel,
  onNext,
  hintText,
}: ControlsHUDProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);
  const keysPressed = useRef<Set<string>>(new Set());

  useEffect(() => {
    const syncKeyboard = () => {
      if (activePointerId.current !== null) return;
      const k = keysPressed.current;
      let dx = 0;
      let dz = 0;
      if (k.has('KeyA') || k.has('ArrowLeft')) dx -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) dx += 1;
      if (k.has('KeyW') || k.has('ArrowUp')) dz -= 1;
      if (k.has('KeyS') || k.has('ArrowDown')) dz += 1;
      const len = Math.hypot(dx, dz);
      if (len > 1) {
        dx /= len;
        dz /= len;
      }
      inputRef.current.dx = dx;
      inputRef.current.dz = dz;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        keysPressed.current.add(e.code);
        syncKeyboard();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.code);
      syncKeyboard();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      inputRef.current.dx = 0;
      inputRef.current.dz = 0;
    };
  }, [inputRef, scene]);

  const updateJoystick = (clientX: number, clientY: number) => {
    if (!padRef.current) return;
    const rect = padRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    let vx = clientX - cx;
    let vy = clientY - cy;
    const dist = Math.hypot(vx, vy);
    if (dist > maxR) {
      vx = (vx / dist) * maxR;
      vy = (vy / dist) * maxR;
    }

    setKnob({ x: vx, y: vy });
    inputRef.current.dx = vx / maxR;
    inputRef.current.dz = vy / maxR;
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0 });
    inputRef.current.dx = 0;
    inputRef.current.dz = 0;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
      {hintText && (
        <div className="mx-auto flex items-center gap-1.5 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-4 py-1.5 text-xs font-bold text-[#1f2740] shadow-[0_6px_20px_rgba(31,39,64,0.12)] backdrop-blur-md">
          <Heart className="h-3.5 w-3.5 fill-[#d96b70] text-[#d96b70]" />
          <span>{hintText}</span>
        </div>
      )}

      <div className="flex items-end justify-between gap-4">
        {/* Left: Cute Pastel Touch Joystick */}
        {showJoystick ? (
          <div className="pointer-events-auto flex flex-col items-start gap-1.5">
            <div
              ref={padRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                activePointerId.current = e.pointerId;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (activePointerId.current === e.pointerId) {
                  updateJoystick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={resetJoystick}
              onPointerCancel={resetJoystick}
              className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-[#e4bdb3] bg-[#fffaf0]/85 shadow-[0_8px_24px_rgba(31,39,64,0.14)] backdrop-blur-md"
              aria-label="Movement joystick"
            >
              <div className="h-16 w-16 rounded-full border-2 border-dashed border-[#e4bdb3]" />
              <div
                className="absolute h-11 w-11 rounded-full border-2 border-[#fffaf0] bg-[#d96b70] shadow-md"
                style={{
                  transform: `translate(${knob.x}px, ${knob.y}px)`,
                }}
              />
            </div>
            <span className="hidden rounded-full bg-[#fffaf0]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#4a5372] sm:inline-block">
              WASD / Arrow keys or drag stick
            </span>
          </div>
        ) : (
          <div />
        )}

        {/* Right: Storybook Action Pills + Carry Her + Next Stop */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="flex items-center gap-2 rounded-full border-b-4 border-[#87322b] bg-[#c44b55] px-5 py-3 text-sm font-extrabold text-[#fffaf0] shadow-[0_10px_25px_rgba(162,55,64,0.3)] transition hover:bg-[#a23740] active:translate-y-0.5"
            >
              <Sparkles className="h-4 w-4" />
              <span>{actionLabel}</span>
            </button>
          )}

          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="flex items-center gap-2 rounded-full border-b-4 border-[#6d4c9e] bg-[#8b6bb8] px-5 py-2.5 text-sm font-extrabold text-[#fffaf0] shadow-md transition hover:bg-[#7556a3] active:translate-y-0.5"
            >
              <Heart className="h-4 w-4 fill-[#fffaf0]" />
              <span>{secondaryActionLabel}</span>
            </button>
          )}

          {canCarry && (onToggleCarry || onToggleHug) && (
            <div className="flex items-center gap-2">
              {onToggleHug && (
                <button
                  type="button"
                  onClick={onToggleHug}
                  className={`flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-extrabold shadow-md backdrop-blur-md transition active:scale-95 ${
                    isHugging
                      ? 'border-[#d96b70] bg-[#f7ece6] text-[#a23740]'
                      : 'border-[#e4bdb3] bg-[#fffaf0]/95 text-[#1f2740] hover:bg-[#f7ece6]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isHugging ? 'fill-[#c44b55] text-[#c44b55]' : 'text-[#c44b55]'}`} />
                  <span>{isHugging ? 'Stop Hugging' : 'Hug'}</span>
                </button>
              )}
              {onToggleCarry && (
                <button
                  type="button"
                  onClick={onToggleCarry}
                  className={`flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-xs font-extrabold shadow-md backdrop-blur-md transition active:scale-95 ${
                    isCarrying
                      ? 'border-[#d96b70] bg-[#f7ece6] text-[#a23740]'
                      : 'border-[#e4bdb3] bg-[#fffaf0]/95 text-[#1f2740] hover:bg-[#f7ece6]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isCarrying ? 'fill-[#c44b55] text-[#c44b55]' : 'text-[#c44b55]'}`} />
                  <span>{isCarrying ? 'Put Her Down' : 'Carry Her'}</span>
                </button>
              )}
            </div>
          )}

          {nextLabel && onNext && (
            <button
              type="button"
              onClick={onNext}
              className="flex items-center gap-1.5 rounded-full border-2 border-[#e9dfc9] bg-[#fffaf0]/95 px-4 py-2 text-xs font-bold text-[#1f2740] shadow-md backdrop-blur-md transition hover:bg-[#f7ece6] active:scale-95"
            >
              <span>{nextLabel}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#c44b55]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
