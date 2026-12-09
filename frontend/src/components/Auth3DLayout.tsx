'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface Auth3DLayoutProps {
  children: React.ReactNode;
  gap?: number;
}

// Fixed prefix for SVG gradient/clip IDs.
// Using a constant avoids server/client useId() counter mismatches that occur
// when this component sits inside a Suspense boundary (the boundary shifts the
// React hook-call sequence between server and client, so a useId()-derived value
// differs between the SSR HTML and the hydration pass, triggering a hydration error).
// The IDs only need to be unique within this single SVG document — a fixed string is correct.
const uid = 'auth3d';

export function Auth3DLayout({ children, gap = 18 }: Auth3DLayoutProps) {
  const [tilt, setTilt] = useState('rotateX(4deg) rotateY(-7deg)');

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setTilt(`rotateX(${-y * 10}deg) rotateY(${x * 12}deg)`);
  };

  const handleMouseLeave = () => {
    setTilt('rotateX(4deg) rotateY(-7deg)');
  };

  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        minHeight: '100vh',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '64px 20px 48px',
        background: '#f7f3ea',
        color: '#1a1512',
      }}
    >
      {/* Back to Store Link */}
      <div style={{ position: 'relative', zIndex: 20, width: '100%', maxWidth: 420, marginBottom: 42 }}>
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            fontWeight: 600,
            color: '#4a443e',
            textDecoration: 'none',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          Back to store
        </Link>
      </div>

      {/* Soft Pastel Background Circles */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: -80,
          top: -90,
          width: 340,
          height: 340,
          borderRadius: '50%',
          background: '#dcecea',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: -100,
          top: 40,
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: '#e9e4f4',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '6%',
          bottom: -120,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: '#fce8ec',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: '8%',
          bottom: -80,
          width: 260,
          height: 260,
          borderRadius: '50%',
          background: '#eae0cc',
        }}
      />

      {/* Floating 3D Pastel Orbs with Store/Cart Icons */}
      <div
        aria-hidden="true"
        className="hidden sm:flex"
        style={{
          position: 'absolute',
          left: '9%',
          top: '42%',
          width: 108,
          height: 108,
          borderRadius: '50%',
          boxShadow:
            'inset -10px -12px 20px rgba(80,60,50,0.12), 0 22px 28px rgba(80,60,40,0.18)',
          background: 'radial-gradient(circle at 32% 28%, #f4fbfa, #dcecea 65%)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#0f6655"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10h18l-2 10H5L3 10zM8 10l3-6M16 10l-3-6M9 14v2M15 14v2M12 14v2" />
        </svg>
      </div>

      <div
        aria-hidden="true"
        className="hidden sm:flex"
        style={{
          position: 'absolute',
          right: '10%',
          top: '54%',
          width: 108,
          height: 108,
          borderRadius: '50%',
          boxShadow:
            'inset -10px -12px 20px rgba(80,60,50,0.12), 0 22px 28px rgba(80,60,40,0.18)',
          background: 'radial-gradient(circle at 32% 28%, #fff7f9, #fce8ec 65%)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#be123c"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />
        </svg>
      </div>

      <main
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ position: 'relative', width: '100%', maxWidth: 420, perspective: 1100 }}
      >
        {/* Floating 3D Geometric Shapes */}
        <div
          aria-hidden="true"
          className="auth-f1"
          style={{
            position: 'absolute',
            left: -92,
            top: 70,
            width: 150,
            height: 150,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 32% 26%, #ffffff 0%, #9dbaff 10%, #3f6fe0 42%, #14338c 78%, #2c55c0 100%)',
            boxShadow: '0 30px 36px rgba(22,58,156,0.32)',
          }}
        />
        <div
          aria-hidden="true"
          className="auth-f2"
          style={{
            position: 'absolute',
            right: -108,
            bottom: 90,
            width: 210,
            filter: 'drop-shadow(0 22px 18px rgba(30,40,90,0.28))',
          }}
        >
          <svg width="100%" viewBox="0 0 200 140" style={{ display: 'block', transform: 'rotate(-26deg)' }}>
            <defs>
              <linearGradient id={`${uid}-cyAb`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8fb0ff" />
                <stop offset="0.45" stopColor="#2f5fd6" />
                <stop offset="1" stopColor="#10266e" />
              </linearGradient>
              <linearGradient id={`${uid}-cyAc`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6d93f0" />
                <stop offset="1" stopColor="#1c43ab" />
              </linearGradient>
            </defs>
            <path d="M55 15H145C170 15 185 40 185 70S170 125 145 125H55Z" fill={`url(#${uid}-cyAb)`} />
            <ellipse cx="55" cy="70" rx="38" ry="55" fill={`url(#${uid}-cyAc)`} />
            <ellipse cx="55" cy="70" rx="27" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="auth-f3"
          style={{
            position: 'absolute',
            left: -96,
            bottom: 6,
            width: 150,
            filter: 'drop-shadow(0 22px 18px rgba(30,40,90,0.28))',
          }}
        >
          <svg width="100%" viewBox="0 0 200 140" style={{ display: 'block', transform: 'rotate(20deg)' }}>
            <defs>
              <linearGradient id={`${uid}-cyBb`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6a708c" />
                <stop offset="0.45" stopColor="#2a2e45" />
                <stop offset="1" stopColor="#0c0e18" />
              </linearGradient>
              <linearGradient id={`${uid}-cyBc`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#565c78" />
                <stop offset="1" stopColor="#1b1e30" />
              </linearGradient>
            </defs>
            <path d="M55 15H145C170 15 185 40 185 70S170 125 145 125H55Z" fill={`url(#${uid}-cyBb)`} />
            <ellipse cx="55" cy="70" rx="38" ry="55" fill={`url(#${uid}-cyBc)`} />
            <ellipse cx="55" cy="70" rx="27" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="auth-f1"
          style={{
            position: 'absolute',
            right: -62,
            top: 20,
            width: 104,
            filter: 'drop-shadow(0 22px 18px rgba(30,40,90,0.28))',
          }}
        >
          <svg width="100%" viewBox="0 0 200 140" style={{ display: 'block', transform: 'rotate(-14deg)' }}>
            <defs>
              <linearGradient id={`${uid}-cyCb`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6a708c" />
                <stop offset="0.45" stopColor="#2a2e45" />
                <stop offset="1" stopColor="#0c0e18" />
              </linearGradient>
              <linearGradient id={`${uid}-cyCc`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#565c78" />
                <stop offset="1" stopColor="#1b1e30" />
              </linearGradient>
            </defs>
            <path d="M55 15H145C170 15 185 40 185 70S170 125 145 125H55Z" fill={`url(#${uid}-cyCb)`} />
            <ellipse cx="55" cy="70" rx="38" ry="55" fill={`url(#${uid}-cyCc)`} />
            <ellipse cx="55" cy="70" rx="27" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" />
          </svg>
        </div>

        {/* Interactive 3D Glassmorphic Card */}
        <div
          style={{
            transform: tilt,
            transition: 'transform 0.18s ease-out',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap,
            boxSizing: 'border-box',
            padding: '64px 32px 32px',
            borderRadius: 28,
            background: 'rgba(255,255,255,0.52)',
            border: '1px solid rgba(255,255,255,0.9)',
            backdropFilter: 'blur(22px) saturate(140%)',
            WebkitBackdropFilter: 'blur(22px) saturate(140%)',
            boxShadow:
              'inset 0 1px 0 #ffffff, 6px 8px 0 rgba(255,255,255,0.55), 12px 16px 0 rgba(205,192,170,0.28), 0 50px 80px rgba(70,54,30,0.24)',
          }}
        >
          {children}
        </div>

        {/* Overlapping 3D Blue Shield Badge */}
        <div
          aria-hidden="true"
          className="auth-f2"
          style={{
            position: 'absolute',
            left: '50%',
            top: -64,
            marginLeft: -58,
            width: 116,
            filter: 'drop-shadow(0 20px 18px rgba(22,58,156,0.38))',
            pointerEvents: 'none',
          }}
        >
          <svg width="116" height="126" viewBox="0 0 108 118" style={{ display: 'block' }}>
            <defs>
              <linearGradient id={`${uid}-shF`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#7ba0ff" />
                <stop offset="0.5" stopColor="#2956cc" />
                <stop offset="1" stopColor="#1a3d9e" />
              </linearGradient>
              <linearGradient id={`${uid}-shI`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#0f286f" />
                <stop offset="1" stopColor="#2a55c4" />
              </linearGradient>
            </defs>
            {Array.from({ length: 12 }, (_, idx) => {
              const step = 12 - idx;
              return (
                <path
                  key={step}
                  d="M50 6L90 20V52C90 78 72 93 50 102C28 93 10 78 10 52V20Z"
                  fill="#102a72"
                  transform={`translate(${step} ${(step * 0.7).toFixed(1)})`}
                />
              );
            })}
            <path
              d="M50 6L90 20V52C90 78 72 93 50 102C28 93 10 78 10 52V20Z"
              fill={`url(#${uid}-shF)`}
              stroke="#a9c2ff"
              strokeWidth="1.5"
            />
            <path
              d="M50 20L77 30V52C77 70 66 81 50 89C34 81 23 70 23 52V30Z"
              fill={`url(#${uid}-shI)`}
            />
            <path
              d="M38 53l9 9 17-19"
              fill="none"
              stroke="#ffffff"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </main>
    </div>
  );
}
