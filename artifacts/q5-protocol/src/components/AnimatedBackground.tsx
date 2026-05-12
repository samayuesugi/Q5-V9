import { useTheme } from "@/lib/theme";

export function AnimatedBackground() {
  const { theme } = useTheme();
  return (
    <div
      className="fixed inset-0 z-[-1] pointer-events-none"
      style={{ background: theme === "dark" ? "#0a0a0f" : "#f8f8fc" }}
    />
  );
}
