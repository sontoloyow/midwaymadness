import React from 'react';
import { Wrench } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { formatGold } from '../utils/formatters';

export const MechanicsPage: React.FC = () => {
  const { data } = useWikiData();
  const { t } = useI18n();

  if (!data) return null;
  const gm = data.gameMode;
  const bt = data.blessingsTree;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Wrench size={24} color="var(--gold)" />
          {t('Mekanik Mode & Blessings', 'Game Mechanics & Blessings')}
        </h1>
        <p className="page-subtitle">
          {t(
            'Tingkat kesulitan (Ascension), kelangkaan item, peluang shop, Eldritch modifiers, dan pohon Blessing.',
            'Ascension difficulties, item rarities, shop probabilities, Eldritch modifiers, and Blessings tree.'
          )}
        </p>
      </div>

      {/* Difficulties */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <h2 className="section-title" style={{ marginBottom: 12 }}>
          {t('Tingkat Kesulitan', 'Difficulties')} ({gm.difficulties.length})
        </h2>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tier</th>
                <th>{t('Nama', 'Name')}</th>
                <th>Enemy Dmg +</th>
                <th>Enemy HP +</th>
                <th>Life Price</th>
                <th>Eldritch Augments</th>
              </tr>
            </thead>
            <tbody>
              {gm.difficulties.map((d) => (
                <tr key={d.ascension_level}>
                  <td className="mono gold-text">{d.display_level}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{d.name_en}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{d.description_en}</div>
                  </td>
                  <td className="mono">
                    {d.enemy_bonus_damage_pct != null ? `+${d.enemy_bonus_damage_pct}%` : 'Endless'}
                  </td>
                  <td className="mono">
                    {d.enemy_bonus_health_pct != null ? `+${d.enemy_bonus_health_pct}%` : 'Endless'}
                  </td>
                  <td className="mono gold-text">
                    {d.life_price != null ? `${formatGold(d.life_price)}g` : '—'}
                  </td>
                  <td>{d.eldritch_augments_enabled ? '✓ Enabled' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid-2">
        {/* Item Rarities */}
        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            {t('Kelangkaan Item & Affix', 'Item Rarities & Affix Levels')}
          </h2>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rarity</th>
                  <th>Affix Level</th>
                  <th>Roll Weight</th>
                </tr>
              </thead>
              <tbody>
                {gm.item_rarities.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700 }}>{r.name_en}</td>
                    <td className="mono">
                      {r.min_affix_level} – {r.max_affix_level}
                    </td>
                    <td className="mono">{r.roll_weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Shop Summary */}
        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 12 }}>
            {t('Ringkasan Shop & Reroll', 'Shop & Reroll Economy')}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Reroll Starting Cost:</span>
              <span className="mono gold-text">{gm.shop_summary.reroll_starting_cost}g</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Reroll Escalating Cost:</span>
              <span className="mono gold-text">+{gm.shop_summary.reroll_escalating_cost}g</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Starting Respawns:</span>
              <span className="mono">{gm.shop_summary.starting_respawns}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Default Affix Gold Costs:</span>
              <span className="mono gold-text">
                {gm.shop_summary.default_affix_gold_costs.join(' / ')}g
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Uncommon / Rare / Legendary Affix:</span>
              <span className="mono">
                {(gm.shop_summary.uncommon_affix_chance * 100).toFixed(0)}% /{' '}
                {(gm.shop_summary.rare_affix_chance * 100).toFixed(0)}% /{' '}
                {(gm.shop_summary.base_legendary_affix_chance * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Blessings Tree Overview */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <div className="section-header">
          <h2 className="section-title">
            Blessings Tree ({bt.nodes.length} Nodes · Max {bt.max_points} pts)
          </h2>
        </div>
        <div className="grid-3">
          {bt.nodes.slice(0, 30).map((node) => (
            <div
              key={node.key}
              style={{
                padding: 10,
                borderRadius: 6,
                background: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <strong style={{ fontSize: 13 }}>{node.name_en}</strong>
                {node.category_en && <span className="badge">{node.category_en}</span>}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                {node.description_en}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
