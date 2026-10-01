"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CameraIcon } from "./Icons";

const pad = (n: number) => String(n).padStart(2, "0");

export default function ProductGallery({
  name,
  badge,
  image,
  gallery,
  override,
}: {
  name: string;
  badge?: string;
  /** Main product image, shown first. */
  image: string;
  /** Additional gallery photos. */
  gallery?: string[];
  /** Photo of the selected option: shown as long as it is set, until the user picks a thumbnail. */
  override?: string;
}) {
  const photos = useMemo(
    () => Array.from(new Set([image, ...(gallery ?? []), ...(override ? [override] : [])].filter(Boolean))),
    [image, gallery, override]
  );
  const [picked, setPicked] = useState<{ photo: string; forOverride?: string } | null>(null);

  // A manual pick wins until the selected option changes.
  const active =
    picked && picked.forOverride === override && photos.includes(picked.photo)
      ? picked.photo
      : (override ?? photos[0]);
  const index = Math.max(0, photos.indexOf(active));

  function show(i: number) {
    const next = photos[(i + photos.length) % photos.length];
    setPicked({ photo: next, forOverride: override });
  }

  if (photos.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center bg-cream text-[#c9c3b7]">
        <CameraIcon className="h-20 w-20" strokeWidth={0.8} />
        <span className="sr-only">Photo à venir</span>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div
        className="relative aspect-square overflow-hidden border border-line bg-white"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") show(index - 1);
          if (e.key === "ArrowRight") show(index + 1);
        }}
      >
        {badge && <span className="badge badge-dark absolute left-3 top-3 z-10 sm:left-4 sm:top-4">{badge}</span>}
        <Image
          key={active}
          src={active}
          alt={photos.length > 1 ? `${name} — photo ${index + 1} sur ${photos.length}` : name}
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="animate-fade-in object-contain p-[7%]"
        />
        {photos.length > 1 && (
          <>
            <p className="absolute bottom-3 left-3 bg-cream px-2.5 py-1.5 text-xs font-medium tabular-nums sm:bottom-4 sm:left-4">
              {pad(index + 1)} / {pad(photos.length)}
            </p>
            <div className="absolute bottom-3 right-3 flex gap-2 sm:bottom-4 sm:right-4">
              <button
                type="button"
                onClick={() => show(index - 1)}
                className="inline-flex h-11 w-11 items-center justify-center bg-cream transition-colors hover:bg-ink hover:text-white"
                aria-label="Photo précédente"
              >
                <ArrowLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => show(index + 1)}
                className="inline-flex h-11 w-11 items-center justify-center bg-cream transition-colors hover:bg-ink hover:text-white"
                aria-label="Photo suivante"
              >
                <ArrowRightIcon className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>

      {photos.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto no-scrollbar sm:gap-3">
          {photos.map((photo, i) => (
            <li key={photo} className="shrink-0">
              <button
                type="button"
                onClick={() => show(i)}
                className={`relative block h-16 w-16 overflow-hidden border border-line bg-white transition-opacity sm:h-20 sm:w-20 ${
                  i === index ? "outline outline-2 -outline-offset-2 outline-ink" : "opacity-60 hover:opacity-100"
                }`}
                aria-label={`Voir la photo ${i + 1}`}
                aria-current={i === index}
              >
                <Image src={photo} alt="" fill sizes="80px" className="object-contain p-1.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
