import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const PlayIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" stroke="none" />
  </Icon>
);

export const PauseIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="6" y="4.5" width="4" height="15" rx="1.4" fill="currentColor" stroke="none" />
    <rect x="14" y="4.5" width="4" height="15" rx="1.4" fill="currentColor" stroke="none" />
  </Icon>
);

export const StepIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 5.5v13a1 1 0 0 0 1.5.86l9.2-6.5a1 1 0 0 0 0-1.72L6.5 4.64A1 1 0 0 0 5 5.5Z" fill="currentColor" stroke="none" />
    <path d="M19 5v14" />
  </Icon>
);

export const ResetIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
    <path d="M3.5 4v4.5H8" />
  </Icon>
);

export const SparkleIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5 13.9 9a1.5 1.5 0 0 0 1 1l5.6 2-5.6 2a1.5 1.5 0 0 0-1 1L12 20.5 10.1 15a1.5 1.5 0 0 0-1-1L3.5 12l5.6-2a1.5 1.5 0 0 0 1-1Z" fill="currentColor" stroke="none" />
    <path d="M19 3v3M17.5 4.5h3" strokeWidth={2} />
  </Icon>
);

export const ShareIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3v12" />
    <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
    <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
  </Icon>
);

export const SaveIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4h11l3 3v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z" />
    <path d="M8 4v5h7V4" />
    <path d="M8 20v-6h8v6" />
  </Icon>
);

export const DownloadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 4v11" />
    <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
    <path d="M5 20h14" />
  </Icon>
);

export const MovieIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m10.5 9.5 4 2.5-4 2.5z" />
  </Icon>
);

export const PrintIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 9V4h10v5" />
    <rect x="3.5" y="9" width="17" height="7.5" rx="2" />
    <path d="M7 14h10v6H7z" />
  </Icon>
);

/** A crayon, for the colouring page. */
export const CrayonIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M14.5 4.5 19.5 9.5 9 20H4v-5Z" />
    <path d="m12 7 5 5" />
  </Icon>
);

export const ShapesIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="7.5" cy="7.5" r="3.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
    <path d="m7.5 13 3.5 7h-7z" />
  </Icon>
);

export const UndoIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </Icon>
);

export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const TurtleSpeedIcon = (p: IconProps) => (
  <Icon {...p} strokeWidth={2}>
    <path d="M4 15.5c0-3.6 2.9-6.5 6.5-6.5S17 11.9 17 15.5Z" fill="currentColor" fillOpacity={0.18} />
    <path d="M17 15.5h1.5a2.5 2.5 0 0 0 0-5H17" />
    <path d="M6 15.5 5 18M15 15.5l1 2.5" />
  </Icon>
);

export const RabbitSpeedIcon = (p: IconProps) => (
  <Icon {...p} strokeWidth={2}>
    <path d="M10 9.5 8.6 4.2a1.3 1.3 0 0 1 2.4-.9L12.5 8" />
    <path d="M13.5 8.3 15 3.6a1.3 1.3 0 0 1 2.4.9l-1.6 5.2" />
    <circle cx="12.5" cy="13.5" r="5.5" fill="currentColor" fillOpacity={0.18} />
    <path d="M11 13h.01M14 13h.01" strokeWidth={2.6} />
  </Icon>
);

export const RocketSpeedIcon = (p: IconProps) => (
  <Icon {...p} strokeWidth={2}>
    <path d="M12 2.8c3 2 4.5 5.4 4.5 9.4l-2 3.8h-5l-2-3.8c0-4 1.5-7.4 4.5-9.4Z" fill="currentColor" fillOpacity={0.18} />
    <circle cx="12" cy="10" r="1.7" />
    <path d="M9.5 16 7 19.5l3.4-.8M14.5 16l2.5 3.5-3.4-.8M12 18.2v2.8" />
  </Icon>
);

export const MicIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0" />
    <path d="M12 17.5V21" />
  </Icon>
);

export const TrophyIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 4h10v5a5 5 0 0 1-10 0Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 3.4M17 6h2.5a2.5 2.5 0 0 1-2.6 3.4" />
    <path d="M12 14v3.5M8.5 20.5h7M9.5 17.5h5v3h-5Z" />
  </Icon>
);

export const StickerIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4h14v10l-6 6H5Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M19 14h-4.5a1.5 1.5 0 0 0-1.5 1.5V20" />
    <path d="M9 10.2h.01M15 10.2h.01M9.2 13.4c1.6 1.2 3.2 1.2 4.8 0" />
  </Icon>
);
export const LeafIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 19C4 11 9 5 20 4c0 11-5 16-13 16Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M5 19c3-5 6-8 10-10" />
  </Icon>
);

export const BulbIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8.5 14.5a6 6 0 1 1 7 0c-.8.6-1 1.3-1 2.2V17h-5v-.3c0-.9-.2-1.6-1-2.2Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M9.5 20h5" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

export const ArrowUpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </Icon>
);

export const ArrowDownIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </Icon>
);

export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 7h15M10 7V4.5h4V7M6.5 7l1 13h9l1-13" />
  </Icon>
);

export const MinusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);

export const SpeakerIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </Icon>
);

export const MusicIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6.5" cy="18" r="2.5" fill="currentColor" fillOpacity={0.2} />
    <circle cx="16.5" cy="16" r="2.5" fill="currentColor" fillOpacity={0.2} />
  </Icon>
);

export const MusicOffIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 18V6l10-2v12" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="16.5" cy="16" r="2.5" />
    <path d="M3 3l18 18" />
  </Icon>
);

export const SpeakerOffIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" fill="currentColor" fillOpacity={0.2} />
    <path d="m16 9.5 5 5M21 9.5l-5 5" />
  </Icon>
);

export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const MapIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13L15 19.5l-6-2-5.5 2Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M9 4.5v13M15 6.5v13" />
  </Icon>
);

export const StarIcon = (p: IconProps) => (
  <Icon {...p} strokeWidth={1.6}>
    <path d="m12 3.2 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.5l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" fill="currentColor" />
  </Icon>
);

export const LockIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4" fill="currentColor" fillOpacity={0.2} />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </Icon>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Icon>
);
export const HelpIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity={0.14} />
    <circle cx="12" cy="12" r="3.6" />
    <path d="m6 6 3.4 3.4M18 6l-3.4 3.4M6 18l3.4-3.4M18 18l-3.4-3.4" />
  </Icon>
);
export const GamepadIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.4l-.7 3.2a2.4 2.4 0 0 1-4.1 1.1L15 15.5H9l-1.6 1.7a2.4 2.4 0 0 1-4.1-1.1l-.7-3.2A4.5 4.5 0 0 1 7 7.5Z" fill="currentColor" fillOpacity={0.2} />
    <path d="M8 10.5v3M6.5 12h3" />
    <circle cx="15.5" cy="11" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="17.5" cy="13" r="0.9" fill="currentColor" stroke="none" />
  </Icon>
);

export const UsersIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9" cy="8" r="3" fill="currentColor" fillOpacity={0.2} />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <circle cx="16.5" cy="9.5" r="2.5" />
    <path d="M16 14.2a4.5 4.5 0 0 1 4.5 4.8" />
  </Icon>
);

export const GhostIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 19.5V11a6 6 0 0 1 12 0v8.5l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5Z" fill="currentColor" fillOpacity={0.18} />
    <circle cx="10" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="14" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
  </Icon>
);

export const CompassIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity={0.16} />
    <path d="m14.8 9.2-1.6 4.4-4.4 1.6 1.6-4.4z" fill="currentColor" stroke="none" />
  </Icon>
);

export const SparklesIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z" fill="currentColor" fillOpacity={0.2} />
    <path d="m18.5 4.5.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" />
  </Icon>
);

export const BookOpenIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 6.5c-2.2-1.4-4.8-1.6-7.5-.7v12.4c2.7-.9 5.3-.7 7.5.7m0-12.4c2.2-1.4 4.8-1.6 7.5-.7v12.4c-2.7-.9-5.3-.7-7.5.7m0-12.4v12.4" fill="currentColor" fillOpacity={0.14} />
  </Icon>
);

export const CameraIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 8.5h2.5l1.5-2h7l1.5 2h2.5a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-8a1.5 1.5 0 0 1 1.5-1.5Z" fill="currentColor" fillOpacity={0.16} />
    <circle cx="12" cy="13.5" r="3" />
  </Icon>
);
export const PencilIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4Z" />
    <path d="m13.5 6.5 4 4" />
  </Icon>
);
export const SlidersIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Icon>
);
export const HeartIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z" />
  </Icon>
);
