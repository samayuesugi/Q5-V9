import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Zap, ShieldAlert, BarChart3 } from "lucide-react";

export default function Strategy() {
  const [riskTolerance, setRiskTolerance] = useState([15]);
  const [rebalanceSpeed, setRebalanceSpeed] = useState("Medium");
  const [stablePref, setStablePref] = useState("USDC");
  const [minHoldTime, setMinHoldTime] = useState("24hr");

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="max-w-5xl mx-auto pt-10 pb-20 px-6"
    >
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-gradient mb-2">Strategy</h1>
        <p className="text-muted-foreground">Configure your risk parameters and select active strategies.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="glass-card p-8 relative overflow-hidden group border-primary/40">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/20 transition-colors"></div>
            
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge className="bg-primary hover:bg-primary text-white" data-testid="badge-live">LIVE</Badge>
              <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30">15% Performance Fee</Badge>
              <Badge variant="outline" className="border-orange-500/50 text-orange-400">Risk: Medium-High</Badge>
            </div>
            
            <h2 className="text-3xl font-bold mb-4">Correlation and Decoupling</h2>
            
            <p className="text-muted-foreground mb-8 text-lg leading-relaxed">
              This advanced strategy monitors the correlation between BTC and broader market indexes. When decoupling events occur, it algorithmically rebalances into high-beta altcoins to capture outsized upside, while maintaining a stablecoin reserve for downside protection.
            </p>
            
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-black/40 p-4 rounded-xl border border-primary/20">
                <div className="text-xs text-muted-foreground mb-1">Historical APY</div>
                <div className="text-xl font-bold text-green-400">24.5%</div>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-primary/20">
                <div className="text-xs text-muted-foreground mb-1">Max Drawdown</div>
                <div className="text-xl font-bold text-orange-400">-12.3%</div>
              </div>
              <div className="bg-black/40 p-4 rounded-xl border border-primary/20">
                <div className="text-xs text-muted-foreground mb-1">Sharpe Ratio</div>
                <div className="text-xl font-bold text-white">1.84</div>
              </div>
            </div>

            <Button className="bg-primary text-white hover:bg-primary/90 glow-primary h-12 px-8 rounded-xl text-lg" data-testid="button-select-strategy">
              Select Strategy
            </Button>
          </div>

          <div className="glass-card p-8">
            <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <ShieldAlert className="text-primary h-6 w-6" /> Risk Setup
            </h3>
            
            <div className="space-y-8">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <label className="font-medium">Drawdown Tolerance (%)</label>
                  <span className="text-lg font-bold text-primary">{riskTolerance[0]}%</span>
                </div>
                <Slider 
                  value={riskTolerance} 
                  onValueChange={setRiskTolerance} 
                  max={50} 
                  step={1} 
                  className="mb-4"
                  data-testid="slider-risk-tolerance"
                />
                <div className="flex gap-2">
                  {[5, 10, 20, 30].map(val => (
                    <button 
                      key={val}
                      onClick={() => setRiskTolerance([val])}
                      className="px-3 py-1 text-sm bg-black/40 hover:bg-primary/20 border border-primary/30 rounded-full transition-colors"
                      data-testid={`button-risk-pill-${val}`}
                    >
                      {val}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <label className="font-medium block mb-3">Rebalance Speed</label>
                  <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-primary/20">
                    {["Slow", "Medium", "Fast"].map(speed => (
                      <button
                        key={speed}
                        onClick={() => setRebalanceSpeed(speed)}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${rebalanceSpeed === speed ? "bg-primary text-white" : "text-muted-foreground hover:text-white"}`}
                        data-testid={`button-speed-${speed.toLowerCase()}`}
                      >
                        {speed}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="font-medium block mb-3">Stable Preference</label>
                  <div className="flex gap-2 p-1 bg-black/40 rounded-xl border border-primary/20">
                    {["USDC", "USDT", "DAI", "Mix"].map(pref => (
                      <button
                        key={pref}
                        onClick={() => setStablePref(pref)}
                        className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${stablePref === pref ? "bg-primary text-white" : "text-muted-foreground hover:text-white"}`}
                        data-testid={`button-stable-${pref.toLowerCase()}`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="glass-card p-8 border-green-500/30 relative overflow-hidden">
            <div className="absolute top-4 right-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            </div>
            
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <BarChart3 className="text-primary h-5 w-5" /> Market Regime
            </h3>
            
            <div className="flex flex-col items-center justify-center p-8 bg-black/40 rounded-xl border border-green-500/20 mb-6">
              <div className="text-sm text-muted-foreground uppercase tracking-wider mb-2 font-bold">Current State</div>
              <div className="text-4xl font-black text-green-500 tracking-widest mb-1" data-testid="text-market-state">BULL</div>
              <div className="text-xs text-green-400/80">High Conviction</div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <span className="text-muted-foreground">BTC Price</span>
                <span className="font-bold">$67,432.00</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <span className="text-muted-foreground">ETH Price</span>
                <span className="font-bold">$3,421.50</span>
              </div>
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <span className="text-muted-foreground">24h Volatility</span>
                <span className="font-bold text-orange-400">High (4.2%)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Next Rebalance</span>
                <span className="font-bold">in 4h 23m</span>
              </div>
            </div>
          </div>

          <div className="glass-card p-8">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Zap className="text-secondary h-5 w-5" /> Strategy Tips
            </h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Higher risk tolerance allows the strategy to stay in positions longer during drawdowns.
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Fast rebalancing incurs higher gas fees but reacts quicker to market shifts.
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Performance fees are only charged on profits above the high-water mark.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
