import Image from 'next/image';
import { cn } from '@/utils/cn';

export function getInitials(name?: string | null, fallback = 'G') {
  const cleaned = (name ?? '').replace(/^(Dr|Mr|Ms|Mrs)\.\s*/i, '').trim();
  if (!cleaned) return fallback;
  return cleaned
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function UserAvatar({
  src,
  name,
  alt = '',
  size = 34,
  className,
  fontSize,
}: {
  src?: string | null;
  name?: string | null;
  alt?: string;
  size?: number;
  className?: string;
  fontSize?: string;
}) {
  return (
    <span
      className={cn('avatar overflow-hidden flex-shrink-0', className)}
      style={{ width: size, height: size, fontSize }}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          unoptimized
          className="w-100 h-100 object-fit-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}
