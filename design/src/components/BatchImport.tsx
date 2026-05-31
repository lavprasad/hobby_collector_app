import { useState } from 'react';
import { ArrowLeft, Link as LinkIcon, Plus, X, Check } from 'lucide-react';

interface BatchImportProps {
  modelName: string;
  onImport: (urls: { title: string; url: string }[]) => void;
  onCancel: () => void;
}

export default function BatchImport({ modelName, onImport, onCancel }: BatchImportProps) {
  const [input, setInput] = useState('');
  const [urls, setUrls] = useState<{ title: string; url: string }[]>([]);

  const parseUrls = () => {
    const lines = input.split('\n').filter(l => l.trim());
    const parsed: { title: string; url: string }[] = [];
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        // Try to extract title from URL
        let title = 'Untitled';
        try {
          const urlObj = new URL(trimmed);
          const pathParts = urlObj.pathname.split('/').filter(Boolean);
          if (pathParts.length > 0) {
            const lastPart = pathParts[pathParts.length - 1];
            title = lastPart
              .replace(/[-_]/g, ' ')
              .replace(/\.\w+$/, '')
              .replace(/\b\w/g, c => c.toUpperCase())
              .slice(0, 50);
            if (title.length < 3) title = `Video ${parsed.length + 1}`;
          }
        } catch {
          title = `Video ${parsed.length + 1}`;
        }
        parsed.push({ title, url: trimmed });
      }
    }
    
    setUrls(parsed);
  };

  const updateTitle = (index: number, title: string) => {
    setUrls(prev => prev.map((u, i) => i === index ? { ...u, title } : u));
  };

  const removeUrl = (index: number) => {
    setUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleImport = () => {
    if (urls.length === 0) return;
    onImport(urls);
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
            <h1 className="text-lg font-bold text-vault-text">Batch Import</h1>
            <p className="text-xs text-vault-muted">{modelName}</p>
          </div>
        </div>
        {urls.length > 0 && (
          <button
            onClick={handleImport}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-vault-primary text-white font-medium text-sm
                       active:bg-vault-primary-hover transition-colors"
          >
            <Check className="w-4 h-4" />
            Import {urls.length}
          </button>
        )}
      </div>

      <div className="flex-1 p-4 space-y-4">
        {urls.length === 0 ? (
          <>
            <div>
              <label className="block text-sm font-medium text-vault-text mb-1.5 flex items-center gap-1.5">
                <LinkIcon className="w-4 h-4 text-vault-primary" />
                Paste URLs (one per line)
              </label>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="https://example.com/video1&#10;https://example.com/video2&#10;https://example.com/video3"
                rows={10}
                className="w-full px-4 py-3 rounded-xl bg-vault-surface border border-vault-border text-vault-text
                           placeholder:text-vault-muted/50 focus:outline-none focus:border-vault-primary transition-colors resize-none font-mono text-sm"
              />
            </div>
            
            <button
              onClick={parseUrls}
              disabled={!input.trim()}
              className="w-full py-3 rounded-xl bg-vault-primary text-white font-medium
                         disabled:opacity-40 active:bg-vault-primary-hover transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Parse URLs
            </button>
            
            <p className="text-xs text-vault-muted text-center">
              Paste multiple URLs, one per line. Titles will be auto-generated from URLs.
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-vault-text">
                {urls.length} URLs found
              </h2>
              <button
                onClick={() => setUrls([])}
                className="text-xs text-vault-muted active:text-vault-text"
              >
                Start Over
              </button>
            </div>

            <div className="space-y-3 max-h-[60vh] overflow-y-auto">
              {urls.map((item, i) => (
                <div key={i} className="p-3 rounded-xl bg-vault-card border border-vault-border animate-fade-in">
                  <div className="flex items-start gap-2 mb-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => updateTitle(i, e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg bg-vault-surface border border-vault-border text-vault-text text-sm
                                 focus:outline-none focus:border-vault-primary"
                    />
                    <button
                      onClick={() => removeUrl(i)}
                      className="p-2 rounded-lg bg-vault-danger/20 text-vault-danger"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-vault-muted truncate font-mono">{item.url}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
