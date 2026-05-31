import { useState, useMemo } from 'react';
import { ArrowLeft, Search, ExternalLink, Clock, MoreVertical, Trash2, Edit, Link as LinkIcon, Calendar, SlidersHorizontal, ChevronDown } from 'lucide-react';
import type { Video, Model } from '../db';
import { defaultThumbnail, defaultAvatar } from '../imageUtils';

interface VideoGalleryProps {
  videos: Video[];
  models: Model[];
  onBack: () => void;
  onEditVideo: (video: Video, modelId: string) => void;
  onDeleteVideo: (id: string) => void;
  onOpenModel: (modelId: string) => void;
}

export default function VideoGallery({ videos, models, onBack, onEditVideo, onDeleteVideo, onOpenModel }: VideoGalleryProps) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'lastViewed' | 'title'>('recent');
  const [showSort, setShowSort] = useState(false);
  const [contextMenu, setContextMenu] = useState<string | null>(null);

  const modelMap = useMemo(() => {
    const map: Record<string, Model> = {};
    for (const model of models) {
      map[model.id] = model;
    }
    return map;
  }, [models]);

  const filteredVideos = useMemo(() => {
    let result = videos;
    
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(v =>
        v.title.toLowerCase().includes(q) ||
        v.notes.toLowerCase().includes(q) ||
        v.tags.some(t => t.toLowerCase().includes(q)) ||
        modelMap[v.modelId]?.name.toLowerCase().includes(q)
      );
    }
    
    result = [...result].sort((a, b) => {
      if (sortBy === 'recent') return b.createdAt - a.createdAt;
      if (sortBy === 'lastViewed') return b.lastViewed - a.lastViewed;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });
    
    return result;
  }, [videos, search, sortBy, modelMap]);

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const formatDate = (timestamp: number) => {
    if (!timestamp) return 'Never';
    return new Date(timestamp).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: timestamp < Date.now() - 365 * 24 * 60 * 60 * 1000 ? 'numeric' : undefined
    });
  };

  return (
    <div className="min-h-dvh bg-[var(--color-vault-bg)] flex flex-col">
      {/* Header */}
      <div className="app-sticky-header px-4 pb-3">
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-vault-surface border border-vault-border flex items-center justify-center
                       active:bg-vault-border transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-vault-muted" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-vault-text">All Videos</h1>
            <p className="text-xs text-vault-muted">{videos.length} videos</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vault-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos, tags, models..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
          />
        </div>

        {/* Sort */}
        <div className="flex items-center justify-between mt-3">
          <div className="relative">
            <button
              onClick={() => setShowSort(!showSort)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted
                         active:bg-vault-border transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {sortBy === 'recent' ? 'Recent' : sortBy === 'lastViewed' ? 'Last Viewed' : 'A-Z'}
              <ChevronDown className="w-3 h-3" />
            </button>
            {showSort && (
              <div className="absolute top-full left-0 mt-1 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[140px]">
                {[
                  { key: 'recent' as const, label: 'Recent' },
                  { key: 'lastViewed' as const, label: 'Last Viewed' },
                  { key: 'title' as const, label: 'A-Z' },
                ].map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => { setSortBy(opt.key); setShowSort(false); }}
                    className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                      sortBy === opt.key
                        ? 'text-vault-primary bg-vault-primary/10'
                        : 'text-vault-text hover:bg-vault-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="text-xs text-vault-muted">{filteredVideos.length} results</p>
        </div>
      </div>

      {/* Close overlays */}
      {(showSort || contextMenu) && (
        <div className="fixed inset-0 z-10" onClick={() => { setShowSort(false); setContextMenu(null); }} />
      )}

      {/* Content */}
      <div className="flex-1 p-4">
        {filteredVideos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {videos.length === 0 ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-vault-surface border border-vault-border flex items-center justify-center mb-4">
                  <span className="text-3xl">🎬</span>
                </div>
                <h3 className="text-base font-semibold text-vault-text mb-1">No videos yet</h3>
                <p className="text-sm text-vault-muted">Add videos to your models</p>
              </>
            ) : (
              <>
                <Search className="w-12 h-12 text-vault-muted/30 mb-4" />
                <p className="text-vault-muted">No results for "{search}"</p>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredVideos.map(video => {
              const model = modelMap[video.modelId];
              return (
                <div key={video.id} className="relative animate-fade-in">
                  <div className="rounded-2xl bg-vault-card border border-vault-border overflow-hidden">
                    {/* Thumbnail */}
                    <button
                      onClick={() => openLink(video.url)}
                      className="w-full aspect-video relative group"
                    >
                      <img
                        src={video.thumbnailData || defaultThumbnail}
                        alt={video.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity">
                        <div className="w-12 h-12 rounded-full bg-vault-primary flex items-center justify-center">
                          <ExternalLink className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    </button>

                    {/* Info */}
                    <div className="p-3">
                      <h3 className="text-sm font-semibold text-vault-text line-clamp-2 mb-2">{video.title}</h3>
                      
                      {/* Model info */}
                      {model && (
                        <button
                          onClick={() => onOpenModel(model.id)}
                          className="flex items-center gap-2 mb-2 active:opacity-70"
                        >
                          <img
                            src={model.imageData || defaultAvatar}
                            alt={model.name}
                            className="w-6 h-6 rounded-full object-cover"
                          />
                          <span className="text-xs text-vault-muted">{model.name}</span>
                        </button>
                      )}

                      {/* Tags */}
                      {video.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {video.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-vault-primary/20 text-vault-accent">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Meta */}
                      <div className="flex items-center justify-between text-[10px] text-vault-muted">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(video.createdAt)}
                        </span>
                        {video.lastViewed > 0 && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Viewed {formatDate(video.lastViewed)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Context menu trigger */}
                  <button
                    onClick={() => setContextMenu(contextMenu === video.id ? null : video.id)}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center"
                  >
                    <MoreVertical className="w-3.5 h-3.5 text-white" />
                  </button>

                  {/* Context menu */}
                  {contextMenu === video.id && (
                    <div className="absolute top-10 right-2 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[130px]">
                      <button
                        onClick={() => { openLink(video.url); setContextMenu(null); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                      >
                        <ExternalLink className="w-4 h-4 text-vault-muted" />
                        Open Link
                      </button>
                      <button
                        onClick={() => { onEditVideo(video, video.modelId); setContextMenu(null); }}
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
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
