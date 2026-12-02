'use client';

import { IrisLogo } from './IrisLogo';

interface SplashScreenProps {
  visible: boolean;
}

export function SplashScreen({ visible }: SplashScreenProps) {
  if (!visible) return null;

  return (
    <>
      <style>{`
        @keyframes irisReveal {
          0%   { transform: scale(0.3) rotate(-20deg); opacity: 0; filter: blur(20px); }
          60%  { transform: scale(1.08) rotate(2deg);  opacity: 1; filter: blur(0);    }
          100% { transform: scale(1) rotate(0deg);     opacity: 1;                     }
        }

        @keyframes splashFadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0);    }
        }

        @keyframes splashFadeOut {
          to { opacity: 0; visibility: hidden; pointer-events: none; }
        }
      `}</style>

      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          background: '#050605',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          animation: 'splashFadeOut 0.5s ease 2.3s forwards',
        }}
      >
        <div style={{ animation: 'irisReveal 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) both' }}>
          <IrisLogo size={180} blink="splash" />
        </div>

        <div
          style={{
            textAlign: 'center',
            animation: 'splashFadeUp 0.6s ease 0.9s both',
          }}
        >
          <h1
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 56,
              fontWeight: 800,
              margin: 0,
              color: '#FFFFFF',
              letterSpacing: '-0.02em',
              lineHeight: 1,
            }}
          >
            Iris
          </h1>
          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: 11,
              color: 'var(--accent)',
              textTransform: 'uppercase',
              letterSpacing: '0.3em',
              margin: '12px 0 0',
            }}
          >
            Auditoria · Tempo Real
          </p>
        </div>
      </div>
    </>
  );
}

export default SplashScreen;
