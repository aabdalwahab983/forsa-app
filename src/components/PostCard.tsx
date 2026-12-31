import React, { useCallback, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Share2,
  Store,
} from 'lucide-react';
import { formatEgp } from '../lib/format';
import { shareForsaApp } from '../lib/shareApp';
import { createPostComment, fetchPostComments } from '../services/forsaFirestore';
import {
  getYouTubeEmbedUrl,
  isDirectVideoFileUrl,
  isSafeMediaUrl,
  isSafeVideoUrl,
} from '../services/mediaUpload';
import type { AppTab, PostComment, SocialPost } from '../types/forsa';
import { toWhatsAppHref } from './SellerPostComposer';
import { UserAvatar } from './UserAvatar';

interface PostCardProps {
  post: SocialPost;
  isLiked: boolean;
  isSaved?: boolean;
  onToggleLike: (postId: string) => void;
  onToggleSave?: (postId: string) => void;
  onNavigate?: (tab: AppTab) => void;
  currentUser?: User | null;
  isSignedIn?: boolean;
  currentUserName?: string;
  currentUserAvatar?: string | null;
  onRequireSignIn?: () => void;
  onToast?: (text: string, tone?: 'success' | 'info') => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  isLiked,
  isSaved: isSavedProp,
  onToggleLike,
  onToggleSave,
  onNavigate,
  currentUser = null,
  isSignedIn = false,
  currentUserName = '',
  currentUserAvatar = null,
  onRequireSignIn,
  onToast,
}) => {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [localSaved, setLocalSaved] = useState(() => {
    try {
      const raw = localStorage.getItem('forsa_saved_posts');
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      return list.includes(post.id);
    } catch {
      return false;
    }
  });

  const isSaved = isSavedProp !== undefined ? isSavedProp : localSaved;

  const handleToggleSave = () => {
    if (onToggleSave) {
      onToggleSave(post.id);
      return;
    }
    const next = !localSaved;
    setLocalSaved(next);
    try {
      const raw = localStorage.getItem('forsa_saved_posts');
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      const updated = next ? Array.from(new Set([...list, post.id])) : list.filter((id) => id !== post.id);
      localStorage.setItem('forsa_saved_posts', JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    onToast?.(next ? 'تم حفظ المنشور في المحفوظات' : 'تمت إزالة المنشور من المحفوظات', 'info');
  };

  const handleSharePost = () => {
    void shareForsaApp().then((res) => {
      if (res.method === 'clipboard') {
        onToast?.('تم نسخ رابط المنشور للمشاركة');
      } else if (res.method === 'failed') {
        onToast?.('تعذر مشاركة المنشور الآن.', 'info');
      }
    });
  };

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const items = await fetchPostComments(post.id);
      setComments(items);
      setCommentsLoaded(true);
    } catch (err) {
      setCommentsError(
        err instanceof Error ? err.message : 'تعذر تحميل التعليقات الآن.'
      );
    } finally {
      setCommentsLoading(false);
    }
  }, [post.id]);

  const handleToggleComments = () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen && !commentsLoaded && !commentsLoading) {
      void loadComments();
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !currentUser) {
      onRequireSignIn?.();
      return;
    }
    const clean = commentText.trim();
    if (!clean || commentSubmitting) return;
    setCommentSubmitting(true);
    setCommentsError(null);
    try {
      const saved = await createPostComment(
        currentUser,
        post.id,
        clean,
        currentUserName || currentUser.displayName || 'مستخدم فرصة',
        currentUserAvatar
      );
      setComments((prev) => [...prev, saved]);
      setCommentsLoaded(true);
      setCommentText('');
      onToast?.('تم نشر تعليقك بنجاح');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر إرسال التعليق الآن.';
      setCommentsError(msg);
      onToast?.(msg, 'info');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const displayedCommentsCount = commentsLoaded ? comments.length : post.comments;

  const isSellerPost =
    post.postType === 'seller' || Boolean(post.priceEgp) || Boolean(post.contactPhone);
  const isVideoPost = post.mediaType === 'video' && isSafeVideoUrl(post.mediaUrl);
  const rawPostImages = isVideoPost
    ? []
    : [
        ...(Array.isArray(post.mediaUrls) ? post.mediaUrls : []),
        ...(post.mediaType === 'image' && post.mediaUrl ? [post.mediaUrl] : []),
        ...(post.image ? [post.image] : []),
      ];
  const postImages = Array.from(
    new Set(rawPostImages.filter((url): url is string => isSafeMediaUrl(url)))
  );
  const showImage = postImages.length > 0;
  const youtubeEmbedUrl = isVideoPost && post.mediaUrl ? getYouTubeEmbedUrl(post.mediaUrl) : null;
  const isDirectVideo = isVideoPost && post.mediaUrl ? isDirectVideoFileUrl(post.mediaUrl) : false;
  const safePhone = post.contactPhone ? post.contactPhone.replace(/[^\d+]/g, '') : '';
  const locationLabel = post.governorate
    ? `${post.governorate}${post.city ? ` · ${post.city}` : ''}`
    : post.location;

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth <= 0) return;
    const nextIdx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(postImages.length - 1, nextIdx));
    if (clamped !== activeSlide) {
      setActiveSlide(clamped);
    }
  };

  const scrollToSlide = (index: number) => {
    const el = carouselRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(postImages.length - 1, index));
    el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    setActiveSlide(clamped);
  };

  return (
    <article className="bg-[#1B5E4A] text-white rounded-3xl border-[3px] border-[#74CE98] ring-2 ring-[#BCECD0]/50 shadow-[0_8px_24px_-8px_rgba(27,94,74,0.45)] overflow-hidden">
      {/* 1. فوق: صورة الناشر + اسمه + الوقت + المكان */}
      <div className="px-4 sm:px-5 pt-4 pb-3.5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar
              src={post.authorAvatar}
              name={post.authorName}
              sizeClass="w-11 h-11 ring-2 ring-[#74CE98]/70"
              iconClass="w-5 h-5"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-[15px] font-bold text-white truncate">
                  {post.authorName}
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F6D365] shrink-0" />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-xs text-white/80 mt-0.5">
                <span>{post.postedAt}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 font-medium text-[#FDE68A]">
                  <MapPin className="w-3 h-3 text-[#F6D365] shrink-0" />
                  <span>{locationLabel}</span>
                </span>
              </div>
            </div>
          </div>

          {isSellerPost && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#144738] border border-[#D4A017]/50 text-[#FDE68A] text-[11px] font-bold shrink-0">
              <Store className="w-3.5 h-3.5" />
              <span>إعلان متجر</span>
            </span>
          )}
        </div>

        {/* 2. في النص: كلام المنشور */}
        {post.content && (
          <p className="text-[15px] text-white/95 leading-relaxed whitespace-pre-line">
            {post.content}
          </p>
        )}
      </div>

      {/* 3. تحت الكلام: صورة كبيرة تملى العرض كله من الحرف للحرف بدون قص، ولو أكتر من صورة تتقلب بالسحب */}
      {showImage && (
        <div className="w-full border-y-[3px] border-[#A7F3D0]/60 bg-[#D1FAE5]/55 relative">
          {postImages.length === 1 ? (
            <img
              src={postImages[0]}
              alt={`صورة منشور ${post.authorName}`}
              className="w-full h-auto max-h-[680px] object-contain block"
            />
          ) : (
            <>
              <div className="relative w-full">
                <div
                  ref={carouselRef}
                  dir="ltr"
                  onScroll={handleCarouselScroll}
                  className="flex w-full overflow-x-auto snap-x snap-mandatory scroll-smooth touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  aria-label={`صور منشور ${post.authorName}`}
                >
                  {postImages.map((imgUrl, idx) => (
                    <div
                      key={`${post.id}-slide-${idx}`}
                      className="w-full shrink-0 snap-center flex items-center justify-center bg-transparent"
                    >
                      <img
                        src={imgUrl}
                        alt={`صورة ${idx + 1} من ${postImages.length} لمنشور ${post.authorName}`}
                        draggable={false}
                        className="w-full h-auto max-h-[640px] object-contain block select-none"
                      />
                    </div>
                  ))}
                </div>

                <div
                  dir="ltr"
                  className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-xs text-white text-xs font-bold tabular-nums pointer-events-none"
                >
                  {activeSlide + 1} / {postImages.length}
                </div>

                {activeSlide > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide - 1)}
                    aria-label="الصورة السابقة"
                    className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {activeSlide < postImages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide + 1)}
                    aria-label="الصورة التالية"
                    className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div
                dir="ltr"
                className="flex items-center justify-center gap-1.5 py-2 bg-[#D1FAE5]/45 border-t border-[#A7F3D0]/50"
              >
                {postImages.map((_, idx) => (
                  <button
                    key={`${post.id}-dot-${idx}`}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    aria-label={`عرض الصورة ${idx + 1}`}
                    aria-current={idx === activeSlide ? 'true' : undefined}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-5 bg-[#1B5E4A]'
                        : 'w-2 bg-[#1B5E4A]/40 hover:bg-[#1B5E4A]/70'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {isVideoPost && post.mediaUrl && (
        youtubeEmbedUrl ? (
          <div className="w-full border-y-[3px] border-[#A7F3D0]/60 bg-[#D1FAE5]/55">
            <div className="aspect-video w-full">
              <iframe
                src={youtubeEmbedUrl}
                title={`فيديو منشور ${post.authorName}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 block"
              />
            </div>
          </div>
        ) : isDirectVideo ? (
          <div className="w-full border-y-[3px] border-[#A7F3D0]/60 bg-[#D1FAE5]/55">
            <video
              src={post.mediaUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-auto max-h-[640px] object-contain block"
            />
          </div>
        ) : (
          <div className="px-5 py-3.5 bg-[#144738] border-y border-white/15">
            <a
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#F6D365] hover:underline break-all"
            >
              <span>مشاهدة الفيديو</span>
              <span dir="ltr" className="font-normal text-white/75">
                ({post.mediaUrl})
              </span>
            </a>
          </div>
        )
      )}

      {(post.priceEgp || safePhone) && (
        <div className="px-5 py-3.5 bg-[#144738] border-y border-white/15 flex flex-wrap items-center justify-between gap-3">
          <div>
            {post.priceEgp ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-white/80">السعر:</span>
                <strong className="font-display text-lg font-extrabold text-[#F6D365] tabular-nums">
                  {formatEgp(post.priceEgp)}
                </strong>
              </div>
            ) : (
              <span className="text-xs text-white/85">تواصل مباشرة مع البائع</span>
            )}
          </div>

          {safePhone && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${safePhone}`}
                className="min-h-[38px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span dir="ltr">{safePhone}</span>
              </a>
              <a
                href={toWhatsAppHref(safePhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          )}
        </div>
      )}

      <div className="px-4 sm:px-5 py-3 border-t border-white/15 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              isLiked ? 'text-rose-300' : 'text-white/85 hover:text-rose-300'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-400 text-rose-400' : ''}`} />
            <span className="tabular-nums">{post.likes}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleComments}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              commentsOpen ? 'text-[#F6D365]' : 'text-white/85 hover:text-[#F6D365]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{displayedCommentsCount} تعليق</span>
          </button>
          <button
            type="button"
            onClick={handleSharePost}
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium text-white/85 hover:text-[#F6D365] cursor-pointer transition-colors"
            aria-label="مشاركة المنشور"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {post.linkedTab && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(post.linkedTab!)}
              className="text-xs font-semibold text-[#F6D365] hover:underline cursor-pointer"
            >
              {post.linkedLabel}
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ المنشور'}
            aria-pressed={isSaved}
            className={`min-h-[38px] inline-flex items-center gap-1 text-xs font-medium cursor-pointer transition-colors ${
              isSaved ? 'text-[#F6D365]' : 'text-white/85 hover:text-[#F6D365]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#F6D365] text-[#F6D365]' : ''}`} />
            <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
          </button>
        </div>
      </div>

      {commentsOpen && (
        <div className="px-5 py-4 bg-[#144738] border-t border-white/15 space-y-3">
          {commentsLoading ? (
            <div className="flex items-center gap-2 text-xs text-white/80 py-1">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل التعليقات...</span>
            </div>
          ) : commentsError ? (
            <div className="rounded-xl bg-[#1B5E4A] border border-[#D4A017]/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FDE68A]">
              <span>{commentsError}</span>
              <button
                type="button"
                onClick={() => void loadComments()}
                className="font-semibold text-white hover:underline cursor-pointer shrink-0"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : comments.length > 0 ? (
            <ul className="space-y-2.5">
              {comments.map((comment) => (
                <li key={comment.id} className="flex items-start gap-2.5">
                  <UserAvatar
                    src={comment.authorAvatar}
                    name={comment.authorName}
                    sizeClass="w-8 h-8"
                    iconClass="w-4 h-4"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="bg-[#1B5E4A] border border-white/15 rounded-3xl px-3.5 py-2">
                      <p className="text-xs font-bold text-[#F6D365] truncate">
                        {comment.authorName}
                      </p>
                      <p className="mt-0.5 text-sm text-white/95 leading-relaxed whitespace-pre-line break-words">
                        {comment.text}
                      </p>
                    </div>
                    <p className="mt-1 px-2 text-[11px] text-white/65">{comment.createdAt}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-white/75 py-1">
              لا توجد تعليقات بعد. كن أول من يكتب تعليقاً!
            </p>
          )}

          {isSignedIn && currentUser ? (
            <form onSubmit={(e) => void handleSubmitComment(e)} className="flex items-center gap-2 pt-1">
              <UserAvatar
                src={currentUserAvatar}
                name={currentUserName || currentUser.displayName || 'أنت'}
                sizeClass="w-8 h-8"
                iconClass="w-4 h-4"
              />
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={600}
                placeholder="اكتب تعليقاً..."
                className="flex-1 min-h-[40px] rounded-xl border border-white/25 bg-[#1B5E4A] px-3.5 text-sm text-white placeholder:text-white/60 focus:outline-none focus:border-[#D4A017]"
              />
              <button
                type="submit"
                disabled={commentSubmitting || !commentText.trim()}
                aria-label="إرسال التعليق"
                className="min-h-[40px] px-3.5 rounded-xl bg-[#D4A017] hover:bg-[#C19012] text-[#2A1B10] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors shrink-0"
              >
                {commentSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>إرسال</span>
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => onRequireSignIn?.()}
              className="w-full min-h-[40px] rounded-xl bg-[#1B5E4A] border border-white/25 hover:border-[#D4A017] text-xs font-semibold text-[#F6D365] cursor-pointer transition-colors"
            >
              سجّل الدخول لكتابة تعليق
            </button>
          )}
        </div>
      )}
    </article>
  );
};

