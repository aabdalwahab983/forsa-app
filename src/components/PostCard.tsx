import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  MoreHorizontal,
  Pencil,
  Phone,
  Send,
  Share2,
  Store,
  Trash2,
  X,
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
import { SellerPostComposer, toWhatsAppHref, type PostSubmitPayload } from './SellerPostComposer';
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
  isPostAdmin?: boolean;
  currentUserName?: string;
  currentUserAvatar?: string | null;
  onRequireSignIn?: () => void;
  onUpdatePost?: (postId: string, payload: PostSubmitPayload) => Promise<boolean>;
  onDeletePost?: (postId: string) => Promise<boolean>;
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
  isPostAdmin = false,
  currentUserName = '',
  currentUserAvatar = null,
  onRequireSignIn,
  onUpdatePost,
  onDeletePost,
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const canManagePost = Boolean(
    isSignedIn &&
      currentUser &&
      ((post.authorId && post.authorId === currentUser.uid) || isPostAdmin)
  );

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [menuOpen]);

  const handleConfirmDelete = async () => {
    if (!onDeletePost || deleting) return;
    setDeleting(true);
    try {
      const ok = await onDeletePost(post.id);
      if (ok) {
        setDeleteConfirmOpen(false);
      }
    } finally {
      setDeleting(false);
    }
  };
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
    <article className="-mx-4 sm:mx-0 bg-white text-[#0A2463] rounded-none sm:rounded-2xl border-y sm:border border-[#DCE7F5] sm:shadow-[0_4px_20px_-8px_rgba(10,36,99,0.12)] overflow-hidden">
      {/* 1. فوق الصورة: 3 نقط يمين + صورة الناشر + اسمه + الوقت + المكان */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="خيارات المنشور"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#6B7A90] hover:text-[#0A2463] hover:bg-[#F4F9FF] transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute top-full right-0 mt-1 w-40 rounded-xl bg-white border border-[#DCE7F5] shadow-[0_12px_30px_-8px_rgba(10,36,99,0.18)] py-1 z-30"
              >
                {canManagePost && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setEditModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 text-right text-xs font-bold text-[#0A2463] hover:bg-[#F4F9FF] flex items-center gap-2 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span>تعديل</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setDeleteConfirmOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 text-right text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>حذف</span>
                    </button>
                    <div className="my-1 border-t border-[#DCE7F5]" />
                  </>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleToggleSave();
                  }}
                  className="w-full px-3.5 py-2.5 text-right text-xs font-semibold text-[#0A2463] hover:bg-[#F4F9FF] flex items-center gap-2 cursor-pointer"
                >
                  <Bookmark className={`w-3.5 h-3.5 shrink-0 ${isSaved ? 'fill-[#FF8A00] text-[#FF8A00]' : 'text-[#6B7A90]'}`} />
                  <span>{isSaved ? 'إزالة من المحفوظات' : 'حفظ المنشور'}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    handleSharePost();
                  }}
                  className="w-full px-3.5 py-2.5 text-right text-xs font-semibold text-[#0A2463] hover:bg-[#F4F9FF] flex items-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#6B7A90] shrink-0" />
                  <span>مشاركة</span>
                </button>
              </div>
            )}
          </div>

          <UserAvatar
            src={post.authorAvatar}
            name={post.authorName}
            sizeClass="w-10 h-10 ring-2 ring-[#2563EB]/25"
            iconClass="w-5 h-5"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-sm font-extrabold text-[#0A2463] truncate">
                {post.authorName}
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#6B7A90]">
              <span className="inline-flex items-center gap-0.5 truncate">
                <MapPin className="w-3 h-3 text-[#FF8A00] shrink-0" />
                <span>{locationLabel}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{post.postedAt}</span>
            </div>
          </div>
        </div>

        {isSellerPost && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#CCFBF1] text-[#0FA3A3] text-[11px] font-bold shrink-0">
            <Store className="w-3.5 h-3.5" />
            <span>متجر</span>
          </span>
        )}
      </div>

      {/* 2. الصورة عريضة ومليا عرض الشاشة كلها من الطرف للطرف بدون حواف ولا مسافات على الجناب */}
      {showImage && (
        <div className="w-full bg-[#F4F9FF] relative">
          {postImages.length === 1 ? (
            <img
              src={postImages[0]}
              alt={`صورة منشور ${post.authorName}`}
              referrerPolicy="no-referrer"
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
                      className="w-full shrink-0 snap-center flex items-center justify-center bg-[#F4F9FF]"
                    >
                      <img
                        src={imgUrl}
                        alt={`صورة ${idx + 1} من ${postImages.length} لمنشور ${post.authorName}`}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-auto max-h-[640px] object-contain block select-none"
                      />
                    </div>
                  ))}
                </div>

                <div
                  dir="ltr"
                  className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0A2463]/70 backdrop-blur-xs text-white text-xs font-bold tabular-nums pointer-events-none"
                >
                  {activeSlide + 1} / {postImages.length}
                </div>

                {activeSlide > 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide - 1)}
                    aria-label="الصورة السابقة"
                    className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0A2463] shadow-md absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                {activeSlide < postImages.length - 1 && (
                  <button
                    type="button"
                    onClick={() => scrollToSlide(activeSlide + 1)}
                    aria-label="الصورة التالية"
                    className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0A2463] shadow-md absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              <div
                dir="ltr"
                className="flex items-center justify-center gap-1.5 pt-2.5 pb-1 bg-white"
              >
                {postImages.map((_, idx) => (
                  <button
                    key={`${post.id}-dot-${idx}`}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    aria-label={`عرض الصورة ${idx + 1}`}
                    aria-current={idx === activeSlide ? 'true' : undefined}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeSlide
                        ? 'w-5 bg-[#2563EB]'
                        : 'w-1.5 bg-[#DCE7F5] hover:bg-[#6B7A90]'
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
          <div className="w-full bg-[#0A2463]">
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
          <div className="w-full bg-[#0A2463]">
            <video
              src={post.mediaUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full h-auto max-h-[640px] object-contain block"
            />
          </div>
        ) : (
          <div className="px-4 py-3 bg-[#F4F9FF] border-y border-[#DCE7F5]">
            <a
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#1D4ED8] hover:underline break-all"
            >
              <span>مشاهدة الفيديو</span>
              <span dir="ltr" className="font-normal text-[#6B7A90]">
                ({post.mediaUrl})
              </span>
            </a>
          </div>
        )
      )}

      {/* 3. تحت الصورة: الأزرار (لايك / تعليق / مشاركة / حفظ) */}
      <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            aria-label="إعجاب"
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
              isLiked ? 'text-rose-500' : 'text-[#0A2463] hover:text-rose-500'
            }`}
          >
            <Heart className={`w-5 h-5 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span className="tabular-nums">{post.likes}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleComments}
            aria-label="التعليقات"
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer transition-colors ${
              commentsOpen ? 'text-[#2563EB]' : 'text-[#0A2463] hover:text-[#2563EB]'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="tabular-nums">{displayedCommentsCount}</span>
          </button>
          <button
            type="button"
            onClick={handleSharePost}
            aria-label="مشاركة المنشور"
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-bold text-[#0A2463] hover:text-[#2563EB] cursor-pointer transition-colors"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleSave}
          aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ المنشور'}
          aria-pressed={isSaved}
          className={`min-h-[38px] inline-flex items-center gap-1 text-xs font-bold cursor-pointer transition-colors ${
            isSaved ? 'text-[#FF8A00]' : 'text-[#0A2463] hover:text-[#FF8A00]'
          }`}
        >
          <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-[#FF8A00] text-[#FF8A00]' : ''}`} />
        </button>
      </div>

      {/* 4. تحت الأزرار: الكلام والتفاصيل */}
      <div className="px-4 pb-3 space-y-2">
        {post.content && (
          <p className="text-[14.5px] text-[#0A2463] leading-relaxed whitespace-pre-line">
            <span className="font-display font-extrabold ml-1.5">{post.authorName}</span>
            {post.content}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleComments}
            className="text-xs font-medium text-[#6B7A90] hover:text-[#1D4ED8] cursor-pointer"
          >
            {displayedCommentsCount > 0
              ? `عرض كل التعليقات (${displayedCommentsCount})`
              : 'أضف تعليقاً...'}
          </button>
          {post.linkedTab && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate(post.linkedTab!)}
              className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {post.linkedLabel}
            </button>
          )}
        </div>
      </div>

      {/* 5. السعر وأزرار التواصل */}
      {(post.priceEgp || safePhone) && (
        <div className="px-4 py-3 bg-[#F4F9FF] border-t border-[#DCE7F5] flex flex-wrap items-center justify-between gap-3">
          <div>
            {post.priceEgp ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-[#6B7A90] font-medium">السعر:</span>
                <strong className="font-display text-lg font-extrabold text-[#0FA3A3] tabular-nums">
                  {formatEgp(post.priceEgp)}
                </strong>
              </div>
            ) : (
              <span className="text-xs text-[#6B7A90] font-medium">تواصل مباشرة مع البائع</span>
            )}
          </div>

          {safePhone && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${safePhone}`}
                className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-[#DBEAFE]/60 border border-[#DCE7F5] text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5" />
                <span dir="ltr">{safePhone}</span>
              </a>
              <a
                href={toWhatsAppHref(safePhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          )}
        </div>
      )}

      {commentsOpen && (
        <div className="px-4 py-4 bg-[#F4F9FF] border-t border-[#DCE7F5] space-y-3">
          {commentsLoading ? (
            <div className="flex items-center gap-2 text-xs text-[#6B7A90] py-1">
              <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
              <span>جاري تحميل التعليقات...</span>
            </div>
          ) : commentsError ? (
            <div className="rounded-xl bg-white border border-rose-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700">
              <span>{commentsError}</span>
              <button
                type="button"
                onClick={() => void loadComments()}
                className="font-bold text-[#1D4ED8] hover:underline cursor-pointer shrink-0"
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
                    <div className="bg-white border border-[#DCE7F5] rounded-2xl px-3.5 py-2">
                      <p className="text-xs font-bold text-[#0A2463] truncate">
                        {comment.authorName}
                      </p>
                      <p className="mt-0.5 text-sm text-[#0A2463]/90 leading-relaxed whitespace-pre-line break-words">
                        {comment.text}
                      </p>
                    </div>
                    <p className="mt-1 px-2 text-[11px] text-[#6B7A90]">{comment.createdAt}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#6B7A90] py-1">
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
                className="flex-1 min-h-[40px] rounded-xl border border-[#DCE7F5] bg-white px-3.5 text-sm text-[#0A2463] placeholder:text-[#6B7A90] focus:outline-none focus:border-[#2563EB]"
              />
              <button
                type="submit"
                disabled={commentSubmitting || !commentText.trim()}
                aria-label="إرسال التعليق"
                className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-l from-[#2563EB] to-[#00BFA6] hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-opacity shrink-0"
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
              className="w-full min-h-[40px] rounded-xl bg-white border border-[#DCE7F5] hover:border-[#2563EB] text-xs font-bold text-[#1D4ED8] cursor-pointer transition-colors"
            >
              سجّل الدخول لكتابة تعليق
            </button>
          )}
        </div>
      )}

      {editModalOpen && canManagePost && onUpdatePost && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2463]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تعديل المنشور"
          onClick={() => setEditModalOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              aria-label="إغلاق"
              className="absolute top-3 left-3 z-10 w-8 h-8 rounded-full bg-[#F4F9FF] hover:bg-[#DBEAFE] text-[#0A2463] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <SellerPostComposer
              key={`${post.id}-edit`}
              isSignedIn={isSignedIn}
              isSeller={isSellerPost}
              userPhotoUrl={currentUserAvatar || post.authorAvatar}
              userName={currentUserName || post.authorName}
              defaultPhone={post.contactPhone || ''}
              editingPost={post}
              onCancelEdit={() => setEditModalOpen(false)}
              onSubmitPost={async (payload) => {
                const ok = await onUpdatePost(post.id, payload);
                if (ok) {
                  setEditModalOpen(false);
                }
                return ok;
              }}
              onRequireSignIn={() => {
                setEditModalOpen(false);
                onRequireSignIn?.();
              }}
            />
          </div>
        </div>
      )}

      {deleteConfirmOpen && canManagePost && onDeletePost && (
        <div
          className="fixed inset-0 z-50 bg-[#0A2463]/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-post-title-${post.id}`}
          onClick={() => !deleting && setDeleteConfirmOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-[#DCE7F5] shadow-2xl p-6 text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3
                id={`delete-post-title-${post.id}`}
                className="font-display text-lg font-extrabold text-[#0A2463]"
              >
                هل أنت متأكد؟
              </h3>
              <p className="text-xs text-[#6B7A90] leading-relaxed">
                سيتم حذف هذا المنشور وجميع التعليقات التي عليه نهائياً.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{deleting ? 'جاري الحذف...' : 'نعم، حذف'}</span>
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteConfirmOpen(false)}
                className="flex-1 min-h-[42px] px-4 rounded-xl bg-white border border-[#DCE7F5] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-bold cursor-pointer disabled:opacity-60 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};

