// An in-memory BM25 index over the published records. Queries stay in the browser.
const normalise = value => value.normalize("NFKC").toLowerCase();
function tokens(text) {
  const units = normalise(text).match(/\p{Script=Han}+|[\p{L}\p{N}]+/gu) || [];
  return units.flatMap(unit => {
    if (!/^\p{Script=Han}+$/u.test(unit)) return [unit];
    const chars = Array.from(unit);
    return chars.concat(chars.slice(1).map((c, i) => chars[i] + c));
  });
}

export function buildIndex(records, sources) {
  const postings = new Map(), lengths = [];
  const texts = records.map((row, i) => {
    const source = sources.find(s => s.id === row.source);
    const text = normalise(Object.values(row).concat(source.title, source.publisher).join(" "));
    const terms = tokens(text);
    lengths.push(terms.length);
    for (const term of terms) {
      if (!postings.has(term)) postings.set(term, new Map());
      const list = postings.get(term);
      list.set(i, 1 + (list.get(i) || 0));
    }
    return text;
  });
  const mean = lengths.reduce((a,b) => a+b, 0) / records.length;
  return query => {
    const words = normalise(query.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) return records;
    const scores = new Map();
    for (const term of new Set(tokens(query))) {
      const hits = postings.get(term);
      if (!hits) continue;
      const idf = Math.log1p((records.length - hits.size + 0.5) / (hits.size + 0.5));
      for (const [i, tf] of hits) {
        const weight = tf * 2.2 / (tf + 1.2 * (0.25 + 0.75 * lengths[i] / mean));
        scores.set(i, (scores.get(i) || 0) + idf * weight);
      }
    }
    // Preserve literal clause and ID lookup, including punctuation-only queries.
    return records.map((row,i) => i).filter(i => words.every(w => texts[i].includes(w)))
      .sort((a,b) => (scores.get(b)||0) - (scores.get(a)||0) || a-b).map(i => records[i]);
  };
}
