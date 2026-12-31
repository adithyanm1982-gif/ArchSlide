import { useId } from 'react';

interface Props {
  className?: string;
}

export default function Logo({ className = '' }: Props) {
  const gradientId = useId().replace(/:/g, '');

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${gradientId}-top`} x1="13" y1="8" x2="53" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ec4899" />
          <stop offset=".52" stopColor="#a855f7" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id={`${gradientId}-left`} x1="12" y1="21" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f472b6" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id={`${gradientId}-right`} x1="32" y1="29" x2="53" y2="49" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a855f7" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path d="m32 5 25 14-25 14L7 19 32 5Z" fill={`url(#${gradientId}-top)`} />
      <path d="M7 19v13l25 14V33L7 19Z" fill={`url(#${gradientId}-left)`} />
      <path d="M57 19v13L32 46V33l25-14Z" fill={`url(#${gradientId}-right)`} />
      <path d="m32 28 17 9.5L32 47 15 37.5 32 28Z" fill={`url(#${gradientId}-top)`} opacity=".94" />
      <path d="M15 37.5v8L32 55v-8L15 37.5Z" fill={`url(#${gradientId}-left)`} />
      <path d="M49 37.5v8L32 55v-8l17-9.5Z" fill={`url(#${gradientId}-right)`} />
      <path d="m32 12 12 7-12 7-12-7 12-7Z" stroke="white" strokeOpacity=".78" strokeWidth="1.5" />
      <circle cx="32" cy="19" r="2" fill="white" />
    </svg>
  );
}
