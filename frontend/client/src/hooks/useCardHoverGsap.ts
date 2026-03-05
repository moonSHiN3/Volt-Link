import { useEffect } from "react";
import gsap from "gsap";

const HOVER_CONFIG = { y: -2, duration: 0.3, ease: "power2.out", overwrite: true as const };
const RESET_CONFIG = { y: 0, duration: 0.3, ease: "power2.out", overwrite: true as const };

const managed = new WeakSet<HTMLElement>();

function attach(el: HTMLElement) {
  if (managed.has(el)) return;
  managed.add(el);

  const onEnter = () => gsap.to(el, HOVER_CONFIG);
  const onLeave = () => gsap.to(el, RESET_CONFIG);

  el.addEventListener("mouseenter", onEnter);
  el.addEventListener("mouseleave", onLeave);

  (el as any).__gsapHoverCleanup = () => {
    el.removeEventListener("mouseenter", onEnter);
    el.removeEventListener("mouseleave", onLeave);
    gsap.killTweensOf(el);
    managed.delete(el);
  };
}

export function useGlobalCardHover() {
  useEffect(() => {
    const root = document.body;

    function scan() {
      root.querySelectorAll<HTMLElement>(".card-with-corners, .status-card-gradient").forEach(attach);
    }

    scan();

    const observer = new MutationObserver(() => scan());
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      root.querySelectorAll<HTMLElement>(".card-with-corners, .status-card-gradient").forEach((el) => {
        (el as any).__gsapHoverCleanup?.();
      });
    };
  }, []);
}
