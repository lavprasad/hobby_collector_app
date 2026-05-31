import { useState } from 'react';
import { ArrowLeft, Plus, ExternalLink, Star, Edit, Trash2, MoreVertical, Clock, Link as LinkIcon, Calendar, ListPlus } from 'lucide-react';
import type { Model, Video, Category } from '../db';
import { defaultAvatar, defaultThumbnail } from '../imageUtils';

interface ModelDetailProps {
  model: Model;
  videos: Video[];
  category?: Category;
  onBack: () => void;
  onAddVideo: () => void;
  onBatchImport: () => void;
  onEditVideo: (video: Video) => void;
  onDeleteVideo: (id: string) => void;
  onEditModel: (model: Model) => void;
  onToggleFavorite: (model: Model) => void;
  onVideoViewed: (videoId: string) => void;
}

export default function ModelDetail({
  model, videos, category, onBack, onAddVideo, onBatchImport, onEditVideo, onDeleteVideo, onEditModel, onToggleFavorite, onVideoViewed
}: ModelDetailProps) {
  const [contextMenu, setContextMenu] = useState<string | null>(null);

  const openLink = (video: Video) => {
    onVideoViewed(video.id);
    window.open(video.url, '_blank', 'noopener,noreferrer');
  };

  const sortedVideos = [...videos].sort((a, b) => b.createdAt - a.createdAt);

  const formatDate = (timestamp: number) => {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-dvh bg-[var(--color-vault-bg)] flex flex-col">
      {/* Hero header */}
      <div className="relative">
        <div className="h-48 sm:h-56 relative overflow-hidden">
          <img
            src={model.imageData || defaultAvatar}
            alt={model.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--color-vault-bg)] via-[var(--color-vault-bg)]/40 to-transparent" />
        </div>
        
        {/* Nav */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-4 pb-4 app-overlay-top z-10">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-black/40 backdrop-blur-sm flex items-center justify-center active:bg-black/60"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleFavorite(model)}
              className="w-10 h-10 rounded-xl bg-black/40 backdrop-blur-sm flex items-center justify-center active:bg-black/60"
            >
              <Star className={`w-5 h-5 ${model.favorite ? 'text-vault-gold fill-vault-gold' : 'text-white'}`} />
            </button>
            <button
              onClick={() => onEditModel(model)}
              className="w-10 h-10 rounded-xl bg-black/40 backdrop-blur-sm flex items-center justify-center active:bg-black/60"
            >
              <Edit className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>

        {/* Model info overlaid */}
        <div className="absolute bottom-0 inset-x-0 p-4">
          <h1 className="text-2xl font-bold text-white">{model.name}</h1>
          {model.description && (
            <p className="text-sm text-white/70 mt-1 line-clamp-2">{model.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="text-xs text-vault-accent bg-vault-primary/30 px-2.5 py-1 rounded-full">
              {videos.length} videos
            </span>
            {category && (
              <span 
                className="text-xs px-2.5 py-1 rounded-full text-white"
                style={{ backgroundColor: category.color }}
              >
                {category.icon} {category.name}
              </span>
            )}
            {model.tags.map(tag => (
              <span key={tag} className="text-xs text-vault-accent bg-vault-primary/20 px-2.5 py-1 rounded-full">
                {tag}
              </span>
            ))}
          </div>
          {model.lastViewed > 0 && (
            <p className="text-xs text-white/50 mt-2 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Last viewed {formatDate(model.lastViewed)}
            </p>
          )}
        </div>
      </div>

      {/* Close context overlay */}
      {contextMenu && (
        <div className="fixed inset-0 z-10" onClick={() => setContextMenu(null)} />
      )}

      {/* Videos */}
      <div className="flex-1 p-4 pb-24">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-vault-text">Videos</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={onBatchImport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-vault-muted text-xs font-medium
                         active:bg-vault-border transition-colors"
            >
              <ListPlus className="w-3.5 h-3.5" />
              Batch
            </button>
            <button
              onClick={onAddVideo}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-primary/20 text-vault-accent text-xs font-medium
                         active:bg-vault-primary/30 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {sortedVideos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-vault-surface border border-vault-border flex items-center justify-center mb-4">
              <span className="text-3xl">🎬</span>
            </div>
            <h3 className="text-base font-semibold text-vault-text mb-1">No videos yet</h3>
            <p className="text-sm text-vault-muted mb-5">Add video links to this model</p>
            <button
              onClick={onAddVideo}
              className="px-5 py-2.5 rounded-xl bg-vault-primary text-white font-medium active:bg-vault-primary-hover transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add Video
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sortedVideos.map(video => (
              <div key={video.id} className="relative animate-fade-in">
                <div className="flex gap-3 p-3 rounded-2xl bg-vault-card border border-vault-border">
                  {/* Thumbnail */}
                  <button
                    onClick={() => openLink(video)}
                    className="flex-shrink-0 w-28 h-20 sm:w-36 sm:h-24 rounded-xl overflow-hidden relative group"
                  >
                    <img
                      src={video.thumbnailData || defaultThumbnail}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-active:opacity-100 transition-opacity">
                      <ExternalLink className="w-6 h-6 text-white" />
                    </div>
                    <div className="absolute bottom-1 right-1 bg-black/60 rounded-md px-1.5 py-0.5">
                      <ExternalLink className="w-3 h-3 text-white" />
                    </div>
                  </button>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-vault-text line-clamp-2">{video.title}</h3>
                      {video.notes && (
                        <p className="text-xs text-vault-muted mt-0.5 line-clamp-1">{video.notes}</p>
                      )}
                      {video.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {video.tags.slice(0, 2).map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-vault-primary/20 text-vault-accent">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1.5">
                      <button
                        onClick={() => openLink(video)}
                        className="flex items-center gap-1 text-xs text-vault-primary font-medium active:text-vault-accent"
                      >
                        <LinkIcon className="w-3 h-3" />
                        Open
                      </button>
                      <span className="text-[10px] text-vault-muted flex items-center gap-0.5">
                        <Calendar className="w-3 h-3" />
                        {formatDate(video.createdAt)}
                      </span>
                      {video.lastViewed > 0 && (
                        <span className="text-[10px] text-vault-muted flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {formatDate(video.lastViewed)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* More */}
                  <button
                    onClick={() => setContextMenu(contextMenu === video.id ? null : video.id)}
                    className="flex-shrink-0 self-start p-1"
                  >
                    <MoreVertical className="w-4 h-4 text-vault-muted" />
                  </button>
                </div>

                {/* Context menu */}
                {contextMenu === video.id && (
                  <div className="absolute top-12 right-3 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[130px]">
                    <button
                      onClick={() => { openLink(video); setContextMenu(null); }}
                      className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                    >
                      <ExternalLink className="w-4 h-4 text-vault-muted" />
                      Open Link
                    </button>
                    <button
                      onClick={() => { onEditVideo(video); setContextMenu(null); }}
                      className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                    >
                      <Edit className="w-4 h-4 text-vault-muted" />
                      Edit
                    </button>
                    <button
                      onClick={() => { navigator.clipboard.writeText(video.url); setContextMenu(null); }}
                      className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                    >
                      <LinkIcon className="w-4 h-4 text-vault-muted" />
                      Copy URL
                    </button>
                    <button
                      onClick={() => { onDeleteVideo(video.id); setContextMenu(null); }}
                      className="w-full px-4 py-2.5 text-left text-sm text-vault-danger flex items-center gap-2 active:bg-vault-surface"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={onAddVideo}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl bg-vault-primary shadow-lg shadow-vault-primary/30
                   flex items-center justify-center active:bg-vault-primary-hover active:scale-95 transition-all z-20"
      >
        <Plus className="w-6 h-6 text-white" />
      </button>
    </div>
  );
}
