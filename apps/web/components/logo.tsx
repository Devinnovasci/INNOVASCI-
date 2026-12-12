import Image from "next/image";
import Link from "next/link";

export function Logo({ variant = "light" }: { variant?: "light" | "dark" }) {
  return (
    <Link href="/" className="inline-flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
      <Image
        src={variant === "dark" ? "/brand/innovasci-logo-on-dark.svg" : "/brand/innovasci-logo.svg"}
        alt="InnovaSci AI Labs"
        width={220}
        height={44}
        priority
        unoptimized
        className="h-9 w-auto"
      />
    </Link>
  );
}
