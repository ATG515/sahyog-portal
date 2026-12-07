import type { ReactNode } from "react";
import { Lines } from "@/components/motion/lines";

/**
 * Hero for inner public pages: H1 with one italic word on the left, a short
 * intro on the right, bottom aligned, on the page tint.
 */
export function PageHeader({ title, intro }: { title: ReactNode; intro?: ReactNode }) {
  return (
    <div className="bg-page">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 pt-16 pb-12 md:flex-row md:items-end md:justify-between md:gap-12 md:px-[141px] md:pt-32 md:pb-20">
        <Lines as="h1" className="text-h1 md:max-w-[660px]">
          {title}
        </Lines>
        {intro && (
          <Lines as="p" className="text-body md:w-[380px] md:shrink-0">
            {intro}
          </Lines>
        )}
      </div>
    </div>
  );
}
