import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useWikiData } from '../context/WikiDataContext';
import { useI18n } from '../context/I18nContext';
import { HeroAvatar } from '../components/HeroAvatar';

export const SouvenirDetailPage: React.FC = () => {
  const { souvenirId } = useParams<{ souvenirId: string }>();
  const { data, souvenirById, heroById, affixById, getIcon } = useWikiData();
  const { t } = useI18n();

  if (!data) return null;
  const sv = souvenirId ? souvenirById[souvenirId] : undefined;

  if (!sv) {
    return (
      <section className="section-card">
        <p>{t('Souvenir tidak ditemukan.', 'Souvenir not found.')}</p>
        <Link to="/souvenirs" className="btn btn-sm">
          ← {t('Kembali', 'Back')}
        </Link>
      </section>
    );
  }

  const icon = getIcon('souvenirs', sv.id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link to="/souvenirs" className="btn btn-sm">
          <ArrowLeft size={14} />
          {t('Semua Souvenir', 'All Souvenirs')}
        </Link>
      </div>

      <section className="section-card gold-edge" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {icon && (
            <img
              src={icon}
              alt={sv.name_en}
              style={{ width: 64, height: 48, borderRadius: 6, objectFit: 'cover' }}
            />
          )}
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: 'var(--gold-bright)' }}>
              {sv.name_en}
            </h1>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <span className="badge badge-gold">Souvenir</span>
              {sv.cooldown && <span className="badge">CD: {String(sv.cooldown)}</span>}
              {sv.mana_cost && <span className="badge">Mana: {String(sv.mana_cost)}</span>}
            </div>
          </div>
        </div>

        {sv.description_en && (
          <p style={{ margin: '14px 0 0', color: 'var(--text-primary)', whiteSpace: 'pre-line' }}>
            {sv.description_en}
          </p>
        )}

        {sv.lore_en && (
          <p style={{ margin: '10px 0 0', fontSize: 12.5, fontStyle: 'italic', color: 'var(--text-muted)' }}>
            {sv.lore_en}
          </p>
        )}
      </section>

      <div className="grid-2">
        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 10 }}>Core Heroes</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(sv.heroes_core || []).map((hid) => {
              const h = heroById[hid];
              if (!h) return null;
              return (
                <Link key={hid} to={`/hero/${h.short_name}`} className="badge" style={{ padding: '4px 8px', gap: 6 }}>
                  <HeroAvatar heroId={hid} size="xs" />
                  <span>{h.name_en}</span>
                </Link>
              );
            })}
            {(!sv.heroes_core || sv.heroes_core.length === 0) && (
              <span className="text-muted">None listed</span>
            )}
          </div>
        </section>

        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 10 }}>Flex Heroes</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {(sv.heroes_flex || []).map((hid) => {
              const h = heroById[hid];
              if (!h) return null;
              return (
                <Link key={hid} to={`/hero/${h.short_name}`} className="badge" style={{ padding: '4px 8px', gap: 6 }}>
                  <HeroAvatar heroId={hid} size="xs" />
                  <span>{h.name_en}</span>
                </Link>
              );
            })}
            {(!sv.heroes_flex || sv.heroes_flex.length === 0) && (
              <span className="text-muted">None listed</span>
            )}
          </div>
        </section>
      </div>

      {sv.affix_ids && sv.affix_ids.length > 0 && (
        <section className="section-card" style={{ marginBottom: 0 }}>
          <h2 className="section-title" style={{ marginBottom: 10 }}>
            {t('Augment Terkait', 'Linked Augments')} ({sv.affix_ids.length})
          </h2>
          <div className="grid-2">
            {sv.affix_ids.map((aid) => {
              const af = affixById[aid];
              if (!af) return null;
              return (
                <div
                  key={aid}
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: 'var(--bg-inset)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{af.name_en || af.id}</div>
                  {af.description_en && (
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {af.description_en}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
