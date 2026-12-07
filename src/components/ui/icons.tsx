/**
 * Line icons, drawn on a 20px grid with a 1.33 stroke to match the Figma
 * set. They inherit colour from the text (currentColor).
 */

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 20, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.33}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const ArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.17 10h11.66M10.83 5l5 5-5 5" />
  </Svg>
);
export const ArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15.83 10H4.17M9.17 15l-5-5 5-5" />
  </Svg>
);
export const ArrowUpRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.83 14.17l8.34-8.34M5.83 5.83h8.34v8.34" />
  </Svg>
);
export const ArrowDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 4.17v11.66M15 10.83l-5 5-5-5" />
  </Svg>
);
export const ArrowUp = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 15.83V4.17M5 9.17l5-5 5 5" />
  </Svg>
);
export const Download = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 3.33v9.17M5.83 8.33L10 12.5l4.17-4.17M3.33 16.67h13.34" />
  </Svg>
);
export const Plus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10 4.17v11.66M4.17 10h11.66" />
  </Svg>
);
export const Pencil = (p: IconProps) => (
  <Svg {...p}>
    <path d="M13.33 3.33l3.34 3.34-9.17 9.16H4.17V12.5l9.16-9.17zM11.25 5.42l3.33 3.33" />
  </Svg>
);
export const Check = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.17 10.42l3.75 3.75 7.91-8.34" />
  </Svg>
);
export const Close = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 5l10 10M15 5L5 15" />
  </Svg>
);
export const ChevronDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 7.5l5 5 5-5" />
  </Svg>
);
export const ChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12.5 5l-5 5 5 5" />
  </Svg>
);
export const ChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7.5 5l5 5-5 5" />
  </Svg>
);
export const Calendar = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.33" y="4.17" width="13.33" height="12.5" rx="1.67" />
    <path d="M3.33 8.33h13.34M6.67 2.5v3.33M13.33 2.5v3.33" />
  </Svg>
);
export const Lock = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4.17" y="8.33" width="11.67" height="8.33" rx="1.67" />
    <path d="M6.67 8.33V6.67a3.33 3.33 0 016.66 0v1.66" />
  </Svg>
);
export const FileIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M11.67 2.5H5.83c-.92 0-1.66.75-1.66 1.67v11.66c0 .92.74 1.67 1.66 1.67h8.34c.92 0 1.66-.75 1.66-1.67V6.67L11.67 2.5z" />
    <path d="M11.67 2.5v4.17h4.16" />
  </Svg>
);
export const LinkIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8.33 10.83a4.17 4.17 0 006.29.45l2.5-2.5a4.17 4.17 0 00-5.9-5.9l-1.43 1.43" />
    <path d="M11.67 9.17a4.17 4.17 0 00-6.29-.45l-2.5 2.5a4.17 4.17 0 005.9 5.9l1.42-1.43" />
  </Svg>
);
export const Trash = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.33 5h13.34M7.5 5V3.33h5V5M5 5l.83 11.67h8.34L15 5" />
  </Svg>
);
export const Menu = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.33 5.83h13.34M3.33 10h13.34M3.33 14.17h13.34" />
  </Svg>
);

export const Instagram = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6.67 2.5h6.66a4.17 4.17 0 014.17 4.17v6.66a4.17 4.17 0 01-4.17 4.17H6.67A4.17 4.17 0 012.5 13.33V6.67A4.17 4.17 0 016.67 2.5z" />
    <circle cx="10" cy="10" r="3.33" />
    <circle cx="14.58" cy="5.42" r="0.5" fill="currentColor" />
  </Svg>
);
export const LinkedIn = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 2.5h10A2.5 2.5 0 0117.5 5v10a2.5 2.5 0 01-2.5 2.5H5A2.5 2.5 0 012.5 15V5A2.5 2.5 0 015 2.5z" />
    <path d="M6.67 8.75v5.42" />
    <circle cx="6.67" cy="6.25" r="0.5" fill="currentColor" />
    <path d="M10 14.17V8.75m0 2.5a2.08 2.08 0 014.17 0v2.92" />
  </Svg>
);
export const Discord = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7.08 14l-.83 1.67c-1.25-.34-2.5-.92-3.75-1.92-.42-2.92 0-5.42 1.25-7.92.92-.58 2.08-1 3.33-1.25l.5 1.09a11.6 11.6 0 014.84 0l.5-1.09c1.25.25 2.41.67 3.33 1.25 1.25 2.5 1.67 5 1.25 7.92-1.25 1-2.5 1.58-3.75 1.92L12.92 14M6.25 13.5c2.5 1.17 5 1.17 7.5 0" />
    <circle cx="7.92" cy="10.42" r="1" fill="currentColor" stroke="none" />
    <circle cx="12.08" cy="10.42" r="1" fill="currentColor" stroke="none" />
  </Svg>
);
export const Mail = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.17 4.17h11.66c.92 0 1.67.74 1.67 1.66v8.34c0 .92-.75 1.66-1.67 1.66H4.17c-.92 0-1.67-.74-1.67-1.66V5.83c0-.92.75-1.66 1.67-1.66z" />
    <path d="M2.92 5.42L10 10.83l7.08-5.41" />
  </Svg>
);
