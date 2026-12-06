/** Fisher-Yates-Shuffle (gibt eine neue Liste zurück). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Lost aus: mischt die Liste und ordnet im Kreis zu (i -> i+1, letzter -> erster).
 * Ergebnis: niemand zieht sich selbst, alle bilden eine einzige Kette.
 * Rückgabe: Map Schenker -> Beschenkter.
 */
export function drawAssignments(ids: readonly string[], random?: () => number): Record<string, string> {
  if (new Set(ids).size !== ids.length) throw new Error("Doppelte Teilnehmer");
  if (ids.length < 3) throw new Error("Mindestens 3 Teilnehmer nötig");
  const order = shuffle(ids, random);
  const result: Record<string, string> = {};
  order.forEach((giver, i) => {
    result[giver] = order[(i + 1) % order.length];
  });
  return result;
}
