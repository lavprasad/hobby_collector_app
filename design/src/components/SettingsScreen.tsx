import { useState, useRef } from 'react';
import { ArrowLeft, Shield, Download, Upload, Database, Lock, AlertTriangle, Check, Info, Sun, Moon, Timer, ChevronDown, Plus, Palette, Pencil, X } from 'lucide-react';
import type { Settings, Category } from '../db';

interface SettingsScreenProps {
  settings: Settings;
  categories: Category[];
  onBack: () => void;
  onSaveSettings: (settings: Settings) => void;
  onExport: () => void;
  onImport: (jsonString: string) => void;
  onAddCategory: (category: { name: string; color: string; icon: string }) => void;
  onUpdateCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  hashPin: (pin: string) => Promise<string>;
  modelCount: number;
  videoCount: number;
}

const ICONS = ['📁', '👗', '💪', '🎬', '🎭', '🎵', '⚽', '🎨', '💼', '🎮', '📚', '🍕', '✈️', '🏠', '💡', '🔥'];
const COLORS = ['#6b7280', '#ec4899', '#22c55e', '#8b5cf6', '#f59e0b', '#3b82f6', '#ef4444', '#14b8a6', '#f97316', '#06b6d4'];

export default function SettingsScreen({
  settings, categories, onBack, onSaveSettings, onExport, onImport, onAddCategory, onUpdateCategory, onDeleteCategory, hashPin, modelCount, videoCount
}: SettingsScreenProps) {
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [showAutoLock, setShowAutoLock] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('📁');
  const [newCatColor, setNewCatColor] = useState('#6b7280');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatIcon, setEditCatIcon] = useState('📁');
  const [editCatColor, setEditCatColor] = useState('#6b7280');
  const importRef = useRef<HTMLInputElement>(null);

  const startEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setEditCatName(cat.name);
    setEditCatIcon(cat.icon);
    setEditCatColor(cat.color);
    setShowAddCategory(false);
  };

  const cancelEditCategory = () => {
    setEditingCategory(null);
    setEditCatName('');
  };

  const saveEditCategory = () => {
    if (!editingCategory || !editCatName.trim()) return;
    onUpdateCategory({
      ...editingCategory,
      name: editCatName.trim(),
      icon: editCatIcon,
      color: editCatColor,
    });
    cancelEditCategory();
  };

  const handleToggleLock = () => {
    if (settings.lockEnabled) {
      onSaveSettings({ ...settings, lockEnabled: false, pinHash: '' });
    } else {
      setShowPinSetup(true);
      setPin('');
      setConfirmPin('');
      setPinError('');
    }
  };

  const handleSetPin = async () => {
    if (pin.length < 4) {
      setPinError('PIN must be at least 4 digits');
      return;
    }
    if (pin !== confirmPin) {
      setPinError('PINs do not match');
      return;
    }
    const hashed = await hashPin(pin);
    onSaveSettings({ ...settings, lockEnabled: true, pinHash: hashed });
    setShowPinSetup(false);
  };

  const handleToggleTheme = () => {
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
    onSaveSettings({ ...settings, theme: newTheme });
  };

  const handleSetAutoLock = (minutes: number) => {
    onSaveSettings({ ...settings, autoLockMinutes: minutes });
    setShowAutoLock(false);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = reader.result as string;
        JSON.parse(json);
        onImport(json);
        setImportSuccess('Data imported successfully!');
        setTimeout(() => setImportSuccess(''), 3000);
      } catch {
        setImportSuccess('Invalid backup file');
        setTimeout(() => setImportSuccess(''), 3000);
      }
    };
    reader.readAsText(file);
    if (importRef.current) importRef.current.value = '';
  };

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    onAddCategory({ name: newCatName.trim(), color: newCatColor, icon: newCatIcon });
    setNewCatName('');
    setNewCatIcon('📁');
    setNewCatColor('#6b7280');
    setShowAddCategory(false);
  };

  const autoLockOptions = [
    { value: 0, label: 'Disabled' },
    { value: 1, label: '1 minute' },
    { value: 5, label: '5 minutes' },
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
  ];

  return (
    <div className="min-h-dvh bg-[var(--color-vault-bg)] flex flex-col">
      {/* Header */}
      <div className="app-sticky-header px-4 pb-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-xl bg-vault-surface border border-vault-border flex items-center justify-center
                     active:bg-vault-border transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-vault-muted" />
        </button>
        <h1 className="text-lg font-bold text-vault-text">Settings</h1>
      </div>

      {showAutoLock && (
        <div className="fixed inset-0 z-10" onClick={() => setShowAutoLock(false)} />
      )}

      <div className="flex-1 p-4 space-y-4">
        {/* Storage info */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-vault-primary" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-vault-text">Storage</h3>
              <p className="text-xs text-vault-muted">Local database</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-vault-surface">
              <p className="text-2xl font-bold text-vault-accent">{modelCount}</p>
              <p className="text-xs text-vault-muted">Models</p>
            </div>
            <div className="p-3 rounded-xl bg-vault-surface">
              <p className="text-2xl font-bold text-vault-accent">{videoCount}</p>
              <p className="text-xs text-vault-muted">Videos</p>
            </div>
          </div>
        </div>

        {/* Theme */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center">
                {settings.theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-vault-primary" />
                ) : (
                  <Sun className="w-5 h-5 text-vault-primary" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-vault-text">Theme</h3>
                <p className="text-xs text-vault-muted">
                  {settings.theme === 'dark' ? 'Dark mode' : 'Light mode'}
                </p>
              </div>
            </div>
            <button
              onClick={handleToggleTheme}
              className={`w-12 h-7 rounded-full relative transition-colors ${
                settings.theme === 'light' ? 'bg-vault-primary' : 'bg-vault-surface border border-vault-border'
              }`}
            >
              <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform ${
                settings.theme === 'light' ? 'left-[calc(100%-1.625rem)]' : 'left-0.5'
              }`} />
            </button>
          </div>
        </div>

        {/* Security */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-vault-primary" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-vault-text">Vault Lock</h3>
                <p className="text-xs text-vault-muted">
                  {settings.lockEnabled ? 'PIN protected' : 'Not enabled'}
                </p>
              </div>
            </div>
            <button
              onClick={handleToggleLock}
              className={`w-12 h-7 rounded-full relative transition-colors ${
                settings.lockEnabled ? 'bg-vault-primary' : 'bg-vault-surface border border-vault-border'
              }`}
            >
              <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-white transition-transform ${
                settings.lockEnabled ? 'left-[calc(100%-1.625rem)]' : 'left-0.5'
              }`} />
            </button>
          </div>

          {showPinSetup && (
            <div className="space-y-3 animate-slide-up">
              <input
                type="password"
                value={pin}
                onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setPinError(''); }}
                placeholder="Enter PIN (min 4 digits)"
                maxLength={8}
                inputMode="numeric"
                className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                           placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
              />
              <input
                type="password"
                value={confirmPin}
                onChange={(e) => { setConfirmPin(e.target.value.replace(/\D/g, '')); setPinError(''); }}
                placeholder="Confirm PIN"
                maxLength={8}
                inputMode="numeric"
                className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                           placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors"
              />
              {pinError && (
                <p className="text-xs text-vault-danger flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {pinError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPinSetup(false)}
                  className="flex-1 py-2.5 rounded-xl bg-vault-surface border border-vault-border text-vault-muted text-sm font-medium
                             active:bg-vault-border transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSetPin}
                  className="flex-1 py-2.5 rounded-xl bg-vault-primary text-white text-sm font-medium flex items-center justify-center gap-1.5
                             active:bg-vault-primary-hover transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" /> Set PIN
                </button>
              </div>
            </div>
          )}

          {/* Auto-lock */}
          {settings.lockEnabled && (
            <div className="flex items-center justify-between pt-2 border-t border-vault-border/50">
              <div className="flex items-center gap-3">
                <Timer className="w-5 h-5 text-vault-muted" />
                <div>
                  <h3 className="text-sm font-semibold text-vault-text">Auto-Lock</h3>
                  <p className="text-xs text-vault-muted">
                    {settings.autoLockMinutes === 0 ? 'Disabled' : `After ${settings.autoLockMinutes} min`}
                  </p>
                </div>
              </div>
              <div className="relative">
                <button
                  onClick={() => setShowAutoLock(!showAutoLock)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-vault-surface border border-vault-border text-xs text-vault-muted"
                >
                  {autoLockOptions.find(o => o.value === settings.autoLockMinutes)?.label || 'Disabled'}
                  <ChevronDown className="w-3 h-3" />
                </button>
                {showAutoLock && (
                  <div className="absolute top-full right-0 mt-1 bg-vault-card border border-vault-border rounded-xl shadow-2xl z-30 overflow-hidden animate-scale-in min-w-[120px]">
                    {autoLockOptions.map(opt => (
                      <button
                        key={opt.value}
                        onClick={() => handleSetAutoLock(opt.value)}
                        className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${
                          settings.autoLockMinutes === opt.value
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
            </div>
          )}
        </div>

        {/* Categories */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center">
                <Palette className="w-5 h-5 text-vault-primary" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-vault-text">Categories</h3>
                <p className="text-xs text-vault-muted">{categories.length} categories</p>
              </div>
            </div>
            <button
              onClick={() => setShowAddCategory(!showAddCategory)}
              className="p-2 rounded-lg bg-vault-primary/20 text-vault-primary active:bg-vault-primary/30"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {showAddCategory && (
            <div className="mb-4 p-3 rounded-xl bg-vault-surface border border-vault-border space-y-3 animate-fade-in">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name"
                className="w-full px-3 py-2 rounded-lg bg-vault-card border border-vault-border text-vault-text text-sm
                           placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary"
              />
              <div>
                <p className="text-xs text-vault-muted mb-2">Icon</p>
                <div className="flex flex-wrap gap-1">
                  {ICONS.map(icon => (
                    <button
                      key={icon}
                      onClick={() => setNewCatIcon(icon)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-colors ${
                        newCatIcon === icon ? 'bg-vault-primary/20 ring-2 ring-vault-primary' : 'bg-vault-card'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-vault-muted mb-2">Color</p>
                <div className="flex flex-wrap gap-1">
                  {COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setNewCatColor(color)}
                      className={`w-8 h-8 rounded-lg transition-transform ${
                        newCatColor === color ? 'ring-2 ring-vault-primary scale-110' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              <button
                onClick={handleAddCategory}
                disabled={!newCatName.trim()}
                className="w-full py-2 rounded-lg bg-vault-primary text-white text-sm font-medium disabled:opacity-40"
              >
                Add Category
              </button>
            </div>
          )}

          {editingCategory && (
            <div className="mb-4 p-3 rounded-xl bg-vault-surface border border-vault-primary/40 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-vault-primary">Edit category</p>
                <button onClick={cancelEditCategory} className="p-1 text-vault-muted">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={editCatName}
                onChange={(e) => setEditCatName(e.target.value)}
                placeholder="Category name"
                className="w-full px-3 py-2 rounded-lg bg-vault-card border border-vault-border text-vault-text text-sm
                           placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary"
              />
              <div>
                <p className="text-xs text-vault-muted mb-2">Icon</p>
                <div className="flex flex-wrap gap-1">
                  {ICONS.map(icon => (
                    <button
                      key={icon}
                      onClick={() => setEditCatIcon(icon)}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-colors ${
                        editCatIcon === icon ? 'bg-vault-primary/20 ring-2 ring-vault-primary' : 'bg-vault-card'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-vault-muted mb-2">Color</p>
                <div className="flex flex-wrap gap-1">
                  {COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => setEditCatColor(color)}
                      className={`w-8 h-8 rounded-lg transition-transform ${
                        editCatColor === color ? 'ring-2 ring-vault-primary scale-110' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              <button
                onClick={saveEditCategory}
                disabled={!editCatName.trim()}
                className="w-full py-2 rounded-lg bg-vault-primary text-white text-sm font-medium disabled:opacity-40"
              >
                Save Changes
              </button>
            </div>
          )}

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {categories.map(cat => (
              <div key={cat.id} className="flex items-center justify-between p-2 rounded-lg bg-vault-surface gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span>{cat.icon}</span>
                  <span className="text-sm text-vault-text truncate">{cat.name}</span>
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => startEditCategory(cat)}
                    className="p-1.5 rounded-lg text-vault-muted active:bg-vault-border"
                    aria-label={`Edit ${cat.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {cat.name !== 'Uncategorized' && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${cat.name}"? Models in this category will move to Uncategorized.`)) {
                          onDeleteCategory(cat.id);
                          if (editingCategory?.id === cat.id) cancelEditCategory();
                        }
                      }}
                      className="text-xs text-vault-danger px-2 py-1"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Backup & Restore */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border space-y-3">
          <h3 className="text-sm font-semibold text-vault-text flex items-center gap-2">
            <Download className="w-4 h-4 text-vault-primary" />
            Backup & Restore
          </h3>
          <p className="text-xs text-vault-muted">
            Export all your data as a JSON file. Import to restore on any device.
          </p>
          
          <div className="flex gap-2">
            <button
              onClick={onExport}
              className="flex-1 py-2.5 rounded-xl bg-vault-primary/20 text-vault-accent text-sm font-medium flex items-center justify-center gap-1.5
                         active:bg-vault-primary/30 transition-colors"
            >
              <Download className="w-4 h-4" /> Export
            </button>
            <button
              onClick={() => importRef.current?.click()}
              className="flex-1 py-2.5 rounded-xl bg-vault-surface border border-vault-border text-vault-text text-sm font-medium flex items-center justify-center gap-1.5
                         active:bg-vault-border transition-colors"
            >
              <Upload className="w-4 h-4" /> Import
            </button>
          </div>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
          
          {importSuccess && (
            <p className={`text-xs flex items-center gap-1 animate-fade-in ${
              importSuccess.includes('success') ? 'text-vault-success' : 'text-vault-danger'
            }`}>
              <Check className="w-3 h-3" /> {importSuccess}
            </p>
          )}
        </div>

        {/* About */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center">
              <Info className="w-5 h-5 text-vault-primary" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-vault-text">MediaVault</h3>
              <p className="text-xs text-vault-muted">Version 2.0.0 • Android</p>
            </div>
          </div>
          <p className="text-xs text-vault-muted mt-3">
            Private media catalog app. All data is stored locally on your device.
          </p>
        </div>

        {/* Danger zone */}
        <div className="p-4 rounded-2xl bg-vault-danger/10 border border-vault-danger/30">
          <h3 className="text-sm font-semibold text-vault-danger mb-2">Danger Zone</h3>
          {!showConfirmClear ? (
            <button
              onClick={() => setShowConfirmClear(true)}
              className="w-full py-2.5 rounded-xl border border-vault-danger/30 text-vault-danger text-sm font-medium
                         active:bg-vault-danger/20 transition-colors"
            >
              Clear All Data
            </button>
          ) : (
            <div className="space-y-2 animate-fade-in">
              <p className="text-xs text-vault-danger">This will permanently delete all models and videos. This cannot be undone.</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowConfirmClear(false)}
                  className="flex-1 py-2.5 rounded-xl bg-vault-surface text-vault-muted text-sm font-medium
                             active:bg-vault-border transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onImport(JSON.stringify({ 
                      models: [], 
                      videos: [], 
                      categories: [],
                      settings: { 
                        lockEnabled: false, 
                        pinHash: '', 
                        theme: settings.theme, 
                        viewMode: 'grid', 
                        sortBy: 'name',
                        autoLockMinutes: 0,
                        lastActivity: Date.now()
                      } 
                    }));
                    setShowConfirmClear(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-vault-danger text-white text-sm font-medium
                             active:opacity-80 transition-opacity"
                >
                  Delete Everything
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
