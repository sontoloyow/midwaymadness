import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { ItemIcon } from './ItemIcon';
import { HeroAvatar } from './HeroAvatar';

interface GlobalSearchProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  type: 'hero' | 'item' | 'souvenir' | 'affix' | 'boss' | 'npc';
  id: string;
  label: string;
  sub: string;
  to: string;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ open, onClose }) => {
  const { data } = useWikiData();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo<SearchHit[]>(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    if (!q) {
      return data.heroes.slice(0, 6).map((h) => ({
        type: 'hero' as const,
        id: h.id,
        label: h.name_en,
        sub: 'Hero',
        to: `/hero/${h.short_name}`,
      }));
    }

    const hits: SearchHit[] = [];

    for (const h of data.heroes) {
      if (
        h.name_en.toLowerCase().includes(q) ||
        h.short_name.toLowerCase().includes(q) ||
        h.search_aliases?.some((a) => a.toLowerCase().includes(q))
      ) {
        hits.push({
          type: 'hero',
          id: h.id,
          label: h.name_en,
          sub: 'Hero',
          to: `/hero/${h.short_name}`,
        });
      }
    }

    for (const it of data.items) {
      if (
        it.name_en.toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q) ||
        it.search_aliases?.some((a) => a.toLowerCase().includes(q))
      ) {
        hits.push({
          type: 'item',
          id: it.id,
          label: it.name_en,
          sub: it.category === 'antique' ? `Antique · ${it.cost}g` : `${it.shop_group} · ${it.cost}g`,
          to: `/item/${it.id}`,
        });
      }
    }

    for (const s of data.souvenirs) {
      if (s.name_en.toLowerCase().includes(q)) {
        hits.push({
          type: 'souvenir',
          id: s.id,
          label: s.name_en,
          sub: 'Souvenir',
          to: `/souvenir/${s.id}`,
        });
      }
    }

    for (const b of data.runData.bosses) {
      if (b.name_en.toLowerCase().includes(q)) {
        hits.push({
          type: 'boss',
          id: b.id,
          label: b.name_en,
          sub: `Boss · ${b.stage_label_en ?? ''}`,
          to: `/run?tab=bosses`,
        });
      }
    }

    for (const n of data.runData.npcs) {
      if (n.name_en.toLowerCase().includes(q)) {
        hits.push({
          type: 'npc',
          id: n.id,
          label: n.name_en,
          sub: 'NPC / VIP',
          to: `/run?tab=npcs`,
        });
      }
    }

    for (const a of data.affixes) {
      const name = a.name_en || a.target_name_en || a.id;
      if (
        name.toLowerCase().includes(q) ||
        (a.description_en && a.description_en.toLowerCase().includes(q))
      ) {
        hits.push({
          type: 'affix',
          id: a.id,
          label: name,
          sub: `Augment (${a.pool ?? 'general'})`,
          to: `/augments?q=${encodeURIComponent(q)}`,
        });
      }
      if (hits.length >= 30) break;
    }

    return hits.slice(0, 24);
  }, [data, query]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
            <Search size={18} color="var(--gold)" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'Cari hero, item, antique, souvenir, augment, boss...',
                'Search hero, item, antique, souvenir, augment, boss...'
              )}
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 15,
                color: 'var(--text-primary)',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') onClose();
                if (e.key === 'Enter' && results.length > 0) {
                  navigate(results[0].to);
                  onClose();
                }
              }}
            />
          </div>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={15} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: 10 }}>
          {results.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              {t('Tidak ada hasil ditemukan.', 'No results found.')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {results.map((hit) => (
                <button
                  key={`${hit.type}-${hit.id}`}
                  type="button"
                  onClick={() => {
                    navigate(hit.to);
                    onClose();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '8px 10px',
                    borderRadius: 6,
                    border: '1px solid transparent',
                    background: 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--bg-card-hover)';
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.borderColor = 'transparent';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {hit.type === 'hero' && <HeroAvatar heroId={hit.id} size="sm" />}
                    {hit.type === 'item' && <ItemIcon itemId={hit.id} size="sm" />}
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{hit.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{hit.sub}</div>
                    </div>
                  </div>
                  <span className="badge">{hit.type.toUpperCase()}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
