'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ImageLightbox } from '../ui/ImageLightbox';

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  function openAt(i: number) {
    setLightboxIndex(i);
    setLightboxOpen(true);
  }

  // Ensure at least 3 slots for the grid
  const main = images[0] ?? '/images/properties/modern-house.jpg';
  const second = images[1] ?? main;
  const third = images[2] ?? main;

  return (
    <>
      <div className="grid grid-cols-3 grid-rows-2 gap-3 h-[420px] rounded-2xl overflow-hidden">
        {/* Large main image */}
        <button
          className="col-span-2 row-span-2 relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3B]"
          onClick={() => openAt(0)}
          aria-label={`View ${title} photos — open full-screen viewer`}
        >
          <Image
            src={main}
            alt={`${title} — main photo`}
            fill
            priority
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, 66vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
        </button>

        {/* Top-right */}
        <button
          className="relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3B]"
          onClick={() => openAt(1)}
          aria-label={`View photo 2 of ${images.length}`}
        >
          <Image
            src={second}
            alt={`${title} — photo 2`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="33vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
        </button>

        {/* Bottom-right — shows "see all" badge when there are more images */}
        <button
          className="relative group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E3B]"
          onClick={() => openAt(2)}
          aria-label={`View all ${images.length} photos`}
        >
          <Image
            src={third}
            alt={`${title} — photo 3`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="33vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors" />
          {images.length > 3 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/50 transition-colors">
              <span className="text-white text-sm font-semibold">+{images.length - 3} photos</span>
            </div>
          )}
        </button>
      </div>

      {lightboxOpen && (
        <ImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          altPrefix={title}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}
