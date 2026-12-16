import Image from 'next/image';
import Link from 'next/link';

export function BrandLogo({ size = 32 }: { size?: number }) {
  const width = Math.round(size * 2);

  return (
    <Image
      src="/logo-mark.png"
      alt="STEAM-CCW logo"
      width={width}
      height={size}
      priority
      className="brand__svg"
    />
  );
}

export function Brand({ href = '/', subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="brand">
      <span className="brand__mark">
        <BrandLogo size={28} />
      </span>
      <span>
        Saint Francis
        {subtitle ? <span className="brand__sub">{subtitle}</span> : null}
      </span>
    </Link>
  );
}
