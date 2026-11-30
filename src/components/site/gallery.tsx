"use client";

import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Image grid with a full-screen viewer. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null);
  const shown = images.slice(0, 5);
  const step = (direction: 1 | -1) => setIndex((current) => (current === null ? 0 : (current + direction + images.length) % images.length));

  return (
    <>
      <div className={cn("grid gap-2 overflow-hidden rounded-lg", shown.length > 1 ? "h-[300px] grid-cols-4 grid-rows-2 sm:h-[420px]" : "h-[300px] sm:h-[420px]")}>
        {shown.map((image, position) => (
          <button
            key={image + position}
            type="button"
            onClick={() => setIndex(position)}
            aria-label={`Open photo ${position + 1} of ${images.length}`}
            className={cn("relative overflow-hidden bg-surface", position === 0 ? "col-span-4 row-span-2 sm:col-span-2" : "hidden sm:block", shown.length === 2 && position === 1 && "sm:col-span-2 sm:row-span-2", shown.length === 3 && position > 0 && "sm:col-span-2", shown.length === 4 && position === 3 && "sm:col-span-2")}
          >
            <Image src={image} alt="" fill sizes={position === 0 ? "(max-width: 640px) 100vw, 640px" : "320px"} className="object-cover transition-transform duration-500 hover:scale-105" priority={position === 0} />
          </button>
        ))}
      </div>
      {images.length > 1 && (
        <button type="button" onClick={() => setIndex(0)} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
          <Images className="size-4" aria-hidden /> View all {images.length} photos
        </button>
      )}
      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent className="max-w-5xl bg-brand-deep p-0">
          <DialogTitle className="sr-only">{title} photos</DialogTitle>
          <DialogDescription className="sr-only">Use the arrow buttons to move between photos.</DialogDescription>
          {index !== null && (
            <div className="relative aspect-[3/2] w-full">
              <Image src={images[index]} alt={`${title}, photo ${index + 1}`} fill sizes="(max-width: 1024px) 100vw, 1024px" className="object-contain" />
              {images.length > 1 && (
                <>
                  <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-canvas text-brand"><ChevronLeft className="size-5" /></button>
                  <button type="button" onClick={() => step(1)} aria-label="Next photo" className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-canvas text-brand"><ChevronRight className="size-5" /></button>
                </>
              )}
              <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-sm bg-brand-deep/80 px-2 py-1 text-xs text-on-dark">{index + 1} / {images.length}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
