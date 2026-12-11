"use client";

import { useState } from "react";

type Box = {
  height: number;
  width: number;
  x: number;
  y: number;
};

/**
 * Shows only the part of an uploaded image where an OCR region was found, so a
 * finding card can carry its own visual evidence without the full image.
 */
export function RegionCrop({
  alt,
  imageUrl,
  region,
}: {
  alt: string;
  imageUrl: string;
  region: Box;
}) {
  const [naturalRatio, setNaturalRatio] = useState<number | null>(null);
  const box = padBox(region);
  const aspectRatio = naturalRatio
    ? (box.width * naturalRatio) / box.height
    : 6;

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg border border-[var(--color-hairline)] bg-white"
      style={{ aspectRatio, maxHeight: 140 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- local data URL from IndexedDB */}
      <img
        alt={alt}
        className="absolute max-w-none transition-opacity"
        onLoad={(event) => {
          const image = event.currentTarget;
          setNaturalRatio(image.naturalWidth / Math.max(image.naturalHeight, 1));
        }}
        src={imageUrl}
        style={{
          left: `${(-box.x / box.width) * 100}%`,
          opacity: naturalRatio ? 1 : 0,
          top: `${(-box.y / box.height) * 100}%`,
          width: `${100 / box.width}%`,
        }}
      />
    </div>
  );
}

function padBox(region: Box): Box {
  const padY = region.height * 0.35;
  const padX = Math.min(region.width * 0.06, 0.04);
  const x = Math.max(0, region.x - padX);
  const y = Math.max(0, region.y - padY);

  return {
    height: Math.max(0.01, Math.min(1, region.y + region.height + padY) - y),
    width: Math.max(0.01, Math.min(1, region.x + region.width + padX) - x),
    x,
    y,
  };
}
