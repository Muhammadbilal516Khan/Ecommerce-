'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Film } from 'lucide-react';

interface ProductVideoPreviewProps {
  videoUrl: string;
  posterUrl?: string;
  productName: string;
  autoPlayWhenVisible?: boolean;
  className?: string;
}

export function ProductVideoPreview({
  videoUrl,
  posterUrl,
  productName,
  autoPlayWhenVisible = true,
  className = '',
}: ProductVideoPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
  }, []);

  // Lazy-load and pause outside visible viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      setHasLoaded(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        if (visible) setHasLoaded(true);
      },
      { rootMargin: '120px', threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasLoaded) return;

    if (inView && autoPlayWhenVisible && !userPaused && !reducedMotion) {
      video.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      video.pause();
      setPlaying(false);
    }
  }, [inView, hasLoaded, autoPlayWhenVisible, userPaused, reducedMotion]);

  const togglePlay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      setUserPaused(false);
      video.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      setUserPaused(true);
      video.pause();
      setPlaying(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-[#faf9f6] rounded-xl overflow-hidden ${className}`}
    >
      <video
        ref={videoRef}
        src={hasLoaded ? videoUrl : undefined}
        poster={posterUrl || undefined}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${productName} showcase video`}
        className="w-full h-full object-contain"
      />

      <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#0b6658]/90 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
        <Film className="w-3 h-3" />
        VIDEO
      </span>

      <button
        type="button"
        onClick={togglePlay}
        aria-label={playing ? 'Pause product video' : 'Play product video'}
        className="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-white/95 hover:bg-white border border-[#dfd5c3] text-[#1a1713] shadow-xs transition z-10"
      >
        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
