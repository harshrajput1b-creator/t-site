"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { spectrum } from "@/lib/spectrum";

/**
 * Maps real scroll position to colour. Top of page = 0, centre of #turn = 0.5,
 * arrival at #contact = 1, so the midpoint stays in place however much content
 * you add.
 */
export function ScrollAtmosphere() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const mm = gsap.matchMedia();
    let middle = 1;
    let end = 2;

    const paint = () => {
      const y = window.scrollY;
      const p = y <= middle ? (0.5 * y) / middle : 0.5 + (0.5 * (y - middle)) / (end - middle);
      for (const [key, value] of Object.entries(spectrum(p))) root.style.setProperty(key, value);
    };

    const measure = () => {
      const turn = document.getElementById("turn");
      const contact = document.getElementById("contact");
      const max = ScrollTrigger.maxScroll(window);
      const top = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;
      middle = turn ? top(turn) + (turn.offsetHeight - window.innerHeight) / 2 : max / 2;
      middle = Math.max(1, middle);
      end = contact ? Math.min(max, top(contact)) : max;
      end = Math.max(middle + 1, end);
      paint();
    };

    const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: paint });
    ScrollTrigger.addEventListener("refresh", measure);
    measure();
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(document.body);

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);

      gsap.to("[data-parallax]", {
        yPercent: 18,
        ease: "none",
        scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: true },
      });
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          autoAlpha: 0,
          y: 28,
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });

    return () => {
      observer.disconnect();
      ScrollTrigger.removeEventListener("refresh", measure);
      trigger.kill();
      mm.revert();
    };
  }, []);

  return (
    <div aria-hidden className="atmosphere">
      <div className="light light-red" />
      <div className="light light-green" />
    </div>
  );
}
