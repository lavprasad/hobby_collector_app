// IndexedDB Database Layer for MediaVault
import { v4 as uuidv4 } from 'uuid';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  createdAt: number;
}

export interface Model {
  id: string;
  name: string;
  imageData: string; // base64
  description: string;
  tags: string[];
  categoryId: string;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
  lastViewed: number;
}

export interface Video {
  id: string;
  modelId: string;
  title: string;
  url: string;
  thumbnailData: string; // base64
  notes: string;
  tags: string[];
  createdAt: number;
  lastViewed: number;
}

export interface Settings {
  lockEnabled: boolean;
  pinHash: string;
  theme: 'dark' | 'light';
  viewMode: 'grid' | 'list';
  sortBy: 'name' | 'recent' | 'videos' | 'lastViewed';
  autoLockMinutes: number; // 0 = disabled
  lastActivity: number;
}

export interface DeletedItem {
  type: 'model' | 'video';
  data: Model | Video;
  relatedVideos?: Video[];
  deletedAt: number;
}

const DB_NAME = 'MediaVaultDB';
const DB_VERSION = 2;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains('categories')) {
        const catStore = db.createObjectStore('categories', { keyPath: 'id' });
        catStore.createIndex('name', 'name', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('models')) {
        const modelStore = db.createObjectStore('models', { keyPath: 'id' });
        modelStore.createIndex('name', 'name', { unique: false });
        modelStore.createIndex('createdAt', 'createdAt', { unique: false });
        modelStore.createIndex('categoryId', 'categoryId', { unique: false });
        modelStore.createIndex('lastViewed', 'lastViewed', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('videos')) {
        const videoStore = db.createObjectStore('videos', { keyPath: 'id' });
        videoStore.createIndex('modelId', 'modelId', { unique: false });
        videoStore.createIndex('createdAt', 'createdAt', { unique: false });
        videoStore.createIndex('lastViewed', 'lastViewed', { unique: false });
      }
      
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      
      if (!db.objectStoreNames.contains('deleted')) {
        db.createObjectStore('deleted', { keyPath: 'deletedAt' });
      }
    };
  });
}

// CATEGORIES
export const defaultCategories: Omit<Category, 'id' | 'createdAt'>[] = [
  { name: 'Uncategorized', color: '#6b7280', icon: '📁' },
  { name: 'Fashion', color: '#ec4899', icon: '👗' },
  { name: 'Fitness', color: '#22c55e', icon: '💪' },
  { name: 'Creator', color: '#8b5cf6', icon: '🎬' },
  { name: 'Actor', color: '#f59e0b', icon: '🎭' },
  { name: 'Music', color: '#3b82f6', icon: '🎵' },
  { name: 'Sports', color: '#ef4444', icon: '⚽' },
  { name: 'Art', color: '#14b8a6', icon: '🎨' },
];

export async function getAllCategories(): Promise<Category[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readonly');
    const store = tx.objectStore('categories');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function initializeCategories(): Promise<void> {
  const existing = await getAllCategories();
  if (existing.length === 0) {
    const db = await openDB();
    const tx = db.transaction('categories', 'readwrite');
    const store = tx.objectStore('categories');
    for (const cat of defaultCategories) {
      store.add({ ...cat, id: uuidv4(), createdAt: Date.now() });
    }
  }
}

export async function addCategory(category: Omit<Category, 'id' | 'createdAt'>): Promise<Category> {
  const db = await openDB();
  const newCat: Category = { ...category, id: uuidv4(), createdAt: Date.now() };
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readwrite');
    const store = tx.objectStore('categories');
    const request = store.add(newCat);
    request.onsuccess = () => resolve(newCat);
    request.onerror = () => reject(request.error);
  });
}

export async function updateCategory(category: Category): Promise<Category> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readwrite');
    const store = tx.objectStore('categories');
    const request = store.put(category);
    request.onsuccess = () => resolve(category);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const categories = await getAllCategories();
  const target = categories.find(c => c.id === id);
  if (!target || target.name === 'Uncategorized') {
    throw new Error('Cannot delete this category');
  }

  const fallback =
    categories.find(c => c.name === 'Uncategorized' && c.id !== id) ??
    categories.find(c => c.id !== id);
  if (!fallback) {
    throw new Error('Cannot delete the only category');
  }

  const models = await getAllModels();
  for (const model of models) {
    if (model.categoryId === id) {
      await updateModel({ ...model, categoryId: fallback.id });
    }
  }

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('categories', 'readwrite');
    const store = tx.objectStore('categories');
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// MODELS
export async function getAllModels(): Promise<Model[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('models', 'readonly');
    const store = tx.objectStore('models');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getModel(id: string): Promise<Model | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('models', 'readonly');
    const store = tx.objectStore('models');
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addModel(model: Omit<Model, 'id' | 'createdAt' | 'updatedAt' | 'lastViewed'>): Promise<Model> {
  const db = await openDB();
  const now = Date.now();
  const newModel: Model = {
    ...model,
    id: uuidv4(),
    createdAt: now,
    updatedAt: now,
    lastViewed: 0,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction('models', 'readwrite');
    const store = tx.objectStore('models');
    const request = store.add(newModel);
    request.onsuccess = () => resolve(newModel);
    request.onerror = () => reject(request.error);
  });
}

export async function updateModel(model: Model): Promise<Model> {
  const db = await openDB();
  model.updatedAt = Date.now();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('models', 'readwrite');
    const store = tx.objectStore('models');
    const request = store.put(model);
    request.onsuccess = () => resolve(model);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteModel(id: string, saveForUndo = true): Promise<DeletedItem | null> {
  const db = await openDB();
  const model = await getModel(id);
  const videos = await getVideosByModel(id);
  
  if (!model) return null;
  
  const deletedItem: DeletedItem = {
    type: 'model',
    data: model,
    relatedVideos: videos,
    deletedAt: Date.now(),
  };
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['models', 'videos', 'deleted'], 'readwrite');
    const modelStore = tx.objectStore('models');
    const videoStore = tx.objectStore('videos');
    const deletedStore = tx.objectStore('deleted');
    
    modelStore.delete(id);
    
    const index = videoStore.index('modelId');
    const cursorRequest = index.openCursor(IDBKeyRange.only(id));
    cursorRequest.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    
    if (saveForUndo) {
      deletedStore.put(deletedItem);
    }
    
    tx.oncomplete = () => resolve(deletedItem);
    tx.onerror = () => reject(tx.error);
  });
}

export async function bulkDeleteModels(ids: string[]): Promise<void> {
  for (const id of ids) {
    await deleteModel(id, false);
  }
}

export async function bulkFavoriteModels(ids: string[], favorite: boolean): Promise<void> {
  const models = await getAllModels();
  for (const model of models) {
    if (ids.includes(model.id)) {
      await updateModel({ ...model, favorite });
    }
  }
}

// VIDEOS
export async function getVideosByModel(modelId: string): Promise<Video[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readonly');
    const store = tx.objectStore('videos');
    const index = store.index('modelId');
    const request = index.getAll(IDBKeyRange.only(modelId));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllVideos(): Promise<Video[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readonly');
    const store = tx.objectStore('videos');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getVideo(id: string): Promise<Video | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readonly');
    const store = tx.objectStore('videos');
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function addVideo(video: Omit<Video, 'id' | 'createdAt' | 'lastViewed'>): Promise<Video> {
  const db = await openDB();
  const now = Date.now();
  const newVideo: Video = {
    ...video,
    id: uuidv4(),
    createdAt: now,
    lastViewed: 0,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readwrite');
    const store = tx.objectStore('videos');
    const request = store.add(newVideo);
    request.onsuccess = () => resolve(newVideo);
    request.onerror = () => reject(request.error);
  });
}

export async function addBulkVideos(videos: Omit<Video, 'id' | 'createdAt' | 'lastViewed'>[]): Promise<Video[]> {
  const result: Video[] = [];
  for (const video of videos) {
    const added = await addVideo(video);
    result.push(added);
  }
  return result;
}

export async function updateVideo(video: Video): Promise<Video> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readwrite');
    const store = tx.objectStore('videos');
    const request = store.put(video);
    request.onsuccess = () => resolve(video);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteVideo(id: string, saveForUndo = true): Promise<DeletedItem | null> {
  const db = await openDB();
  const video = await getVideo(id);
  
  if (!video) return null;
  
  const deletedItem: DeletedItem = {
    type: 'video',
    data: video,
    deletedAt: Date.now(),
  };
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['videos', 'deleted'], 'readwrite');
    const videoStore = tx.objectStore('videos');
    const deletedStore = tx.objectStore('deleted');
    
    videoStore.delete(id);
    
    if (saveForUndo) {
      deletedStore.put(deletedItem);
    }
    
    tx.oncomplete = () => resolve(deletedItem);
    tx.onerror = () => reject(tx.error);
  });
}

export async function bulkDeleteVideos(ids: string[]): Promise<void> {
  for (const id of ids) {
    await deleteVideo(id, false);
  }
}

export async function getVideoCount(modelId: string): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('videos', 'readonly');
    const store = tx.objectStore('videos');
    const index = store.index('modelId');
    const request = index.count(IDBKeyRange.only(modelId));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function markVideoViewed(id: string): Promise<void> {
  const video = await getVideo(id);
  if (video) {
    video.lastViewed = Date.now();
    await updateVideo(video);
  }
}

export async function markModelViewed(id: string): Promise<void> {
  const model = await getModel(id);
  if (model) {
    model.lastViewed = Date.now();
    await updateModel(model);
  }
}

// UNDO
export async function getLastDeleted(): Promise<DeletedItem | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('deleted', 'readonly');
    const store = tx.objectStore('deleted');
    const request = store.openCursor(null, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      resolve(cursor ? cursor.value : null);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function undoDelete(): Promise<boolean> {
  const deleted = await getLastDeleted();
  if (!deleted) return false;
  
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['models', 'videos', 'deleted'], 'readwrite');
    const modelStore = tx.objectStore('models');
    const videoStore = tx.objectStore('videos');
    const deletedStore = tx.objectStore('deleted');
    
    if (deleted.type === 'model') {
      modelStore.add(deleted.data);
      if (deleted.relatedVideos) {
        for (const video of deleted.relatedVideos) {
          videoStore.add(video);
        }
      }
    } else {
      videoStore.add(deleted.data);
    }
    
    deletedStore.delete(deleted.deletedAt);
    
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearDeletedItems(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('deleted', 'readwrite');
    const store = tx.objectStore('deleted');
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// SETTINGS
export async function getSettings(): Promise<Settings> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings', 'readonly');
    const store = tx.objectStore('settings');
    const request = store.get('app_settings');
    request.onsuccess = () => {
      resolve(request.result || {
        id: 'app_settings',
        lockEnabled: false,
        pinHash: '',
        theme: 'dark',
        viewMode: 'grid',
        sortBy: 'name',
        autoLockMinutes: 0,
        lastActivity: Date.now(),
      });
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveSettings(settings: Settings): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings', 'readwrite');
    const store = tx.objectStore('settings');
    const request = store.put({ ...settings, id: 'app_settings' });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function updateLastActivity(): Promise<void> {
  const settings = await getSettings();
  settings.lastActivity = Date.now();
  await saveSettings(settings);
}

// STATISTICS
export interface Stats {
  totalModels: number;
  totalVideos: number;
  totalFavorites: number;
  recentlyAdded: number; // last 7 days
  recentlyViewed: number; // last 7 days
  topCategories: { name: string; count: number; color: string; icon: string }[];
  addedByDay: { date: string; count: number }[];
}

export async function getStats(): Promise<Stats> {
  const models = await getAllModels();
  const videos = await getAllVideos();
  const categories = await getAllCategories();
  
  const now = Date.now();
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  
  const recentlyAdded = models.filter(m => m.createdAt > weekAgo).length + 
                        videos.filter(v => v.createdAt > weekAgo).length;
  
  const recentlyViewed = models.filter(m => m.lastViewed > weekAgo).length +
                         videos.filter(v => v.lastViewed > weekAgo).length;
  
  // Top categories
  const catCounts: Record<string, number> = {};
  for (const model of models) {
    catCounts[model.categoryId] = (catCounts[model.categoryId] || 0) + 1;
  }
  
  const topCategories = categories
    .map(cat => ({ name: cat.name, count: catCounts[cat.id] || 0, color: cat.color, icon: cat.icon }))
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  
  // Added by day (last 7 days)
  const addedByDay: { date: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date(now - i * 24 * 60 * 60 * 1000);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);
    
    const count = models.filter(m => m.createdAt >= dayStart.getTime() && m.createdAt <= dayEnd.getTime()).length +
                  videos.filter(v => v.createdAt >= dayStart.getTime() && v.createdAt <= dayEnd.getTime()).length;
    
    addedByDay.push({
      date: dayStart.toLocaleDateString('en-US', { weekday: 'short' }),
      count,
    });
  }
  
  return {
    totalModels: models.length,
    totalVideos: videos.length,
    totalFavorites: models.filter(m => m.favorite).length,
    recentlyAdded,
    recentlyViewed,
    topCategories,
    addedByDay,
  };
}

// RANDOM
export async function getRandomModel(): Promise<Model | null> {
  const models = await getAllModels();
  if (models.length === 0) return null;
  return models[Math.floor(Math.random() * models.length)];
}

export async function getRandomVideo(): Promise<{ video: Video; model: Model } | null> {
  const videos = await getAllVideos();
  if (videos.length === 0) return null;
  const video = videos[Math.floor(Math.random() * videos.length)];
  const model = await getModel(video.modelId);
  if (!model) return null;
  return { video, model };
}

// EXPORT / IMPORT
export async function exportData(): Promise<string> {
  const models = await getAllModels();
  const videos = await getAllVideos();
  const categories = await getAllCategories();
  const settings = await getSettings();
  const data = { models, videos, categories, settings, exportDate: Date.now(), version: 2 };
  return JSON.stringify(data);
}

export async function importData(jsonString: string): Promise<{ models: number; videos: number }> {
  const data = JSON.parse(jsonString);
  const db = await openDB();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['models', 'videos', 'categories', 'settings'], 'readwrite');
    const modelStore = tx.objectStore('models');
    const videoStore = tx.objectStore('videos');
    const categoryStore = tx.objectStore('categories');
    const settingsStore = tx.objectStore('settings');
    
    // Clear existing data
    modelStore.clear();
    videoStore.clear();
    categoryStore.clear();
    
    // Import categories
    if (data.categories) {
      for (const cat of data.categories) {
        categoryStore.add(cat);
      }
    }
    
    // Import models
    if (data.models) {
      for (const model of data.models) {
        // Ensure new fields exist
        modelStore.add({
          ...model,
          categoryId: model.categoryId || '',
          lastViewed: model.lastViewed || 0,
        });
      }
    }
    
    // Import videos
    if (data.videos) {
      for (const video of data.videos) {
        videoStore.add({
          ...video,
          tags: video.tags || [],
          lastViewed: video.lastViewed || 0,
        });
      }
    }
    
    // Import settings
    if (data.settings) {
      settingsStore.put({ 
        ...data.settings, 
        id: 'app_settings',
        autoLockMinutes: data.settings.autoLockMinutes || 0,
        lastActivity: Date.now(),
      });
    }
    
    tx.oncomplete = () => resolve({
      models: data.models?.length || 0,
      videos: data.videos?.length || 0,
    });
    tx.onerror = () => reject(tx.error);
  });
}

// Simple hash for PIN
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + 'mediavault_salt');
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// Initialize DB
export async function initializeDB(): Promise<void> {
  await openDB();
  await initializeCategories();
}
