import React, { useMemo } from 'react';
import { Activity, Compass, Coins, ShoppingCart, Sparkles, Zap } from 'lucide-react';
import { useWikiData } from '../../context/WikiDataContext';
import { useI18n } from '../../context/I18nContext';
import { useLiveBuild } from '../../context/LiveBuildContext';
import { useItemTooltip } from '../../context/ItemTooltipContext';
import { ItemIcon } from '../ItemIcon';
import { formatGold, wrColorClass } from '../../utils/formatters';
import {
  computeBuildStats,
  recommendEndItems,
  type LiveBuildSolution,
} from '../../utils/recipeEngine';

interface LiveAssistPanelsProps {
  solution: LiveBuildSolution;
}

export const LiveAssistPanels: React.FC<LiveAssistPanelsProps> = ({ solution }) => {
  const { data, heroById, itemById } = useWikiData();
  const { t } = useI18n();
  const {
    heroId,
    plannedSlots,
    ownedInventory,
    craftItem,
    addItemToNextSlot,
    currentRound,
    setCurrentRound,
    currentGold,
    setCurrentGold,
  } = useLiveBuild();

  const hero = heroId ? heroById[heroId] : null;
  const tooltip = useItemTooltip();
  const goldNum = currentGold.trim() !== '' && !Number.isNaN(Number(currentGold)) ? Number(currentGold) : null;

  const roundInfo = useMemo(() => {
    return data?.runData?.rounds?.find((r) => r.round_index === currentRound) ?? null;
  }, [data, currentRound]);

  const recommendations = useMemo(() => {
    return recommendEndItems(
      ownedInventory,
      solution.unusedOwned,
      plannedSlots,
      hero,
      itemById,
      data?.itemWinrates
    );
  }, [ownedInventory, solution.unusedOwned, plannedSlots, hero, itemById, data]);

  const ownedItemIdsList = useMemo(() => {
    const arr: string[] = [];
    for (const [id, qty] of Object.entries(ownedInventory)) {
      for (let i = 0; i < qty; i++) arr.push(id);
    }
    return arr;
  }, [ownedInventory]);

  const plannedItemIdsList = useMemo(() => {
    return plannedSlots.filter((x): x is string => Boolean(x));
  }, [plannedSlots]);

  const currentStats = useMemo(
    () => computeBuildStats(hero, ownedItemIdsList, itemById),
    [hero, ownedItemIdsList, itemById]
  );

  const finalStats = useMemo(
    () => computeBuildStats(hero, plannedItemIdsList, itemById),
    [hero, plannedItemIdsList, itemById]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Ready to Craft Banner */}
      {solution.craftableNow.length > 0 && (
        <section className="section-card gold-edge" style={{ marginBottom: 0 }}>
          <div className="section-header">
            <h2 className="section-title">
              <Zap size={18} color="var(--gold-bright)" />
              {t(
                `Siap Digabung / Craft Sekarang! (${solution.craftableNow.length})`,
                `Ready to Combine / Craft Now! (${solution.craftableNow.length})`
              )}
            </h2>
            <span className="badge badge-gold">
              {t('1-Klik otomatis potong sub-item & tambah hasil', '1-Click consumes sub-items')}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(285px, 1fr))',
              gap: 10,
            }}
          >
            {solution.craftableNow.map((c) => {
              const target = itemById[c.itemId];
              return (
                <div
                  key={c.itemId}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${c.isTargetSlot ? 'var(--gold-bright)' : 'var(--border-gold)'}`,
                    background: 'var(--bg-inset)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                    onMouseEnter={(e) => tooltip?.showTooltip(c.itemId, e.currentTarget)}
                    onMouseLeave={() => tooltip?.hideTooltip(c.itemId)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ItemIcon itemId={c.itemId} size="md" disableTooltip />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--gold-bright)' }}>
                          {target?.name_en ?? c.itemId}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                          {c.isTargetSlot
                            ? t(
                                `Target Slot ${c.targetSlotIndices.map((i) => `#${i + 1}`).join(', ')}`,
                                `Target Slot ${c.targetSlotIndices.map((i) => `#${i + 1}`).join(', ')}`
                              )
                            : c.isSubItemOfPlan
                              ? t(
                                  `Sub-item untuk Slot ${c.usedBySlots.map((i) => `#${i + 1}`).join(', ')}`,
                                  `Sub-item for Slot ${c.usedBySlots.map((i) => `#${i + 1}`).join(', ')}`
                                )
                              : t('Kombinasi tersedia dari tas', 'Available combine from bag')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-sm btn-gold"
                      onClick={() => craftItem(c.itemId, c.variantComponents)}
                    >
                      {t('Craft!', 'Craft!')}
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', fontSize: 11 }}>
                    {c.variantComponents.map((compId, idx) => (
                      <React.Fragment key={`${compId}-${idx}`}>
                        {idx > 0 && <span className="text-muted">+</span>}
                        <ItemIcon itemId={compId} size="xs" title={itemById[compId]?.name_en} />
                      </React.Fragment>
                    ))}
                    {c.recipeCost > 0 && (
                      <span className="mono gold-text" style={{ marginLeft: 4 }}>
                        +{formatGold(c.recipeCost)}g {t('resep', 'recipe')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Reverse Discovery: What Can Your Owned Items Become? */}
      <section className="section-card" style={{ marginBottom: 0 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">
              <Compass size={18} color="var(--accent-blue)" />
              {t(
                'Rekomendasi: Sub-Item Kamu Bisa Jadi End Item Ini',
                'Reverse Discovery: What Your Sub-Items Can Build Into'
              )}
            </h2>
            <p className="page-subtitle">
              {t(
                'Berdasarkan item yang sudah kamu punya di tas (termasuk item sisa yang belum terpakai di 6 slot), ini item tujuan paling efisien:',
                'Based on sub-items in your bag (prioritizing unused items), these target end items / Antiques fit best:'
              )}
            </p>
          </div>
        </div>

        {recommendations.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {t(
              'Tandai minimal 1 sub-item yang kamu punya di Bagian 3 untuk melihat rekomendasi End Item & Antique secara otomatis.',
              'Mark at least 1 owned sub-item in Section 3 to see automatic End Item & Antique recommendations.'
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: 10,
            }}
          >
            {recommendations.map((rec) => {
              const it = itemById[rec.itemId];
              const pct = rec.unusedCoveragePct > 0 ? rec.unusedCoveragePct : rec.coveragePct;
              const alreadyPlanned = plannedSlots.includes(rec.itemId);
              return (
                <div
                  key={rec.itemId}
                  style={{
                    padding: 10,
                    borderRadius: 8,
                    border: `1px solid ${rec.isAntique ? 'var(--border-gold)' : 'var(--border-subtle)'}`,
                    background: 'var(--bg-inset)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                    onMouseEnter={(e) => tooltip?.showTooltip(rec.itemId, e.currentTarget)}
                    onMouseLeave={() => tooltip?.hideTooltip(rec.itemId)}
                  >
                    <ItemIcon itemId={rec.itemId} size="md" disableTooltip />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 13,
                          color: rec.isAntique ? 'var(--gold-bright)' : 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {it?.name_en ?? rec.itemId}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
                        <span className="badge badge-emerald" style={{ padding: '0 5px' }}>
                          {pct}% {t('siap', 'ready')}
                        </span>
                        {rec.inHeroPool && (
                          <span className="badge badge-blue" style={{ padding: '0 5px' }}>
                            Hero Pool
                          </span>
                        )}
                        {rec.heroWinrate != null && (
                          <span className={wrColorClass(rec.heroWinrate)}>
                            {rec.heroWinrate.toFixed(1)}% WR
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span className="text-secondary">
                      {t('Hemat', 'Saved')}:{' '}
                      <span className="mono" style={{ color: 'var(--emerald)' }}>
                        {formatGold(rec.goldSaved)}g
                      </span>
                    </span>
                    <span className="text-secondary">
                      {t('Sisa', 'Need')}:{' '}
                      <span className="mono gold-text">{formatGold(rec.remainingCost)}g</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
                      {rec.matchedSubItems.slice(0, 4).map((mid) => (
                        <ItemIcon
                          key={mid}
                          itemId={mid}
                          size="xs"
                          title={itemById[mid]?.name_en}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      className={`btn btn-xs ${alreadyPlanned ? '' : 'btn-gold'}`}
                      onClick={() => addItemToNextSlot(rec.itemId)}
                    >
                      <Sparkles size={11} />
                      {alreadyPlanned
                        ? t('Tambah Lagi', 'Add Another')
                        : t('Pasang ke Slot', 'Add to Slot')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2 columns: Shopping List + Round Economy AND Live Stats Comparison */}
      <div className="grid-2">
        {/* Shopping List & Round Economy */}
        <section className="section-card" style={{ marginBottom: 0 }}>
          <div className="section-header">
            <h2 className="section-title">
              <ShoppingCart size={18} color="var(--gold)" />
              {t('Daftar Belanja & Ekonomi Round', 'Shopping List & Round Economy')}
            </h2>
          </div>

          {/* Round & Gold Bar */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              padding: 10,
              borderRadius: 8,
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              marginBottom: 12,
              alignItems: 'center',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span className="text-secondary">{t('Round:', 'Round:')}</span>
              <select
                className="input-field"
                style={{ padding: '4px 8px' }}
                value={currentRound}
                onChange={(e) => setCurrentRound(Number(e.target.value))}
              >
                {Array.from({ length: 15 }, (_, i) => i + 1).map((r) => (
                  <option key={r} value={r}>
                    Round {r}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <Coins size={14} color="var(--gold)" />
              <span className="text-secondary">{t('Gold Saat Ini:', 'Current Gold:')}</span>
              <input
                type="number"
                className="input-field"
                style={{ width: 95, padding: '4px 8px' }}
                value={currentGold}
                onChange={(e) => setCurrentGold(e.target.value)}
                placeholder="e.g. 1200"
              />
            </label>

            {roundInfo && (
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', width: '100%' }}>
                <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {roundInfo.name_en}
                </span>
                {roundInfo.shop_min_cost != null && roundInfo.shop_max_cost != null && (
                  <span>
                    {' '}
                    · Shop Roll: {formatGold(roundInfo.shop_min_cost)}–
                    {formatGold(roundInfo.shop_max_cost)}g
                  </span>
                )}
                {roundInfo.gold_pool != null && (
                  <span> · Pool: {formatGold(roundInfo.gold_pool)}g</span>
                )}
              </div>
            )}
          </div>

          {solution.shoppingList.length === 0 && solution.totalMissingRecipeGold === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {t(
                'Tidak ada item yang tersisa untuk dibeli (kosong atau semua slot sudah lengkap).',
                'Nothing left to buy (either empty or all planned slots are complete).'
              )}
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Komponen', 'Component')}</th>
                    <th>Qty</th>
                    <th>{t('Harga', 'Cost')}</th>
                    <th>Slot</th>
                  </tr>
                </thead>
                <tbody>
                  {solution.shoppingList.map((row) => {
                    const it = itemById[row.itemId];
                    const affordable = goldNum !== null && goldNum >= row.unitCost;
                    const inShopWindow =
                      roundInfo?.shop_min_cost != null &&
                      roundInfo?.shop_max_cost != null &&
                      row.unitCost >= roundInfo.shop_min_cost &&
                      row.unitCost <= roundInfo.shop_max_cost;
                    return (
                      <tr
                        key={row.itemId}
                        onMouseEnter={(e) => tooltip?.showTooltip(row.itemId, e.currentTarget)}
                        onMouseLeave={() => tooltip?.hideTooltip(row.itemId)}
                        style={
                          affordable
                            ? { background: 'rgba(52, 211, 153, 0.08)' }
                            : undefined
                        }
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <ItemIcon itemId={row.itemId} size="xs" />
                            <div>
                              <div style={{ fontWeight: 600 }}>{it?.name_en ?? row.itemId}</div>
                              <div style={{ display: 'flex', gap: 4 }}>
                                {affordable && (
                                  <span style={{ fontSize: 10, color: 'var(--emerald)' }}>
                                    {t('Cukup Gold ✓', 'Affordable ✓')}
                                  </span>
                                )}
                                {inShopWindow && (
                                  <span style={{ fontSize: 10, color: 'var(--accent-blue)' }}>
                                    {t('Di Roll Round Ini', 'In Round Shop')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="mono">{row.qtyNeeded}×</td>
                        <td className="mono gold-text">{formatGold(row.totalCost)}g</td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                          {row.forSlots.map((s) => `#${s + 1}`).join(', ')}
                        </td>
                      </tr>
                    );
                  })}
                  {solution.totalMissingRecipeGold > 0 && (
                    <tr>
                      <td colSpan={2} style={{ color: 'var(--text-secondary)' }}>
                        📜 {t('Total Biaya Resep (Combine)', 'Total Recipe Combine Costs')}
                      </td>
                      <td className="mono gold-text" colSpan={2}>
                        {formatGold(solution.totalMissingRecipeGold)}g
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td colSpan={2} style={{ fontWeight: 800 }}>
                      {t('Grand Total Sisa Gold', 'Grand Total Remaining Gold')}
                    </td>
                    <td className="mono gold-text" style={{ fontWeight: 800 }} colSpan={2}>
                      {formatGold(solution.totalRemainingGold)}g
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Live Stats Comparison */}
        <section className="section-card" style={{ marginBottom: 0 }}>
          <div className="section-header">
            <h2 className="section-title">
              <Activity size={18} color="var(--emerald)" />
              {t('Perbandingan Stat: Sekarang vs Full Build', 'Power Spike: Owned vs Final 6-Slot')}
            </h2>
          </div>

          {!hero ? (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {t(
                'Pilih hero di Bagian 1 untuk menghitung perbandingan HP, Mana, Damage, Armor, dan Spell Amp.',
                'Select a hero in Section 1 to compare HP, Mana, Damage, Armor, and Spell Amp.'
              )}
            </div>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Stat</th>
                    <th>{t('Sekarang (Owned)', 'Current (Owned)')}</th>
                    <th>{t('Target 6-Slot', 'Target 6-Slot')}</th>
                    <th>Delta</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: 'HP', cur: currentStats.hp, fin: finalStats.hp },
                    { label: 'Mana', cur: currentStats.mana, fin: finalStats.mana },
                    {
                      label: 'Damage',
                      cur: `${currentStats.damageMin}-${currentStats.damageMax}`,
                      fin: `${finalStats.damageMin}-${finalStats.damageMax}`,
                      delta: finalStats.damageMin - currentStats.damageMin,
                    },
                    { label: 'Armor', cur: currentStats.armor, fin: finalStats.armor },
                    { label: 'Strength', cur: currentStats.str, fin: finalStats.str },
                    { label: 'Agility', cur: currentStats.agi, fin: finalStats.agi },
                    { label: 'Intelligence', cur: currentStats.int, fin: finalStats.int },
                    { label: 'Attack Speed +', cur: currentStats.attackSpeedBonus, fin: finalStats.attackSpeedBonus },
                    { label: 'Move Speed', cur: currentStats.moveSpeed, fin: finalStats.moveSpeed },
                    { label: 'Spell Amp %', cur: currentStats.spellAmp, fin: finalStats.spellAmp },
                    { label: 'Cast Range +', cur: currentStats.castRangeBonus, fin: finalStats.castRangeBonus },
                  ].map((row) => {
                    const numDelta =
                      typeof row.delta === 'number'
                        ? row.delta
                        : typeof row.fin === 'number' && typeof row.cur === 'number'
                          ? Number((row.fin - row.cur).toFixed(1))
                          : 0;
                    return (
                      <tr key={row.label}>
                        <td style={{ fontWeight: 600 }}>{row.label}</td>
                        <td className="mono">{row.cur}</td>
                        <td className="mono gold-text">{row.fin}</td>
                        <td
                          className="mono"
                          style={{
                            color: numDelta > 0 ? 'var(--emerald)' : numDelta < 0 ? 'var(--crimson)' : 'var(--text-muted)',
                          }}
                        >
                          {numDelta > 0 ? `+${numDelta}` : numDelta === 0 ? '—' : numDelta}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
