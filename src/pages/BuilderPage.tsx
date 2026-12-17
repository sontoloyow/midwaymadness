import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hammer, Zap } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { ItemIcon } from '../components/ItemIcon';
import { HeroAvatar } from '../components/HeroAvatar';
import { computeBuildStats } from '../utils/recipeEngine';
import { formatGold } from '../utils/formatters';

export const BuilderPage: React.FC = () => {
  const { data, heroById, itemById } = useWikiData();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [heroId, setHeroId] = useState<string>('npc_dota_hero_crystal_maiden');
  const [slots, setSlots] = useState<(string | null)[]>([null, null, null, null, null, null]);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [search, setSearch] = useState('');

  const hero = heroById[heroId] || null;
  const stats = useMemo(
    () => computeBuildStats(hero, slots.filter((x): x is string => Boolean(x)), itemById),
    [hero, slots, itemById]
  );

  const totalCost = slots.reduce((sum, id) => sum + (id ? itemById[id]?.cost ?? 0 : 0), 0);

  const catalog = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.items
      .filter(
        (it) =>
          !it.hidden_from_catalog &&
          (it.category === 'normal' || it.category === 'antique') &&
          (!q || it.name_en.toLowerCase().includes(q))
      )
      .sort((a, b) => b.cost - a.cost);
  }, [data, search]);

  if (!data) return null;

  const sendToLiveBuild = () => {
    const chosen = slots.filter((x): x is string => Boolean(x));
    const params = new URLSearchParams();
    if (hero) params.set('hero', hero.short_name);
    if (chosen.length > 0) params.set('items', chosen.join(','));
    navigate(`/live-build?${params.toString()}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Hammer size={24} color="var(--gold)" />
            Static Build Planner
          </h1>
          <p className="page-subtitle">
            {t(
              'Simulasi build 6-slot klasik. Klik "Lacak di Live Build" untuk melacak sub-item secara real-time!',
              'Classic 6-slot static build planner. Click "Track in Live Build" to track sub-items in real-time!'
            )}
          </p>
        </div>

        <button type="button" className="btn btn-gold" onClick={sendToLiveBuild}>
          <Zap size={15} />
          {t('Lacak di Live Build →', 'Track in Live Build →')}
        </button>
      </div>

      <section className="section-card" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginBottom: 16 }}>
          {hero && <HeroAvatar heroId={hero.id} size="md" />}
          <select
            className="input-field"
            value={heroId}
            onChange={(e) => setHeroId(e.target.value)}
          >
            {data.heroes
              .slice()
              .sort((a, b) => a.name_en.localeCompare(b.name_en))
              .map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name_en}
                </option>
              ))}
          </select>
          <span className="badge badge-gold mono">
            {t('Total Harga:', 'Total Cost:')} {formatGold(totalCost)}g
          </span>
        </div>

        <div className="grid-3" style={{ marginBottom: 14 }}>
          {slots.map((id, idx) => {
            const it = id ? itemById[id] : null;
            return (
              <div
                key={idx}
                onClick={() => setActiveSlot(idx)}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  border: `1px solid ${activeSlot === idx ? 'var(--gold-bright)' : 'var(--border-subtle)'}`,
                  background: 'var(--bg-inset)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="badge">#{idx + 1}</span>
                  {it ? (
                    <>
                      <ItemIcon itemId={it.id} size="sm" />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{it.name_en}</div>
                        <div className="mono gold-text" style={{ fontSize: 11 }}>{formatGold(it.cost)}g</div>
                      </div>
                    </>
                  ) : (
                    <span className="text-muted">{t('Slot kosong (klik untuk pilih)', 'Empty slot (click)')}</span>
                  )}
                </div>
                {it && (
                  <button
                    type="button"
                    className="btn btn-xs btn-crimson"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSlots((prev) => prev.map((v, i) => (i === idx ? null : v)));
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Stat bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <span className="badge">HP: {stats.hp}</span>
          <span className="badge">Mana: {stats.mana}</span>
          <span className="badge">Dmg: {stats.damageMin}-{stats.damageMax}</span>
          <span className="badge">Armor: {stats.armor}</span>
          <span className="badge">STR: {stats.str}</span>
          <span className="badge">AGI: {stats.agi}</span>
          <span className="badge">INT: {stats.int}</span>
          <span className="badge">MS: {stats.moveSpeed}</span>
          <span className="badge">Spell Amp: {stats.spellAmp}%</span>
        </div>
      </section>

      <section className="section-card" style={{ marginBottom: 0 }}>
        <div className="section-header">
          <h2 className="section-title">
            {t(`Pilih Item untuk Slot #${activeSlot + 1}`, `Pick Item for Slot #${activeSlot + 1}`)}
          </h2>
          <input
            type="text"
            className="input-field"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Cari item...', 'Search item...')}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
          {catalog.slice(0, 60).map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() =>
                setSlots((prev) => prev.map((v, i) => (i === activeSlot ? it.id : v)))
              }
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: 8,
                borderRadius: 6,
                background: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <ItemIcon itemId={it.id} size="sm" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {it.name_en}
                </div>
                <div className="mono gold-text" style={{ fontSize: 11 }}>{formatGold(it.cost)}g</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
