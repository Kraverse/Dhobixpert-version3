const PATHS = {
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  whatsapp:
    "M3 21l1.7-5A9 9 0 1 1 8 19.3L3 21M9.2 8.6c-.5 1.800.8 4 2.500 5.200 1.500 1.100 3 1.500 4 1l.5-1.500-1.900-1-.9.900c-.9-.4-1.700-1.200-2.100-2.100l.9-.9-1-1.900-1.300.3",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  insta:
    "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4m5 5.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7M17.500 6.500v.01",
  facebook: "M14 21v-8h3l.5-3.500H14V7.500c0-1 .5-2 2-2h2V2.600A18 18 0 0 0 15 2.400c-3 0-5 1.800-5 5v2.100H7V13h3v8",
  check: "M5 12.500l4.500 4.500L19 7.500",
  pin: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  chat: "M21 11.500a8.380 8.380 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.380 8.380 0 0 1-3.8-.9L3 21l1.9-5.7a8.380 8.380 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.380 8.380 0 0 1 3.8-.9h.5a8.480 8.480 0 0 1 8 8z",
  send: "M3 11L21 3L13 21L11 13L3 11Z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20a7.500 7.500 0 0 1 15 0",
  chevronDown: "M6 9l6 6 6-6",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="icon"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
