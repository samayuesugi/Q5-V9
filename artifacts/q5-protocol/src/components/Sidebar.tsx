import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Q5Logo } from "./Q5Logo";
import {
  LayoutDashboard, Wallet, ArrowLeftRight, Vote, Sparkles,
  Sun, Moon, Settings, LogOut, ChevronRight,
} from "lucide-react";
import { useTheme } from "@/lib/theme";
import { useWallet } from "@/lib/walletContext";
import { useState } from "react";
import { SettingsDrawer } from "./SettingsDrawer";

const navItems = [
  { href: "/vault",        label: "Dashboard",    icon: LayoutDashboard },
  { href: "/wallet",       label: "Wallet",       icon: Wallet },
  { href: "/bridge",       label: "Swap",         icon: ArrowLeftRight },
  { href: "/intelligence", label: "Intelligence", icon: Sparkles },
  { href: "/governance",   label: "Governance",   icon: Vote },
];

function truncateAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function Sidebar() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { isLoggedIn, address, logout } = useWallet();
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (!isLoggedIn) return null;

  return (
    <>
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-56 z-40 flex-col border-r border-primary/15"
        style={{
          background: theme === "dark"
            ? "linear-gradient(180deg, rgba(14,11,26,0.97) 0%, rgba(10,8,20,0.99) 100%)"
            : "rgba(250, 248, 255, 0.98)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
        }}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 px-5 h-16 border-b border-primary/10 shrink-0 cursor-pointer hover:opacity-80 transition-opacity">
          <Q5Logo className="w-7 h-7" />
          <span className="text-base font-bold text-gradient">Q5 Protocol</span>
        </Link>

        {/* Nav */}
        <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">
          <p className="text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-widest px-3 mb-3">App</p>
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = location === href;
            return (
              <Link key={href} href={href}>
                <motion.div
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.97 }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer group
                    ${active
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-primary/8 hover:text-foreground"
                    }`}
                >
                  <Icon size={16} className={active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"} />
                  {label}
                  {active && <ChevronRight size={12} className="ml-auto text-primary/50" />}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-4 pt-3 border-t border-primary/10 space-y-0.5 shrink-0">
          {address && (
            <div className="flex items-center gap-2.5 px-3 py-2.5 mb-1 rounded-xl bg-primary/6 border border-primary/12">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse shrink-0" />
              <span className="font-mono text-xs text-muted-foreground truncate">{truncateAddress(address)}</span>
            </div>
          )}
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-primary/8 hover:text-foreground transition-all w-full text-left"
          >
            <Settings size={15} />
            Settings
          </button>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-primary/8 hover:text-foreground transition-all w-full text-left"
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            {theme === "dark" ? "Light Mode" : "Dark Mode"}
          </button>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-destructive/70 hover:bg-destructive/8 hover:text-destructive transition-all w-full text-left"
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </aside>

      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
