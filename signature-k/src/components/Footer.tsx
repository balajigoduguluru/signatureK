import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface-0 px-6 pt-24 pb-10">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-16 md:grid-cols-12">
        {/* Brand + newsletter */}
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex hover:opacity-90 transition-opacity">
            <Logo light />
          </Link>
          <p className="mt-8 max-w-sm text-sm leading-relaxed text-muted">
            Handcrafted archival monographs and fine-art albums for discerning photographers. Subscribe to our atelier journal for archival printing insights, material releases, and bookbinding craft.
          </p>
          <form className="mt-10 flex max-w-md items-center border-b border-border pb-3">
            <input
              type="email"
              placeholder="Your email address"
              aria-label="Email address"
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted/70"
            />
            <button type="submit" className="p-1 text-gold hover:text-gold-antique transition-colors" aria-label="Subscribe">
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>
        </div>

        {/* Explore */}
        <div className="md:col-span-3">
          <h4 className="label text-muted">Explore</h4>
          <ul className="mt-6 space-y-4 text-sm text-muted">
            <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li><Link href="/our-story" className="hover:text-foreground transition-colors">Our Story</Link></li>
            <li><Link href="/services" className="hover:text-foreground transition-colors">Services</Link></li>
            <li><Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
            <li><Link href="/contact" className="hover:text-foreground transition-colors">Contact</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="md:col-span-4">
          <h4 className="label text-muted">Contact</h4>
          <ul className="mt-6 space-y-4 text-sm text-muted">
            <li>signaturek.memories@gmail.com</li>
            <li>+91 7382268582</li>
            <li>
              <span className="block text-foreground">Studio Address</span>
              Kammanahalli, Bangalore, India
            </li>
          </ul>
        </div>
      </div>

      {/* Closing rule */}
      <div className="mx-auto mt-20 max-w-[1280px] border-t border-border pt-8">
        <div className="flex flex-col items-center justify-between gap-6 text-xs text-muted md:flex-row">
          <p>&copy; {new Date().getFullYear()} Signature K. All rights reserved.</p>
          <div className="flex flex-col items-center gap-1">
            <span className="label text-muted/80">Founded by</span>
            <span className="font-display text-2xl tracking-wide text-foreground">
              Kishore <span className="mx-2 inline-block -translate-y-0.5 text-gold">♡</span> Keerthi
            </span>
          </div>
          <div className="flex gap-6">
            <Link href="/policies" className="hover:text-foreground transition-colors">Policies</Link>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">Instagram</a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">Facebook</a>
            <a href="https://wa.me/917382268582" target="_blank" rel="noreferrer" className="hover:text-foreground transition-colors">WhatsApp</a>
          </div>
        </div>
      </div>
    </footer>
  );
}