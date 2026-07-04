import React, { useState } from 'react';
import { 
  Heart, 
  Check, 
  Copy, 
  QrCode, 
  X, 
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Campaign } from '../types';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';

interface DonateButtonAndQRProps {
  campaign: Campaign;
  onSuccess?: (amount: number) => void;
}

export default function DonateButtonAndQR({ campaign, onSuccess }: DonateButtonAndQRProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  
  // Steps: 'qr' | 'confirm' | 'thankyou'
  const [step, setStep] = useState<'qr' | 'confirm' | 'thankyou'>('qr');
  const [donorName, setDonorName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const upiId = campaign.upiId || 'changsangnyeiba@oksbi';
  const studentName = campaign.studentName || 'Nyeiba';

  // Construct standard UPI payment URI (open amount)
  const upiUrl = `upi://pay?pa=${upiId}&pn=${encodeURIComponent(studentName)}&cu=INR`;
  const qrCodeApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setIsOpen(false);
    // Reset form after a brief delay for transition smoothness
    setTimeout(() => {
      setStep('qr');
      setDonorName('');
      setAmountInput('');
      setMessage('');
    }, 4000);
  };

  const handleSubmitDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const donationAmount = Number(amountInput);
    if (!donationAmount || donationAmount <= 0) return;

    setIsSubmitting(true);
    const resolvedDonorName = donorName.trim() || 'Anonymous Supporter';
    const resolvedMessage = message.trim();

    try {
      // 1. Write donation entry to Firestore
      const pathForDonations = 'donations';
      await addDoc(collection(db, pathForDonations), {
        donorName: resolvedDonorName,
        amount: donationAmount,
        message: resolvedMessage,
        timestamp: serverTimestamp()
      });

      // 2. Increment campaign's totalCollected in Firestore
      const campaignRef = doc(db, 'campaign', 'main');
      const newTotal = (campaign.totalCollected || 0) + donationAmount;
      await updateDoc(campaignRef, {
        totalCollected: newTotal,
        updatedAt: serverTimestamp()
      });

      // 3. Trigger live particles / celebration banner
      if (onSuccess) {
        onSuccess(donationAmount);
      }

      // 4. Move to thank you screen
      setStep('thankyou');
    } catch (err) {
      console.error("Error registering donation:", err);
      // Fallback if writing fails
      if (onSuccess) {
        onSuccess(donationAmount);
      }
      setStep('thankyou');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center my-4" id="donate-action-block">
      
      {/* Trigger Button */}
      {!isOpen && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setStep('qr');
            setIsOpen(true);
          }}
          className="w-full max-w-md py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-base rounded-2xl shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer group"
          id="trigger-donation-btn"
        >
          <Heart className="w-5 h-5 fill-white animate-pulse" />
          <span>Donate to {studentName}'s Campaign</span>
          <ChevronRight className="w-5 h-5 opacity-70 group-hover:translate-x-0.5 transition-transform" />
        </motion.button>
      )}

      {/* QR Code Container (Expanding card/modal inline) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: 15 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: 15 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="w-full max-w-sm bg-white border border-slate-150 rounded-3xl shadow-xl overflow-hidden mt-2 p-6 md:p-8 space-y-6 relative"
            id="qr-donation-expanded-card"
          >
            {/* Close button */}
            <button 
              onClick={handleClose}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              id="close-qr-card-btn"
            >
              <X className="w-5 h-5" />
            </button>

            {/* STEP 1: SCAN QR CODE */}
            {step === 'qr' && (
              <div className="space-y-6 animate-fade-in" id="step-qr-content">
                {/* Header */}
                <div className="text-center space-y-2 pr-6" id="qr-card-header">
                  <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                    <QrCode className="w-3 h-3" /> UPI QR Code
                  </span>
                  <h3 className="font-display font-extrabold text-xl text-slate-900">
                    Scan to Pay
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    Scan this UPI QR code using any UPI app (GPay, PhonePe, Paytm, etc.) to contribute.
                  </p>
                </div>

                {/* QR Code Graphic Box */}
                <div className="flex flex-col items-center justify-center space-y-4" id="qr-display-panel">
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-150/80 shadow-inner flex flex-col items-center justify-center max-w-[240px] mx-auto relative group">
                    <img
                      src={campaign.upiQrImage || qrCodeApiUrl}
                      alt="UPI QR Code"
                      className="w-[180px] h-[180px] object-contain rounded-lg"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-[10px] font-extrabold text-slate-400 mt-2 block tracking-wider uppercase">
                      {campaign.upiQrImage ? 'Scan custom QR code' : 'Scan with any UPI app'}
                    </span>
                  </div>

                  {/* Copyable UPI string */}
                  {upiId && (
                    <div className="flex items-center justify-center gap-2 bg-slate-50 border border-slate-150 px-3 py-1.5 rounded-xl w-full max-w-xs mx-auto" id="upi-copy-badge">
                      <span className="text-[10px] font-mono font-semibold text-slate-500 select-all truncate">
                        UPI: {upiId}
                      </span>
                      <button
                        onClick={handleCopyUpi}
                        className="p-1 hover:bg-slate-200 rounded-md transition-colors cursor-pointer text-slate-400 hover:text-slate-600 shrink-0"
                        title="Copy UPI Address"
                        id="copy-upi-btn"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}

                  {/* Done Button -> Goes directly to Thank You */}
                  <button
                    onClick={() => setStep('thankyou')}
                    className="w-full max-w-xs py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-display font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    id="done-payment-btn"
                  >
                    <Check className="w-4 h-4" />
                    I've Made the Payment
                  </button>

                  {/* Progress Bar Update Note */}
                  <p className="text-[10px] text-slate-400 text-center leading-relaxed max-w-[280px] mx-auto mt-2" id="manual-progress-update-note">
                    Note: Your generous support is deeply appreciated!<br />
                    The progress bar is updated manually after payments are received.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 2: CONFIRM / REPORT CONTRIBUTION */}
            {step === 'confirm' && (
              <div className="space-y-4 animate-fade-in" id="step-confirm-content">
                {/* Header */}
                <div className="text-center space-y-2 pr-6" id="confirm-card-header">
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                    <Heart className="w-3 h-3 fill-emerald-500 text-emerald-500" /> Public Registry
                  </span>
                  <h3 className="font-display font-extrabold text-xl text-slate-900">
                    Record Donation
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Enter details to see yourself on the public backers list and trigger Nyeiba's thank-you card!
                  </p>
                </div>

                <form onSubmit={handleSubmitDonation} className="space-y-4" id="donation-reporting-form">
                  <div className="space-y-1">
                    <label htmlFor="report-donor-name" className="text-[10px] font-bold text-slate-500 block cursor-pointer">Your Name</label>
                    <input
                      type="text"
                      id="report-donor-name"
                      placeholder="e.g. John Doe"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="report-donor-amount" className="text-[10px] font-bold text-slate-500 block cursor-pointer">Contribution Amount (₹)</label>
                    <input
                      type="number"
                      id="report-donor-amount"
                      placeholder="e.g. 500"
                      min="1"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="report-donor-msg" className="text-[10px] font-bold text-slate-500 block cursor-pointer">Words of Support (Optional)</label>
                    <textarea
                      id="report-donor-msg"
                      placeholder="e.g. Good luck with your tech journey!"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={2}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-hidden resize-none"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-2" id="confirm-buttons-group">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="flex-1 py-2.5 bg-slate-50 border border-slate-250 text-slate-500 hover:text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-100 transition-all cursor-pointer text-center"
                    >
                      Skip & Close
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      {isSubmitting ? 'Registering...' : 'Confirm'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3: DYNAMIC THANK YOU MESSAGE FROM STUDENT */}
            {step === 'thankyou' && (
              <div className="text-center space-y-5 py-4 animate-scale-up" id="step-thankyou-content">
                <div className="relative inline-block" id="sparkling-gift">
                  <span className="text-5xl block animate-bounce">🎁</span>
                  <div className="absolute top-0 right-0 opacity-80">
                    <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
                  </div>
                </div>

                <div className="space-y-1.5" id="thankyou-title-group">
                  <h3 className="font-display font-extrabold text-2xl text-emerald-800 leading-tight">
                    Thank You! ❤️
                  </h3>
                  <p className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                    Contribution Registered
                  </p>
                </div>
                
                <div className="bg-emerald-50/60 border border-emerald-100 p-4 rounded-2xl relative max-w-[280px] mx-auto text-left" id="student-live-response-box">
                  <span className="absolute -top-2.5 left-4 px-1.5 py-0.5 bg-emerald-100 text-emerald-800 text-[8px] font-extrabold rounded uppercase tracking-wider border border-emerald-200">
                    A Note from {studentName}
                  </span>
                  <p className="text-slate-600 italic text-xs leading-relaxed font-sans pt-1">
                    "Thank you so much for your generous support{amountInput ? <> of <strong className="text-emerald-800">₹{Number(amountInput).toLocaleString('en-IN')}</strong></> : ''}! Every contribution brings me closer to buying my first laptop for my studies, skill development, and future projects. Your kindness truly means a lot. Thank you for believing in me!" ❤️
                  </p>
                </div>

                <button
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  id="final-thankyou-dismiss-btn"
                >
                  <Check className="w-4 h-4" />
                  Done
                </button>
              </div>
            )}

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
