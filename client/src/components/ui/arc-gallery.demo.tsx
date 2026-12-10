"use client";

import type { ReactNode } from "react";
import { ArcGallery, type ArcItem } from "@/components/ui/arc-gallery";

const ITEMS: ArcItem[] = [
  {
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
    title: "Architecture",
    caption: "Structural web systems built for speed and clarity.",
    href: "/works",
  },
  {
    image:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=80",
    title: "Editorial",
    caption: "Swiss grid typography with monochrome discipline.",
    href: "/works",
  },
  {
    image:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
    title: "Workspace",
    caption: "Full-stack platforms tailored for modern teams.",
    href: "/works",
  },
  {
    image:
      "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=900&q=80",
    title: "Systems",
    caption: "APIs, real-time streaming, and resilient databases.",
    href: "/works",
  },
];

function Rise({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        animation: `rh-rise 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both`,
      }}
    >
      <style>{`@keyframes rh-rise { from { opacity: 0; transform: translateY(28px); } } @media (prefers-reduced-motion: reduce) { @keyframes rh-rise { from { opacity: 0; } } }`}</style>
      {children}
    </div>
  );
}

export default function ArcGalleryDemo() {
  return (
    <main className="h-svh overflow-hidden bg-[#0A0A0A] text-[#FAFAFA]">
      <ArcGallery
        items={ITEMS}
        curve={1}
        split={0}
        parallax={1}
        accent="#FAFAFA"
        ink="rgba(250,250,250,0.66)"
        titleWeight={500}
        captionWeight={400}
        cursor={
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FAFAFA] text-[12px] font-semibold text-[#0A0A0A]">
            View
          </span>
        }
      >
        <div className="absolute inset-x-0 top-0 mx-auto max-w-[1448px] px-5 pt-[9svh] md:px-8">
          <Rise>
            <h2 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.09] font-medium tracking-[-0.025em]">
              Selected Work.{" "}
              <span className="text-[#8A8A8A] pointer-coarse:hidden">
                Scroll or Drag.
              </span>
              <span className="hidden text-[#8A8A8A] pointer-coarse:inline">
                Swipe to Browse.
              </span>
            </h2>
          </Rise>
        </div>
      </ArcGallery>
    </main>
  );
}
