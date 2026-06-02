import { Variants, Transition } from 'framer-motion';

export const easeOut: Transition['ease'] = [0.22, 1, 0.36, 1];
export const easeInOut: Transition['ease'] = [0.65, 0, 0.35, 1];

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.08, ease: easeOut },
  }),
};

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};

export const pageVariants: Variants = {
  initial: { opacity: 0, scale: 0.98, y: 8 },
  enter: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.55, ease: easeOut } },
  exit: { opacity: 0, scale: 0.98, y: -8, transition: { duration: 0.35, ease: easeOut } },
};

export const wordReveal: Variants = {
  hidden: { opacity: 0, y: '0.6em' },
  show: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: 0.1 + i * 0.06, ease: easeOut },
  }),
};
