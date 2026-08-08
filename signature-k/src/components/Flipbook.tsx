"use client";

import React from 'react';
import HTMLFlipBook from 'react-pageflip';
import Image from 'next/image';

interface FlipbookProps {
  images: string[];
  width?: number;
  height?: number;
}

export default function Flipbook({ images, width = 500, height = 350 }: FlipbookProps) {
  return (
    <div className="flex justify-center items-center w-full py-12 perspective-1000">
      {/* @ts-expect-error - react-pageflip types are slightly outdated for React 18/19 */}
      <HTMLFlipBook 
        width={width} 
        height={height} 
        size="stretch"
        minWidth={300}
        maxWidth={800}
        minHeight={400}
        maxHeight={1000}
        maxShadowOpacity={0.5}
        showCover={true}
        mobileScrollSupport={true}
        className="album-flipbook shadow-2xl"
        style={{ margin: "0 auto" }}
      >
        {images.map((img, idx) => (
          <div key={idx} className="page bg-brandBg border border-brandBorder overflow-hidden relative">
            <Image 
              src={img} 
              alt={`Album page ${idx}`} 
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            {/* Realistic spine shadow */}
            {idx !== 0 && idx !== images.length - 1 && (
              idx % 2 === 0 ? (
                <div className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-black/40 to-transparent pointer-events-none z-10" />
              ) : (
                <div className="absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-black/40 to-transparent pointer-events-none z-10" />
              )
            )}
            
            {/* Page number */}
            {idx !== 0 && idx !== images.length - 1 && (
              <div className={`absolute bottom-4 ${idx % 2 === 0 ? 'left-6' : 'right-6'} text-brandSurface/70 font-sans text-xs bg-black/40 px-2 py-1 rounded-full z-20`}>
                {idx}
              </div>
            )}
          </div>
        ))}
      </HTMLFlipBook>
    </div>
  );
}
