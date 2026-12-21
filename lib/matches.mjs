const ignored = new Set(
  "the and with for from was were has have had near this that lost found item left some very its".split(
    " ",
  ),
);
function words(value) {
  return new Set(
    (value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])
      .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w))
      .filter((w) => !ignored.has(w)),
  );
}
// Open reports of the opposite type that could be the same item: same
// category, not found before it was lost, and sharing a word or a location.
export function matchesFor(item, items) {
  if (item.status !== "Open") return [];
  const title = words(item.title);
  const all = words(item.title + " " + item.description);
  return items
    .filter((other) => {
      if (
        other.status !== "Open" ||
        other.type === item.type ||
        other.category !== item.category
      )
        return false;
      const [lost, found] =
        item.type === "Lost" ? [item, other] : [other, item];
      return found.date >= lost.date;
    })
    .map((other) => {
      let score =
        other.place.trim().toLowerCase() === item.place.trim().toLowerCase()
          ? 2
          : 0;
      for (const w of words(other.title + " " + other.description))
        if (all.has(w)) score += title.has(w) ? 2 : 1;
      return { other, score };
    })
    .filter((m) => m.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((m) => m.other);
}
