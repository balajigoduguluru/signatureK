"use client";

import React, { useState } from "react";
import Image, { ImageProps } from "next/image";

interface StudioImageProps extends ImageProps {
  alt: string;
}

export function StudioImage({ alt, src, className = "", ...props }: StudioImageProps) {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image
        {...props}
        src={src}
        alt={alt}
        loading="lazy"
        sizes={props.sizes || "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"}
        onLoad={() => setIsLoading(false)}
        className={`object-cover transition-all duration-700 ${
          isLoading ? "scale-105 blur-sm grayscale" : "scale-100 blur-0 grayscale-0"
        }`}
      />
    </div>
  );
}
