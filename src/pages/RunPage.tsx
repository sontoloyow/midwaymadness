import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { formatDuration, formatGold } from '../utils/formatters';

export const RunPage: React.FC = () => {
  const { data, getIcon } = useWikiData();
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'rounds';
  const [tab, setTab] = useState<'rounds' | 'bosses' | 'npcs' | 'elites' | 'achievements'>(
    (['rounds', 'bosses', 'npcs', 'elites', 'achievements'].includes(initialTab)
      ? initialTab
      : 'rounds') as 'rounds' | 'bosses' | 'npcs' | 'elites' | 'achievements'
  );

  const changeTab = (next: typeof tab) => {
    setTab(next);
    setSearchParams(next === 'rounds' ? {} : { tab: next });
  };

  if (!data) return null;
  const rd = data.runData;

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BookOpen size={24} color="var(--gold)" />
          {t('Panduan Run: Rounds, Bosses & VIPs', 'Run Guide: Rounds, Bosses & VIPs')}
        </h1>
        <p className="page-subtitle">
          {t(
            'Detail lengkap seluruh 15 Round (+ Finale), 11 Boss, 17 NPC VIP, 20 Elite Modifiers, dan 28 Achievements.',
            'Complete reference for all Rounds, 11 Bosses, 17 Backstage VIPs, 20 Elite Modifiers, and 28 Achievements.'
          )}
        </p>
      </div>

      <div className="tabs-bar">
        <button type="button" className={`tab-btn ${tab === 'rounds' ? 'active' : ''}`} onClick={() => changeTab('rounds')}>
          Rounds ({rd.rounds.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'bosses' ? 'active' : ''}`} onClick={() => changeTab('bosses')}>
          Bosses ({rd.bosses.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'npcs' ? 'active' : ''}`} onClick={() => changeTab('npcs')}>
          NPCs / VIPs ({rd.npcs.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'elites' ? 'active' : ''}`} onClick={() => changeTab('elites')}>
          Elite Modifiers ({rd.elite_modifiers.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'achievements' ? 'active' : ''}`} onClick={() => changeTab('achievements')}>
          Achievements ({rd.achievements.length})
        </button>
      </div>

      {tab === 'rounds' && (
        <section className="section-card">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Round</th>
                  <th>{t('Nama / Tipe', 'Name / Kind')}</th>
                  <th>{t('Durasi', 'Duration')}</th>
                  <th>Gold Pool</th>
                  <th>XP Pool</th>
                  <th>Shop Cost</th>
                  <th>Sideshows / Notes</th>
                </tr>
              </thead>
              <tbody>
                {rd.rounds.map((r) => (
                  <tr key={r.round_index}>
                    <td className="mono gold-text" style={{ fontWeight: 700 }}>
                      R{r.round_index}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.name_en}</div>
                      <span className="badge" style={{ fontSize: 10 }}>{r.kind}</span>
                    </td>
                    <td className="mono">{formatDuration(r.duration_sec)}</td>
                    <td className="mono gold-text">{r.gold_pool != null ? `${formatGold(r.gold_pool)}g` : '—'}</td>
                    <td className="mono">{r.xp_pool != null ? formatGold(r.xp_pool) : '—'}</td>
                    <td className="mono">
                      {r.shop_min_cost != null && r.shop_max_cost != null
                        ? `${formatGold(r.shop_min_cost)}–${formatGold(r.shop_max_cost)}g`
                        : r.has_shop
                          ? 'Shop'
                          : '—'}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {r.sideshows_en?.join(' · ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'bosses' && (
        <div className="grid-2">
          {rd.bosses.map((b) => {
            const icon = b.icon ? getIcon('bosses', b.icon) || getIcon('bosses', b.id) : getIcon('bosses', b.id);
            const mechs = Array.isArray(b.mechanics_en)
              ? b.mechanics_en
              : b.mechanics_en
                ? [b.mechanics_en]
                : [];
            return (
              <section key={b.id} className="section-card" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
                  {icon && (
                    <img
                      src={icon}
                      alt={b.name_en}
                      style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }}
                      loading="lazy"
                    />
                  )}
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--gold-bright)' }}>
                      {b.name_en}
                    </h3>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {b.stage_label_en || b.role || 'Boss'}
                    </div>
                  </div>
                </div>

                {mechs.length > 0 && (
                  <ul style={{ margin: '0 0 10px', paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {mechs.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}

                {b.abilities && b.abilities.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {b.abilities.map((ab, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 6,
                          background: 'var(--bg-inset)',
                          fontSize: 12,
                        }}
                      >
                        <strong>{ab.name_en}</strong>
                        {ab.description_en && (
                          <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{ab.description_en}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'npcs' && (
        <div className="grid-2">
          {rd.npcs.map((n) => {
            const icon = getIcon('npcs', n.id);
            return (
              <section key={n.id} className="section-card" style={{ marginBottom: 0 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8 }}>
                  {icon && (
                    <img
                      src={icon}
                      alt={n.name_en}
                      style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover' }}
                      loading="lazy"
                    />
                  )}
                  <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{n.name_en}</h3>
                    {n.kind && <span className="badge">{n.kind}</span>}
                  </div>
                </div>
                {n.summary_en && (
                  <p style={{ margin: '0 0 6px', fontSize: 13, color: 'var(--text-secondary)' }}>
                    {n.summary_en}
                  </p>
                )}
                {n.spawn_rule_en && (
                  <div style={{ fontSize: 12, color: 'var(--accent-blue)' }}>{n.spawn_rule_en}</div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {tab === 'elites' && (
        <section className="section-card">
          <div className="grid-2">
            {rd.elite_modifiers.map((em) => {
              const icon = getIcon('elite_modifiers', em.id);
              return (
                <div
                  key={em.id}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    padding: 10,
                    borderRadius: 8,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {icon && (
                    <img src={icon} alt={em.name_en} style={{ width: 34, height: 34, borderRadius: 4 }} loading="lazy" />
                  )}
                  <div>
                    <div style={{ fontWeight: 700 }}>{em.name_en}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{em.effect_en}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {tab === 'achievements' && (
        <section className="section-card">
          <div className="grid-2">
            {rd.achievements.map((ach) => (
              <div
                key={ach.id}
                style={{
                  padding: 10,
                  borderRadius: 8,
                  background: 'var(--bg-inset)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--gold-bright)' }}>
                  {ach.name_en || ach.id}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {ach.description_en}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
