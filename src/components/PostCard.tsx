import React from 'react';
import { CheckCircle2, Heart, MessageCircle, Phone, Store } from 'lucide-react';
import { formatEgp } from '../lib/format';
import {
  getYouTubeEmbedUrl,
  isDirectVideoFileUrl,
  isSafeMediaUrl,
  isSafeVideoUrl,
} from '../services/mediaUpload';
import type { AppTab, SocialPost } from '../types/forsa';
import { toWhatsAppHref } from './SellerPostComposer';
import { UserAvatar } from './UserAvatar';

interface PostCardProps {
  post: SocialPost;
  isLiked: boolean;
  onToggleLike: (postId: string) => void;
  onNavigate?: (tab: AppTab) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  isLiked,
  onToggleLike,
  onNavigate,
}) => {
  const isSellerPost =
    post.postType === 'seller' || Boolean(post.priceEgp) || Boolean(post.contactPhone);
  const showImage = post.mediaType === 'image' && isSafeMediaUrl(post.mediaUrl);
  const showVideo = post.mediaType === 'video' && isSafeVideoUrl(post.mediaUrl);
  const youtubeEmbedUrl = showVideo && post.mediaUrl ? getYouTubeEmbedUrl(post.mediaUrl) : null;
  const isDirectVideo = showVideo && post.mediaUrl ? isDirectVideoFileUrl(post.mediaUrl) : false;
  const safePhone = post.contactPhone ? post.contactPhone.replace(/[^\d+]/g, '') : '';

  return (
    <article className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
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
                <span className="font-display text-sm font-bold text-[#0B2545] truncate">
                  {post.authorName}
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
              </div>
              <p className="text-xs text-slate-500 truncate">
                {post.authorRole} · {post.location} · {post.postedAt}
              </p>
            </div>
          </div>

          {isSellerPost && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-[#15803D] text-[11px] font-bold shrink-0">
              <Store className="w-3.5 h-3.5" />
              <span>إعلان متجر</span>
            </span>
          )}
        </div>

        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</p>
      </div>

      {showImage && post.mediaUrl && (
        <div className="bg-slate-100 border-y border-slate-100">
          <img
            src={post.mediaUrl}
            alt={`صورة منشور ${post.authorName}`}
            className="w-full max-h-[460px] object-contain mx-auto"
          />
        </div>
      )}

      {showVideo && post.mediaUrl && (
        youtubeEmbedUrl ? (
          <div className="bg-black border-y border-slate-200 aspect-video w-full">
            <iframe
              src={youtubeEmbedUrl}
              title={`فيديو منشور ${post.authorName}`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : isDirectVideo ? (
          <div className="bg-black border-y border-slate-200">
            <video
              src={post.mediaUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[460px] mx-auto"
            />
          </div>
        ) : (
          <div className="px-5 py-3.5 bg-sky-50 border-y border-sky-100">
            <a
              href={post.mediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#0284C7] hover:underline break-all"
            >
              <span>مشاهدة الفيديو</span>
              <span dir="ltr" className="font-normal text-slate-500">
                ({post.mediaUrl})
              </span>
            </a>
          </div>
        )
      )}

      {(post.priceEgp || safePhone) && (
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            {post.priceEgp ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-500">السعر:</span>
                <strong className="font-display text-lg font-extrabold text-[#15803D] tabular-nums">
                  {formatEgp(post.priceEgp)}
                </strong>
              </div>
            ) : (
              <span className="text-xs text-slate-600">تواصل مباشرة مع البائع</span>
            )}
          </div>

          {safePhone && (
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${safePhone}`}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133B6B] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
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

      <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onToggleLike(post.id)}
            className={`min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
              isLiked ? 'text-rose-600' : 'text-slate-600 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-600' : ''}`} />
            <span className="tabular-nums">{post.likes}</span>
          </button>
          <span className="text-xs text-slate-500 tabular-nums">{post.comments} تعليق</span>
        </div>
        {post.linkedTab && onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate(post.linkedTab!)}
            className="text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
          >
            {post.linkedLabel}
          </button>
        )}
      </div>
    </article>
  );
};
