"use client";

/**
 * Deterrence only: blocks right-click and drag on product photography and serves
 * resized ImageKit renditions (never the original). Cannot stop screenshots/devtools.
 */
import { ikUrl } from "@/lib/ikurl";

export default function ProtectedImage({
  src, alt, sizes = "(min-width:1024px) 25vw, 50vw", priority = false, className = "",
}: { src: string | null; alt: string; sizes?: string; priority?: boolean; className?: string }) {
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-white text-taupe text-xs ${className}`} aria-label={alt}>
        Image coming soon
      </div>
    );
  }
  const widths = [320, 640, 960, 1280];
  return (
    <div className={`relative overflow-hidden ${className}`} onContextMenu={(e) => e.preventDefault()}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ikUrl(src, 640)}
        srcSet={widths.map((w) => `${ikUrl(src, w)} ${w}w`).join(", ")}
        sizes={sizes}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        className="h-full w-full select-none object-cover"
        style={{ WebkitTouchCallout: "none", userSelect: "none" }}
      />
      <div className="absolute inset-0" aria-hidden onContextMenu={(e) => e.preventDefault()} />
    </div>
  );
}