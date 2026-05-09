import Image from "next/image";

/** Circular launcher mark — `public/brand/dealflow-icon.png`. */
export function BrandMark({
  size = 28,
  className,
}: {
  size?: number;
  /** e.g. `shadow-sm ring-1 ring-black/10` */
  className?: string;
}) {
  return (
    <Image
      src="/brand/dealflow-icon.png"
      alt=""
      width={size}
      height={size}
      priority
      className={`rounded-full ${className ?? ""}`}
    />
  );
}
