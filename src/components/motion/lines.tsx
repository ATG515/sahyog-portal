"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  useLayoutEffect,
  useRef,
  type ElementType,
  type ReactElement,
  type ReactNode,
} from "react";

/**
 * Text that slides up line by line as it scrolls into view. Every word is
 * wrapped in its own mask, so a word is never visible below its line, and
 * words on the same line share a delay so each line moves as one.
 *
 * Strings, inline elements (<em>, <a>, <span>) and <br> are supported.
 */
export function Lines<T extends ElementType = "span">({
  as,
  children,
  className,
  ...rest
}: { as?: T; children: ReactNode; className?: string } & Omit<React.ComponentPropsWithoutRef<T>, "children">) {
  const Tag = (as ?? "span") as ElementType;
  const ref = useRef<HTMLElement>(null);

  // Number the lines so words on one line share a delay. Re-run on resize,
  // since a narrower column wraps differently.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const number = () => {
      const masks = el.querySelectorAll<HTMLElement>(".line-mask");
      let line = -1;
      let top = -Infinity;
      masks.forEach((m) => {
        const t = m.offsetTop;
        if (t > top + 4) {
          line += 1;
          top = t;
        }
        m.style.setProperty("--line", String(line));
      });
    };
    number();
    const ro = new ResizeObserver(number);
    ro.observe(el);
    return () => ro.disconnect();
  }, [children]);

  return (
    <Tag ref={ref} data-reveal="lines" className={className} {...rest}>
      {split(children)}
    </Tag>
  );
}

function split(node: ReactNode): ReactNode {
  return Children.map(node, (child) => {
    if (typeof child === "string" || typeof child === "number") return words(String(child));
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode }>;
      if (el.type === "br" || el.props.children == null) return el;
      return cloneElement(el, undefined, split(el.props.children));
    }
    return child;
  });
}

function words(text: string): ReactNode[] {
  // Keep the spaces outside the masks, so lines still wrap between words.
  return text.split(/(\s+)/).map((part, i) =>
    part === "" ? null : /^\s+$/.test(part) ? (
      part
    ) : (
      <span key={i} className="line-mask">
        <span className="line-word">{part}</span>
      </span>
    ),
  );
}
