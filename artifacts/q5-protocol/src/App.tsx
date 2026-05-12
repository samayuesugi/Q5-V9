import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { Navbar } from "@/components/Navbar";
import { Sidebar } from "@/components/Sidebar";
import { BottomTabBar } from "@/components/BottomTabBar";
import { ThemeProvider } from "@/lib/theme";
import { WalletProvider, useWallet } from "@/lib/walletContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Eager — landing is the first thing everyone sees
import Landing from "@/pages/Landing";
import NotFound from "@/pages/not-found";

// Lazy — split into separate chunks, load only when visited
const Vault           = lazy(() => import("@/pages/Vault"));
const Governance      = lazy(() => import("@/pages/Governance"));
const WalletPage      = lazy(() => import("@/pages/Wallet"));
const BridgePage      = lazy(() => import("@/pages/Bridge"));
const IntelligencePage = lazy(() => import("@/pages/Intelligence"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 12_000,
      gcTime: 5 * 60_000,
      retry: (failureCount, error) => {
        if (error instanceof Error && error.message.startsWith("4")) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

const easeOut = [0.22, 1, 0.36, 1] as [number, number, number, number];

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: easeOut } },
  exit:    { opacity: 0, y: -8, transition: { duration: 0.14, ease: easeOut } },
};

function PageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto pt-10 pb-20 px-6 animate-pulse space-y-6">
      <div className="h-8 w-48 rounded-xl bg-muted/40" />
      <div className="h-4 w-72 rounded-lg bg-muted/30" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-muted/30 border border-border/30" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-muted/20 border border-border/20" />
    </div>
  );
}

// Redirects to home if wallet is not logged in
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isLoggedIn } = useWallet();
  if (!isLoggedIn) return <Redirect to="/" />;
  return <Component />;
}

function Router() {
  const [location] = useLocation();
  const { isLoggedIn } = useWallet();

  const isLanding = location === "/";
  const hasSidebar = isLoggedIn && !isLanding;

  return (
    <>
      <Sidebar />
      <BottomTabBar />
      <div className={hasSidebar ? "md:pl-56" : ""}>
        <div className={`min-h-screen ${hasSidebar ? "pt-[57px] md:pt-0 pb-20 md:pb-0" : "pt-20"}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={location} variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <ErrorBoundary>
                <Suspense fallback={<PageSkeleton />}>
                  <Switch>
                    <Route path="/"           component={Landing} />
                    <Route path="/wallet"     component={WalletPage} />
                    <Route path="/vault">
                      {() => <ProtectedRoute component={Vault} />}
                    </Route>
                    <Route path="/governance">
                      {() => <ProtectedRoute component={Governance} />}
                    </Route>
                    <Route path="/bridge">
                      {() => <ProtectedRoute component={BridgePage} />}
                    </Route>
                    <Route path="/intelligence">
                      {() => <ProtectedRoute component={IntelligencePage} />}
                    </Route>
                    <Route component={NotFound} />
                  </Switch>
                </Suspense>
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <WalletProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AnimatedBackground />
              <Navbar />
              <Router />
            </WouterRouter>
            <Toaster />
            <SonnerToaster position="bottom-right" richColors />
          </TooltipProvider>
        </QueryClientProvider>
      </WalletProvider>
    </ThemeProvider>
  );
}

export default App;
