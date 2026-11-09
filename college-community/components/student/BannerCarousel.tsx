"use client";

import { useState, useEffect, useRef } from "react";
import { StudentBanner } from "@/app/actions/announcements";

interface BannerCarouselProps {
  banners: StudentBanner[];
}

export default function BannerCarousel({ banners }: BannerCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const count = banners.length;

  useEffect(() => {
    if (count <= 1 || isPaused) return;

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % count);
    }, 5000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [count, isPaused]);

  if (count === 0) {
    return null; // Don't take up space if no banners are configured
  }

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + count) % count);
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % count);
  };

  const current = banners[currentIndex];

  const content = (
    <div className="relative w-full h-48 sm:h-64 md:h-72 rounded-2xl overflow-hidden shadow-lg border border-gray-200/80 bg-gray-900 group">
      {/* Background Banner Image */}
      <img
        src={current.imageUrl}
        alt={current.altText}
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />

      {/* Dark Gradient Overlay for legible text */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-5 sm:p-7">
        <div className="max-w-2xl space-y-1 sm:space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 backdrop-blur-md text-white border border-white/20">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
            Featured Campus Event
          </span>
          <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight drop-shadow-md">
            {current.altText}
          </h2>
          {current.redirectLink && (
            <p className="text-xs sm:text-sm text-indigo-200 font-semibold inline-flex items-center gap-1 group-hover:text-white transition">
              <span>Learn more & explore</span>
              <span>&rarr;</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="relative w-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="region"
      aria-label="Campus Banners Carousel"
    >
      {current.redirectLink ? (
        <a
          href={current.redirectLink}
          target={current.redirectLink.startsWith("http") ? "_blank" : "_self"}
          rel="noopener noreferrer"
          className="block cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-2xl"
        >
          {content}
        </a>
      ) : (
        content
      )}

      {/* Navigation Arrows (if > 1 banner) */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous Slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition shadow-md opacity-80 hover:opacity-100"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next Slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-md text-white flex items-center justify-center transition shadow-md opacity-80 hover:opacity-100"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>

          {/* Dots Indicator */}
          <div className="absolute bottom-3 right-5 flex items-center gap-1.5 z-10">
            {banners.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === currentIndex ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

