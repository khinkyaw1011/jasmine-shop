// Line icons shared by the product page and the cart page (perk rows, 3D controls): 24px grid,
// 1.5 stroke, currentColor. Unknown names fall back to a diamond.
export function Icon({ name, size = 28 }: { name: string; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "shipping":
      return <svg {...common}><path d="M2 6h11v10H2z" /><path d="M13 9h4l4 4v3h-8" /><circle cx="6" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>;
    case "returns":
      return <svg {...common}><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" /></svg>;
    case "lock":
      return <svg {...common}><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /><path d="M12 14v3" /></svg>;
    case "check":
      return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.5 2.5L16 9.5" /></svg>;
    case "expand":
      return <svg {...common}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>;
    case "cube":
      return <svg {...common}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>;
    case "brush":
      return <svg {...common}><path d="M14.5 4.5l5 5L10 19l-5-5z" /><path d="M5 14l-1.5 5.5L9 18" /><path d="M13 6l5 5" /></svg>;
    case "photo":
      return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="M21 16l-5-5-8 8" /></svg>;
    case "trash":
      return <svg {...common}><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></svg>;
    case "tag":
      return <svg {...common}><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.3" /></svg>;
    case "arrow":
      return <svg {...common}><path d="M4 12h16M14 6l6 6-6 6" /></svg>;
    case "close":
      return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case "prev":
      return <svg {...common}><path d="M15 6l-6 6 6 6" /></svg>;
    case "next":
      return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>;
    default:
      return <svg {...common}><path d="M20 12l-8 8-8-8 8-8z" /></svg>;
  }
}
