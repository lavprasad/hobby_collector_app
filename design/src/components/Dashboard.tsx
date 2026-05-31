import { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, Plus, Grid3X3, List, SlidersHorizontal, Star, Settings, MoreVertical, 
  Trash2, Edit, ChevronDown, CheckSquare, Square, X, Shuffle, 
  BarChart3, Film, RefreshCw, Clipboard, CalendarDays
} from 'lucide-react';
import type { Model, Category } from '../db';
import { defaultAvatar } from '../imageUtils';

interface DashboardProps {
  models: Model[];
  categories: Category[];
  videoCounts: Record<string, number>;
  onSelectModel: (model: Model) => void;
  onAddModel: () => void;
  onEditModel: (model: Model) => void;
  onDeleteModel: (id: string) => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkFavorite: (ids: string[], favorite: boolean) => void;
  onToggleFavorite: (model: Model) => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
  onOpenVideoGallery: () => void;
  onOpenCalendar: () => void;
  onRandomPick: () => void;
  onQuickPaste: (url: string) => void;
  onRefresh: () => Promise<void>;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  sortBy: 'name' | 'recent' | 'videos' | 'lastViewed';
  onSortChange: (sort: 'name' | 'recent' | 'videos' | 'lastViewed') => void;
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
}

export default function Dashboard({
  models, categories, videoCounts, onSelectModel, onAddModel, onEditModel, onDeleteModel,
  onBulkDelete, onBulkFavorite, onToggleFavorite, onOpenSettings, onOpenStats, onOpenVideoGallery,
  onOpenCalendar, onRandomPick, onQuickPaste, onRefresh, viewMode, onViewModeChange, sortBy, onSortChange,
  selectedCategory, onCategoryChange
}: DashboardProps) {
  const [search, setSearch] = useState('');
  const [showSort, setShowSort] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [contextMenu, setContextMenu] = useState<string | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [clipboardUrl, setClipboardUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);

  // Check clipboard for URLs
  useEffect(() => {
    const checkClipboard = async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          if (text && (text.startsWith('http://') || text.startsWith('https://'))) {
            setClipboardUrl(text);
          }
        }
      } catch {
        // Clipboard access denied
      }
    };
    
    // Check on focus
    const handleFocus = () => checkClipboard();
    window.addEventListener('focus', handleFocus);
    checkClipboard();
    
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  // Pull to refresh handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (containerRef.current?.scrollTop === 0) {
      touchStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (containerRef.current?.scrollTop === 0 && !refreshing) {
      const diff = e.touches[0].clientY - touchStartY.current;
      if (diff > 0) {
        setPullDistance(Math.min(diff * 0.5, 80));
      }
    }
  };

  const handleTouchEnd = async () => {
    if (pullDistance > 60 && !refreshing) {
      setRefreshing(true);
      await onRefresh();
      setRefreshing(false);
    }
    setPullDistance(0);
  };

  const filteredModels = useMemo(() => {
    let result = models;
    
    // Filter by category
    if (selectedCategory) {
      result = result.filter(m => m.categoryId === selectedCategory);
    }
    
    // Filter by search
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(m =>
        m.name.toLowerCase().includes(q) ||
        m.tags.some(t => t.toLowerCase().includes(q)) ||
        m.description.toLowerCase().includes(q)
      );
    }
    
    // Sort
    result = [...result].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'recent') return b.createdAt - a.createdAt;
      if (sortBy === 'videos') return (videoCounts[b.id] || 0) - (videoCounts[a.id] || 0);
      if (sortBy === 'lastViewed') return b.lastViewed - a.lastViewed;
      return 0;
    });

    // favorites first
    const favs = result.filter(m => m.favorite);
    const nonFavs = result.filter(m => !m.favorite);
    return [...favs, ...nonFavs];
  }, [models, search, sortBy, videoCounts, selectedCategory]);

  const totalVideos = Object.values(videoCounts).reduce((a, b) => a + b, 0);

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelected(newSelected);
  };

  const selectAll = () => {
    setSelected(new Set(filteredModels.map(m => m.id)));
  };

  const clearSelection = () => {
    setSelected(new Set());
    setSelectMode(false);
  };

  const handleBulkDelete = () => {
    onBulkDelete(Array.from(selected));
    clearSelection();
  };

  const handleBulkFavorite = (favorite: boolean) => {
    onBulkFavorite(Array.from(selected), favorite);
    clearSelection();
  };

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  return (
    <div 
      ref={containerRef}
      className="min-h-dvh bg-[var(--color-vault-bg)] flex flex-col overflow-auto"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull to refresh indicator */}
      {pullDistance > 0 && (
        <div 
          className="flex items-center justify-center py-2 text-vault-primary transition-all"
          style={{ height: pullDistance }}
        >
          <RefreshCw className={`w-5 h-5 ${pullDistance > 60 ? 'animate-spin' : ''}`} />
          <span className="ml-2 text-sm">{pullDistance > 60 ? 'Release to refresh' : 'Pull to refresh'}</span>
        </div>
      )}

      {/* Clipboard URL banner */}
      {clipboardUrl && !selectMode && (
        <div
          className="bg-vault-primary/20 border-b border-vault-primary/30 px-4 py-2.5 flex items-center gap-2 animate-slide-down"
          style={{ paddingTop: 'calc(var(--safe-area-top) + 0.625rem)' }}
        >
          <Clipboard className="w-4 h-4 text-vault-primary flex-shrink-0" />
          <p className="text-xs text-vault-text flex-1 truncate">URL detected: {clipboardUrl}</p>
          <button
            onClick={() => { onQuickPaste(clipboardUrl); setClipboardUrl(null); }}
            className="px-3 py-1 rounded-lg bg-vault-primary text-white text-xs font-medium"
          >
            Add Video
          </button>
          <button onClick={() => setClipboardUrl(null)} className="p-1">
            <X className="w-4 h-4 text-vault-muted" />
          </button>
        </div>
      )}

      {/* Select mode header */}
      {selectMode && (
        <div className="app-sticky-header app-sticky-header--primary z-30 px-4 pb-3 flex items-center justify-between animate-slide-down">
          <div className="flex items-center gap-3">
            <button onClick={clearSelection}>
              <X className="w-5 h-5 text-white" />
            </button>
            <span className="text-white font-semibold">{selected.size} selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={selectAll} className="px-3 py-1.5 rounded-lg bg-white/20 text-white text-xs">
              Select All
            </button>
            <button 
              onClick={() => handleBulkFavorite(true)}
              disabled={selected.size === 0}
              className="p-2 rounded-lg bg-white/20 disabled:opacity-40"
            >
              <Star className="w-4 h-4 text-white" />
            </button>
            <button 
              onClick={handleBulkDelete}
              disabled={selected.size === 0}
              className="p-2 rounded-lg bg-white/20 disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      {!selectMode && (
        <div className="app-sticky-header px-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-bold text-vault-text flex items-center gap-2">
                <span className="text-2xl">🛡️</span> MediaVault
              </h1>
              <p className="text-xs text-vault-muted mt-0.5">
                {models.length} models · {totalVideos} videos
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenStats}
                className="w-10 h-10 rounded-xl bg-vault-surface border border-vault-border flex items-center justify-center
                           active:bg-vault-border transition-colors"
              >
                <BarChart3 className="w-5 h-5 text-vault-muted" />
              </button>
              <button
                onClick={onOpenSettings}
                className="w-10 h-10 rounded-xl bg-vault-surface border border-vault-border flex items-center justify-center
                           active:bg-vault-border transition-colors"
              >
                <Settings className="w-5 h-5 text-vault-muted" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-vault-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models, tags..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                         placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
            />
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              onClick={onOpenVideoGallery}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted whitespace-nowrap
                         active:bg-vault-border transition-colors"
            >
              <Film className="w-3.5 h-3.5" />
              All Videos
            </button>
            <button
              onClick={onOpenCalendar}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted whitespace-nowrap
                         active:bg-vault-border transition-colors"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Calendar
            </button>
            <button
              onClick={onRandomPick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted whitespace-nowrap
                         active:bg-vault-border transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Random
            </button>
            <button
              onClick={() => setSelectMode(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted whitespace-nowrap
                         active:bg-vault-border transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Select
            </button>
          </div>

          {/* Category filter */}
          <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1 -mx-1 px-1">
            <button
              onClick={() => onCategoryChange('')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${
                !selectedCategory 
                  ? 'bg-vault-primary text-white' 
                  : 'bg-vault-surface border border-vault-border text-vault-muted'
              }`}
            >
              All
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => onCategoryChange(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id 
                    ? 'text-white' 
                    : 'bg-vault-surface border border-vault-border text-vault-muted'
                }`}
                style={selectedCategory === cat.id ? { backgroundColor: cat.color } : {}}
              >
                <span>{cat.icon}</span>
                {cat.name}
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between mt-3">
            <div className="relative">
              <button
                onClick={() => setShowSort(!showSort)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted
                           active:bg-vault-border transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {sortBy === 'name' ? 'A-Z' : sortBy === 'recent' ? 'Recent' : sortBy === 'videos' ? 'Most Videos' : 'Last Viewed'}
                <ChevronDown className="w-3 h-3" />
              </button>
              {showSort && (
                <div className="absolute top-full left-0 mt-1 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[140px]">
                  {[
                    { key: 'name' as const, label: 'A-Z' },
                    { key: 'recent' as const, label: 'Recent' },
                    { key: 'videos' as const, label: 'Most Videos' },
                    { key: 'lastViewed' as const, label: 'Last Viewed' },
                  ].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => { onSortChange(opt.key); setShowSort(false); }}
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

            <div className="flex items-center gap-1 bg-vault-surface border border-vault-border rounded-lg p-0.5">
              <button
                onClick={() => onViewModeChange('grid')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-vault-primary text-white' : 'text-vault-muted'}`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onViewModeChange('list')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-vault-primary text-white' : 'text-vault-muted'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close overlays */}
      {(showSort || contextMenu || showCategories) && (
        <div className="fixed inset-0 z-10" onClick={() => { setShowSort(false); setContextMenu(null); setShowCategories(false); }} />
      )}

      {/* Content */}
      <div className="flex-1 p-4 pb-24">
        {filteredModels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {models.length === 0 ? (
              <>
                <div className="w-20 h-20 rounded-2xl bg-vault-surface border border-vault-border flex items-center justify-center mb-4">
                  <span className="text-4xl">📁</span>
                </div>
                <h3 className="text-lg font-semibold text-vault-text mb-1">No models yet</h3>
                <p className="text-sm text-vault-muted mb-6">Add your first model to get started</p>
                <button
                  onClick={onAddModel}
                  className="px-6 py-2.5 rounded-xl bg-vault-primary text-white font-medium active:bg-vault-primary-hover transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Model
                </button>
              </>
            ) : (
              <>
                <Search className="w-12 h-12 text-vault-muted/30 mb-4" />
                <p className="text-vault-muted">No results for "{search}"</p>
              </>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filteredModels.map(model => {
              const category = getCategoryById(model.categoryId);
              return (
                <div key={model.id} className="relative group animate-fade-in">
                  <button
                    onClick={() => selectMode ? toggleSelect(model.id) : onSelectModel(model)}
                    className="w-full rounded-2xl bg-vault-card border border-vault-border overflow-hidden
                               active:scale-[0.97] transition-transform duration-150"
                  >
                    <div className="aspect-square relative overflow-hidden">
                      <img
                        src={model.imageData || defaultAvatar}
                        alt={model.name}
                        className="w-full h-full object-cover"
                      />
                      {selectMode && (
                        <div className="absolute top-2 left-2">
                          {selected.has(model.id) ? (
                            <CheckSquare className="w-5 h-5 text-vault-primary fill-vault-primary/20" />
                          ) : (
                            <Square className="w-5 h-5 text-white/70" />
                          )}
                        </div>
                      )}
                      {!selectMode && model.favorite && (
                        <div className="absolute top-2 left-2">
                          <Star className="w-4 h-4 text-vault-gold fill-vault-gold" />
                        </div>
                      )}
                      {category && (
                        <div 
                          className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md text-[10px] text-white"
                          style={{ backgroundColor: category.color }}
                        >
                          {category.icon}
                        </div>
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                        <span className="text-xs text-white/80 font-medium">
                          {videoCounts[model.id] || 0} videos
                        </span>
                      </div>
                    </div>
                    <div className="p-2.5">
                      <h3 className="text-sm font-semibold text-vault-text truncate">{model.name}</h3>
                      {model.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {model.tags.slice(0, 2).map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-vault-primary/20 text-vault-accent">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                  
                  {/* Context menu trigger */}
                  {!selectMode && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setContextMenu(contextMenu === model.id ? null : model.id); }}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center
                                 opacity-0 group-hover:opacity-80 active:opacity-100 transition-opacity"
                      style={{ opacity: contextMenu === model.id ? 1 : undefined }}
                    >
                      <MoreVertical className="w-3.5 h-3.5 text-white" />
                    </button>
                  )}

                  {/* Context menu */}
                  {contextMenu === model.id && (
                    <div className="absolute top-10 right-2 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[140px]">
                      <button
                        onClick={() => { onToggleFavorite(model); setContextMenu(null); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                      >
                        <Star className={`w-4 h-4 ${model.favorite ? 'text-vault-gold fill-vault-gold' : 'text-vault-muted'}`} />
                        {model.favorite ? 'Unfavorite' : 'Favorite'}
                      </button>
                      <button
                        onClick={() => { onEditModel(model); setContextMenu(null); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                      >
                        <Edit className="w-4 h-4 text-vault-muted" />
                        Edit
                      </button>
                      <button
                        onClick={() => { onDeleteModel(model.id); setContextMenu(null); }}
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
        ) : (
          <div className="flex flex-col gap-2">
            {filteredModels.map(model => {
              const category = getCategoryById(model.categoryId);
              return (
                <div key={model.id} className="relative animate-fade-in">
                  <button
                    onClick={() => selectMode ? toggleSelect(model.id) : onSelectModel(model)}
                    className="w-full flex items-center gap-3 p-3 rounded-2xl bg-vault-card border border-vault-border
                               active:bg-vault-surface transition-colors"
                  >
                    {selectMode && (
                      <div className="flex-shrink-0">
                        {selected.has(model.id) ? (
                          <CheckSquare className="w-5 h-5 text-vault-primary fill-vault-primary/20" />
                        ) : (
                          <Square className="w-5 h-5 text-vault-muted" />
                        )}
                      </div>
                    )}
                    <img
                      src={model.imageData || defaultAvatar}
                      alt={model.name}
                      className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center gap-1.5">
                        {model.favorite && <Star className="w-3.5 h-3.5 text-vault-gold fill-vault-gold flex-shrink-0" />}
                        <h3 className="text-sm font-semibold text-vault-text truncate">{model.name}</h3>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-vault-muted">
                          {videoCounts[model.id] || 0} videos
                        </p>
                        {category && (
                          <span 
                            className="text-[10px] px-1.5 py-0.5 rounded-full text-white"
                            style={{ backgroundColor: category.color }}
                          >
                            {category.icon} {category.name}
                          </span>
                        )}
                      </div>
                      {model.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {model.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-vault-primary/20 text-vault-accent">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    {!selectMode && (
                      <div className="text-vault-muted">
                        <MoreVertical className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                  
                  {!selectMode && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setContextMenu(contextMenu === model.id ? null : model.id); }}
                      className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center"
                    />
                  )}

                  {contextMenu === model.id && (
                    <div className="absolute top-12 right-3 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[140px]">
                      <button
                        onClick={() => { onToggleFavorite(model); setContextMenu(null); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                      >
                        <Star className={`w-4 h-4 ${model.favorite ? 'text-vault-gold fill-vault-gold' : 'text-vault-muted'}`} />
                        {model.favorite ? 'Unfavorite' : 'Favorite'}
                      </button>
                      <button
                        onClick={() => { onEditModel(model); setContextMenu(null); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-vault-text flex items-center gap-2 active:bg-vault-surface"
                      >
                        <Edit className="w-4 h-4 text-vault-muted" />
                        Edit
                      </button>
                      <button
                        onClick={() => { onDeleteModel(model.id); setContextMenu(null); }}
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

      {/* FAB */}
      {!selectMode && (
        <button
          onClick={onAddModel}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-2xl bg-vault-primary shadow-lg shadow-vault-primary/30
                     flex items-center justify-center active:bg-vault-primary-hover active:scale-95 transition-all z-20"
        >
          <Plus className="w-6 h-6 text-white" />
        </button>
      )}
    </div>
  );
}
