import { useEffect, useRef, useState } from "react";

interface Props {
  children: string;
  /** Rendered as the accessible text; the SVG itself is hidden from AT. */
  as?: "h1" | "h2" | "div";
  className?: string;
  weight?: number;
  stretch?: number;
  tracking?: number;
  fill?: string;
}

const BASE = 100;

/**
 * Type that spans its container exactly, at any viewport, forever.
 *
 * clamp() gets you close; it does not get you a poster. This measures the real
 * glyph run once the font is ready and hands the SVG a viewBox that fits it,
 * so the line is always flush left and right by construction.
 */
export function FitText({
  children,
  as: Tag = "div",
  className,
  weight = 800,
  stretch = 118,
  tracking = -0.035,
  fill = "currentColor",
}: Props) {
  const textRef = useRef<SVGTextElement>(null);
  const [box, setBox] = useState({ x: 0, y: -BASE * 0.78, w: children.length * BASE * 0.55, h: BASE });

  useEffect(() => {
    let cancelled = false;

    const measure = () => {
      const node = textRef.current;
      if (!node || cancelled) return;
      const b = node.getBBox();
      if (b.width > 0) setBox({ x: b.x, y: b.y, w: b.width, h: b.height });
    };

    measure();
    document.fonts?.ready.then(measure);
    // a second pass catches late variable-axis application in Safari
    const t = setTimeout(measure, 400);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [children, weight, stretch, tracking]);

  return (
    <Tag className={className} aria-label={children}>
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        width="100%"
        role="presentation"
        aria-hidden="true"
        style={{ display: "block", overflow: "visible" }}
      >
        <text
          ref={textRef}
          x={0}
          y={0}
          fill={fill}
          style={{
            fontFamily: "var(--display)",
            fontSize: BASE,
            fontWeight: weight,
            fontStretch: `${stretch}%`,
            letterSpacing: `${tracking}em`,
            textTransform: "uppercase",
            whiteSpace: "pre",
          }}
        >
          {children}
        </text>
      </svg>
    </Tag>
  );
}
