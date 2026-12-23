const PATHS = {
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  analyze: "M4 5h16v14H4zM9 5v14M15 5v14",
  transcribe: "M4 6h16M4 11h16M4 16h10",
  pick: "M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z",
  render: "M4 5h16v14H4zM10 9l5 3-5 3z",
  review: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
  canva: "M12 20h8M4 20l1-4L16 5l3 3L8 19z",
  export: "M12 16V5M7 9l5-5 5 5M5 20h14",
  check: "M5 12l5 5L20 7",
  alert: "M12 4l9 16H3zM12 10v4M12 17v.5",
  film: "M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4",
  more: "M12 5v.01M12 12v.01M12 19v.01"
};

export default function Icon({ name, className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 1.6}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
