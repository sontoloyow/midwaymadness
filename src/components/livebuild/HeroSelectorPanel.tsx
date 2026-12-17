import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { useLiveBuild } from '../../context/LiveBuildContext';
import { HeroAvatar } from '../HeroAvatar';
import { attrInfo, wrColorClass } from '../../utils/formatters';
import { getMetaPresetsForHero } from '../../utils/recipeEngine';

export const HeroSelectorPanel: React.FC = () => {
  const { data, heroById, itemById } = useWikiData();
  const { t } = useI18n();
  const {
    heroId,
    setHeroId,
    hasShard,
    setHasShard,
    hasScepter,
    setHasScepter,
    applyPreset,
    presets,
    saveCustomPreset,
    loadCustomPreset,
    deleteCustomPreset,
    resetOwnedOnly,
    clearAll,
    plannedSlots,
  } = useLiveBuild();

  const [pickerOpen, setPickerOpen] = useState(!heroId);
  const [heroSearch, setHeroSearch] = useState('');
  const [attrFilter, setAttrFilter] = useState<string>('ALL');
  const [presetName, setPresetName] = useState('');
  const [showPresetModal, setShowPresetModal] = useState(false);

  const selectedHero = heroId ? heroById[heroId] : null;
  const heroWinrate = selectedHero ? data?.winrates?.heroes?.[selectedHero.id] : undefined;
  const heroItemStats = selectedHero ? data?.itemWinrates?.heroes?.[selectedHero.id] : undefined;

  const metaPresets = useMemo(() => {
    if (!selectedHero || !data) return [];
    return getMetaPresetsForHero(selectedHero, itemById, data.itemWinrates);
  }, [selectedHero, data, itemById]);

  const filteredHeroes = useMemo(() => {
    if (!data) return [];
    const q = heroSearch.trim().toLowerCase();
    return data.heroes
      .filter((h) => {
        if (attrFilter !== 'ALL' && h.primary_attribute !== attrFilter) return false;
        if (!q) return true;
        return (
          h.name_en.toLowerCase().includes(q) ||
          h.short_name.toLowerCase().includes(q) ||
          h.search_aliases?.some((a) => a.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.name_en.localeCompare(b.name_en));
  }, [data, heroSearch, attrFilter]);

  if (!selectedHero || pickerOpen) {
    return (
      <section className="section-card gold-edge">
        <div className="section-header">
          <div>
            <h2 className="section-title">
              <UserCheck size={18} color="var(--gold)" />
              {t('1. Pilih Hero Kamu', '1. Choose Your Hero')}
            </h2>
            <p className="page-subtitle">
              {t(
                'Pilih hero yang sedang kamu mainkan untuk membuka Pool Item hero, Preset Meta, dan Winrate item.',
                'Select the hero you are playing to unlock Hero Item Pool filtering, Meta Presets, and Item Winrates.'
              )}
            </p>
          </div>
          {selectedHero && (
            <button type="button" className="btn btn-sm" onClick={() => setPickerOpen(false)}>
              {t('Tutup Pemilih', 'Close Picker')}
            </button>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 320 }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="input-field"
              style={{ width: '100%', paddingLeft: 32 }}
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder={t('Cari nama hero...', 'Search hero name...')}
            />
          </div>

          <div className="tabs-bar" style={{ marginBottom: 0 }}>
            {[
              { id: 'ALL', label: t('Semua', 'All') },
              { id: 'DOTA_ATTRIBUTE_STRENGTH', label: 'STR' },
              { id: 'DOTA_ATTRIBUTE_AGILITY', label: 'AGI' },
              { id: 'DOTA_ATTRIBUTE_INTELLECT', label: 'INT' },
              { id: 'DOTA_ATTRIBUTE_ALL', label: 'ALL' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`tab-btn ${attrFilter === tab.id ? 'active' : ''}`}
                onClick={() => setAttrFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))',
            gap: 8,
          }}
        >
          {filteredHeroes.map((h) => {
            const wr = data?.winrates?.heroes?.[h.id]?.winrate;
            const attr = attrInfo(h.primary_attribute);
            const active = h.id === heroId;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setHeroId(h.id);
                  setPickerOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: `1px solid ${active ? 'var(--gold-bright)' : 'var(--border-subtle)'}`,
                  background: active ? 'rgba(212, 173, 85, 0.14)' : 'var(--bg-inset)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <HeroAvatar heroId={h.id} size="sm" />
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 12.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {h.name_en}
                  </div>
                  <div style={{ fontSize: 11, display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ color: attr.color, fontWeight: 700 }}>{attr.short}</span>
                    {wr != null && <span className={wrColorClass(wr)}>{wr.toFixed(1)}% WR</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const attr = attrInfo(selectedHero.primary_attribute);

  return (
    <section className="section-card gold-edge">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {/* Hero Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <HeroAvatar heroId={selectedHero.id} size="lg" />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{selectedHero.name_en}</h2>
              <span className="badge" style={{ color: attr.color, borderColor: attr.color }}>
                {attr.label}
              </span>
              {heroWinrate && (
                <span className={`badge ${wrColorClass(heroWinrate.winrate)}`}>
                  {heroWinrate.winrate.toFixed(1)}% WR ({heroWinrate.games.toLocaleString()} runs)
                </span>
              )}
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => setPickerOpen(true)}
              >
                <RefreshCw size={12} />
                {t('Ganti Hero', 'Change Hero')}
              </button>
            </div>

            {/* Shard & Scepter quick toggles */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
              <button
                type="button"
                className={`btn btn-xs ${hasShard ? 'btn-emerald' : ''}`}
                onClick={() => setHasShard(!hasShard)}
              >
                <Sparkles size={12} />
                Aghanim's Shard {hasShard ? '✓' : ''}
                {heroItemStats?.shard && (
                  <span style={{ opacity: 0.8 }}>
                    ({heroItemStats.shard.winrate.toFixed(0)}% WR)
                  </span>
                )}
              </button>
              <button
                type="button"
                className={`btn btn-xs ${hasScepter ? 'btn-emerald' : ''}`}
                onClick={() => setHasScepter(!hasScepter)}
              >
                <Sparkles size={12} />
                Aghanim's Scepter {hasScepter ? '✓' : ''}
                {heroItemStats?.scepter && (
                  <span style={{ opacity: 0.8 }}>
                    ({heroItemStats.scepter.winrate.toFixed(0)}% WR)
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Presets & Run Controls */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {metaPresets.map((p) => (
            <button
              key={p.id}
              type="button"
              className="btn btn-sm"
              style={{ borderColor: 'var(--border-gold)', color: 'var(--gold-bright)' }}
              onClick={() => applyPreset(p.items)}
              title={t('Terapkan 6 slot dari meta statistik', 'Apply 6-slot build from meta stats')}
            >
              <Sparkles size={13} />
              {t(p.labelId, p.labelEn)}
            </button>
          ))}

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setShowPresetModal((v) => !v)}
          >
            <BookmarkPlus size={13} />
            {t('Preset Saya', 'My Presets')} ({presets.length})
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={resetOwnedOnly}
            title={t(
              'Pertahankan rencana 6 slot, kosongkan sub-item yang sudah dimiliki untuk match baru',
              'Keep 6-slot plan, clear owned sub-items for a fresh match'
            )}
          >
            <RotateCcw size={13} />
            {t('Run Baru (Reset Tas)', 'New Run (Reset Owned)')}
          </button>

          <button type="button" className="btn btn-sm btn-crimson" onClick={clearAll}>
            <Trash2 size={13} />
            {t('Reset Semua', 'Clear All')}
          </button>
        </div>
      </div>

      {showPresetModal && (
        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="input-field"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder={t('Nama preset build...', 'Preset name...')}
            />
            <button
              type="button"
              className="btn btn-sm btn-gold"
              disabled={!presetName.trim() || plannedSlots.every((s) => !s)}
              onClick={() => {
                saveCustomPreset(presetName);
                setPresetName('');
              }}
            >
              {t('Simpan 6-Slot Saat Ini', 'Save Current 6-Slot')}
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {presets.length === 0 ? (
              <span className="text-muted" style={{ fontSize: 12 }}>
                {t('Belum ada preset tersimpan.', 'No saved presets yet.')}
              </span>
            ) : (
              presets.map((pr) => (
                <div
                  key={pr.id}
                  className="badge"
                  style={{ gap: 6, padding: '4px 8px', fontSize: 12 }}
                >
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => loadCustomPreset(pr)}
                  >
                    {pr.name}
                  </button>
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#fca5a5',
                    }}
                    onClick={() => deleteCustomPreset(pr.id)}
                    aria-label="Delete preset"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
};
