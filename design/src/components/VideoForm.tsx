import { useState, useRef } from 'react';
import { ArrowLeft, Image, Save, Link as LinkIcon, X, Plus } from 'lucide-react';
import type { Video } from '../db';
import { fileToBase64, resizeImage, defaultThumbnail } from '../imageUtils';

interface VideoFormProps {
  video?: Video;
  modelName: string;
  onSave: (data: { title: string; url: string; thumbnailData: string; notes: string; tags: string[] }) => void;
  onCancel: () => void;
  initialUrl?: string;
}

export default function VideoForm({ video, modelName, onSave, onCancel, initialUrl }: VideoFormProps) {
  const [title, setTitle] = useState(video?.title || '');
  const [url, setUrl] = useState(video?.url || initialUrl || '');
  const [thumbnailData, setThumbnailData] = useState(video?.thumbnailData || '');
  const [notes, setNotes] = useState(video?.notes || '');
  const [tags, setTags] = useState<string[]>(video?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleThumbnailSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      const resized = await resizeImage(base64, 400, 300);
      setThumbnailData(resized);
    }
  };

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !url.trim()) return;
    setSaving(true);
    onSave({
      title: title.trim(),
      url: url.trim(),
      thumbnailData,
      notes: notes.trim(),
      tags,
    });
  };

  // Try to auto-extract title from URL
  const extractTitleFromUrl = () => {
    if (url && !title) {
      try {
        const urlObj = new URL(url);
        const pathParts = urlObj.pathname.split('/').filter(Boolean);
        if (pathParts.length > 0) {
          const lastPart = pathParts[pathParts.length - 1];
          const cleaned = lastPart
            .replace(/[-_]/g, ' ')
            .replace(/\.\w+$/, '')
            .replace(/\b\w/g, c => c.toUpperCase());
          if (cleaned.length > 2) {
            setTitle(cleaned);
          }
        }
      } catch {
        // Invalid URL
      }
    }
  };

  return (
    <div className="min-h-dvh bg-[var(--color-vault-bg)] flex flex-col">
      {/* Header */}
      <div className="app-sticky-header px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="w-10 h-10 rounded-xl bg-vault-surface border border-vault-border flex items-center justify-center
                       active:bg-vault-border transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-vault-muted" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-vault-text">
              {video ? 'Edit Video' : 'Add Video'}
            </h1>
            <p className="text-xs text-vault-muted">{modelName}</p>
          </div>
        </div>
        <button
          onClick={handleSubmit}
          disabled={!title.trim() || !url.trim() || saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vault-primary text-white font-medium text-sm
                     disabled:opacity-40 active:bg-vault-primary-hover transition-colors"
        >
          <Save className="w-4 h-4" />
          Save
        </button>
      </div>

      <div className="flex-1 p-4 space-y-5">
        {/* URL - moved to top for quick paste flow */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5 flex items-center gap-1.5">
            <LinkIcon className="w-4 h-4 text-vault-primary" />
            Video URL *
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={extractTitleFromUrl}
            placeholder="https://..."
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
          />
          <p className="text-xs text-vault-muted mt-1">The link will open in your browser when tapped</p>
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter video title"
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
          />
        </div>

        {/* Thumbnail */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Thumbnail</label>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full aspect-video max-w-xs rounded-xl overflow-hidden border-2 border-dashed border-vault-border
                       active:border-vault-primary transition-colors relative group"
          >
            <img
              src={thumbnailData || defaultThumbnail}
              alt="Thumbnail"
              className="w-full h-full object-cover"
            />
            {!thumbnailData && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Image className="w-8 h-8 text-vault-muted mb-1" />
                <span className="text-xs text-vault-muted">Select Thumbnail</span>
              </div>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleThumbnailSelect}
            className="hidden"
          />
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Tags</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add tag, press Enter"
              className="flex-1 px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                         placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
            />
            <button
              onClick={handleAddTag}
              disabled={!tagInput.trim()}
              className="px-3 py-3 rounded-xl bg-vault-primary/20 text-vault-accent
                         disabled:opacity-40 active:bg-vault-primary/30 transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {tags.map(tag => (
                <span key={tag} className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-vault-primary/20 text-vault-accent text-sm">
                  {tag}
                  <button onClick={() => handleRemoveTag(tag)} className="active:text-vault-danger">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes (optional)"
            rows={3}
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors resize-none"
          />
        </div>
      </div>
    </div>
  );
}
