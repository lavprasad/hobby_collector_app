import { useState, useMemo } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Users, Film } from 'lucide-react';
import type { Model, Video } from '../db';
import { defaultAvatar, defaultThumbnail } from '../imageUtils';

interface CalendarViewProps {
  models: Model[];
  videos: Video[];
  onBack: () => void;
  onSelectModel: (modelId: string) => void;
}

export default function CalendarView({ models, videos, onBack, onSelectModel }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Get items by date
  const itemsByDate = useMemo(() => {
    const map: Record<string, { models: Model[]; videos: Video[] }> = {};
    
    for (const model of models) {
      const date = new Date(model.createdAt).toDateString();
      if (!map[date]) map[date] = { models: [], videos: [] };
      map[date].models.push(model);
    }
    
    for (const video of videos) {
      const date = new Date(video.createdAt).toDateString();
      if (!map[date]) map[date] = { models: [], videos: [] };
      map[date].videos.push(video);
    }
    
    return map;
  }, [models, videos]);

  const getDateKey = (day: number) => new Date(year, month, day).toDateString();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const selectedDateKey = selectedDate?.toDateString();
  const selectedItems = selectedDateKey ? itemsByDate[selectedDateKey] : null;

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="aspect-square" />);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = getDateKey(day);
    const items = itemsByDate[dateKey];
    const hasItems = items && (items.models.length > 0 || items.videos.length > 0);
    const isSelected = selectedDate && selectedDate.toDateString() === dateKey;
    const isToday = new Date().toDateString() === dateKey;

    days.push(
      <button
        key={day}
        onClick={() => setSelectedDate(new Date(year, month, day))}
        className={`aspect-square rounded-lg flex flex-col items-center justify-center text-sm transition-colors relative
                   ${isSelected ? 'bg-vault-primary text-white' : isToday ? 'bg-vault-primary/20 text-vault-primary' : 'text-vault-text hover:bg-vault-surface'}`}
      >
        {day}
        {hasItems && !isSelected && (
          <div className="absolute bottom-1 flex gap-0.5">
            {items.models.length > 0 && <span className="w-1 h-1 rounded-full bg-vault-primary" />}
            {items.videos.length > 0 && <span className="w-1 h-1 rounded-full bg-vault-accent" />}
          </div>
        )}
      </button>
    );
  }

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
        <h1 className="text-lg font-bold text-vault-text">Calendar</h1>
      </div>

      <div className="flex-1 p-4 space-y-4">
        {/* Month navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="p-2 rounded-lg bg-vault-surface border border-vault-border active:bg-vault-border"
          >
            <ChevronLeft className="w-5 h-5 text-vault-muted" />
          </button>
          <h2 className="text-lg font-semibold text-vault-text">{monthName}</h2>
          <button
            onClick={nextMonth}
            className="p-2 rounded-lg bg-vault-surface border border-vault-border active:bg-vault-border"
          >
            <ChevronRight className="w-5 h-5 text-vault-muted" />
          </button>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs text-vault-muted py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-xs text-vault-muted">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-vault-primary" />
            Models
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-vault-accent" />
            Videos
          </span>
        </div>

        {/* Selected date items */}
        {selectedDate && (
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border animate-fade-in">
            <h3 className="text-sm font-semibold text-vault-text mb-3">
              {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </h3>
            
            {selectedItems ? (
              <div className="space-y-3">
                {selectedItems.models.length > 0 && (
                  <div>
                    <p className="text-xs text-vault-muted mb-2 flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {selectedItems.models.length} model(s) added
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedItems.models.map(model => (
                        <button
                          key={model.id}
                          onClick={() => onSelectModel(model.id)}
                          className="flex items-center gap-2 p-2 rounded-lg bg-vault-surface active:bg-vault-border"
                        >
                          <img
                            src={model.imageData || defaultAvatar}
                            alt={model.name}
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                          <span className="text-sm text-vault-text">{model.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedItems.videos.length > 0 && (
                  <div>
                    <p className="text-xs text-vault-muted mb-2 flex items-center gap-1">
                      <Film className="w-3 h-3" />
                      {selectedItems.videos.length} video(s) added
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedItems.videos.slice(0, 6).map(video => (
                        <div
                          key={video.id}
                          className="w-20 rounded-lg overflow-hidden bg-vault-surface"
                        >
                          <img
                            src={video.thumbnailData || defaultThumbnail}
                            alt={video.title}
                            className="w-full aspect-video object-cover"
                          />
                        </div>
                      ))}
                      {selectedItems.videos.length > 6 && (
                        <div className="w-20 aspect-video rounded-lg bg-vault-surface flex items-center justify-center text-xs text-vault-muted">
                          +{selectedItems.videos.length - 6}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-vault-muted text-center py-4">
                No items added on this date
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
