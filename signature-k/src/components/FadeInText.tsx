"use client";

import { motion, Variants } from "framer-motion";

export function FadeInText({ text, className = "" }: { text: string; className?: string }) {
  const words = text.split(" ");

  const container: Variants = {
    hidden: {},
    visible: (i = 1) => ({
      transition: { staggerChildren: 0.08, delayChildren: 0.08 * i },
    }),
  };

  const child: Variants = {
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
    },
    hidden: {
      opacity: 0,
      y: 16,
    },
  };

  return (
    <motion.div
      style={{ display: "flex", flexWrap: "wrap", justifyContent: "center" }}
      variants={container}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-50px" }}
      className={className}
    >
      {words.map((word, index) => (
        <motion.span variants={child} style={{ marginRight: "0.25em" }} key={index}>
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
}