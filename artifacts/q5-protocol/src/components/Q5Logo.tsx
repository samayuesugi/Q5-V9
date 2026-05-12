export function Q5Logo({ className = "", size = 48 }: { className?: string; size?: number }) {
  return (
    <img
      src="/q5-logo.png"
      alt="Q5 Protocol Logo"
      width={size}
      height={size}
      className={`object-contain transition-transform duration-300 hover:-translate-y-1 hover:drop-shadow-[0_0_12px_rgba(124,111,160,0.8)] ${className}`}
      style={{ imageRendering: "auto" }}
    />
  );
}
