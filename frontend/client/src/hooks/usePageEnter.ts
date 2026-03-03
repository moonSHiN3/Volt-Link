import { useRef, useEffect } from "react";
import gsap from "gsap";

export function usePageEnter() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = document.querySelector(".page-container");
    if (!el) return;
    containerRef.current = el as HTMLDivElement;

    gsap.fromTo(
      el,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }
    );
  }, []);

  return containerRef;
}
