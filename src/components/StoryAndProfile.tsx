import { 
  Laptop, 
  MapPin, 
  Mail, 
  Code2, 
  BookOpen, 
  Target, 
  GraduationCap 
} from 'lucide-react';
import { Campaign } from '../types';

interface StoryAndProfileProps {
  campaign: Campaign;
  onAvatarClick?: () => void;
}

export default function StoryAndProfile({ campaign, onAvatarClick }: StoryAndProfileProps) {
  const learningGoals = [
    {
      icon: <GraduationCap className="w-5 h-5 text-brand-500" id="goal-icon-1" />,
      title: "College Studies",
      desc: "Use the laptop for assignments, research, online classes, presentations, and academic work."
    },
    {
      icon: <Code2 className="w-5 h-5 text-brand-500" id="goal-icon-2" />,
      title: "Learn Programming & New Skills",
      desc: "Practice programming, web development, and other digital skills through online courses and personal projects."
    },
    {
      icon: <Target className="w-5 h-5 text-brand-500" id="goal-icon-3" />,
      title: "Build Projects & Prepare for My Future",
      desc: "Create useful projects, improve my portfolio, and prepare for internships, freelancing, and future career opportunities."
    }
  ];

  const specs = [
    { label: "Target", value: campaign.specTarget ?? "Reliable Laptop (New or Refurbished)" },
    { label: "Budget", value: campaign.specBudget ?? "₹50,000" },
    { label: "Preferred Processor", value: campaign.specProcessor ?? "Intel Core i5 / AMD Ryzen 5 or equivalent" },
    { label: "Preferred Memory", value: campaign.specRAM ?? "8–16 GB RAM" },
    { label: "Preferred Storage", value: campaign.specSSD ?? "512 GB SSD (or the best available within budget)" }
  ];

  const studentName = campaign.studentName ?? "Campaign Owner";
  const studentInitials = studentName.substring(0, 2).toUpperCase() || "CO";

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-xs overflow-hidden" id="story-and-profile">
      {/* Banner Cover */}
      <div className="h-32 bg-gradient-to-r from-brand-500 to-brand-900 relative" id="profile-banner">
        <button
          onClick={onAvatarClick}
          className="absolute -bottom-12 left-8 rounded-2xl border-4 border-white bg-white shadow-md overflow-hidden w-24 h-24 flex items-center justify-center text-slate-800 cursor-pointer hover:scale-102 active:scale-95 transition-transform duration-100 select-none outline-none"
          id="avatar-container"
          type="button"
          title={`${studentName} (Double-tap or tap to support)`}
        >
          {/* We generate a beautiful letter avatar for the student */}
          <span className="font-display font-bold text-3xl text-brand-600">{studentInitials}</span>
        </button>
      </div>

      <div className="pt-16 p-8" id="profile-body">
        {/* Profile Info */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-6" id="profile-header">
          <div>
            <h2 className="font-display font-bold text-2xl text-slate-900 tracking-tight flex items-center gap-2" id="profile-name">
              {studentName}
              <span className="text-xs bg-brand-50 text-brand-600 font-medium px-2.5 py-1 rounded-full border border-brand-100">{campaign.studentRole ?? "Student & Creator"}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500 mt-1" id="profile-meta">
              <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-slate-400" /> {campaign.studentLocation ?? "Nagaland, India"}</span>
              {campaign.studentEmail && campaign.studentEmail.trim() !== "" && (
                <span className="flex items-center gap-1" id="profile-email-meta">
                  <Mail className="w-4 h-4 text-slate-400" /> {campaign.studentEmail}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2" id="profile-badge-group">
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-xl border border-emerald-100">
              <GraduationCap className="w-4 h-4" /> {campaign.studentTag1 ?? "College Student"}
            </div>
            <div className="flex items-center gap-1.5 bg-blue-50 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-xl border border-blue-100">
              <Laptop className="w-4 h-4" /> {campaign.studentTag2 ?? "Tech Aspirant"}
            </div>
          </div>
        </div>

        {/* Narrative Story */}
        <div className="mt-6 space-y-4 text-slate-600 leading-relaxed text-sm md:text-base" id="story-content">
          <h3 className="font-display font-bold text-lg text-slate-900">{campaign.storyTitle ?? "My Journey & Why I Need Your Help"}</h3>
          {campaign.storyParagraph1 && <p>{campaign.storyParagraph1}</p>}
          {campaign.storyParagraph2 && <p>{campaign.storyParagraph2}</p>}
          {campaign.storyParagraph3 && <p>{campaign.storyParagraph3}</p>}
          
          <p className="bg-amber-50/50 border border-amber-100 p-4 rounded-2xl text-slate-700 text-sm">
            💡 <strong>{campaign.whyHeading ?? "Why ₹50,000?"}</strong> {campaign.whyText ?? "I am raising ₹50,000 to purchase a reliable laptop that will support my studies and learning for the next few years. My goal is to buy a laptop with a good processor, enough RAM, and an SSD so it can handle programming, coursework, and everyday tasks smoothly."}
          </p>
        </div>

        {/* Laptop Specifications Details */}
        <div className="mt-8 border-t border-slate-100 pt-6" id="specifications-section">
          <h4 className="font-display font-bold text-base text-slate-900 mb-4 flex items-center gap-2">
            <Laptop className="w-5 h-5 text-slate-500" /> Laptop Specs Overview
          </h4>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5" id="specs-grid">
            {specs.map((spec, i) => (
              <div key={i} className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100" id={`spec-card-${i}`}>
                <span className="text-xs text-slate-400 block mb-0.5">{spec.label}</span>
                <span className="text-sm font-semibold text-slate-800 block">{spec.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Learning Goals */}
        <div className="mt-8 border-t border-slate-100 pt-6" id="learning-goals-section">
          <h4 className="font-display font-bold text-base text-slate-900 mb-4">📚 My Goals with This Laptop</h4>
          <div className="grid md:grid-cols-3 gap-4" id="goals-grid">
            {learningGoals.map((goal, i) => (
              <div key={i} className="p-5 rounded-2xl border border-slate-100 hover:border-brand-100 hover:bg-brand-50/10 transition-colors" id={`goal-card-${i}`}>
                <div className="p-2.5 bg-brand-50 rounded-xl w-fit mb-3" id={`goal-icon-wrapper-${i}`}>
                  {goal.icon}
                </div>
                <h5 className="font-display font-bold text-sm text-slate-900 mb-1.5">{goal.title}</h5>
                <p className="text-xs text-slate-500 leading-relaxed">{goal.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
