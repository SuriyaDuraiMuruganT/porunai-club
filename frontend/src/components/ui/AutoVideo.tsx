"use client";

import { useCallback, useEffect, useRef, type Ref, type VideoHTMLAttributes } from "react";

type Props = Omit<VideoHTMLAttributes<HTMLVideoElement>, "autoPlay"> & { ref?: Ref<HTMLVideoElement> };

/**
 * Muted looping background video that only plays while on screen and loads nothing until
 * it is first near the viewport. Replaces `<video autoPlay muted loop>`.
 */
export default function AutoVideo({ ref, preload = "none", ...props }: Props) {
  const el = useRef<HTMLVideoElement | null>(null);
  const setRef = useCallback(
    (node: HTMLVideoElement | null) => {
      el.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  useEffect(() => {
    const v = el.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) v.play().catch(() => {}); // autoplay can be blocked; poster stays
        else v.pause();
      },
      { rootMargin: "200px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [props.src]);

  return <video ref={setRef} muted playsInline preload={preload} {...props} />;
}
