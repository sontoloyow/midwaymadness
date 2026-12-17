import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Zap } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { HeroAvatar } from '../components/HeroAvatar';
import { ItemIcon } from '../components/ItemIcon';
import { attrInfo, formatAbilityVal, stripHtml, wrColorClass } from '../utils/formatters';

export const HeroDetailPage: React.FC = () => {
  const { shortName } = useParams<{ shortName: string }>();
  const { data, heroByShort, heroById, itemById, souvenirById, getIcon } = useWikiData();
  const { t } = useI18n();

  if (!data) return null;
  const hero = shortName ? heroByShort[shortName] || heroById[shortName] : undefined;

  if (!hero) {
    return (
      <section className="section-card">
        <p>{t('Hero tidak ditemukan.', 'Hero not found.')}</p>
        <Link to="/heroes" className="btn btn-sm">
          ← {t('Kembali ke Heroes', 'Back to Heroes')}
        </Link>
      </section>
    );
  }

  const attr = attrInfo(hero.primary_attribute);
  const wr = data.winrates.heroes?.[hero.id];
  const itemStats = data.itemWinrates.heroes?.[hero.id];
  const bs = hero.base_stats;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link to="/heroes" className="btn btn-sm">
          <ArrowLeft size={14} />
          {t('Semua Hero', 'All Heroes')}
        </Link>
      </div>

      {/* Hero Header */}
      <section className="section-card gold-edge" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <HeroAvatar heroId={hero.id} size="lg" />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900 }}>{hero.name_en}</h1>
                <span className="badge" style={{ color: attr.color, borderColor: attr.color }}>
                  {attr.label}
                </span>
                {wr && (
                  <span className={`badge ${wrColorClass(wr.winrate)}`}>
                    {wr.winrate.toFixed(1)}% WR ({wr.games.toLocaleString()} runs)
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 8, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <span>HP: <strong className="mono">{bs.hp}</strong></span>
                <span>Mana: <strong className="mono">{bs.mana}</strong></span>
                <span>Dmg: <strong className="mono">{bs.damage_min}–{bs.damage_max}</strong></span>
                <span>Armor: <strong className="mono">{bs.armor}</strong></span>
                <span>MS: <strong className="mono">{bs.move_speed}</strong></span>
                <span>STR: <strong className="mono">{bs.str} (+{bs.str_gain})</strong></span>
                <span>AGI: <strong className="mono">{bs.agi} (+{bs.agi_gain})</strong></span>
                <span>INT: <strong className="mono">{bs.int} (+{bs.int_gain})</strong></span>
              </div>
            </div>
          </div>

          <Link to={`/live-build?hero=${hero.short_name}`} className="btn btn-gold">
            <Zap size={15} />
            {t('Buka di Live Build', 'Open in Live Build')}
          </Link>
        </div>
      </section>

      {/* Abilities */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <h2 className="section-title" style={{ marginBottom: 12 }}>
          {t('Abilities & Upgrades', 'Abilities & Upgrades')}
        </h2>
        <div className="grid-2">
          {hero.abilities
            .filter((ab) => !ab.is_talent)
            .map((ab) => {
              const icon = getIcon('abilities', ab.id);
              const desc = ab.description_en || stripHtml(ab.description_html_en || ab.description_html);
              const scepter = stripHtml(ab.scepter_html_en || ab.scepter_html);
              const shard = stripHtml(ab.shard_html_en || ab.shard_html);
              return (
                <div
                  key={ab.id}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    gap: 12,
                  }}
                >
                  {icon && (
                    <img
                      src={icon}
                      alt={ab.name_en}
                      style={{ width: 48, height: 48, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                    />
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14 }}>{ab.name_en}</strong>
                      <div style={{ display: 'flex', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
                        {ab.cooldown && <span>CD: {formatAbilityVal(ab.cooldown)}</span>}
                        {ab.mana_cost && <span>Mana: {formatAbilityVal(ab.mana_cost)}</span>}
                      </div>
                    </div>
                    {desc && (
                      <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                        {desc}
                      </p>
                    )}
                    {shard && (
                      <div style={{ marginTop: 6, fontSize: 11.5, color: '#38bdf8' }}>
                        <strong>Shard:</strong> {shard}
                      </div>
                    )}
                    {scepter && (
                      <div style={{ marginTop: 4, fontSize: 11.5, color: '#60a5fa' }}>
                        <strong>Scepter:</strong> {scepter}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {/* Item Winrates + Top Relics */}
      {itemStats && (
        <div className="grid-2">
          <section className="section-card" style={{ marginBottom: 0 }}>
            <h2 className="section-title" style={{ marginBottom: 12 }}>
              {t('Top Item di Hero Ini', 'Top Items on This Hero')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {itemStats.top_items.slice(0, 10).map((st) => {
                const it = itemById[st.item_id];
                if (!it) return null;
                return (
                  <Link
                    key={st.item_id}
                    to={`/item/${it.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <ItemIcon itemId={it.id} size="sm" />
                      <span style={{ fontWeight: 600 }}>{it.name_en}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <span className="text-secondary">{st.pickrate.toFixed(1)}% pick</span>
                      <span className={`mono ${wrColorClass(st.winrate)}`} style={{ fontWeight: 700 }}>
                        {st.winrate.toFixed(1)}% WR
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="section-card" style={{ marginBottom: 0 }}>
            <h2 className="section-title" style={{ marginBottom: 12 }}>
              {t('Top Antiques / Relics', 'Top Antiques / Relics')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {itemStats.top_relics.map((st) => {
                const it = itemById[st.item_id];
                if (!it) return null;
                return (
                  <Link
                    key={st.item_id}
                    to={`/item/${it.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 6,
                      background: 'var(--bg-inset)',
                      border: '1px solid var(--border-gold)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <ItemIcon itemId={it.id} size="sm" />
                      <span style={{ fontWeight: 600, color: 'var(--gold-bright)' }}>{it.name_en}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <span className="text-secondary">{st.pickrate.toFixed(1)}% pick</span>
                      <span className={`mono ${wrColorClass(st.winrate)}`} style={{ fontWeight: 700 }}>
                        {st.winrate.toFixed(1)}% WR
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Hero Pools (Items, Antiques, Souvenirs) */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <h2 className="section-title" style={{ marginBottom: 12 }}>
          {t('Hero Shop Pool & Souvenirs', 'Hero Shop Pool & Souvenirs')}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--gold)', marginBottom: 6 }}>
              Antiques ({hero.pools.antiques.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hero.pools.antiques.map((id) => {
                const it = itemById[id];
                if (!it) return null;
                return (
                  <Link key={id} to={`/item/${id}`} className="badge badge-gold" style={{ gap: 6, padding: '4px 8px' }}>
                    <ItemIcon itemId={id} size="xs" />
                    {it.name_en}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Items ({hero.pools.items.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hero.pools.items.map((id) => {
                const it = itemById[id];
                if (!it) return null;
                return (
                  <Link key={id} to={`/item/${id}`} className="badge" style={{ gap: 6, padding: '4px 8px' }}>
                    <ItemIcon itemId={id} size="xs" />
                    {it.name_en}
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)', marginBottom: 6 }}>
              Core Souvenirs ({hero.pools.souvenirs.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {hero.pools.souvenirs.map((sid) => {
                const sv = souvenirById[sid];
                if (!sv) return null;
                return (
                  <Link key={sid} to={`/souvenir/${sid}`} className="badge badge-blue" style={{ padding: '4px 8px' }}>
                    {sv.name_en}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
