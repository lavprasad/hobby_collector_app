import { ArrowLeft, Users, Film, Star, TrendingUp, Eye, Calendar } from 'lucide-react';
import type { Stats } from '../db';

interface StatsScreenProps {
  stats: Stats;
  onBack: () => void;
}

export default function StatsScreen({ stats, onBack }: StatsScreenProps) {
  const maxDayCount = Math.max(...stats.addedByDay.map(d => d.count), 1);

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
        <h1 className="text-lg font-bold text-vault-text">Statistics</h1>
      </div>

      <div className="flex-1 p-4 space-y-4">
        {/* Overview cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
            <div className="w-10 h-10 rounded-xl bg-vault-primary/20 flex items-center justify-center mb-3">
              <Users className="w-5 h-5 text-vault-primary" />
            </div>
            <p className="text-2xl font-bold text-vault-text">{stats.totalModels}</p>
            <p className="text-xs text-vault-muted">Total Models</p>
          </div>
          
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
            <div className="w-10 h-10 rounded-xl bg-vault-accent/20 flex items-center justify-center mb-3">
              <Film className="w-5 h-5 text-vault-accent" />
            </div>
            <p className="text-2xl font-bold text-vault-text">{stats.totalVideos}</p>
            <p className="text-xs text-vault-muted">Total Videos</p>
          </div>
          
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
            <div className="w-10 h-10 rounded-xl bg-vault-gold/20 flex items-center justify-center mb-3">
              <Star className="w-5 h-5 text-vault-gold" />
            </div>
            <p className="text-2xl font-bold text-vault-text">{stats.totalFavorites}</p>
            <p className="text-xs text-vault-muted">Favorites</p>
          </div>
          
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
            <div className="w-10 h-10 rounded-xl bg-vault-success/20 flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5 text-vault-success" />
            </div>
            <p className="text-2xl font-bold text-vault-text">{stats.recentlyAdded}</p>
            <p className="text-xs text-vault-muted">Added This Week</p>
          </div>
        </div>

        {/* Activity chart */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <h3 className="text-sm font-semibold text-vault-text mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-vault-primary" />
            Activity (Last 7 Days)
          </h3>
          <div className="flex items-end justify-between gap-2 h-32">
            {stats.addedByDay.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex items-end justify-center" style={{ height: '100px' }}>
                  <div 
                    className="w-full max-w-8 rounded-t-lg bg-vault-primary transition-all duration-500"
                    style={{ 
                      height: day.count > 0 ? `${(day.count / maxDayCount) * 100}%` : '4px',
                      opacity: day.count > 0 ? 1 : 0.3
                    }}
                  />
                </div>
                <span className="text-[10px] text-vault-muted">{day.date}</span>
                {day.count > 0 && (
                  <span className="text-[10px] text-vault-primary font-semibold">{day.count}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Recently viewed */}
        <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
          <h3 className="text-sm font-semibold text-vault-text mb-2 flex items-center gap-2">
            <Eye className="w-4 h-4 text-vault-primary" />
            Recently Viewed
          </h3>
          <p className="text-xs text-vault-muted">
            {stats.recentlyViewed} items viewed in the last 7 days
          </p>
        </div>

        {/* Top categories */}
        {stats.topCategories.length > 0 && (
          <div className="p-4 rounded-2xl bg-vault-card border border-vault-border">
            <h3 className="text-sm font-semibold text-vault-text mb-4">Top Categories</h3>
            <div className="space-y-3">
              {stats.topCategories.map((cat, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-lg">{cat.icon}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-vault-text">{cat.name}</span>
                      <span className="text-xs text-vault-muted">{cat.count}</span>
                    </div>
                    <div className="h-1.5 bg-vault-surface rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${(cat.count / stats.totalModels) * 100}%`,
                          backgroundColor: cat.color
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-vault-primary/20 to-vault-accent/20 border border-vault-primary/30">
          <p className="text-sm text-vault-text">
            Your vault contains <span className="font-bold text-vault-primary">{stats.totalModels}</span> models 
            with <span className="font-bold text-vault-accent">{stats.totalVideos}</span> video links. 
            {stats.totalFavorites > 0 && (
              <> You've favorited <span className="font-bold text-vault-gold">{stats.totalFavorites}</span> of them.</>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
