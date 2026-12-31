import React, { useCallback, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Store,
} from 'lucide-react';
import { formatEgp } from '../lib/format';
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
  onToggleLike: (postId: string) => void;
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
  onToggleLike,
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
  const showImage = post.mediaType === 'image' && isSafeMediaUrl(post.mediaUrl);
  const showVideo = post.mediaType === 'video' && isSafeVideoUrl(post.mediaUrl);
  const youtubeEmbedUrl = showVideo && post.mediaUrl ? getYouTubeEmbedUrl(post.mediaUrl) : null;
  const isDirectVideo = showVideo && post.mediaUrl ? isDirectVideoFileUrl(post.mediaUrl) : false;
  const safePhone = post.contactPhone ? post.contactPhone.replace(/[^\d+]/g, '') : '';

  return (
    <article className="bg-white rounded-3xl border border-[#E5D7C4] shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] overflow-hidden">
      <div className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar
              src={post.authorAvatar}
              name={post.authorName}
              sizeClass="w-10 h-10"
              iconClass="w-5 h-5"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-bold text-[#8B5E3C] truncate">
                  {post.authorName}
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#8C6708] shrink-0" />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-xs text-[#7D5E44] mt-0.5">
                <span>{post.authorRole}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 font-medium text-[#8B5E3C]">
                  <MapPin className="w-3 h-3 text-[#1F7A6D]" />
                  {post.governorate ? `${post.governorate}${post.city ? ` · ${post.city}` : ''}` : post.location}
                </span>
                <span>·</span>
                <span>{post.postedAt}</span>
              </div>
            </div>
          </div>

          {isSellerPost && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FBF4DC] border border-[#EBD38A] text-[#8C6708] text-[11px] font-bold shrink-0">
              <Store className="w-3.5 h-3.5" />
              <span>إعلان متجر</span>
            </span>
          )}
        </div>

        <p className="text-sm text-[#5C3D25] leading-relaxed whitespace-pre-line">{post.content}</p>
      </div>

      {showImage && post.mediaUrl && (
        <div className="px-4 pb-3">
          <div className="w-full aspect-[16/10] max-h-[380px] rounded-[20px] overflow-hidden bg-[#F2E7D8]">
            <img
              src={post.mediaUrl}
              alt={`صورة منشور ${post.authorName}`}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      {showVideo && post.mediaUrl && (
        youtubeEmbedUrl ? (
          <div className="px-4 pb-3">
            <div className="bg-black rounded-[20px] overflow-hidden aspect-video w-full">
              <iframe
                src={youtubeEmbedUrl}
                title={`فيديو منشور ${post.authorName}`}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        ) : isDirectVideo ? (
          <div className="px-4 pb-3">
            <div className="bg-black rounded-[20px] overflow-hidden aspect-[16/10] max-h-[380px] w-full">
              <video
                src={post.mediaUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        ) : (
          <div className="px-5 py-3.5 bg-[#FBF4DC] border-y border-[#F0D8B8]">
            <a
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#8C6708] hover:underline break-all"
            >
              <span>مشاهدة الفيديو</span>
              <span dir="ltr" className="font-normal text-[#7D5E44]">
                ({post.mediaUrl})
              </span>
            </a>
          </div>
        )
      )}

      {(post.priceEgp || safePhone) && (
        <div className="px-5 py-3.5 bg-[#F5EFE6] border-b border-[#EFE4D6] flex flex-wrap items-center justify-between gap-3">
          <div>
            {post.priceEgp ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-[#7D5E44]">السعر:</span>
                <strong className="font-display text-lg font-extrabold text-[#8B5E3C] tabular-nums">
                  {formatEgp(post.priceEgp)}
                </strong>
              </div>
            ) : (
              <span className="text-xs text-[#6E4E34]">تواصل مباشرة مع البائع</span>
            )}
          </div>

          {safePhone && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${safePhone}`}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#8B5E3C] hover:bg-[#6D472B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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

      <div className="px-5 py-3 border-t border-[#EFE4D6] flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              isLiked ? 'text-rose-600' : 'text-[#6E4E34] hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-600' : ''}`} />
            <span className="tabular-nums">{post.likes}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleComments}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              commentsOpen ? 'text-[#8C6708]' : 'text-[#6E4E34] hover:text-[#8C6708]'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{displayedCommentsCount} تعليق</span>
          </button>
        </div>
        {post.linkedTab && onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate(post.linkedTab!)}
            className="text-xs font-semibold text-[#8C6708] hover:underline cursor-pointer"
          >
            {post.linkedLabel}
          </button>
        )}
      </div>

      {commentsOpen && (
        <div className="px-5 py-4 bg-[#F5EFE6] border-t border-[#EFE4D6] space-y-3">
          {commentsLoading ? (
            <div className="flex items-center gap-2 text-xs text-[#7D5E44] py-1">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل التعليقات...</span>
            </div>
          ) : commentsError ? (
            <div className="rounded-xl bg-[#FBF4DC] border border-[#EBD38A] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C4304]">
              <span>{commentsError}</span>
              <button
                type="button"
                onClick={() => void loadComments()}
                className="font-semibold text-[#8B5E3C] hover:underline cursor-pointer shrink-0"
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
                    <div className="bg-white border border-[#E5D7C4] rounded-3xl shadow-[0_4px_20px_-6px_rgba(139,94,60,0.14)] px-3.5 py-2">
                      <p className="text-xs font-bold text-[#8B5E3C] truncate">
                        {comment.authorName}
                      </p>
                      <p className="mt-0.5 text-sm text-[#5C3D25] leading-relaxed whitespace-pre-line break-words">
                        {comment.text}
                      </p>
                    </div>
                    <p className="mt-1 px-2 text-[11px] text-[#7D5E44]">{comment.createdAt}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#7D5E44] py-1">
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
                className="flex-1 min-h-[40px] rounded-xl border border-[#E5D7C4] bg-white px-3.5 text-sm text-[#3E2A1E] placeholder:text-[#9A7B5F] focus:outline-none focus:border-[#D4A017]"
              />
              <button
                type="submit"
                disabled={commentSubmitting || !commentText.trim()}
                aria-label="إرسال التعليق"
                className="min-h-[40px] px-3.5 rounded-xl bg-[#1F7A6D] hover:bg-[#176156] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors shrink-0"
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
              className="w-full min-h-[40px] rounded-xl bg-white border border-[#E5D7C4] hover:border-[#D4A017] text-xs font-semibold text-[#8C6708] cursor-pointer transition-colors"
            >
              سجّل الدخول لكتابة تعليق
            </button>
          )}
        </div>
      )}
    </article>
  );
};

