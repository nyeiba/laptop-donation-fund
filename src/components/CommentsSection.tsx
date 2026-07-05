import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  doc,
  updateDoc,
  increment 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Comment, Reply } from '../types';
import { Heart, MessageSquarePlus, MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface CommentItemProps {
  key?: React.Key;
  comment: Comment;
  index: number;
  likedComments: string[];
  handleLike: (id: string) => Promise<void> | void;
  getNameColor: (name: string) => string;
}

function CommentItem({ comment, index, likedComments, handleLike, getNameColor }: CommentItemProps) {
  const [replies, setReplies] = useState<Reply[]>([]);
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyName, setReplyName] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const repliesPath = `comments/${comment.id}/replies`;
    const q = query(
      collection(db, 'comments', comment.id, 'replies'),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Reply[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetched.push({
          id: doc.id,
          name: data.name || 'Anonymous Support',
          message: data.message || '',
          timestamp: data.timestamp
        });
      });
      setReplies(fetched);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, repliesPath);
    });

    return () => unsubscribe();
  }, [comment.id]);

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyName.trim() || !replyMessage.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const repliesPath = `comments/${comment.id}/replies`;
    try {
      await addDoc(collection(db, 'comments', comment.id, 'replies'), {
        name: replyName.trim(),
        message: replyMessage.trim(),
        timestamp: serverTimestamp()
      });
      setReplyMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, repliesPath);
    } finally {
      setIsSubmitting(false);
    }
  };

  const initials = comment.name ? comment.name.substring(0, 2).toUpperCase() : '??';
  const colorClass = getNameColor(comment.name);
  const hasLiked = likedComments.includes(comment.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.3) }}
      className={`p-4 rounded-2xl border transition-all ${
        comment.isDonor 
          ? 'bg-amber-50/20 border-amber-100/70 shadow-xs' 
          : 'bg-white border-slate-100'
      }`}
      id={`comment-item-${comment.id}`}
    >
      <div className="flex items-start gap-3.5" id={`comment-content-wrapper-${comment.id}`}>
        {/* Avatar circle */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0 shadow-xs ${colorClass}`} id={`avatar-${comment.id}`}>
          {initials}
        </div>

        {/* Content body */}
        <div className="flex-1 min-w-0" id={`comment-text-wrapper-${comment.id}`}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1" id={`comment-meta-${comment.id}`}>
            <span className="font-semibold text-sm text-slate-800 truncate">{comment.name}</span>
            
            {comment.isDonor && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-amber-100/70 border border-amber-200/50 text-amber-800 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider" id={`donor-badge-${comment.id}`}>
                💛 Donor (Rs. {comment.donationAmount})
              </span>
            )}

            <span className="text-[10px] text-slate-400 font-mono ml-auto">
              {comment.timestamp ? new Date(comment.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
            </span>
          </div>
          
          <p className="text-sm text-slate-600 mt-1.5 break-words leading-relaxed">{comment.message}</p>

          {/* Footer Actions */}
          <div className="flex items-center gap-3 mt-2.5 border-t border-slate-50/80 pt-2" id={`comment-footer-${comment.id}`}>
            <button
              onClick={() => handleLike(comment.id)}
              disabled={hasLiked}
              className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                hasLiked 
                  ? 'bg-rose-50 text-rose-600 border-rose-100' 
                  : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100'
              }`}
              id={`like-button-${comment.id}`}
            >
              <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-rose-500 stroke-rose-600' : ''}`} />
              <span>{comment.likes}</span>
            </button>

            <button
              onClick={() => setShowReplyForm(!showReplyForm)}
              className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                showReplyForm
                  ? 'bg-brand-50 text-brand-600 border-brand-100'
                  : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-brand-50 hover:text-brand-600 hover:border-brand-100'
              }`}
              id={`reply-button-${comment.id}`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Reply {replies.length > 0 && `(${replies.length})`}</span>
            </button>
          </div>

          {/* Real-time replies list */}
          {showReplyForm && replies.length > 0 && (
            <div className="mt-3 pl-3 border-l-2 border-slate-100 space-y-2.5" id={`replies-list-${comment.id}`}>
              {replies.map((reply) => {
                const rInitials = reply.name ? reply.name.substring(0, 2).toUpperCase() : '??';
                const rColorClass = getNameColor(reply.name);
                return (
                  <div key={reply.id} className="flex items-start gap-2.5 bg-slate-50/40 p-2.5 rounded-xl border border-slate-100/50" id={`reply-item-${reply.id}`}>
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-display font-bold text-[10px] shrink-0 shadow-xs ${rColorClass}`}>
                      {rInitials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-800 truncate">{reply.name}</span>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {reply.timestamp ? new Date(reply.timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 break-words leading-relaxed">{reply.message}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Reply Form */}
          {showReplyForm && (
            <form onSubmit={handleReplySubmit} className="mt-3 bg-slate-50/50 p-3 rounded-xl border border-slate-100 space-y-2" id={`reply-form-${comment.id}`}>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={replyName}
                  onChange={(e) => setReplyName(e.target.value)}
                  maxLength={40}
                  required
                  className="col-span-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-800"
                  id={`reply-input-name-${comment.id}`}
                />
                <input
                  type="text"
                  placeholder="Write a reply..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  maxLength={200}
                  required
                  className="col-span-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-800"
                  id={`reply-input-message-${comment.id}`}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReplyForm(false)}
                  className="px-2.5 py-1 text-[10px] font-bold text-slate-500 hover:bg-slate-100 rounded-md transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !replyName.trim() || !replyMessage.trim()}
                  className="px-3 py-1 bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:hover:bg-brand-500 text-white font-bold text-[10px] rounded-md transition-all flex items-center gap-1 cursor-pointer"
                  id={`reply-submit-btn-${comment.id}`}
                >
                  <Send className="w-2.5 h-2.5" />
                  <span>Send</span>
                </button>
              </div>
            </form>
          )}

        </div>
      </div>
    </motion.div>
  );
}

export default function CommentsSection() {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likedComments, setLikedComments] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    // Read real-time comments from Firestore
    const commentsPath = 'comments';
    const q = query(
      collection(db, 'comments'),
      orderBy('timestamp', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: Comment[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        fetched.push({
          id: doc.id,
          name: data.name || 'Anonymous Support',
          message: data.message || '',
          timestamp: data.timestamp,
          isDonor: !!data.isDonor,
          donationAmount: data.donationAmount,
          likes: data.likes || 0
        });
      });
      setComments(fetched);
    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, commentsPath);
    });

    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim() || isSubmitting) return;

    setIsSubmitting(true);
    const commentsPath = 'comments';
    try {
      await addDoc(collection(db, 'comments'), {
        name: name.trim(),
        message: message.trim(),
        timestamp: serverTimestamp(),
        isDonor: false,
        likes: 0
      });
      setName('');
      setMessage('');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, commentsPath);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (commentId: string) => {
    if (likedComments.includes(commentId)) return; // Prevent double-liking locally

    const commentPath = `comments/${commentId}`;
    try {
      const commentRef = doc(db, 'comments', commentId);
      await updateDoc(commentRef, {
        likes: increment(1)
      });
      setLikedComments([...likedComments, commentId]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, commentPath);
    }
  };

  // Helper to generate a unique soft background color based on name hash
  const getNameColor = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      'bg-blue-50 text-blue-600',
      'bg-indigo-50 text-indigo-600',
      'bg-amber-50 text-amber-600',
      'bg-rose-50 text-rose-600',
      'bg-purple-50 text-purple-600',
      'bg-emerald-50 text-emerald-600',
      'bg-cyan-50 text-cyan-600'
    ];
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-6 md:p-8" id="comments-section-container">
      <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-4" id="comments-header">
        <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-brand-500" /> Words of Support ({comments.length})
        </h3>
        <span className="text-xs font-semibold font-mono bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-full text-emerald-600 flex items-center gap-1.5 shadow-xs" id="live-updates-badge">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Live Updates
        </span>
      </div>

      {/* Comment Form */}
      <form onSubmit={handleSubmit} className="mb-8 space-y-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100" id="comment-form">
        <h4 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 uppercase tracking-wider" id="leave-note-heading">
          <MessageSquarePlus className="w-4 h-4 text-slate-400" /> Leave a cheering note
        </h4>
        <div className="grid md:grid-cols-3 gap-4" id="form-inputs-grid">
          <div className="md:col-span-1" id="comment-name-field">
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              required
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-800"
              id="comment-input-name"
            />
          </div>
          <div className="md:col-span-2 relative flex items-center" id="comment-message-field">
            <input
              type="text"
              placeholder="Write an encouraging message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={200}
              required
              className="w-full bg-white border border-slate-200 rounded-xl pl-4 pr-12 py-2.5 text-sm focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-slate-800"
              id="comment-input-message"
            />
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !message.trim()}
              className="absolute right-2 p-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-30 disabled:hover:bg-brand-500 text-white transition-all cursor-pointer"
              id="submit-comment-button"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Comments List */}
      <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1" id="comments-list">
        {comments.length === 0 ? (
          <div className="text-center py-12 text-slate-400 border border-dashed border-slate-100 rounded-2xl" id="no-comments-view">
            <MessageSquare className="w-8 h-8 mx-auto stroke-1 mb-2 text-slate-300" />
            <p className="text-sm font-medium">No messages yet. Be the first to cheer the campaign on!</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {(showAll ? comments : comments.slice(0, 3)).map((comment, index) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                index={index}
                likedComments={likedComments}
                handleLike={handleLike}
                getNameColor={getNameColor}
              />
            ))}
          </AnimatePresence>
        )}
      </div>

      {comments.length > 3 && (
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3" id="show-all-comments-wrapper">
          <span className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-slate-800">{showAll ? comments.length : 3}</strong> of <strong className="text-slate-800">{comments.length}</strong> total comments
          </span>
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-bold transition-all shadow-xs cursor-pointer"
            id="toggle-show-all-comments-btn"
          >
            {showAll ? (
              <>
                <span>Show Less</span>
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <span>Show All Comments ({comments.length})</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
