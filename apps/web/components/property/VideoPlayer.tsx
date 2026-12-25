'use client';

import React, { useRef } from 'react';
import { Video } from 'lucide-react';

interface VideoPlayerProps {
  url: string;
  title: string;
}

export function VideoPlayer({ url, title }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <div>
      <h2 className="font-serif text-xl text-ink mb-4 flex items-center gap-2">
        <Video size={20} className="text-primary" />
        Video Tour
      </h2>
      <div className="rounded-xl overflow-hidden bg-black">
        <video
          ref={videoRef}
          controls
          preload="metadata"
          className="w-full max-h-96"
          aria-label={`Video tour of ${title}`}
        >
          <source src={url} type="video/mp4" />
          {/* Fallback for browsers that cannot play inline */}
          <p className="p-4 text-white text-sm">
            Your browser cannot play this video.{' '}
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-accent-light"
            >
              Download or open it directly
            </a>
            .
          </p>
        </video>
      </div>
    </div>
  );
}
