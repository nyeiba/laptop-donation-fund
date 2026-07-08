import { 
  Laptop, 
  Share2, 
  CheckCircle, 
  HelpCircle,
  Copy,
  TrendingUp,
  Award,
  Calendar
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface GoalProgressBarProps {
  collected: number;
  goal: number;
  donorCount: number;
  startedDate?: string;
}

export default function GoalProgressBar({ collected, goal, donorCount, startedDate }: GoalProgressBarProps) {
  const [copied, setCopied] = useState(false);
  const [addedAmount, setAddedAmount] = useState<number | null>(null);
  const [prevCollected, setPrevCollected] = useState<number>(collected);

  useEffect(() => {
    if (prevCollected > 0 && collected > prevCollected) {
      const diff = collected - prevCollected;
      setAddedAmount(diff);
      const timer = setTimeout(() => {
        setAddedAmount(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
    setPrevCollected(collected);
  }, [collected, prevCollected]);
  
  const percentage = Math.min(Math.round((collected / goal) * 100), 100);
  const leftToCollect = Math.max(goal - collected, 0);
  const isCompleted = collected >= goal;

  const handleCopyLink = () => {
    const text = 'https://laptop-donation-fund.vercel.app/';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text)
          .then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          })
          .catch((err) => {
            console.warn("Clipboard API failed, using fallback:", err);
            fallbackCopyText(text);
          });
      } else {
        fallbackCopyText(text);
      }
    } catch (e) {
      fallbackCopyText(text);
    }
  };

  const fallbackCopyText = (text: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    // Avoid scrolling to bottom
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      const successful = document.execCommand('copy');
      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        window.prompt("Copy this link to share with friends:", text);
      }
    } catch (err) {
      window.prompt("Copy this link to share with friends:", text);
    }
    document.body.removeChild(textArea);
  };

  const shareOnWhatsApp = () => {
    const text = `Hey friends! Help support the Laptop Fund Campaign to buy a laptop for college studies & programming. Let's contribute to the Rs. 50,000 goal! Check it out here: https://laptop-donation-fund.vercel.app/`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleSystemShare = async () => {
    const shareData = {
      title: 'Laptop Fund Campaign',
      text: "Help support the purchase of a laptop for learning, programming, and future projects.",
      url: 'https://laptop-donation-fund.vercel.app/',
    };
    
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <div className="bg-slate-900 rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden border border-slate-850" id="goal-progress-card">
      {/* Background radial soft light to make it look highly stylized */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" id="radial-glow" />

      <div className="relative z-10 space-y-6" id="progress-card-body">
        
        {/* Progress Header Status */}
        <div className="flex flex-wrap items-center justify-between gap-3" id="progress-header">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5" id="campaign-badge">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isCompleted ? 'bg-emerald-400' : 'bg-brand-400'}`} />
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isCompleted ? 'bg-emerald-500' : 'bg-brand-500'}`} />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {isCompleted ? 'Goal Met Successfully!' : 'Campaign Live'}
              </span>
            </div>
            <span className="text-slate-600 hidden sm:inline">•</span>
            <span className="text-[11px] font-mono text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-full border border-slate-700/50 flex items-center gap-1.5" id="started-date-badge">
              <Calendar className="w-3 h-3 text-slate-400" />
              <span>Started: {startedDate || 'June 30, 2026'}</span>
            </span>
          </div>

          <div className="text-xs bg-slate-800/80 border border-slate-700/50 px-3 py-1 rounded-full text-slate-300 font-semibold" id="donors-count-badge">
            🔥 {donorCount} Support{donorCount === 1 ? 'er' : 'ers'}
          </div>
        </div>

        {/* Large Stats */}
        <div className="grid grid-cols-2 gap-4" id="progress-stats-grid">
          <div id="collected-stat">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Total Collected</span>
            <div className="flex items-center gap-2 mt-1 flex-wrap" id="collected-stat-wrapper">
              <h2 className="font-display font-bold text-3xl md:text-4xl text-white tracking-tight">
                Rs. {collected.toLocaleString()}
              </h2>
              <AnimatePresence>
                {addedAmount !== null && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.6, x: -10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.6, y: -10 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                    className="text-xs md:text-sm font-extrabold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                    id="added-amount-badge"
                  >
                    +{addedAmount.toLocaleString()}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>
          <div className="text-right" id="left-stat">
            <span className="text-xs text-slate-400 font-semibold uppercase block">Left to Collect</span>
            <h2 className={`font-display font-bold text-3xl md:text-4xl tracking-tight mt-1 ${isCompleted ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isCompleted ? 'Rs. 0' : `Rs. ${leftToCollect.toLocaleString()}`}
            </h2>
          </div>
        </div>

        {/* Progress bar container */}
        <div className="space-y-2.5" id="progress-bar-wrapper">
          <div className="flex items-center justify-between text-xs font-semibold" id="progress-percentage-wrapper">
            <span className="text-slate-400">Campaign Target: Rs. {goal.toLocaleString()}</span>
            <span className="text-brand-400 font-mono text-sm">{percentage}%</span>
          </div>
          
          <div className="w-full bg-slate-800 h-4.5 rounded-full p-0.5 overflow-hidden border border-slate-750" id="progress-track">
            <motion.div 
              initial={{ width: '0%' }}
              animate={{ width: `${percentage}%` }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className={`h-full rounded-full bg-gradient-to-r relative ${
                isCompleted 
                  ? 'from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]' 
                  : 'from-brand-500 to-indigo-400 shadow-[0_0_12px_rgba(26,115,232,0.3)]'
              }`}
              id="progress-fill"
            >
              {/* Slanted shiny overlay for premium visual cue */}
              <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/10 to-transparent animate-pulse" />
            </motion.div>
          </div>
        </div>

        {/* Dynamic prompt message based on status */}
        <div className="p-4 bg-slate-800/50 border border-slate-800 rounded-2xl flex gap-3 items-start" id="motivation-box">
          {isCompleted ? (
            <>
              <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <strong>We did it!</strong> The goal of Rs. 50,000 has been reached. The campaign owner can now acquire their first development laptop. Thank you so much for your generosity! Scroll to see the laptop update!
              </p>
            </>
          ) : (
            <>
              <TrendingUp className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                Every rupee counts! Contributing to this fund directly enables a young developer to write their first line of professional code, do coursework, and open up freelancing opportunities.
              </p>
            </>
          )}
        </div>

        {/* Share buttons */}
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3" id="share-bar">
          <span className="text-xs text-slate-400 font-semibold flex items-center gap-1.5">
            <Share2 className="w-4 h-4 text-slate-400" /> Share with friends:
          </span>
          <div className="flex items-center gap-2" id="share-buttons">
            <button
              onClick={handleSystemShare}
              className="px-3 py-1.5 rounded-xl bg-brand-600/20 border border-brand-500/30 hover:bg-brand-600/30 text-brand-400 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
              id="share-native-btn"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
            <button
              onClick={shareOnWhatsApp}
              className="px-3 py-1.5 rounded-xl bg-emerald-600/10 border border-emerald-500/20 hover:bg-emerald-600/20 text-emerald-400 text-xs font-bold transition-all cursor-pointer"
              id="share-whatsapp-btn"
            >
              WhatsApp
            </button>
            <button
              onClick={handleCopyLink}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border border-slate-700/50"
              id="copy-link-btn"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
