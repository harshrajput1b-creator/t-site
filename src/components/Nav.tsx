"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Mark } from "./Mark";

const LINKS = [
  ["About", "/#about"],
  ["Research", "/#research"],
  ["Atlas", "/atlas"],
  ["Media", "/#media"],
  ["Contact", "/#contact"],
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const home = usePathname() === "/";
  // Plain anchors on the homepage keep its smooth scrolling.
  const to = (href: string) => (home && href.startsWith("/#") ? href.slice(1) : href);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-500 ${
        solid || open ? "border-line bg-bg" : "border-transparent"
      }`}
    >
      <nav aria-label="Main" className="shell flex h-18 items-center justify-between">
        <a href={home ? "#top" : "/"} aria-label="T, home" className="py-2">
          <Mark className="h-8 w-auto" />
        </a>
        <ul className="hidden gap-10 md:flex">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={to(href)} className="nav-link">{label}</a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="py-2 text-sm md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.ul
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35 }}
            className="shell overflow-hidden md:hidden"
          >
            {LINKS.map(([label, href]) => (
              <li key={href} className="border-t border-line">
                <a href={to(href)} onClick={() => setOpen(false)} className="block py-4 font-serif text-2xl">
                  {label}
                </a>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
