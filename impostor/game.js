// The rules, kept apart from the page so they can be tested.
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 10;

// Pick a word, an impostor and who gives the first clue. `used` remembers the
// words already played, so none comes back until every chosen word has been seen.
function dealRound(playerCount, wordCounts, used, random = Math.random) {
  const pick = (count) => Math.floor(random() * count);
  const words = Object.entries(wordCounts).flatMap(([deck, count]) =>
    Array.from({ length: count }, (_, index) => ({ deck, index, id: `${deck}:${index}` }))
  );
  let fresh = words.filter((word) => !used.has(word.id));
  if (fresh.length === 0) {
    words.forEach((word) => used.delete(word.id));
    fresh = words;
  }
  const { deck, index, id } = fresh[pick(fresh.length)];
  used.add(id);
  return { deck, wordIndex: index, impostor: pick(playerCount), starter: pick(playerCount) };
}

// Points each player earns: 1 each for the group, or 2 for the impostor.
function roundPoints(playerCount, impostor, groupWon) {
  return Array.from({ length: playerCount }, (_, player) => {
    if (player === impostor) return groupWon ? 0 : 2;
    return groupWon ? 1 : 0;
  });
}
