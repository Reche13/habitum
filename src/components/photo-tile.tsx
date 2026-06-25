import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const photos = {
  blossom: "/photos/blossom.jpg",
  tulips: "/photos/tulips.jpg",
  grass: "/photos/grass.jpg",
  lavender: "/photos/lavender.jpg",
  sunflowers: "/photos/sunflowers.jpg",
  lake: "/photos/lake.jpg",
  fern: "/photos/fern.jpg",
  wheat: "/photos/wheat.jpg",
  shore: "/photos/shore.jpg",
} as const;

export type Photo = keyof typeof photos;

export function PhotoTile({
  photo,
  children,
  className,
  sizes = "(max-width: 768px) 100vw, 600px",
  preload = false,
}: {
  photo: Photo;
  children: ReactNode;
  className?: string;
  sizes?: string;
  preload?: boolean;
}) {
  return (
    <div className={cn("relative isolate overflow-hidden rounded-[18px] bg-muted", className)}>
      <Image
        src={photos[photo]}
        alt=""
        fill
        sizes={sizes}
        preload={preload}
        className="-z-10 object-cover dark:brightness-[0.65] dark:saturate-[0.85]"
      />
      {children}
    </div>
  );
}
