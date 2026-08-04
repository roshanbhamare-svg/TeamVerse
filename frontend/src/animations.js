/**
 * TeamVerse Animation System
 * Central repository for all Framer Motion variants and utilities.
 * Import from here — never duplicate animation code across components.
 */

/* ═══════════════════════════════════════════════════════════════
   PAGE TRANSITIONS
   ═══════════════════════════════════════════════════════════════ */

/** Standard page enter/exit — fade + slight upward movement */
export const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.20, ease: [0.4, 0, 1, 1] },
  },
};

/** Faster, tighter variant for nested content */
export const contentVariants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   STAGGER CONTAINERS — animate children one by one
   ═══════════════════════════════════════════════════════════════ */

export const staggerContainer = {
  animate: {
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
};

export const staggerContainerFast = {
  animate: {
    transition: { staggerChildren: 0.04, delayChildren: 0.02 },
  },
};

/* ═══════════════════════════════════════════════════════════════
   CARD ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

/** Standard card: fade up with subtle spring */
export const cardVariants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.18 },
  },
};

/** Card hover — lift + slight scale */
export const cardHover = {
  y: -3,
  scale: 1.015,
  transition: { duration: 0.20, ease: [0.22, 1, 0.36, 1] },
};

export const cardTap = {
  scale: 0.97,
  y: 0,
  transition: { duration: 0.10 },
};

/* ═══════════════════════════════════════════════════════════════
   LIST / TABLE ROW ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

export const listItemVariants = {
  initial: { opacity: 0, x: -10 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    x: 20,
    height: 0,
    padding: 0,
    transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
  },
};

export const tableRowVariants = {
  initial: { opacity: 0, x: -8 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   MODAL ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

export const overlayVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.20 } },
  exit:    { opacity: 0, transition: { duration: 0.16 } },
};

export const modalVariants = {
  initial: { opacity: 0, scale: 0.92, y: 16 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.28, ease: [0.34, 1.56, 0.64, 1] },
  },
  exit: {
    opacity: 0,
    scale: 0.94,
    y: 8,
    transition: { duration: 0.18, ease: [0.4, 0, 1, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   TOAST NOTIFICATION ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

export const toastVariants = {
  initial: { opacity: 0, x: 60, scale: 0.94 },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.32, ease: [0.34, 1.56, 0.64, 1] },
  },
  exit: {
    opacity: 0,
    x: 60,
    scale: 0.94,
    transition: { duration: 0.20, ease: [0.4, 0, 1, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

export const sidebarVariants = {
  initial: { opacity: 0, x: 32 },
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.30, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    x: 32,
    transition: { duration: 0.20 },
  },
};

/* ═══════════════════════════════════════════════════════════════
   CHAT MESSAGE ANIMATIONS
   ═══════════════════════════════════════════════════════════════ */

export const messageVariants = {
  initial: { opacity: 0, y: 10, scale: 0.96 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: [0.34, 1.56, 0.64, 1] },
  },
};

export const myMessageVariants = {
  initial: { opacity: 0, y: 8, x: 12 },
  animate: {
    opacity: 1,
    y: 0,
    x: 0,
    transition: { duration: 0.24, ease: [0.34, 1.56, 0.64, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   FADE VARIANTS (general purpose)
   ═══════════════════════════════════════════════════════════════ */

export const fadeInVariants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.28 },
  },
};

export const fadeUpVariants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.30, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ═══════════════════════════════════════════════════════════════
   SCROLL-IN (Viewport) — use with whileInView
   ═══════════════════════════════════════════════════════════════ */

/** Viewport animation config — animate once, start when 10% in view */
export const viewportOnce = { once: true, amount: 0.10 };

export const scrollFadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.40, ease: [0.22, 1, 0.36, 1] },
  },
};

export const scrollFadeIn = {
  initial: { opacity: 0 },
  whileInView: {
    opacity: 1,
    transition: { duration: 0.35 },
  },
};

/* ═══════════════════════════════════════════════════════════════
   BUTTON PRESS HELPER
   ═══════════════════════════════════════════════════════════════ */

export const buttonTap = { scale: 0.97 };
export const buttonHover = { scale: 1.03 };
