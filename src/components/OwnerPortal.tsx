import React, { useState, useEffect } from 'react';
import { doc, updateDoc, serverTimestamp, collection, query, orderBy, onSnapshot, deleteDoc, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Campaign } from '../types';
import { 
  Lock, 
  Unlock, 
  Settings, 
  Laptop, 
  FileText, 
  CheckCircle2, 
  CheckCircle,
  Plus,
  ChevronRight, 
  X, 
  Smartphone, 
  QrCode, 
  Trash2,
  User,
  MapPin,
  Mail,
  Award,
  BookOpen,
  Upload,
  Heart,
  MessageSquare,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface OwnerPortalProps {
  campaign: Campaign;
  onClose: () => void;
}

export default function OwnerPortal({ campaign, onClose }: OwnerPortalProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [secondPassword, setSecondPassword] = useState('');
  const [authStep, setAuthStep] = useState<'passcode' | 'second'>('passcode');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'basics' | 'profile' | 'story' | 'specs' | 'upi' | 'moderation'>('basics');

  // Form states for Campaign settings
  const [status, setStatus] = useState<'active' | 'completed'>(campaign.status || 'active');
  const [laptopModel, setLaptopModel] = useState(campaign.laptopModel || '');
  const [laptopPrice, setLaptopPrice] = useState<number>(campaign.laptopPrice || 0);
  const [thankYouNote, setThankYouNote] = useState(campaign.thankYouNote || '');
  const [laptopImages, setLaptopImages] = useState<string[]>(
    campaign.laptopImages || (campaign.laptopImage ? [campaign.laptopImage] : [])
  );
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [upiId, setUpiId] = useState(campaign.upiId !== undefined ? campaign.upiId : 'laptopfund@ybl');
  const [upiBank, setUpiBank] = useState(campaign.upiBank !== undefined ? campaign.upiBank : 'State Bank... - 9877');
  const [upiQrImage, setUpiQrImage] = useState(campaign.upiQrImage || '');
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [totalCollected, setTotalCollected] = useState<number>(campaign.totalCollected ?? 0);
  const [goal, setGoal] = useState<number>(campaign.goal ?? 50000);
  const [showUpiClearConfirm, setShowUpiClearConfirm] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const [startedDate, setStartedDate] = useState(campaign.startedDate || 'June 30, 2026');

  // Quick Manual Adding states
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [quickCustomAmount, setQuickCustomAmount] = useState('');
  const [quickAddSuccess, setQuickAddSuccess] = useState(false);

  // Moderation state
  const [moderationComments, setModerationComments] = useState<any[]>([]);
  const [moderationDonations, setModerationDonations] = useState<any[]>([]);
  const [deletingDonationId, setDeletingDonationId] = useState<string | null>(null);
  const [newDonationName, setNewDonationName] = useState('');
  const [newDonationAmount, setNewDonationAmount] = useState<number | ''>('');
  const [newDonationMsg, setNewDonationMsg] = useState('');
  const [replyInputs, setReplyInputs] = useState<{[commentId: string]: string}>({});

  // New Custom Editable Campaign info states
  const [title, setTitle] = useState(campaign.title ?? "Empowering a Future Web Developer with his First Laptop");
  const [description, setDescription] = useState(campaign.description ?? "I am a college student raising funds to buy my first laptop. A laptop will help me with my studies, learn new skills, and work on future projects. Every contribution, no matter how small, brings me one step closer to achieving this goal. Your support, whether through a donation or by sharing this campaign, truly means a lot. Thank you for being a part of my journey! ❤️");
  const [studentName, setStudentName] = useState(campaign.studentName ?? "Campaign Owner");
  const [studentRole, setStudentRole] = useState(campaign.studentRole ?? "Student & Creator");
  const [studentLocation, setStudentLocation] = useState(campaign.studentLocation ?? "Nagaland, India");
  const [studentEmail, setStudentEmail] = useState(campaign.studentEmail ?? "laptopfund@gmail.com");
  const [studentTag1, setStudentTag1] = useState(campaign.studentTag1 ?? "College Student");
  const [studentTag2, setStudentTag2] = useState(campaign.studentTag2 ?? "Tech Aspirant");
  const [storyTitle, setStoryTitle] = useState(campaign.storyTitle ?? "My Journey & Why I Need Your Help");
  const [storyParagraph1, setStoryParagraph1] = useState(campaign.storyParagraph1 ?? "Hello everyone! I am a college student with a dream of owning my very first laptop. Having a personal laptop will help me with my studies, learning new skills, and building projects for my future.");
  const [storyParagraph2, setStoryParagraph2] = useState(campaign.storyParagraph2 ?? "At the moment, I don't have a laptop of my own, which makes it difficult to practice regularly and improve my skills. I want to use it for studying, programming, research, online courses, and creating projects that will help me prepare for my career.");
  const [storyParagraph3, setStoryParagraph3] = useState(campaign.storyParagraph3 ?? "Every donation, big or small, brings me one step closer to achieving this goal. Thank you for taking the time to visit my campaign and for supporting my journey.");
  const [whyHeading, setWhyHeading] = useState(campaign.whyHeading ?? "Why ₹50,000?");
  const [whyText, setWhyText] = useState(campaign.whyText ?? "I am raising ₹50,000 to purchase a reliable laptop that will support my studies and learning for the next few years. My goal is to buy a laptop with a good processor, enough RAM, and an SSD so it can handle programming, coursework, and everyday tasks smoothly.");
  const [specTarget, setSpecTarget] = useState(campaign.specTarget ?? "Reliable Laptop (New or Refurbished)");
  const [specBudget, setSpecBudget] = useState(campaign.specBudget ?? "₹50,000");
  const [specProcessor, setSpecProcessor] = useState(campaign.specProcessor ?? "Intel Core i5 / AMD Ryzen 5 or equivalent");
  const [specRAM, setSpecRAM] = useState(campaign.specRAM ?? "8–16 GB RAM");
  const [specSSD, setSpecSSD] = useState(campaign.specSSD ?? "512 GB SSD (or the best available within budget)");

  const [isUploading, setIsUploading] = useState(false);

  const compressImageFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 600;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
            resolve(compressedDataUrl);
          } else {
            reject(new Error("Failed to get 2D context"));
          }
        };
        img.onerror = () => {
          reject(new Error("Failed to load image"));
        };
        img.src = event.target?.result as string;
      };
      reader.onerror = () => {
        reject(new Error("FileReader failed"));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentCount = laptopImages.length;
    const remainingSlots = 5 - currentCount;
    if (remainingSlots <= 0) {
      alert("Maximum of 5 photos already reached!");
      return;
    }

    setIsUploading(true);
    const filesToProcess = (Array.from(files) as File[]).slice(0, remainingSlots);

    try {
      const compressionPromises = filesToProcess.map(file => compressImageFile(file));
      const compressedImages = await Promise.all(compressionPromises);
      
      setLaptopImages(prev => {
        const next = [...prev, ...compressedImages];
        return next.slice(0, 5);
      });
    } catch (err) {
      console.error("Error compressing some of the images:", err);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddCustomUrl = () => {
    const url = customUrlInput.trim();
    if (!url) return;
    setLaptopImages(prev => {
      if (prev.length >= 5) {
        return prev;
      }
      return [...prev, url];
    });
    setCustomUrlInput('');
  };

  const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingQr(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 500;
        const MAX_HEIGHT = 500;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setUpiQrImage(compressedDataUrl);
        }
        setIsUploadingQr(false);
      };
      img.onerror = () => {
        setIsUploadingQr(false);
      };
      img.src = event.target?.result as string;
    };
    reader.onerror = () => {
      setIsUploadingQr(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAuthenticate = (e: React.FormEvent) => {
    e.preventDefault();
    if (authStep === 'passcode') {
      if (password === '28189800') {
        setAuthStep('second');
        setErrorMsg('');
      } else {
        setErrorMsg('Incorrect passcode. Please try again.');
      }
    } else if (authStep === 'second') {
      if (secondPassword === 'changsang') {
        setIsAuthenticated(true);
        setErrorMsg('');
      } else {
        setErrorMsg('Incorrect verification password. Please try again.');
      }
    }
  };

  // Real-time listeners for comments and donations once authenticated
  useEffect(() => {
    if (!isAuthenticated) return;

    // 1. Fetch comments real-time
    const qComments = query(collection(db, 'comments'), orderBy('timestamp', 'desc'));
    const unsubscribeComments = onSnapshot(qComments, (snap) => {
      const fetched: any[] = [];
      snap.forEach((docSnap) => {
        fetched.push({
          id: docSnap.id,
          ...docSnap.data()
        });
      });
      setModerationComments(fetched);
    }, (err) => {
      console.error("Error loading comments:", err);
    });

    // 2. Fetch donations real-time
    const qDonations = query(collection(db, 'donations'), orderBy('timestamp', 'desc'));
    const unsubscribeDonations = onSnapshot(qDonations, (snap) => {
      const fetched: any[] = [];
      snap.forEach((docSnap) => {
        fetched.push({
          id: docSnap.id,
          ...docSnap.data()
        });
      });
      setModerationDonations(fetched);
    }, (err) => {
      console.error("Error loading donations:", err);
    });

    return () => {
      unsubscribeComments();
      unsubscribeDonations();
    };
  }, [isAuthenticated]);

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteDoc(doc(db, 'comments', commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const handleDeleteDonation = async (donationId: string) => {
    try {
      await deleteDoc(doc(db, 'donations', donationId));
    } catch (err) {
      console.error("Failed to delete donation:", err);
    }
  };

  const handleAddManualDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDonationAmount) return;

    try {
      await addDoc(collection(db, 'donations'), {
        donorName: newDonationName.trim() || 'Anonymous Supporter (Manual)',
        amount: Number(newDonationAmount),
        message: newDonationMsg.trim() || 'Manual offline donation.',
        timestamp: serverTimestamp()
      });
      setNewDonationName('');
      setNewDonationAmount('');
      setNewDonationMsg('');
    } catch (err) {
      console.error("Failed to add offline donation:", err);
    }
  };

  const handleQuickAddPayment = async (amount: number) => {
    if (isQuickAdding || amount <= 0) return;
    setIsQuickAdding(true);
    setQuickAddSuccess(false);
    try {
      const campaignRef = doc(db, 'campaign', 'main');
      const newTotal = Number(totalCollected) + amount;
      
      // Update local state first
      setTotalCollected(newTotal);

      // 1. Update totalCollected in campaign document
      await updateDoc(campaignRef, {
        totalCollected: newTotal,
        updatedAt: serverTimestamp()
      });

      // 2. Add donation entry to public history
      await addDoc(collection(db, 'donations'), {
        donorName: 'Anonymous Supporter (Manual)',
        amount: amount,
        message: 'Manual UPI / cash donation registered by campaign creator.',
        timestamp: serverTimestamp()
      });

      setQuickAddSuccess(true);
      setTimeout(() => setQuickAddSuccess(false), 4000);
    } catch (err) {
      console.error("Failed to quick add payment:", err);
      // Revert local state if error occurs
      setTotalCollected(campaign.totalCollected ?? 0);
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleCustomAddPayment = async () => {
    const amt = Number(quickCustomAmount);
    if (!amt || amt <= 0) return;
    await handleQuickAddPayment(amt);
    setQuickCustomAmount('');
  };

  const handleUpdateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const campaignPath = 'campaign/main';
    try {
      const campaignRef = doc(db, 'campaign', 'main');
      await updateDoc(campaignRef, {
        status: status,
        totalCollected: Number(totalCollected),
        goal: Number(goal),
        laptopModel: laptopModel.trim(),
        laptopPrice: Number(laptopPrice),
        laptopImage: laptopImages[0] || '',
        laptopImages: laptopImages,
        thankYouNote: thankYouNote.trim(),
        upiId: upiId.trim(),
        upiBank: upiBank.trim(),
        upiQrImage: upiQrImage,
        startedDate: startedDate.trim(),
        updatedAt: serverTimestamp(),

        // Dynamic campaign content
        title: title.trim(),
        description: description.trim(),
        studentName: studentName.trim(),
        studentRole: studentRole.trim(),
        studentLocation: studentLocation.trim(),
        studentEmail: studentEmail.trim(),
        studentTag1: studentTag1.trim(),
        studentTag2: studentTag2.trim(),
        storyTitle: storyTitle.trim(),
        storyParagraph1: storyParagraph1.trim(),
        storyParagraph2: storyParagraph2.trim(),
        storyParagraph3: storyParagraph3.trim(),
        whyHeading: whyHeading.trim(),
        whyText: whyText.trim(),
        specTarget: specTarget.trim(),
        specBudget: specBudget.trim(),
        specProcessor: specProcessor.trim(),
        specRAM: specRAM.trim(),
        specSSD: specSSD.trim(),
      });

      // Quick 800ms visual delay for sweet feedback
      setTimeout(() => {
        setIsSubmitting(false);
        onClose();
      }, 800);
    } catch (err) {
      setIsSubmitting(false);
      handleFirestoreError(err, OperationType.UPDATE, campaignPath);
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50" 
      id="owner-portal-overlay"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onMouseUp={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-3xl w-full max-w-lg overflow-hidden border border-slate-100 shadow-2xl flex flex-col max-h-[90vh]"
        id="owner-portal-modal"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between text-white border-b border-slate-800" id="portal-header-bar">
          <div className="flex items-center gap-2" id="portal-title-wrapper">
            <Settings className="w-5 h-5 text-brand-400" />
            <h3 className="font-display font-bold text-sm">Campaign Manager Portal</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
            id="close-portal-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Panel */}
        <div className="p-6 md:p-8 overflow-y-auto" id="portal-content-body">
          <AnimatePresence mode="wait">
            
            {/* LOGIN STATE */}
            {!isAuthenticated ? (
              <motion.div
                key="auth-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6 py-4"
                id="portal-login-view"
              >
                <div className="text-center space-y-2" id="auth-header">
                  <div className="p-3.5 bg-slate-50 border border-slate-100 text-slate-400 rounded-full w-fit mx-auto" id="lock-icon-wrapper">
                    {authStep === 'passcode' ? (
                      <Lock className="w-6 h-6" />
                    ) : (
                      <ShieldAlert className="w-6 h-6 text-amber-500 animate-pulse" />
                    )}
                  </div>
                  <label htmlFor="passcode-input" className="font-display font-bold text-lg text-slate-800 block cursor-pointer">
                    {authStep === 'passcode' ? 'Enter Admin Passcode' : 'Second Verification'}
                  </label>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    {authStep === 'passcode'
                      ? 'Verify access to post laptop purchase updates, toggle campaign states, or add your thank-you letter.'
                      : 'Please enter your second verification password to fully unlock the dashboard.'}
                  </p>
                </div>

                <form onSubmit={handleAuthenticate} className="space-y-4" id="auth-form">
                  <div className="space-y-1.5" id="passcode-field">
                    {authStep === 'passcode' ? (
                      <input
                        type="password"
                        placeholder="Enter Admin Passcode"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center font-semibold text-slate-800 tracking-widest focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                        id="passcode-input"
                      />
                    ) : (
                      <input
                        type="password"
                        placeholder="Enter Verification Password"
                        value={secondPassword}
                        onChange={(e) => setSecondPassword(e.target.value)}
                        required
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center font-semibold text-slate-800 tracking-widest focus:outline-hidden focus:ring-2 focus:ring-brand-500/20"
                        id="second-password-input"
                      />
                    )}
                  </div>
                  
                  {errorMsg && (
                    <p className="text-xs text-rose-500 font-bold text-center" id="auth-error-msg">{errorMsg}</p>
                  )}

                  <div className="flex gap-2" id="auth-buttons">
                    {authStep === 'second' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthStep('passcode');
                          setErrorMsg('');
                        }}
                        className="w-1/3 py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-sm transition-all flex items-center justify-center gap-1 cursor-pointer"
                        id="auth-back-btn"
                      >
                        Back
                      </button>
                    )}
                    <button
                      type="submit"
                      className={`py-3 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer ${authStep === 'second' ? 'w-2/3' : 'w-full'}`}
                      id="auth-submit-btn"
                    >
                      <span>{authStep === 'passcode' ? 'Next Step' : 'Unlock Dashboard'}</span>
                      <Unlock className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
                 /* LOGGED IN DASHBOARD STATE */
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4 flex flex-col h-full"
                id="portal-dashboard-view"
              >
                <div>
                  <h4 className="font-display font-bold text-base text-slate-850">Campaign Control Board</h4>
                  <p className="text-xs text-slate-400">Configure real-time campaign states, student profiles, full-length story blocks, preferred specs, and UPI QR targets.</p>
                </div>

                {/* Tab selector */}
                <div className="flex border-b border-slate-100 overflow-x-auto scrollbar-none gap-1 pb-1" id="portal-tab-bar">
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('basics')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'basics' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    Campaign
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('profile')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'profile' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    Profile
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('story')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'story' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    Story
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('specs')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'specs' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    Specs
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('upi')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'upi' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    UPI & Goal
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setActiveTab('moderation')} 
                    className={`px-3 py-1.5 text-xs font-bold whitespace-nowrap rounded-lg transition-all cursor-pointer ${activeTab === 'moderation' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
                  >
                    Moderation & Replies
                  </button>
                </div>

                {activeTab !== 'moderation' ? (
                  <form onSubmit={handleUpdateCampaign} className="space-y-4" id="campaign-update-form">
                  
                  {/* TAB 1: CAMPAIGN BASICS & STATUS */}
                  {activeTab === 'basics' && (
                    <div className="space-y-4" id="tab-basics-content">
                      {/* Status Toggle */}
                      <div className="space-y-2" id="status-toggle-field">
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Campaign State</label>
                        <div className="grid grid-cols-2 gap-2" id="status-toggle-grid">
                          <button
                            type="button"
                            onClick={() => setStatus('active')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              status === 'active'
                                ? 'bg-brand-50 border-brand-200 text-brand-700'
                                : 'bg-slate-50 border-slate-100 text-slate-500'
                            }`}
                            id="set-active-btn"
                          >
                            Active Funding
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatus('completed')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              status === 'completed'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-50 border-slate-100 text-slate-500'
                            }`}
                            id="set-completed-btn"
                          >
                            Laptop Bought
                          </button>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <div className="space-y-3" id="basics-text-fields">
                        <div className="space-y-1" id="main-title-field">
                          <label htmlFor="main-title-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Campaign Title</label>
                          <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="main-title-input"
                          />
                        </div>
                        <div className="space-y-1" id="main-desc-field">
                          <label htmlFor="main-desc-textarea" className="text-xs font-semibold text-slate-500 cursor-pointer">Short Summary</label>
                          <textarea
                            rows={4}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-hidden resize-none"
                            id="main-desc-textarea"
                          />
                        </div>
                        <div className="space-y-1" id="main-startdate-field">
                          <label htmlFor="main-startdate-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Campaign Start Date / Time</label>
                          <input
                            type="text"
                            placeholder="June 30, 2026"
                            value={startedDate}
                            onChange={(e) => setStartedDate(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="main-startdate-input"
                          />
                        </div>
                      </div>

                      {/* POST-PURCHASE LAPTOP PHOTO & THANK-YOU NOTE SECTIONS */}
                      <div className="bg-emerald-50/40 border border-emerald-100 p-4 rounded-2xl space-y-3" id="completed-details-box">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                            <Laptop className="w-4 h-4" /> Purchased Laptop & Thank-You Note
                          </span>
                          <div className="flex items-center gap-1.5">
                            {(laptopModel || laptopPrice || laptopImages.length > 0 || thankYouNote) ? (
                              showClearConfirm ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async (e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setLaptopModel('');
                                      setLaptopPrice(0);
                                      setLaptopImages([]);
                                      setThankYouNote('');
                                      setShowClearConfirm(false);
                                      setStatus('active'); // revert to active status since laptop details are cleared
                                      
                                      try {
                                        const campaignRef = doc(db, 'campaign', 'main');
                                        await updateDoc(campaignRef, {
                                          laptopModel: '',
                                          laptopPrice: 0,
                                          laptopImage: '',
                                          laptopImages: [],
                                          thankYouNote: '',
                                          status: 'active',
                                          updatedAt: serverTimestamp()
                                        });
                                      } catch (err) {
                                        console.error("Failed to clear details in Firestore:", err);
                                      }
                                    }}
                                    className="text-[9px] font-extrabold text-white bg-rose-600 hover:bg-rose-700 px-2 py-1 rounded-lg transition-all cursor-pointer shadow-xs"
                                  >
                                    Confirm Clear
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setShowClearConfirm(false);
                                    }}
                                    className="text-[9px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg transition-all cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setShowClearConfirm(true);
                                  }}
                                  className="text-[9px] font-extrabold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer"
                                  title="Delete all details"
                                >
                                  <Trash2 className="w-3 h-3" /> Clear Details
                                </button>
                              )
                            ) : null}
                            {status !== 'completed' && (
                              <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-wider border border-slate-200/40">
                                Draft / Placeholder Mode
                              </span>
                            )}
                          </div>
                        </div>
                        {status !== 'completed' && (
                          <p className="text-[9px] text-slate-500 leading-relaxed bg-white/60 p-2 py-1.5 px-2.5 rounded-xl border border-slate-100">
                            💡 You can upload your laptop photo and write your thank-you note now as a draft. They will be displayed as interactive placeholders on the live page so backers know what's coming! Once you mark the campaign status above as <strong>Completed</strong>, your actual uploaded photo and letter will go live!
                          </p>
                        )}
                        
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label htmlFor="laptop-model-input" className="text-[10px] font-bold text-slate-500 cursor-pointer">Laptop Model</label>
                            <input
                              type="text"
                              placeholder="e.g. ASUS Vivobook Go 15"
                              value={laptopModel}
                              onChange={(e) => setLaptopModel(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="laptop-model-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label htmlFor="laptop-price-input" className="text-[10px] font-bold text-slate-500 cursor-pointer">Price Paid (Rs.)</label>
                            <input
                              type="number"
                              placeholder="e.g. 48990"
                              value={laptopPrice || ''}
                              onChange={(e) => setLaptopPrice(e.target.value ? Number(e.target.value) : 0)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="laptop-price-input"
                            />
                          </div>
                        </div>

                        {/* Photo Upload & URL options */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold text-slate-500 block">Laptop Photos ({laptopImages.length}/5)</label>
                            {laptopImages.length > 0 && (
                              showDeleteAllConfirm ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async (e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setLaptopImages([]);
                                      setShowDeleteAllConfirm(false);
                                      
                                      try {
                                        const campaignRef = doc(db, 'campaign', 'main');
                                        await updateDoc(campaignRef, {
                                          laptopImage: '',
                                          laptopImages: [],
                                          updatedAt: serverTimestamp()
                                        });
                                      } catch (err) {
                                        console.error("Failed to delete photos in Firestore:", err);
                                      }
                                    }}
                                    className="text-[9px] font-extrabold text-white bg-rose-600 hover:bg-rose-700 px-2 py-0.5 rounded-md transition-all cursor-pointer shadow-xs"
                                  >
                                    Confirm Delete All
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setShowDeleteAllConfirm(false);
                                    }}
                                    className="text-[9px] font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setShowDeleteAllConfirm(true);
                                  }}
                                  className="text-[9px] font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" /> Delete All
                                </button>
                              )
                            )}
                          </div>
                          
                          {/* Image Thumbnails Grid */}
                          {laptopImages.length > 0 && (
                            <div className="grid grid-cols-5 gap-1.5 p-2 bg-slate-50 rounded-xl border border-slate-100">
                              {laptopImages.map((img, idx) => (
                                <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 shadow-3xs group bg-white">
                                  <img 
                                    src={img} 
                                    alt={`Laptop photo ${idx + 1}`} 
                                    className="w-full h-full object-cover" 
                                  />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        const nextImages = laptopImages.filter((_, i) => i !== idx);
                                        setLaptopImages(nextImages);
                                      }}
                                      className="p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition-all cursor-pointer shadow-sm"
                                      title="Delete Photo"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <span className="absolute bottom-0.5 right-0.5 text-[8px] font-mono font-bold bg-black/60 text-white px-1 rounded-sm scale-75">
                                    #{idx + 1}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {laptopImages.length < 5 ? (
                            <div className="space-y-2">
                              {/* Add Photo Button (Trigger hidden input) */}
                              <div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleImageFileChange}
                                    className="hidden"
                                    id="laptop-photo-upload"
                                />
                                <label
                                    htmlFor="laptop-photo-upload"
                                    className={`w-full flex items-center justify-center gap-1.5 border border-dashed border-slate-300 hover:border-slate-400 rounded-xl px-3 py-2 bg-slate-50 hover:bg-slate-100 transition-all text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer shadow-xs ${
                                      isUploading ? 'opacity-50 pointer-events-none' : ''
                                    }`}
                                >
                                  <Upload className="w-3.5 h-3.5 text-slate-500" />
                                  {isUploading ? 'Uploading & Compressing...' : 'Add Photo / Upload Image'}
                                </label>
                              </div>

                              {/* Custom URL Option */}
                              <div className="flex gap-1.5 items-end">
                                <div className="flex-1 min-w-0">
                                  <label htmlFor="laptop-image-url-input" className="text-[9px] font-bold text-slate-400 block mb-1 cursor-pointer">Or paste a custom image URL</label>
                                  <input
                                      type="url"
                                      placeholder="https://example.com/photo.jpg"
                                      value={customUrlInput}
                                      onChange={(e) => setCustomUrlInput(e.target.value)}
                                      className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-600 focus:outline-hidden"
                                      id="laptop-image-url-input"
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleAddCustomUrl();
                                        }
                                      }}
                                  />
                                </div>
                                <button
                                  type="button"
                                  onClick={handleAddCustomUrl}
                                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 hover:text-indigo-800 text-xs font-bold rounded-xl border border-indigo-200 transition-all cursor-pointer h-[34px] flex items-center justify-center"
                                >
                                  Add URL
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-100 rounded-xl p-2 text-center">
                              ✓ Maximum of 5 photos reached! Delete some to add new ones.
                            </p>
                          )}
                        </div>

                        {/* Thank You Note */}
                        <div className="space-y-1">
                          <label htmlFor="thank-you-note-textarea" className="text-[10px] font-bold text-slate-500 block cursor-pointer">Thank You Message to Backers</label>
                          <textarea
                              rows={3}
                              value={thankYouNote}
                              onChange={(e) => setThankYouNote(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-[11px] text-slate-700 focus:outline-hidden resize-none"
                              id="thank-you-note-textarea"
                              placeholder="Write a personal thank-you letter to your backers..."
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: STUDENT PROFILE */}
                  {activeTab === 'profile' && (
                    <div className="space-y-3.5" id="tab-profile-content">
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label htmlFor="student-name-input" className="text-xs font-semibold text-slate-500 flex items-center gap-1 cursor-pointer">
                            <User className="w-3.5 h-3.5 text-slate-400" /> Student Name
                          </label>
                          <input
                            type="text"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-name-input"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="student-role-input" className="text-xs font-semibold text-slate-500 flex items-center gap-1 cursor-pointer">
                            <Award className="w-3.5 h-3.5 text-slate-400" /> Role Label
                          </label>
                          <input
                            type="text"
                            value={studentRole}
                            onChange={(e) => setStudentRole(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-role-input"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label htmlFor="student-location-input" className="text-xs font-semibold text-slate-500 flex items-center gap-1 cursor-pointer">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" /> Location
                          </label>
                          <input
                            type="text"
                            value={studentLocation}
                            onChange={(e) => setStudentLocation(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-location-input"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="student-email-input" className="text-xs font-semibold text-slate-500 flex items-center gap-1 cursor-pointer">
                            <Mail className="w-3.5 h-3.5 text-slate-400" /> Contact Email (Optional)
                          </label>
                          <input
                            type="email"
                            placeholder="e.g. laptopfund@gmail.com"
                            value={studentEmail}
                            onChange={(e) => setStudentEmail(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-email-input"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label htmlFor="student-tag1-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Profile Tag 1</label>
                          <input
                            type="text"
                            value={studentTag1}
                            onChange={(e) => setStudentTag1(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-tag1-input"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="student-tag2-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Profile Tag 2</label>
                          <input
                            type="text"
                            value={studentTag2}
                            onChange={(e) => setStudentTag2(e.target.value)}
                            required
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="student-tag2-input"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: LONG NARRATIVE STORY */}
                  {activeTab === 'story' && (
                    <div className="space-y-3.5 max-h-[50vh] overflow-y-auto pr-1 scrollbar-thin" id="tab-story-content">
                      <div className="space-y-1">
                        <label htmlFor="story-title-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Narrative Section Title</label>
                        <input
                          type="text"
                          value={storyTitle}
                          onChange={(e) => setStoryTitle(e.target.value)}
                          required
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="story-title-input"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="story-paragraph1-textarea" className="text-xs font-semibold text-slate-500 cursor-pointer">Paragraph 1 (Intro)</label>
                        <textarea
                          rows={3}
                          value={storyParagraph1}
                          onChange={(e) => setStoryParagraph1(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-hidden resize-none"
                          id="story-paragraph1-textarea"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="story-paragraph2-textarea" className="text-xs font-semibold text-slate-500 cursor-pointer">Paragraph 2 (Details)</label>
                        <textarea
                          rows={3}
                          value={storyParagraph2}
                          onChange={(e) => setStoryParagraph2(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-hidden resize-none"
                          id="story-paragraph2-textarea"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="story-paragraph3-textarea" className="text-xs font-semibold text-slate-500 cursor-pointer">Paragraph 3 (Outro)</label>
                        <textarea
                          rows={3}
                          value={storyParagraph3}
                          onChange={(e) => setStoryParagraph3(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-hidden resize-none"
                          id="story-paragraph3-textarea"
                        />
                      </div>

                      <div className="border-t border-slate-100 pt-3 mt-1 space-y-3">
                        <div className="space-y-1">
                          <label htmlFor="why-heading-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Why Callout Heading</label>
                          <input
                            type="text"
                            value={whyHeading}
                            onChange={(e) => setWhyHeading(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                            id="why-heading-input"
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="why-text-textarea" className="text-xs font-semibold text-slate-500 cursor-pointer">Why Callout Text Body</label>
                          <textarea
                            rows={3}
                            value={whyText}
                            onChange={(e) => setWhyText(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-hidden resize-none"
                            id="why-text-textarea"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: LAPTOP PREFERRED SPECIFICATIONS */}
                  {activeTab === 'specs' && (
                    <div className="space-y-3" id="tab-specs-content">
                      <div className="space-y-1">
                        <label htmlFor="spec-target-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Target Spec</label>
                        <input
                          type="text"
                          value={specTarget}
                          onChange={(e) => setSpecTarget(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="spec-target-input"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="spec-budget-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Budget Limit</label>
                        <input
                          type="text"
                          value={specBudget}
                          onChange={(e) => setSpecBudget(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="spec-budget-input"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="spec-processor-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Processor Spec</label>
                        <input
                          type="text"
                          value={specProcessor}
                          onChange={(e) => setSpecProcessor(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="spec-processor-input"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="spec-ram-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Memory (RAM) Spec</label>
                        <input
                          type="text"
                          value={specRAM}
                          onChange={(e) => setSpecRAM(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="spec-ram-input"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="spec-ssd-input" className="text-xs font-semibold text-slate-500 cursor-pointer">Storage (SSD) Spec</label>
                        <input
                          type="text"
                          value={specSSD}
                          onChange={(e) => setSpecSSD(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                          id="spec-ssd-input"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 5: GOAL AND UPI SCANNERS */}
                  {activeTab === 'upi' && (
                    <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1 scrollbar-thin" id="tab-upi-content">
                      {/* Progress & Goal */}
                      <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-3" id="funding-progress-config-group">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                          <Settings className="w-4 h-4 text-brand-500" /> Goal & Progress Setup
                        </span>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <label htmlFor="funding-goal-input" className="text-[10px] font-bold text-slate-500 uppercase cursor-pointer">Funding Goal (Rs.)</label>
                            <input
                              type="number"
                              value={goal}
                              onChange={(e) => setGoal(Number(e.target.value))}
                              required
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="funding-goal-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label htmlFor="total-collected-input" className="text-[10px] font-bold text-slate-500 uppercase cursor-pointer">Collected (Rs.)</label>
                            <input
                              type="number"
                              value={totalCollected}
                              onChange={(e) => setTotalCollected(Number(e.target.value))}
                              required
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="total-collected-input"
                            />
                          </div>
                        </div>

                        {/* Quick Manual Payments Addition */}
                        <div className="pt-3 border-t border-slate-200/60 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <label htmlFor="quick-custom-amount-input" className="text-[10px] font-bold text-slate-500 uppercase tracking-wide cursor-pointer">
                              Quick Manual / UPI Logger
                            </label>
                            {quickAddSuccess && (
                              <span className="text-[10px] text-emerald-600 font-extrabold flex items-center gap-1 animate-pulse">
                                <CheckCircle className="w-3.5 h-3.5" /> Added & Logged!
                              </span>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-5 gap-1.5" id="quick-manual-preset-btns">
                            <button
                              type="button"
                              onClick={() => handleQuickAddPayment(100)}
                              disabled={isQuickAdding}
                              className="py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 hover:text-brand-800 border border-brand-150 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer disabled:opacity-40"
                            >
                              +100
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAddPayment(250)}
                              disabled={isQuickAdding}
                              className="py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 hover:text-brand-800 border border-brand-150 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer disabled:opacity-40"
                            >
                              +250
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAddPayment(500)}
                              disabled={isQuickAdding}
                              className="py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 hover:text-brand-800 border border-brand-150 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer disabled:opacity-40"
                            >
                              +500
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAddPayment(1000)}
                              disabled={isQuickAdding}
                              className="py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 hover:text-brand-800 border border-brand-150 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer disabled:opacity-40"
                            >
                              +1k
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickAddPayment(5000)}
                              disabled={isQuickAdding}
                              className="py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 hover:text-brand-800 border border-brand-150 rounded-lg text-[10px] font-extrabold transition-all cursor-pointer disabled:opacity-40"
                            >
                              +5k
                            </button>
                          </div>
                          
                          {/* Optional Custom Input for custom manual addition */}
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <div className="relative flex-1">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">₹</span>
                              <input
                                type="number"
                                placeholder="Add custom manual amount"
                                value={quickCustomAmount}
                                onChange={(e) => setQuickCustomAmount(e.target.value)}
                                className="w-full bg-white border border-slate-200 rounded-xl pl-5 pr-2 py-1.5 text-xs text-slate-700 focus:outline-hidden font-medium"
                                id="quick-custom-amount-input"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={handleCustomAddPayment}
                              disabled={isQuickAdding || !quickCustomAmount || Number(quickCustomAmount) <= 0}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0"
                            >
                              Log Add
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* UPI Setup */}
                      <div className="bg-slate-50 border border-slate-100 p-4 rounded-2xl space-y-3" id="upi-scanner-config-group">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 uppercase tracking-wide">
                          <Smartphone className="w-4 h-4 text-brand-500" /> UPI Scanner Setup
                        </span>
                        
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <label htmlFor="upi-id-input" className="text-[10px] font-bold text-slate-500 uppercase cursor-pointer">Your UPI ID (VPA)</label>
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="upi-id-input"
                            />
                          </div>
                          <div className="space-y-1">
                            <label htmlFor="upi-bank-input" className="text-[10px] font-bold text-slate-500 uppercase cursor-pointer">Bank Display Name</label>
                            <input
                              type="text"
                              value={upiBank}
                              onChange={(e) => setUpiBank(e.target.value)}
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                              id="upi-bank-input"
                            />
                          </div>
                                          {/* QR Code Preview */}
                        <div className="pt-2 flex flex-col items-center justify-center space-y-2">
                          {upiQrImage ? (
                            <>
                              <div className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 mb-0.5">
                                <CheckCircle className="w-3.5 h-3.5" /> Custom Gallery QR Active
                              </div>
                              <div className="relative p-2 bg-white rounded-xl border border-slate-200 shadow-xs w-36 h-36 flex items-center justify-center">
                                <img 
                                  src={upiQrImage} 
                                  alt="Custom Gallery QR Code" 
                                  className="w-full h-full select-none rounded-md object-contain"
                                />
                              </div>
                              <div className="flex gap-2 mt-1">
                                <label className="text-[10px] text-slate-600 hover:text-slate-800 font-bold flex items-center gap-1 cursor-pointer bg-slate-50 hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 transition-all">
                                  <Plus className="w-3 h-3" /> Change Photo
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={handleQrFileChange} 
                                    className="hidden" 
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => setUpiQrImage('')}
                                  className="text-[10px] text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-lg border border-rose-150 transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete QR
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              {upiId ? (
                                <>
                                  <div className="relative p-2 bg-white rounded-xl border border-slate-200 shadow-xs w-32 h-32 flex items-center justify-center animate-fade-in">
                                    <img 
                                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${studentName}&am=250&cu=INR&tn=Laptop%20Donation`)}`} 
                                      alt="Live QR Code Preview" 
                                      className="w-full h-full select-none rounded-md"
                                      referrerPolicy="no-referrer"
                                    />
                                    <div className="absolute inset-0 m-auto w-7 h-7 bg-black rounded-full border-2 border-white flex items-center justify-center text-white font-black text-[10px] shadow-xs select-none">
                                      पे
                                    </div>
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-500">{upiId} (Auto-generated)</span>
                                  
                                  <div className="flex flex-col items-center gap-2 mt-1 w-full max-w-[220px]">
                                    <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 rounded-lg text-[10px] font-bold text-indigo-700 cursor-pointer transition-all w-full">
                                      {isUploadingQr ? (
                                        <span className="animate-pulse">Uploading...</span>
                                      ) : (
                                        <>
                                          <Plus className="w-3.5 h-3.5 text-indigo-600" />
                                          <span>Add Custom QR from Gallery</span>
                                        </>
                                      )}
                                      <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={handleQrFileChange} 
                                        className="hidden" 
                                        disabled={isUploadingQr}
                                      />
                                    </label>

                                    {showUpiClearConfirm ? (
                                      <div className="flex items-center justify-center gap-1.5 text-[10px] bg-rose-50 p-1.5 rounded-lg border border-rose-150 w-full">
                                        <span className="text-rose-700 font-bold">Clear All?</span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setUpiId('');
                                            setUpiBank('');
                                            setUpiQrImage('');
                                            setShowUpiClearConfirm(false);
                                          }}
                                          className="bg-rose-600 hover:bg-rose-700 text-white px-2 py-0.5 rounded font-bold transition-all cursor-pointer"
                                        >
                                          Yes
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setShowUpiClearConfirm(false)}
                                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-2 py-0.5 rounded font-bold transition-all cursor-pointer"
                                        >
                                          No
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setShowUpiClearConfirm(true)}
                                        className="text-[10px] text-rose-600 hover:text-rose-700 font-bold flex items-center justify-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 className="w-3 h-3" /> Clear UPI Setup
                                      </button>
                                    )}
                                  </div>
                                </>
                              ) : (
                                <div className="py-5 px-4 text-center border border-dashed border-slate-200 rounded-2xl bg-white w-full max-w-[240px] mx-auto space-y-2" id="upi-qr-empty-state">
                                  <QrCode className="w-8 h-8 text-slate-300 mx-auto animate-pulse" />
                                  <div className="space-y-2">
                                    <p className="text-[11px] font-bold text-slate-600">No QR Code Active</p>
                                    <p className="text-[9px] text-slate-400 leading-normal">
                                      Provide your UPI ID above to auto-generate a scanner QR, or upload a custom static QR from your device.
                                    </p>
                                    <label className="flex items-center justify-center gap-1 py-1.5 px-3 bg-indigo-50 hover:bg-indigo-100 border border-indigo-150 rounded-lg text-[10px] font-bold text-indigo-700 cursor-pointer transition-all mx-auto w-fit">
                                      {isUploadingQr ? (
                                        <span className="animate-pulse">Uploading...</span>
                                      ) : (
                                        <>
                                          <Plus className="w-3.5 h-3.5" />
                                          <span>Add Custom QR</span>
                                        </>
                                      )}
                                      <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={handleQrFileChange} 
                                        className="hidden" 
                                        disabled={isUploadingQr}
                                      />
                                    </label>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>            </div>
                      </div>
                    </div>
                  )}

                  {/* Submit updates btn */}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-white font-bold text-xs md:text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-3"
                    id="save-settings-btn"
                  >
                    {isSubmitting ? (
                      'Updating Campaign...'
                    ) : (
                      <>
                        <span>Publish Updates</span>
                        <CheckCircle2 className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
                ) : (
                  <div className="space-y-6 pt-3 overflow-y-auto max-h-[70vh] pr-1" id="moderation-tab-panel">
                    
                    {/* SECTION A: SUPPORTER CONTROL */}
                    <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-150 shadow-2xs" id="supporter-control-section">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2 flex-wrap gap-2">
                        <div>
                          <h5 className="font-display font-extrabold text-xs md:text-sm text-slate-800 flex items-center gap-1.5">
                            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                            Supporter Control ({moderationDonations.length})
                          </h5>
                          <p className="text-[10px] text-slate-400 font-medium">Add manual offline supporters or delete records</p>
                        </div>
                      </div>

                      {/* Add Offline Donation Form */}
                      <form onSubmit={handleAddManualDonation} className="space-y-2.5 p-3 bg-slate-50 rounded-xl border border-slate-100" id="manual-donation-form">
                        <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">Log Offline/Manual Payment</span>
                        <div className="space-y-1">
                          <label className="text-[9px] font-semibold text-slate-400 block uppercase">Amount (Rs.)</label>
                          <input 
                            type="number" 
                            required 
                            min="1"
                            placeholder="e.g. 500"
                            value={newDonationAmount}
                            onChange={(e) => setNewDonationAmount(e.target.value === '' ? '' : Number(e.target.value))}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-hidden"
                          />
                        </div>
                        <button 
                          type="submit"
                          className="w-full py-1.5 bg-slate-900 text-white font-bold text-xs rounded-lg hover:bg-slate-800 transition-all cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Log Supporter Payment
                        </button>
                      </form>

                      {/* Supporter list */}
                      <div className="space-y-2 max-h-48 overflow-y-auto pr-1" id="supporter-mod-list">
                        {moderationDonations.length === 0 ? (
                          <p className="text-center text-xs text-slate-400 py-3">No supporter records found.</p>
                        ) : (
                          moderationDonations.map((don) => (
                            <div key={don.id} className="flex items-center justify-between gap-3 p-2 border border-slate-105 rounded-lg text-xs hover:bg-slate-50 transition-colors">
                              <div className="min-w-0 flex-1">
                                <span className="font-bold text-slate-800 truncate block">{don.donorName}</span>
                                <span className="font-mono text-[10px] text-emerald-600 font-bold block">Rs. {don.amount.toLocaleString()}</span>
                                {don.message && <p className="text-slate-400 text-[10px] italic truncate break-words">{don.message}</p>}
                              </div>
                              {deletingDonationId === don.id ? (
                                <div className="flex items-center gap-1.5 shrink-0 bg-rose-50 p-1 rounded-lg border border-rose-100">
                                  <span className="text-[9px] text-rose-700 font-bold px-1">Delete?</span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await handleDeleteDonation(don.id);
                                      setDeletingDonationId(null);
                                    }}
                                    className="bg-rose-600 hover:bg-rose-700 text-white px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors"
                                  >
                                    Yes
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingDonationId(null)}
                                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingDonationId(don.id)}
                                  className="p-1 text-slate-400 hover:text-rose-500 rounded-md hover:bg-rose-50 cursor-pointer shrink-0 transition-colors"
                                  title="Delete Supporter"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* SECTION B: REPLY CONTROL & COMMENT MODERATION */}
                    <div className="space-y-3 bg-white p-4 rounded-2xl border border-slate-150 shadow-2xs" id="reply-control-section">
                      <div className="border-b border-slate-100 pb-2">
                        <h5 className="font-display font-extrabold text-xs md:text-sm text-slate-800 flex items-center gap-1.5">
                          <MessageSquare className="w-4 h-4 text-indigo-500 fill-indigo-50" />
                          Reply & Comment Control ({moderationComments.length})
                        </h5>
                        <p className="text-[10px] text-slate-400 font-medium">Delete inappropriate comments or post official creator replies</p>
                      </div>

                      <div className="space-y-3 max-h-96 overflow-y-auto pr-1" id="comments-mod-list">
                        {moderationComments.length === 0 ? (
                          <p className="text-center text-xs text-slate-400 py-6">No comments posted yet.</p>
                        ) : (
                          moderationComments.map((comment) => (
                            <ModerationCommentItem 
                              key={comment.id} 
                              comment={comment} 
                              onDeleteComment={handleDeleteComment}
                            />
                          ))
                        )}
                      </div>
                    </div>

                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </motion.div>

    </div>
  );
}

interface ModerationCommentItemProps {
  key?: any;
  comment: any;
  onDeleteComment: (commentId: string) => Promise<void> | void;
}

function ModerationCommentItem({ comment, onDeleteComment }: ModerationCommentItemProps) {
  const [replies, setReplies] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCommentDeleteConfirm, setShowCommentDeleteConfirm] = useState(false);
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'comments', comment.id, 'replies'), orderBy('timestamp', 'asc'));
    const unsubscribe = onSnapshot(q, (snap) => {
      const fetched: any[] = [];
      snap.forEach((docSnap) => {
        fetched.push({
          id: docSnap.id,
          ...docSnap.data()
        });
      });
      setReplies(fetched);
    }, (err) => {
      console.error("Error loading replies in moderation view:", err);
    });
    return () => unsubscribe();
  }, [comment.id]);

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'comments', comment.id, 'replies'), {
        name: 'Campaign Owner (Creator)',
        message: replyText.trim(),
        timestamp: serverTimestamp()
      });
      setReplyText('');
    } catch (err) {
      console.error("Failed to post reply:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    try {
      await deleteDoc(doc(db, 'comments', comment.id, 'replies', replyId));
    } catch (err) {
      console.error("Failed to delete reply:", err);
    }
  };

  return (
    <div className="p-3 bg-slate-50 border border-slate-150 rounded-xl space-y-3 text-xs" id={`mod-comment-${comment.id}`}>
      {showCommentDeleteConfirm ? (
        <div className="flex items-center justify-between bg-rose-50 border border-rose-150 p-2.5 rounded-lg text-rose-800 animate-pulse">
          <div className="font-semibold text-[11px]">Delete this comment & replies?</div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                await onDeleteComment(comment.id);
                setShowCommentDeleteConfirm(false);
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer"
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setShowCommentDeleteConfirm(false)}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-2.5 py-1 rounded text-[10px] font-bold transition-all cursor-pointer"
            >
              No
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-slate-800">{comment.name}</span>
              {comment.isDonor && (
                <span className="bg-amber-100 border border-amber-200 text-amber-800 text-[8px] px-1.5 py-0.5 rounded-sm font-extrabold uppercase tracking-wider">
                  Donor (Rs. {comment.donationAmount})
                </span>
              )}
            </div>
            <p className="text-slate-600 mt-1 break-words">{comment.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCommentDeleteConfirm(true)}
            className="p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Delete Comment"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Replies list */}
      {replies.length > 0 && (
        <div className="pl-3 border-l-2 border-slate-200 space-y-2" id={`mod-replies-list-${comment.id}`}>
          {replies.map((reply) => (
            <div key={reply.id} className="bg-white p-2 rounded-lg border border-slate-100 flex items-start justify-between gap-2 shadow-2xs">
              <div className="flex-1 min-w-0">
                <span className="font-bold text-slate-700 text-[10px] flex items-center gap-1">
                  {reply.name}
                  {reply.name.includes("Creator") && <span className="bg-slate-100 text-[7px] px-1 py-0.5 rounded text-slate-600">Admin</span>}
                </span>
                <p className="text-slate-500 text-[10px] mt-0.5 break-words">{reply.message}</p>
              </div>
              {deletingReplyId === reply.id ? (
                <div className="flex items-center gap-1.5 shrink-0 bg-rose-50 p-1 rounded-lg border border-rose-100">
                  <span className="text-[9px] text-rose-700 font-bold px-1">Delete?</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleDeleteReply(reply.id);
                      setDeletingReplyId(null);
                    }}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer transition-colors"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingReplyId(null)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer transition-colors"
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDeletingReplyId(reply.id)}
                  className="p-0.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-slate-50 shrink-0 cursor-pointer"
                  title="Delete Reply"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Reply creation form */}
      <form onSubmit={handlePostReply} className="flex gap-1.5 pt-1" id={`mod-reply-form-${comment.id}`}>
        <input
          type="text"
          placeholder="Reply as Creator..."
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          required
          maxLength={200}
          className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:outline-hidden text-slate-800"
        />
        <button
          type="submit"
          disabled={isSubmitting || !replyText.trim()}
          className="px-2.5 py-1 bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-30 rounded-lg font-bold text-[10px] shrink-0 transition-all flex items-center gap-1 cursor-pointer"
        >
          Reply
        </button>
      </form>
    </div>
  );
}
