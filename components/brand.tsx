import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export function Brand({ href = '/', subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} className="brand">
      <span className="brand__mark">
        <GraduationCap size={19} strokeWidth={2.2} />
      </span>
      <span>
        Saint Francis
        {subtitle ? <span className="brand__sub">{subtitle}</span> : null}
      </span>
    </Link>
  );
}
