/**
 * Swap a player's projected WAR for the Dugout Value projections. Players the model can't project (no MLB history)
 * keep their ZiPS-based numbers. The tools and the static player and team pages all use this one function, so they
 * can't publish different values for the same player.
 */
export function withDvProjection(player, dv, original, baseYear) {
  if (!dv || player.kind !== 'mlb' || player.custom) return player;
  // A WAR the user typed in wins over either projection source.
  const untouched = season =>
    !season.warOverride &&
    original?.kind === 'mlb' &&
    original.seasons.some(item => item.year === season.year && item.war === season.war);
  return {
    ...player,
    dvProjection: true,
    // Dugout Value projects 2027–31 directly; only later seasons are aging-curve extensions.
    agingModel: player.agingModel
      ? { ...player.agingModel, anchorYear: Math.max(Number(player.agingModel.anchorYear) || 0, baseYear + 5) }
      : player.agingModel,
    seasons: player.seasons.map(season =>
      dv.seasons[String(season.year)] !== undefined && !season.ros && untouched(season)
        ? { ...season, war: dv.seasons[String(season.year)] }
        : season),
    threeYearProjection: player.threeYearProjection?.map(season =>
      dv.three[String(season.year)] !== undefined
        ? { ...season, war: dv.three[String(season.year)], inSeasonAdjustment: 0 }
        : season),
  };
}
