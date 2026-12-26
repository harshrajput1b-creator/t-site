"use client";

import { MotionConfig as Config } from "framer-motion";

export const MotionConfig = ({ children }: { children: React.ReactNode }) => (
  <Config reducedMotion="user">{children}</Config>
);
