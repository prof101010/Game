import { IconKind } from '../types';

interface ProductIconProps {
  kind: IconKind;
  className?: string;
}

export function ProductIcon({ kind, className = 'w-6 h-6' }: ProductIconProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {kind === 'foam' && (
        <>
          <rect x="9" y="10" width="10" height="14" rx="2" />
          <path d="M11 10V7.5h6V10" />
          <path d="M14 7.5V4.5h3.5" />
          <circle cx="11.5" cy="15.5" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="15.8" cy="18.2" r="1.1" />
        </>
      )}
      {kind === 'balm' && (
        <>
          <rect x="5" y="12" width="18" height="11" rx="2.5" />
          <path d="M6.5 12V9a1.5 1.5 0 0 1 1.5-1.5h12A1.5 1.5 0 0 1 21.5 9v3" />
          <path d="M9.5 17.5c1.5-1.2 3 1.2 4.5 0s3 1.2 4.5 0" />
        </>
      )}
      {kind === 'bha' && (
        <>
          <rect x="9" y="9" width="10" height="15" rx="2" />
          <path d="M11 9V5.5h6V9" />
          <path d="M14 14l2 2.4a2.4 2.4 0 1 1-4 0L14 14z" />
        </>
      )}
      {kind === 'toner' && (
        <>
          <rect x="8.5" y="8.5" width="11" height="15.5" rx="2.5" />
          <path d="M11.5 8.5V5h5v3.5" />
          <path d="M8.5 14h11" />
          <path d="M8.5 18h11" />
        </>
      )}
      {kind === 'dropper-niacin' && (
        <>
          <path d="M11.5 4.5h5v3.5l-1 1h-3l-1-1V4.5z" />
          <rect x="8.5" y="11" width="11" height="13" rx="3" />
          <path d="M12.5 9v2M15.5 9v2" />
          <path d="M11.5 17.5h5" />
        </>
      )}
      {kind === 'dropper-vitc' && (
        <>
          <path d="M11.5 4.5h5v3.5l-1 1h-3l-1-1V4.5z" />
          <rect x="8.5" y="11" width="11" height="13" rx="3" />
          <circle cx="14" cy="17.5" r="2.2" />
          <path d="M14 13.5v.8M14 20.7v.8" />
        </>
      )}
      {kind === 'dropper-cica' && (
        <>
          <path d="M11.5 4.5h5v3.5l-1 1h-3l-1-1V4.5z" />
          <rect x="8.5" y="11" width="11" height="13" rx="3" />
          <path d="M14 20.5c2.2-1.5 2.5-3.8 1.5-5.5-2.1.4-3.3 2.2-1.5 5.5z" />
        </>
      )}
      {kind === 'retinol' && (
        <>
          <path d="M10 23.5h8l1-11.5H9l1 11.5z" />
          <path d="M11 12l1-7.5h4l1 7.5" />
          <path d="M12 17.5h4" />
          <path d="M14 15.5v4" />
        </>
      )}
      {kind === 'aha' && (
        <>
          <path d="M10 5h8v4l-2 2.5v10a2 2 0 0 1-4 0v-10L10 9V5z" />
          <path d="M10.5 7.5h7" />
          <circle cx="14" cy="17" r="1.4" />
        </>
      )}
      {kind === 'cream-jar' && (
        <>
          <rect x="5.5" y="11" width="17" height="12" rx="3" />
          <rect x="7" y="7" width="14" height="4" rx="1" />
          <path d="M9.5 16.5h9" />
          <path d="M11 19.5h6" />
        </>
      )}
      {kind === 'gel-jar' && (
        <>
          <rect x="6" y="11.5" width="16" height="11.5" rx="4" />
          <rect x="7.5" y="7.5" width="13" height="4" rx="1.2" />
          <path d="M14 14.5l1.6 2.1a2 2 0 1 1-3.2 0L14 14.5z" />
        </>
      )}
      {kind === 'sunscreen' && (
        <>
          <path d="M9 5.5h10l-1.5 13h-7L9 5.5z" />
          <rect x="11.5" y="18.5" width="5" height="4.5" rx="1" />
          <circle cx="14" cy="11.5" r="2" />
          <path d="M14 7.7v.6M14 14.7v.6M10.8 11.5h-.6M17.8 11.5h-.6" />
        </>
      )}
    </svg>
  );
}
