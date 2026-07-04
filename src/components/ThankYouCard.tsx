import React from 'react';
import { 
  CheckCircle, 
  Sparkles, 
  Laptop, 
  Award,
  Image as ImageIcon,
  Heart,
  FileText
} from 'lucide-react';
import { motion } from 'motion/react';
import { Campaign } from '../types';

interface ThankYouCardProps {
  campaign: Campaign;
}

export default function ThankYouCard({ campaign }: ThankYouCardProps) {
  const isCompleted = campaign.status === 'completed';
  const [activePhotoIdx, setActivePhotoIdx] = React.useState(0);

  const laptopImages = campaign.laptopImages && campaign.laptopImages.length > 0
    ? campaign.laptopImages
    : (campaign.laptopImage && campaign.laptopImage.trim() !== '' ? [campaign.laptopImage] : []);

  const hasPhotos = laptopImages.length > 0;
  const currentPhoto = hasPhotos ? laptopImages[activePhotoIdx] || laptopImages[0] : '';

  if (isCompleted) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="bg-gradient-to-br from-emerald-50/70 via-teal-50/30 to-white border border-emerald-100 rounded-3xl p-6 md:p-8 shadow-sm space-y-6 relative overflow-hidden max-w-4xl mx-auto w-full"
        id="thankyou-card-container"
      >
        {/* Sparkle backgrounds */}
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <Sparkles className="w-24 h-24 text-emerald-600 animate-pulse" />
        </div>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center" id="thankyou-inner-layout">
          
          {/* Laptop/Success Visual Panel */}
          <div className="w-full md:w-2/5 relative" id="thankyou-visual-panel">
            <div className="aspect-video md:aspect-square w-full rounded-2xl overflow-hidden border border-emerald-100/80 shadow-xs relative bg-emerald-100/10 flex items-center justify-center">
              {currentPhoto ? (
                <img 
                  src={currentPhoto} 
                  alt="Purchased Laptop" 
                  className="w-full h-full object-cover select-none transition-all duration-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400">
                  <Laptop className="w-8 h-8 text-emerald-400 mb-2" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700/70">Photo Pending</span>
                  <p className="text-[9px] text-slate-400 mt-1 leading-normal max-w-[150px]">The laptop has been purchased! A real photo will be uploaded soon.</p>
                </div>
              )}
              <div className="absolute top-3 left-3 bg-emerald-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Purchased & Delivered
              </div>
            </div>

            {/* Thumbnails Row if more than 1 image */}
            {laptopImages.length > 1 && (
              <div className="flex items-center gap-1.5 mt-2 justify-center overflow-x-auto py-1 max-w-full">
                {laptopImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`w-10 h-8 rounded-md overflow-hidden border transition-all cursor-pointer ${
                      (activePhotoIdx === idx || (activePhotoIdx >= laptopImages.length && idx === 0))
                        ? 'border-emerald-500 ring-2 ring-emerald-400/20 scale-105 shadow-xs' 
                        : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Note and Details Panel */}
          <div className="w-full md:w-3/5 space-y-4" id="thankyou-details-panel">
            <div className="space-y-1.5" id="thankyou-header-group">
              <span className="inline-flex items-center gap-1.5 text-emerald-800 text-xs font-extrabold tracking-wider uppercase bg-emerald-100/50 px-3 py-1 rounded-full border border-emerald-200/40">
                <Award className="w-3.5 h-3.5" /> Campaign Milestone Reached
              </span>
              <h3 className="font-display font-extrabold text-2xl text-slate-900 leading-tight">
                We Bought the Laptop! 🎉
              </h3>
            </div>

            {/* Student's Thank You Note */}
            {campaign.thankYouNote && (
              <div className="bg-white/80 border border-emerald-100/70 p-4 rounded-2xl relative" id="thankyou-note-box">
                <div className="absolute -top-3 left-4 px-2 bg-gradient-to-r from-emerald-50 to-white text-[9px] font-extrabold text-emerald-800 uppercase tracking-wider rounded-md border border-emerald-100/50">
                  A Message from {campaign.studentName || 'Nyeiba'}
                </div>
                <p className="text-slate-600 italic text-sm leading-relaxed pt-1 font-sans">
                  "{campaign.thankYouNote}"
                </p>
              </div>
            )}

            {/* Purchased Laptop Metadata Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1" id="thankyou-meta-grid">
              {campaign.laptopModel && (
                <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl" id="meta-model-box">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Laptop Model
                  </span>
                  <span className="text-xs font-extrabold text-slate-700 block truncate mt-0.5">
                    {campaign.laptopModel}
                  </span>
                </div>
              )}
              {campaign.laptopPrice && (
                <div className="bg-slate-50/50 border border-slate-100 p-3 rounded-xl" id="meta-price-box">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Final Cost
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 block mt-0.5">
                    ₹{Number(campaign.laptopPrice).toLocaleString('en-IN')}
                  </span>
                </div>
              )}
            </div>
          </div>

        </div>
      </motion.div>
    );
  }

  // Active / Draft placeholder state
  return (
    <div 
      className="bg-white border border-dashed border-slate-200 rounded-3xl p-6 md:p-8 shadow-xs space-y-6 relative overflow-hidden max-w-4xl mx-auto w-full bg-gradient-to-b from-slate-50/50 to-white"
      id="thankyou-placeholder-container"
    >
      <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center" id="placeholder-inner-layout">
        
        {/* Left Side: Laptop Image Photo Slot */}
        <div className="w-full md:w-2/5" id="placeholder-image-slot-wrapper">
          {hasPhotos ? (
            <div className="space-y-2">
              <div className="aspect-video md:aspect-square w-full rounded-2xl overflow-hidden border border-dashed border-slate-200/80 shadow-xs relative bg-slate-50 flex items-center justify-center">
                <img 
                  src={currentPhoto} 
                  alt="Draft Laptop" 
                  className="w-full h-full object-cover select-none transition-all duration-300"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-3 left-3 bg-indigo-500 text-white text-[8px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs flex items-center gap-1">
                  <ImageIcon className="w-3 h-3 text-white" /> Draft Photo Active
                </div>
              </div>
              
              {/* Thumbnails row for Draft mode */}
              {laptopImages.length > 1 && (
                <div className="flex items-center gap-1.5 justify-center overflow-x-auto py-1 max-w-full">
                  {laptopImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`w-10 h-8 rounded-md overflow-hidden border transition-all cursor-pointer ${
                        (activePhotoIdx === idx || (activePhotoIdx >= laptopImages.length && idx === 0))
                          ? 'border-indigo-500 ring-2 ring-indigo-400/20 scale-105 shadow-xs' 
                          : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video md:aspect-square w-full rounded-2xl border-2 border-dashed border-slate-200/80 bg-slate-50/80 hover:bg-slate-50/40 transition-colors flex flex-col items-center justify-center p-6 text-center select-none relative group" id="placeholder-image-slot">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3 group-hover:scale-105 transition-transform duration-300">
                <Laptop className="w-6 h-6" />
              </div>
              <h4 className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                Laptop Photo Slot
              </h4>
              <p className="text-[9px] text-slate-400 mt-1.5 leading-relaxed max-w-[160px] mx-auto">
                {campaign.studentName || 'Nyeiba'} will upload a live photo of his new laptop here once the campaign goal is achieved!
              </p>
              <div className="absolute top-3 left-3 bg-slate-100 text-slate-500 text-[8px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider border border-slate-200/50 flex items-center gap-1">
                <ImageIcon className="w-3 h-3 text-slate-400" /> Photo Pending
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Thank You Note Space Placeholder */}
        <div className="w-full md:w-3/5 space-y-4" id="placeholder-info-panel">
          <div className="space-y-1.5" id="placeholder-header-group">
            <span className="inline-flex items-center gap-1.5 text-slate-500 text-[10px] font-extrabold tracking-wider uppercase bg-slate-100 px-3 py-1 rounded-full border border-slate-200/50">
              <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-100" /> Reserved Update Space
            </span>
            <h3 className="font-display font-extrabold text-xl text-slate-800 leading-tight">
              Laptop Purchase & Thank-You Note
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every single donation brings us closer to this milestone! After reaching the goal, the laptop will be purchased, and updates will be posted right here.
            </p>
          </div>

          {/* Dashed Thank-You Note Placeholder */}
          <div className="bg-slate-50/40 border border-dashed border-slate-200/80 p-4 rounded-2xl relative" id="placeholder-note-box">
            <div className="absolute -top-3 left-4 px-2 bg-gradient-to-r from-slate-50 to-white text-[9px] font-extrabold text-slate-400 uppercase tracking-wider rounded-md border border-slate-200/40 flex items-center gap-1">
              <FileText className="w-2.5 h-2.5 text-slate-400" /> {campaign.thankYouNote ? 'Draft Thank-You Note' : 'Live Thank-You Note Slot'}
            </div>
            <p className="text-slate-500 italic text-xs leading-relaxed pt-1.5 select-none font-sans">
              {campaign.thankYouNote ? `"${campaign.thankYouNote}"` : `"This space is reserved for a custom message to all donors. Once the laptop is delivered, ${campaign.studentName || 'Nyeiba'} will post a personal note sharing how the laptop is helping his computer science journey!"`}
            </p>
          </div>

          {/* Expected specs block / timeline preview */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium" id="placeholder-milestone-preview">
            <span>🎯 Target Goal: Buy a laptop within budget and continue my studies & skill development.</span>
          </div>
        </div>

      </div>
    </div>
  );
}
