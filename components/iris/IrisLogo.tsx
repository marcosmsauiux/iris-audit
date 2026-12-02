'use client';

import { useId } from 'react';

interface IrisLogoProps {
  size?: number;
  blink?: 'idle' | 'splash' | 'none';
}

export function IrisLogo({ size = 36, blink = 'idle' }: IrisLogoProps) {
  const uid = useId().replace(/:/g, '-');

  const idleAnim  = `${uid}-blink-idle 4s ease-in-out infinite`;
  const splashAnim = `${uid}-blink-splash 2s ease-in-out forwards`;
  const noneAnim  = 'none';
  const eyelidAnim =
    blink === 'splash' ? splashAnim :
    blink === 'idle'   ? idleAnim   :
    noneAnim;

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: size * 0.33,
        background: 'linear-gradient(135deg, #050605 0%, #a78bfa 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 0 ${size * 0.7}px -${size * 0.25}px rgba(167,139,250,0.42), inset 0 1px 0 rgba(255,255,255,0.12)`,
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      <style>{`
        @keyframes ${uid}-blink-idle {
          0%, 85%, 100% { transform: scaleY(0); }
          90%, 92%      { transform: scaleY(1); }
          95%           { transform: scaleY(0); }
        }

        @keyframes ${uid}-blink-splash {
          0%, 15%  { transform: scaleY(0); }
          25%      { transform: scaleY(1); }
          35%      { transform: scaleY(0); }
          60%      { transform: scaleY(0); }
          70%      { transform: scaleY(1); }
          80%      { transform: scaleY(0); }
          100%     { transform: scaleY(0); }
        }

        .${uid}-eyelid-top {
          position: absolute;
          top: 0; left: 0;
          width: 100%; height: 50%;
          background: linear-gradient(180deg, #050605 0%, #a78bfa 100%);
          transform-origin: top center;
          transform: scaleY(0);
          animation: ${eyelidAnim};
          z-index: 10;
          pointer-events: none;
          will-change: transform;
        }

        .${uid}-eyelid-bottom {
          position: absolute;
          bottom: 0; left: 0;
          width: 100%; height: 50%;
          background: linear-gradient(0deg, #050605 0%, #a78bfa 100%);
          transform-origin: bottom center;
          transform: scaleY(0);
          animation: ${eyelidAnim};
          z-index: 10;
          pointer-events: none;
          will-change: transform;
        }

        @keyframes ${uid}-pupil-pulse {
          0%, 100% { r: 5; }
          50%      { r: 5.5; }
        }
        .${uid}-pupil { animation: ${uid}-pupil-pulse 3s ease-in-out infinite; }

        @keyframes ${uid}-halo-pulse {
          0%, 100% { opacity: 0.4; }
          50%      { opacity: 0.7; }
        }
        .${uid}-halo { animation: ${uid}-halo-pulse 3.5s ease-in-out infinite; }
      `}</style>

      <svg
        viewBox="0 0 40 40"
        width={size * 0.78}
        height={size * 0.78}
        style={{ position: 'relative', zIndex: 2 }}
      >
        <defs>
          <radialGradient id={`${uid}-grad`} cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#f0abfc" />
            <stop offset="44%"  stopColor="#c4b5fd" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </radialGradient>
          <radialGradient id={`${uid}-shine`} cx="35%" cy="35%" r="20%">
            <stop offset="0%"   stopColor="rgba(255,255,255,0.95)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)"    />
          </radialGradient>
          <radialGradient id={`${uid}-halo-grad`} cx="50%" cy="50%" r="50%">
            <stop offset="0%"   stopColor="#a78bfa" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0"   />
          </radialGradient>
        </defs>

        <circle className={`${uid}-halo`} cx="20" cy="20" r="17" fill={`url(#${uid}-halo-grad)`} />
        <circle cx="20" cy="20" r="14" fill={`url(#${uid}-grad)`} />
        <circle cx="20" cy="20" r="14" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.4" />
        <circle cx="20" cy="20" r="11" fill="none" stroke="rgba(255,255,255,0.20)" strokeWidth="0.3" />
        <circle cx="20" cy="20" r="8"  fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="0.3" />

        {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(angle => {
          const rad = (angle * Math.PI) / 180;
          const r = (n: number) => Math.round(n * 1e4) / 1e4;
          const x1 = r(20 + Math.cos(rad) * 6);
          const y1 = r(20 + Math.sin(rad) * 6);
          const x2 = r(20 + Math.cos(rad) * 13);
          const y2 = r(20 + Math.sin(rad) * 13);
          return (
            <line
              key={angle}
              x1={x1} y1={y1}
              x2={x2} y2={y2}
              stroke="rgba(255,255,255,0.13)"
              strokeWidth="0.3"
            />
          );
        })}

        <circle className={`${uid}-pupil`} cx="20" cy="20" r="5" fill="#050605" />
        <circle cx="20" cy="20" r="5" fill="none" stroke="rgba(167,139,250,0.5)" strokeWidth="0.3" />
        <circle cx="17" cy="17" r="5" fill={`url(#${uid}-shine)`} />
        <circle cx="16" cy="16" r="2" fill="rgba(255,255,255,0.95)" />
        <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(167,139,250,0.45)" strokeWidth="0.5" />
      </svg>

      <div className={`${uid}-eyelid-top`} />
      <div className={`${uid}-eyelid-bottom`} />
    </div>
  );
}

export default IrisLogo;
