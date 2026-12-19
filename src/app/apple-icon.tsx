import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="180" height="180">
  <rect width="64" height="64" rx="15" fill="#0F2B1D"/>
  <circle cx="32" cy="32" r="27" fill="none" stroke="#C89B3C" stroke-opacity="0.55" stroke-width="1.5"/>
  <path d="M32 11.5c7.2 9.2 11.2 14.8 11.2 21.2a11.2 11.2 0 0 1-22.4 0c0-6.4 4-12 11.2-21.2Z" fill="#FAF9F6"/>
  <path d="M32 22.4c3.7 4.8 5.8 7.8 5.8 10.8a5.8 5.8 0 0 1-11.6 0c0-3 2.1-6 5.8-10.8Z" fill="#C89B3C"/>
</svg>`;

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: '#0F2B1D',
        }}
      >
        <img
          width="180"
          height="180"
          alt=""
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(ICON_SVG)}`}
        />
      </div>
    ),
    size,
  );
}
