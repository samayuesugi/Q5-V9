import { Link, useLocation } from "wouter";
import { LayoutDashboard, Wallet, ArrowLeftRight, Vote, Sparkles } from "lucide-react";
import { useWallet } from "@/lib/walletContext";

const tabs = [
  { href: "/vault",        label: "Dashboard", icon: LayoutDashboard },
  { href: "/wallet",       label: "Wallet",    icon: Wallet },
  { href: "/bridge",       label: "Swap",      icon: ArrowLeftRight },
  { href: "/intelligence", label: "AI",        icon: Sparkles },
  { href: "/governance",   label: "Govern",    icon: Vote },
];

export function BottomTabBar() {
  const [location] = useLocation();
  const { isLoggedIn } = useWallet();

  if (!isLoggedIn) return null;

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-primary/15"
      style={{
        background: "rgba(10, 8, 20, 0.96)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
    >
      <div className="flex items-center">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = location === href;
          return (
            <Link key={href} href={href}
              className={`flex-1 flex flex-col items-center gap-1 py-3 text-[10px] font-semibold transition-colors
                ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <div className={`relative flex items-center justify-center w-8 h-8 rounded-xl transition-all
                ${active ? "bg-primary/15" : ""}`}>
                <Icon size={18} />
                {active && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary" />
                )}
              </div>
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
