'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeSvg({ value, size = 104 }: { value: string; size?: number }) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: 'svg',
      margin: 1,
      width: size,
      color: { dark: '#18181b', light: '#ffffff' }
    })
      .then((svg) => {
        if (active) setSvgMarkup(svg);
      })
      .catch(() => {
        if (active) setSvgMarkup('');
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  if (!svgMarkup) {
    return (
      <div
        className="border rounded-2 bg-white d-inline-flex align-items-center justify-content-center text-muted small"
        style={{ width: size, height: size }}
      >
        QR
      </div>
    );
  }

  return (
    <div
      className="d-inline-block rounded-2 overflow-hidden border bg-white p-1"
      style={{ width: size + 10, height: size + 10 }}
      aria-label={`QR code for ${value}`}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
