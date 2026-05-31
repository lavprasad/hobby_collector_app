import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useHardwareBack } from './hooks/useHardwareBack';
import {
  getAllModels, getModel, addModel, updateModel, deleteModel as dbDeleteModel,
  getVideosByModel, getAllVideos, addVideo, updateVideo, deleteVideo as dbDeleteVideo,
  addBulkVideos, getSettings, saveSettings, exportData, importData, hashPin, initializeDB,
  getAllCategories, addCategory, updateCategory, deleteCategory as dbDeleteCategory,
  getStats, getRandomModel, markVideoViewed, markModelViewed,
  undoDelete, getLastDeleted, bulkDeleteModels, bulkFavoriteModels,
  type Model, type Video, type Settings, type Category, type Stats
} from './db';

import LockScreen from './components/LockScreen';
import Dashboard from './components/Dashboard';
import ModelDetail from './components/ModelDetail';
import ModelForm from './components/ModelForm';
import VideoForm from './components/VideoForm';
import SettingsScreen from './components/SettingsScreen';
import StatsScreen from './components/StatsScreen';
import VideoGallery from './components/VideoGallery';
import CalendarView from './components/CalendarView';
import BatchImport from './components/BatchImport';
import ConfirmDialog from './components/ConfirmDialog';

type Screen =
  | { type: 'dashboard' }
  | { type: 'model-detail'; modelId: string }
  | { type: 'model-form'; model?: Model }
  | { type: 'video-form'; modelId: string; video?: Video; initialUrl?: string }
  | { type: 'batch-import'; modelId: string }
  | { type: 'settings' }
  | { type: 'stats' }
  | { type: 'video-gallery' }
  | { type: 'calendar' };

export default function App() {
  const [locked, setLocked] = useState(true);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState<Screen>({ type: 'dashboard' });
  const [models, setModels] = useState<Model[]>([]);
  const [allVideos, setAllVideos] = useState<Video[]>([]);
  const [videoCounts, setVideoCounts] = useState<Record<string, number>>({});
  const [currentModel, setCurrentModel] = useState<Model | null>(null);
  const [currentVideos, setCurrentVideos] = useState<Video[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [settings, setSettings] = useState<Settings>({
    lockEnabled: false,
    pinHash: '',
    theme: 'dark',
    viewMode: 'grid',
    sortBy: 'name',
    autoLockMinutes: 0,
    lastActivity: Date.now(),
  });
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [undoAvailable, setUndoAvailable] = useState(false);
  const autoLockTimer = useRef<NodeJS.Timeout | null>(null);
  const screenRef = useRef(screen);
  const confirmDialogRef = useRef(confirmDialog);
  screenRef.current = screen;
  confirmDialogRef.current = confirmDialog;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Apply theme
  useEffect(() => {
    if (settings.theme === 'light') {
      document.documentElement.classList.add('theme-light');
    } else {
      document.documentElement.classList.remove('theme-light');
    }
  }, [settings.theme]);

  // Auto-lock timer
  useEffect(() => {
    if (!settings.lockEnabled || settings.autoLockMinutes === 0 || locked) return;

    const resetTimer = () => {
      if (autoLockTimer.current) clearTimeout(autoLockTimer.current);
      autoLockTimer.current = setTimeout(() => {
        setLocked(true);
      }, settings.autoLockMinutes * 60 * 1000);
    };

    const handleActivity = () => resetTimer();

    window.addEventListener('touchstart', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('keydown', handleActivity);
    resetTimer();

    return () => {
      if (autoLockTimer.current) clearTimeout(autoLockTimer.current);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keydown', handleActivity);
    };
  }, [settings.lockEnabled, settings.autoLockMinutes, locked]);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      await initializeDB();
      const [loadedModels, loadedSettings, loadedCategories, loadedVideos] = await Promise.all([
        getAllModels(),
        getSettings(),
        getAllCategories(),
        getAllVideos(),
      ]);
      setModels(loadedModels);
      setSettings(loadedSettings);
      setCategories(loadedCategories);
      setAllVideos(loadedVideos);

      // Load video counts
      const counts: Record<string, number> = {};
      for (const model of loadedModels) {
        counts[model.id] = loadedVideos.filter(v => v.modelId === model.id).length;
      }
      setVideoCounts(counts);

      // Check undo availability
      const lastDeleted = await getLastDeleted();
      setUndoAvailable(!!lastDeleted);

      // Check lock
      if (!loadedSettings.lockEnabled) {
        setLocked(false);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      setLocked(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load model detail
  const loadModelDetail = async (modelId: string) => {
    const model = await getModel(modelId);
    if (model) {
      await markModelViewed(modelId);
      setCurrentModel({ ...model, lastViewed: Date.now() });
      const videos = await getVideosByModel(modelId);
      setCurrentVideos(videos);
    }
  };

  // Load stats
  const loadStats = async () => {
    const s = await getStats();
    setStats(s);
  };

  // Handlers
  const handleSelectModel = async (model: Model) => {
    await loadModelDetail(model.id);
    setScreen({ type: 'model-detail', modelId: model.id });
  };

  const handleSaveModel = async (data: { name: string; imageData: string; description: string; tags: string[]; categoryId: string; favorite: boolean }) => {
    if (screen.type === 'model-form' && screen.model) {
      await updateModel({ ...screen.model, ...data });
      showToast('Model updated');
    } else {
      await addModel(data);
      showToast('Model added');
    }
    await loadData();
    if (currentModel && screen.type === 'model-form' && screen.model) {
      await loadModelDetail(currentModel.id);
      setScreen({ type: 'model-detail', modelId: currentModel.id });
    } else {
      setScreen({ type: 'dashboard' });
    }
  };

  const handleDeleteModel = (id: string) => {
    const model = models.find(m => m.id === id);
    setConfirmDialog({
      title: 'Delete Model',
      message: `Delete "${model?.name}" and all its videos? This cannot be undone.`,
      onConfirm: async () => {
        await dbDeleteModel(id);
        await loadData();
        setConfirmDialog(null);
        showToast('Model deleted - tap to undo');
        setUndoAvailable(true);
      },
    });
  };

  const handleBulkDelete = async (ids: string[]) => {
    setConfirmDialog({
      title: 'Delete Models',
      message: `Delete ${ids.length} models and all their videos? This cannot be undone.`,
      onConfirm: async () => {
        await bulkDeleteModels(ids);
        await loadData();
        setConfirmDialog(null);
        showToast(`${ids.length} models deleted`);
      },
    });
  };

  const handleBulkFavorite = async (ids: string[], favorite: boolean) => {
    await bulkFavoriteModels(ids, favorite);
    await loadData();
    showToast(favorite ? 'Added to favorites' : 'Removed from favorites');
  };

  const handleToggleFavorite = async (model: Model) => {
    const updated = { ...model, favorite: !model.favorite };
    await updateModel(updated);
    setModels(prev => prev.map(m => m.id === model.id ? updated : m));
    if (currentModel?.id === model.id) {
      setCurrentModel(updated);
    }
  };

  const handleSaveVideo = async (data: { title: string; url: string; thumbnailData: string; notes: string; tags: string[] }) => {
    if (screen.type === 'video-form') {
      if (screen.video) {
        await updateVideo({ ...screen.video, ...data });
        showToast('Video updated');
      } else {
        await addVideo({ ...data, modelId: screen.modelId });
        showToast('Video added');
      }
      await loadModelDetail(screen.modelId);
      await loadData();
      setScreen({ type: 'model-detail', modelId: screen.modelId });
    }
  };

  const handleDeleteVideo = (id: string) => {
    const video = currentVideos.find(v => v.id === id) || allVideos.find(v => v.id === id);
    setConfirmDialog({
      title: 'Delete Video',
      message: `Delete "${video?.title}"? This cannot be undone.`,
      onConfirm: async () => {
        await dbDeleteVideo(id);
        if (currentModel) {
          await loadModelDetail(currentModel.id);
        }
        await loadData();
        setConfirmDialog(null);
        showToast('Video deleted - tap to undo');
        setUndoAvailable(true);
      },
    });
  };

  const handleVideoViewed = async (videoId: string) => {
    await markVideoViewed(videoId);
    setCurrentVideos(prev => prev.map(v => v.id === videoId ? { ...v, lastViewed: Date.now() } : v));
  };

  const handleUndo = async () => {
    const success = await undoDelete();
    if (success) {
      await loadData();
      showToast('Restored!');
      setUndoAvailable(false);
    }
  };

  const handleExport = async () => {
    try {
      const json = await exportData();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mediavault-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exported');
    } catch (err) {
      console.error('Export failed:', err);
      showToast('Export failed');
    }
  };

  const handleImport = async (jsonString: string) => {
    try {
      const result = await importData(jsonString);
      await loadData();
      setScreen({ type: 'dashboard' });
      showToast(`Imported ${result.models} models, ${result.videos} videos`);
    } catch (err) {
      console.error('Import failed:', err);
      showToast('Import failed');
    }
  };

  const handleSaveSettings = async (newSettings: Settings) => {
    await saveSettings(newSettings);
    setSettings(newSettings);
  };

  const handleAddCategory = async (cat: { name: string; color: string; icon: string }) => {
    await addCategory(cat);
    const cats = await getAllCategories();
    setCategories(cats);
    showToast('Category added');
  };

  const handleUpdateCategory = async (category: Category) => {
    await updateCategory(category);
    const cats = await getAllCategories();
    setCategories(cats);
    showToast('Category updated');
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      await dbDeleteCategory(id);
      const cats = await getAllCategories();
      setCategories(cats);
      await loadData();
      showToast('Category removed');
    } catch {
      showToast('Could not delete category');
    }
  };

  const handleRandomPick = async () => {
    const random = await getRandomModel();
    if (random) {
      await loadModelDetail(random.id);
      setScreen({ type: 'model-detail', modelId: random.id });
      showToast(`Random pick: ${random.name}`);
    } else {
      showToast('No models to pick from');
    }
  };

  const handleQuickPaste = (url: string) => {
    if (models.length === 0) {
      showToast('Add a model first');
      return;
    }
    // Open video form for the most recent model
    const recentModel = [...models].sort((a, b) => b.updatedAt - a.updatedAt)[0];
    setCurrentModel(recentModel);
    setScreen({ type: 'video-form', modelId: recentModel.id, initialUrl: url });
  };

  const handleRefresh = async () => {
    await loadData();
  };

  const handleOpenVideoFromGallery = async (modelId: string) => {
    await loadModelDetail(modelId);
    setScreen({ type: 'model-detail', modelId });
  };

  const handleEditVideoFromGallery = (video: Video, modelId: string) => {
    const model = models.find(m => m.id === modelId);
    if (model) {
      setCurrentModel(model);
      setScreen({ type: 'video-form', modelId, video });
    }
  };

  const getCategoryById = (id: string) => categories.find(c => c.id === id);

  const handleHardwareBack = useCallback((): boolean => {
    if (confirmDialogRef.current) {
      setConfirmDialog(null);
      return true;
    }

    const s = screenRef.current;

    switch (s.type) {
      case 'dashboard':
        return false;
      case 'model-detail':
        setScreen({ type: 'dashboard' });
        void loadData();
        return true;
      case 'model-form':
        if (s.model) {
          setScreen({ type: 'model-detail', modelId: s.model.id });
        } else {
          setScreen({ type: 'dashboard' });
        }
        return true;
      case 'video-form':
        setScreen({ type: 'model-detail', modelId: s.modelId });
        return true;
      case 'batch-import':
        setScreen({ type: 'model-detail', modelId: s.modelId });
        return true;
      case 'settings':
      case 'stats':
      case 'video-gallery':
      case 'calendar':
        setScreen({ type: 'dashboard' });
        return true;
      default:
        return false;
    }
  }, [loadData]);

  const hardwareBackEnabled = useMemo(
    () => !loading && !(locked && settings.lockEnabled),
    [loading, locked, settings.lockEnabled]
  );

  useHardwareBack(handleHardwareBack, hardwareBackEnabled);

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-dvh bg-[var(--color-vault-bg)] flex items-center justify-center">
        <div className="flex flex-col items-center animate-fade-in">
          <div className="w-20 h-20 rounded-2xl bg-vault-surface border border-vault-border flex items-center justify-center mb-4">
            <span className="text-4xl">🛡️</span>
          </div>
          <h1 className="text-xl font-bold text-vault-text">MediaVault</h1>
          <div className="mt-4 w-8 h-8 border-2 border-vault-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  // Lock screen
  if (locked && settings.lockEnabled) {
    return (
      <LockScreen
        onUnlock={() => setLocked(false)}
        pinHash={settings.pinHash}
        hashPin={hashPin}
      />
    );
  }

  const totalVideos = Object.values(videoCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-dvh bg-[var(--color-vault-bg)]">
      {/* Screen routing */}
      {screen.type === 'dashboard' && (
        <Dashboard
          models={models}
          categories={categories}
          videoCounts={videoCounts}
          onSelectModel={handleSelectModel}
          onAddModel={() => setScreen({ type: 'model-form' })}
          onEditModel={(model) => setScreen({ type: 'model-form', model })}
          onDeleteModel={handleDeleteModel}
          onBulkDelete={handleBulkDelete}
          onBulkFavorite={handleBulkFavorite}
          onToggleFavorite={handleToggleFavorite}
          onOpenSettings={() => setScreen({ type: 'settings' })}
          onOpenStats={() => { loadStats(); setScreen({ type: 'stats' }); }}
          onOpenVideoGallery={() => setScreen({ type: 'video-gallery' })}
          onOpenCalendar={() => setScreen({ type: 'calendar' })}
          onRandomPick={handleRandomPick}
          onQuickPaste={handleQuickPaste}
          onRefresh={handleRefresh}
          viewMode={settings.viewMode}
          onViewModeChange={(mode) => handleSaveSettings({ ...settings, viewMode: mode })}
          sortBy={settings.sortBy}
          onSortChange={(sort) => handleSaveSettings({ ...settings, sortBy: sort })}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />
      )}

      {screen.type === 'model-detail' && currentModel && (
        <ModelDetail
          model={currentModel}
          videos={currentVideos}
          category={getCategoryById(currentModel.categoryId)}
          onBack={() => { setScreen({ type: 'dashboard' }); loadData(); }}
          onAddVideo={() => setScreen({ type: 'video-form', modelId: currentModel.id })}
          onBatchImport={() => setScreen({ type: 'batch-import', modelId: currentModel.id })}
          onEditVideo={(video) => setScreen({ type: 'video-form', modelId: currentModel.id, video })}
          onDeleteVideo={handleDeleteVideo}
          onEditModel={(model) => setScreen({ type: 'model-form', model })}
          onToggleFavorite={handleToggleFavorite}
          onVideoViewed={handleVideoViewed}
        />
      )}

      {screen.type === 'model-form' && (
        <ModelForm
          model={screen.model}
          categories={categories}
          onSave={handleSaveModel}
          onCancel={() => {
            if (screen.model && currentModel) {
              setScreen({ type: 'model-detail', modelId: currentModel.id });
            } else {
              setScreen({ type: 'dashboard' });
            }
          }}
        />
      )}

      {screen.type === 'video-form' && (
        <VideoForm
          video={screen.video}
          modelName={currentModel?.name || models.find(m => m.id === screen.modelId)?.name || ''}
          initialUrl={screen.initialUrl}
          onSave={handleSaveVideo}
          onCancel={() => setScreen({ type: 'model-detail', modelId: screen.modelId })}
        />
      )}

      {screen.type === 'settings' && (
        <SettingsScreen
          settings={settings}
          categories={categories}
          onBack={() => setScreen({ type: 'dashboard' })}
          onSaveSettings={handleSaveSettings}
          onExport={handleExport}
          onImport={handleImport}
          onAddCategory={handleAddCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          hashPin={hashPin}
          modelCount={models.length}
          videoCount={totalVideos}
        />
      )}

      {screen.type === 'stats' && stats && (
        <StatsScreen
          stats={stats}
          onBack={() => setScreen({ type: 'dashboard' })}
        />
      )}

      {screen.type === 'video-gallery' && (
        <VideoGallery
          videos={allVideos}
          models={models}
          onBack={() => setScreen({ type: 'dashboard' })}
          onEditVideo={handleEditVideoFromGallery}
          onDeleteVideo={handleDeleteVideo}
          onOpenModel={handleOpenVideoFromGallery}
        />
      )}

      {screen.type === 'calendar' && (
        <CalendarView
          models={models}
          videos={allVideos}
          onBack={() => setScreen({ type: 'dashboard' })}
          onSelectModel={handleOpenVideoFromGallery}
        />
      )}

      {screen.type === 'batch-import' && currentModel && (
        <BatchImport
          modelName={currentModel.name}
          onImport={async (urls) => {
            for (const item of urls) {
              await addBulkVideos([{ ...item, modelId: screen.modelId, thumbnailData: '', notes: '', tags: [] }]);
            }
            await loadModelDetail(screen.modelId);
            await loadData();
            setScreen({ type: 'model-detail', modelId: screen.modelId });
            showToast(`${urls.length} videos imported`);
          }}
          onCancel={() => setScreen({ type: 'model-detail', modelId: screen.modelId })}
        />
      )}

      {/* Confirm dialog */}
      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {/* Toast with undo */}
      {toast && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 animate-slide-up"
          style={{ bottom: 'calc(5rem + var(--safe-area-bottom))' }}
        >
          <div 
            className="px-5 py-2.5 rounded-xl bg-vault-card border border-vault-border shadow-2xl text-sm text-vault-text flex items-center gap-3"
            onClick={toast.includes('undo') && undoAvailable ? handleUndo : undefined}
          >
            {toast}
            {toast.includes('undo') && undoAvailable && (
              <button className="text-vault-primary font-semibold">UNDO</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
