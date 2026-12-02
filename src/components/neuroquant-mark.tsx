type NeuroQuantMarkProps = {
  className?: string;
};

export function NeuroQuantMark({ className }: NeuroQuantMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="nq-mark-ring nq-mark-ring-base" cx="50" cy="50" r="42" />
      <circle className="nq-mark-ring nq-mark-ring-orbit" cx="50" cy="50" r="35" />
      <path className="nq-mark-cube" d="m31 39 19-11 19 11v22L50 72 31 61V39Z" />
      <path className="nq-mark-cube-inner" d="m31 39 19 11 19-11M50 50v22m0-22 19-11" />
      <g className="nq-mark-bars">
        <path d="M37 57v-7m8 3V42m8 6V35m8-1V27" />
      </g>
      <path className="nq-mark-trend" d="m25 66 13-11 9 5 24-25" />
      <path className="nq-mark-arrow" d="m66 31 13-3-3 13" />
      <circle className="nq-mark-node" cx="39" cy="39" r="2" />
      <circle className="nq-mark-node" cx="61" cy="39" r="2" />
      <circle className="nq-mark-node" cx="50" cy="61" r="2" />
    </svg>
  );
}
