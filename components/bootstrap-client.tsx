"use client";

import Script from 'next/script';

export default function BootstrapClient() {
  return (
    <Script
      src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js"
      strategy="afterInteractive"
      onError={(event) => {
        console.error('Failed to load Bootstrap JS', event);
      }}
    />
  );
}
