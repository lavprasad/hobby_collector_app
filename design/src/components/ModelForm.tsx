import { useState, useRef } from 'react';
import { ArrowLeft, Camera, X, Save, ChevronDown } from 'lucide-react';
import type { Model, Category } from '../db';
import { fileToBase64, resizeImage, defaultAvatar } from '../imageUtils';

interface ModelFormProps {
  model?: Model;
  categories: Category[];
  onSave: (data: { name: string; imageData: string; description: string; tags: string[]; categoryId: string; favorite: boolean }) => void;
  onCancel: () => void;
}

export default function ModelForm({ model, categories, onSave, onCancel }: ModelFormProps) {
  const [name, setName] = useState(model?.name || '');
  const [imageData, setImageData] = useState(model?.imageData || '');
  const [description, setDescription] = useState(model?.description || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(model?.tags || []);
  const [categoryId, setCategoryId] = useState(model?.categoryId || '');
  const [showCategories, setShowCategories] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const base64 = await fileToBase64(file);
      const resized = await resizeImage(base64, 600, 600);
      setImageData(resized);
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
    if (!name.trim()) return;
    setSaving(true);
    onSave({
      name: name.trim(),
      imageData,
      description: description.trim(),
      tags,
      categoryId,
      favorite: model?.favorite || false,
    });
  };

  const selectedCategory = categories.find(c => c.id === categoryId);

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
          <h1 className="text-lg font-bold text-vault-text">
            {model ? 'Edit Model' : 'Add Model'}
          </h1>
        </div>
        <button
          onClick={handleSubmit}
          disabled={!name.trim() || saving}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vault-primary text-white font-medium text-sm
                     disabled:opacity-40 active:bg-vault-primary-hover transition-colors"
        >
          <Save className="w-4 h-4" />
          Save
        </button>
      </div>

      {showCategories && (
        <div className="fixed inset-0 z-10" onClick={() => setShowCategories(false)} />
      )}

      <div className="flex-1 p-4 space-y-5">
        {/* Profile image */}
        <div className="flex flex-col items-center">
          <button
            onClick={() => fileRef.current?.click()}
            className="relative w-32 h-32 rounded-2xl overflow-hidden border-2 border-dashed border-vault-border
                       active:border-vault-primary transition-colors group"
          >
            <img
              src={imageData || defaultAvatar}
              alt="Profile"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 group-active:opacity-100 transition-opacity">
              <Camera className="w-6 h-6 text-white mb-1" />
              <span className="text-xs text-white">Change</span>
            </div>
            {!imageData && (
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Camera className="w-6 h-6 text-vault-muted mb-1" />
                <span className="text-xs text-vault-muted">Add Photo</span>
              </div>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />
          <p className="text-xs text-vault-muted mt-2">Tap to select profile image</p>
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter model name"
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
          />
        </div>

        {/* Category */}
        <div className="relative">
          <label className="block text-sm font-medium text-vault-text mb-1.5">Category</label>
          <button
            onClick={() => setShowCategories(!showCategories)}
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       flex items-center justify-between"
          >
            <span className="flex items-center gap-2">
              {selectedCategory ? (
                <>
                  <span>{selectedCategory.icon}</span>
                  <span>{selectedCategory.name}</span>
                </>
              ) : (
                <span className="text-vault-muted/50">Select category</span>
              )}
            </span>
            <ChevronDown className="w-4 h-4 text-vault-muted" />
          </button>
          
          {showCategories && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in max-h-60 overflow-y-auto">
              <button
                onClick={() => { setCategoryId(''); setShowCategories(false); }}
                className={`w-full px-4 py-3 text-left text-sm flex items-center gap-2 transition-colors ${
                  !categoryId ? 'text-vault-primary bg-vault-primary/10' : 'text-vault-text hover:bg-vault-surface'
                }`}
              >
                <span>📁</span>
                <span>No Category</span>
              </button>
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => { setCategoryId(cat.id); setShowCategories(false); }}
                  className={`w-full px-4 py-3 text-left text-sm flex items-center gap-2 transition-colors ${
                    categoryId === cat.id ? 'text-vault-primary bg-vault-primary/10' : 'text-vault-text hover:bg-vault-surface'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span className="ml-auto w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-vault-text mb-1.5">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description (optional)"
            rows={3}
            className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                       placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors resize-none"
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
              className="px-4 py-3 rounded-xl bg-vault-primary/20 text-vault-accent font-medium text-sm
                         disabled:opacity-40 active:bg-vault-primary/30 transition-colors"
            >
              Add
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
      </div>
    </div>
  );
}
