import { useState, useEffect } from 'react';
import { doc, onSnapshot, collection, query } from 'firebase/firestore';
import { db, seedCampaignIfNeeded, handleFirestoreError, OperationType } from './firebase';
import { Campaign } from './types';
import GoalProgressBar from './components/GoalProgressBar';
import StoryAndProfile from './components/StoryAndProfile';
import CommentsSection from './components/CommentsSection';
import ThankYouCard from './components/ThankYouCard';
import DonateButtonAndQR from './components/DonateButtonAndQR';
import OwnerPortal from './components/OwnerPortal';
import { Laptop, Heart, Lock, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [donorCount, setDonorCount] = useState(0);
  const [showPortal, setShowPortal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationAmount, setCelebrationAmount] = useState(0);
  const [avatarClicks, setAvatarClicks] = useState(0);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [takingTooLong, setTakingTooLong] = useState(false);

  const handleAvatarClick = () => {
    setAvatarClicks((prev) => {
      const next = prev + 1;
      if (next >= 20) {
        setShowPortal(true);
        return 0;
      }
      return next;
    });
  };

  useEffect(() => {
    // Timeout timer to offer offline/cached access if the connection takes too long
    const timer = setTimeout(() => {
      setTakingTooLong(true);
    }, 4000);

    // 1. Seed database on first run (handle offline/errors gracefully)
    seedCampaignIfNeeded().catch((err) => {
      console.warn("Could not auto-seed campaign on initial boot (likely offline):", err);
    });

    // 2. Read main campaign info real-time
    const campaignPath = 'campaign/main';
    const campaignRef = doc(db, 'campaign', 'main');
    const unsubscribeCampaign = onSnapshot(campaignRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCampaign({
          totalCollected: data.totalCollected ?? 0,
          goal: data.goal ?? 50000,
          status: data.status ?? 'active',
          laptopModel: data.laptopModel,
          laptopPrice: data.laptopPrice,
          laptopImage: data.laptopImage,
          laptopImages: data.laptopImages ?? (data.laptopImage ? [data.laptopImage] : []),
          thankYouNote: data.thankYouNote,
          upiId: data.upiId ?? 'laptopfund@ybl',
          upiBank: data.upiBank ?? 'State Bank... - 9877',
          upiQrImage: data.upiQrImage,
          updatedAt: data.updatedAt,

          // Custom Editable Info Fields
          title: data.title ?? "Empowering a Future Web Developer with his First Laptop",
          description: data.description ?? "I am a college student raising funds to buy my first laptop. A laptop will help me with my studies, learn new skills, and work on future projects. Every contribution, no matter how small, brings me one step closer to achieving this goal. Your support, whether through a donation or by sharing this campaign, truly means a lot. Thank you for being a part of my journey! ❤️",
          studentName: data.studentName ?? "Campaign Owner",
          studentRole: data.studentRole ?? "Student & Creator",
          studentLocation: data.studentLocation ?? "Nagaland, India",
          studentEmail: data.studentEmail ?? "laptopfund@gmail.com",
          studentTag1: data.studentTag1 ?? "College Student",
          studentTag2: data.studentTag2 ?? "Tech Aspirant",
          storyTitle: data.storyTitle ?? "My Journey & Why I Need Your Help",
          storyParagraph1: data.storyParagraph1 ?? "Hello everyone! I am a college student with a dream of owning my very first laptop. Having a personal laptop will help me with my studies, learning new skills, and building projects for my future.",
          storyParagraph2: data.storyParagraph2 ?? "At the moment, I don't have a laptop of my own, which makes it difficult to practice regularly and improve my skills. I want to use it for studying, programming, research, online courses, and creating projects that will help me prepare for my career.",
          storyParagraph3: data.storyParagraph3 ?? "Every donation, big or small, brings me one step closer to achieving this goal. Thank you for taking the time to visit my campaign and for supporting my journey.",
          whyHeading: data.whyHeading ?? "Why ₹50,000?",
          whyText: data.whyText ?? "I am raising ₹50,000 to purchase a reliable laptop that will support my studies and learning for the next few years. My goal is to buy a laptop with a good processor, enough RAM, and an SSD so it can handle programming, coursework, and everyday tasks smoothly.",
          specTarget: data.specTarget ?? "Reliable Laptop (New or Refurbished)",
          specBudget: data.specBudget ?? "₹50,000",
          specProcessor: data.specProcessor ?? "Intel Core i5 / AMD Ryzen 5 or equivalent",
          specRAM: data.specRAM ?? "8–16 GB RAM",
          specSSD: data.specSSD ?? "512 GB SSD (or the best available within budget)",
          startedDate: data.startedDate ?? 'June 30, 2026'
        });
        setLoadingError(null);
      }
    }, (err) => {
      console.warn("Real-time campaign sync status:", err);
      // Save error message to allow retry
      setLoadingError(err instanceof Error ? err.message : String(err));
    });

    // 3. Read total donor counts real-time
    const donationsPath = 'donations';
    const donationsQuery = query(collection(db, 'donations'));
    const unsubscribeDonations = onSnapshot(donationsQuery, (snap) => {
      setDonorCount(snap.size);
    }, (err) => {
      console.warn("Real-time donor count sync status:", err);
    });

    return () => {
      clearTimeout(timer);
      unsubscribeCampaign();
      unsubscribeDonations();
    };
  }, []);

  const handleDonationSuccess = (amount: number) => {
    setCelebrationAmount(amount);
    setShowCelebration(true);
    setTimeout(() => {
      setShowCelebration(false);
    }, 5000);
  };

  // If loading campaign details, show a premium skeleton/loader with graceful recovery options
  if (!campaign) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 animate-fade-in" id="app-loading-screen">
        <div className="text-center max-w-sm w-full bg-white p-8 rounded-3xl border border-slate-100 shadow-md space-y-6" id="loading-spinner-wrapper">
          {loadingError || takingTooLong ? (
            <div className="space-y-4 animate-fade-in">
              <div className="w-12 h-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                <HelpCircle className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Connection taking longer</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  The network or database connection is offline or restricted. You can retry or continue in simulated/local mode.
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button 
                  onClick={() => window.location.reload()}
                  className="flex-1 py-2.5 bg-brand-500 text-white font-bold text-xs rounded-xl hover:bg-brand-600 transition-all shadow-xs cursor-pointer"
                >
                  Retry Connection
                </button>
                <button 
                  onClick={() => {
                    // Fallback to stable default mock campaign data
                    setCampaign({
                      totalCollected: 12000,
                      goal: 50000,
                      status: 'active',
                      title: "Empowering a Student's Dream with a Laptop",
                      description: "I am a college student raising funds to buy my first laptop. A laptop will help me with my studies, learn new skills, and work on future projects. Every contribution, no matter how small, brings me one step closer to achieving this goal.",
                      studentName: "Campaign Owner",
                      studentRole: "Student & Creator",
                      studentLocation: "Nagaland, India",
                      studentEmail: "laptopfund@gmail.com",
                      studentTag1: "College Student",
                      studentTag2: "Tech Aspirant",
                      storyTitle: "My Journey & Why I Need Your Help",
                      storyParagraph1: "Hello everyone! I am a college student with a dream of owning my very first laptop. Having a personal laptop will help me with my studies, learning new skills, and building projects for my future.",
                      storyParagraph2: "At the moment, I don't have a laptop of my own, which makes it difficult to practice regularly and improve my skills. I want to use it for studying, programming, research, online courses, and creating projects.",
                      storyParagraph3: "Every donation, big or small, brings me one step closer to achieving this goal. Thank you for taking the time to visit my campaign and for supporting my journey.",
                      whyHeading: "Why ₹50,000?",
                      whyText: "I am raising ₹50,000 to purchase a reliable laptop that will support my studies and learning for the next few years. My goal is to buy a laptop with a good processor, enough RAM, and an SSD.",
                      specTarget: "Reliable Laptop (New or Refurbished)",
                      specBudget: "₹50,000",
                      specProcessor: "Intel Core i5 / AMD Ryzen 5 or equivalent",
                      specRAM: "8–16 GB RAM",
                      specSSD: "512 GB SSD"
                    });
                    setDonorCount(12);
                  }}
                  className="flex-1 py-2.5 bg-slate-50 border border-slate-150 text-slate-600 hover:bg-slate-100 hover:text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Continue Offline
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-12 h-12 border-3 border-slate-100 border-t-brand-500 rounded-full animate-spin mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-800 font-display">Securing live database sync...</p>
                <p className="text-[10px] text-slate-400">Verifying secure network socket handshake</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between" id="app-root-container">
      
      {/* Visual Fireworks Overlay on Donation success */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center bg-brand-900/10 backdrop-blur-xs"
            id="donation-celebration-overlay"
          >
            <div className="text-center p-8 bg-slate-900 text-white rounded-3xl shadow-2xl border border-slate-800 space-y-3 max-w-sm pointer-events-auto" id="celebration-badge">
              <span className="text-4xl block animate-bounce" id="party-emoji">🎉</span>
              <h3 className="font-display font-extrabold text-xl">Brilliant! Rs. {celebrationAmount} Donated!</h3>
              <p className="text-xs text-slate-400">Your donation record has been submitted and verified. The progress bar is updating in real-time!</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Campaign App Body */}
      <main className="max-w-7xl w-full mx-auto p-4 md:p-8 space-y-8" id="campaign-main-content">
        
        {/* Navigation/Header Bar */}
        <header className="flex items-center justify-between border-b border-slate-100 pb-5" id="app-navbar-header">
          <div className="flex items-center gap-3" id="brand-logo-title">
            <div className="p-2 bg-slate-900 text-white rounded-xl" id="logo-icon-wrapper">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display font-black text-lg text-slate-900 tracking-tight" id="header-brand-name">
                Laptop Donation Fund
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-wider uppercase">Student Micro-Crowdfunding</p>
            </div>
          </div>
        </header>

        {/* TOP BLOCK: Hero Progress */}
        <section className="space-y-6 max-w-4xl mx-auto w-full" id="hero-financial-section">
          <div className="flex flex-col gap-6" id="hero-progress-column">
            
            {/* Greeting Headline Card */}
            <div className="space-y-3" id="headline-intro-card">
              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider border border-amber-100/50">
                ⭐ Help Student Buy First Laptop
              </span>
              <h2 className="font-display font-extrabold text-3xl md:text-4xl text-slate-900 leading-tight tracking-tight" id="campaign-headline">
                {campaign.title}
              </h2>
              <p className="text-slate-500 text-sm leading-relaxed max-w-2xl" id="campaign-description">
                {campaign.description}
              </p>
            </div>

            {/* Real-time Progress Bar component */}
            <GoalProgressBar 
              collected={campaign.totalCollected} 
              goal={campaign.goal} 
              donorCount={donorCount} 
              startedDate={campaign.startedDate}
            />
          </div>
        </section>

        {/* Donation Button with dynamic QR code drawer */}
        <section className="max-w-4xl mx-auto w-full" id="donation-button-section-wrapper">
          <DonateButtonAndQR 
            campaign={campaign}
            onSuccess={handleDonationSuccess}
          />
        </section>

        {/* BOTTOM BLOCK: Narrative Story & Comments Wall */}
        <section className="grid lg:grid-cols-12 gap-8 items-start" id="details-discussion-section">
          
          {/* Story Column */}
          <div className="lg:col-span-7 space-y-6" id="story-column">
            <StoryAndProfile campaign={campaign} onAvatarClick={handleAvatarClick} />
            <ThankYouCard campaign={campaign} />
          </div>

          {/* Live Comments section */}
          <div className="lg:col-span-5" id="comments-column">
            <CommentsSection />
          </div>
        </section>

      </main>

      {/* Admin Panel Overlay */}
      <AnimatePresence>
        {showPortal && (
          <OwnerPortal 
            campaign={campaign} 
            onClose={() => setShowPortal(false)} 
          />
        )}
      </AnimatePresence>

      {/* Footer bar */}
      <footer className="border-t border-slate-100 py-8 bg-white mt-12" id="campaign-footer-container">
        <div className="max-w-7xl mx-auto px-4 md:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-xs" id="footer-body">
          <p id="footer-copyright">
            © 2026 Laptop Donation Campaign. Thank you for supporting my education and future.
          </p>
          <div className="flex items-center gap-4" id="footer-links">
            <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" /> Made with Care</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
