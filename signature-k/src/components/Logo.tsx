import Image from "next/image";

export default function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  // light = rendered on a black surface → keep the asset's own tones legible
  // (no brightness-0 invert; that turns the supplied mark into a flat silhouette).
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Image
        src="/logo.jpg"
        alt="Signature K Logo"
        width={1024}
        height={682}
        className={`object-contain h-10 w-auto ${
          light ? "mix-blend-screen" : ""
        }`}
        priority
      />
    </span>
  );
}