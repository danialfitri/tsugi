/** Hand-drawn line icons. Decorative unless a label is given. */
const PATHS = {
  car: 'M3 15.5v-3l2.2-5A2 2 0 0 1 7 6h10a2 2 0 0 1 1.8 1.5l2.2 5v3a1 1 0 0 1-1 1h-1.2M3 15.5a1 1 0 0 0 1 1h1.2M8.8 16.5h6.4M3.5 12h17M7.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm9 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  motorcycle:
    'M5.5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm13 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM5.5 15l4-5h5l4 5M14.5 10 13 6h3M9.5 10 8 8H5.5',
  plus: 'M12 5v14M5 12h14',
  back: 'M15 5l-7 7 7 7',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z',
  garage: 'M3 20V9l9-5 9 5v11M7 20v-7h10v7M7 16h10',
  wrench:
    'M14.7 6.3a4 4 0 0 0-5.4 5l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5-5.4l-2.5 2.5-2.1-.6-.6-2.1 2.5-2.5Z',
  gauge: 'M4.5 17a8.5 8.5 0 1 1 15 0M12 13l4-4M12 14a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  upload: 'M12 15V4M7 9l5-5 5 5M5 20h14',
  close: 'M6 6l12 12M18 6 6 18',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3Z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  label,
  size = 22,
}: {
  name: IconName;
  label?: string;
  size?: number;
}) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
