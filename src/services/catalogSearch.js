const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(['en', 'km'], { granularity: 'word' }) : null;
const stopWords = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'the', 'to', 'with']);
const aliases = [
  ['bachelor', 'bachelors', 'undergraduate'],
  ['master', 'masters', 'postgraduate'],
  ['scholarship', 'scholarships', 'grant', 'grants', 'bursary', 'bursaries'],
  ['programming', 'coding'],
  ['online', 'virtual', 'webinar'],
];
const aliasGroup = new Map(aliases.flatMap(group => group.map(word => [word, group])));

function normalize(value) {
  return value.normalize('NFKD').toLowerCase().replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function words(text) {
  if (!text) return [];
  return segmenter ? [...segmenter.segment(text)].filter(part => part.isWordLike).map(part => part.segment) : text.split(' ');
}

function oneEditApart(first, second) {
  if (Math.abs(first.length - second.length) > 1) return false;
  const shorter = first.length <= second.length ? first : second;
  const longer = first.length <= second.length ? second : first;
  let index = 0;
  while (index < shorter.length && shorter[index] === longer[index]) index++;
  if (shorter.length !== longer.length) return shorter.slice(index) === longer.slice(index + 1);
  return shorter.slice(index + 1) === longer.slice(index + 1) || (
    shorter[index] === longer[index + 1] && shorter[index + 1] === longer[index] &&
    shorter.slice(index + 2) === longer.slice(index + 2)
  );
}

function termScore(term, tokens) {
  if (tokens.has(term)) return 8;
  if (term.length >= 2 && [...tokens].some(token => token.startsWith(term))) return 5;
  if (aliasGroup.get(term)?.some(alias => tokens.has(alias))) return 4;
  if (/^[a-z]{4,}$/.test(term) && [...tokens].some(token => /^[a-z]+$/.test(token) && oneEditApart(term, token))) return 2;
  return 0;
}

function prepare(values) {
  return values.filter(value => typeof value === 'string' && value.trim()).map(normalize);
}

export function catalogSearchFields(type, row) {
  const titles = [row.name, row.title, row.shortName];
  const details = [row.description, row.location, row.category];
  switch (type) {
    case 'universities':
      details.push(row.province, row.type, row.website,
        ...(row.programs || []).flatMap(program => [program.name, program.degree]));
      break;
    case 'majors':
      details.push(row.degree, ...(row.universitiesOffering || []));
      break;
    case 'scholarships':
      details.push(row.provider, row.university?.name, row.country, row.fundingType, row.degree_level);
      break;
    case 'events':
      details.push(row.organizer, row.venue, row.type);
      break;
  }
  return { titles, details };
}

export function rankSearch(rows, value, getFields) {
  const query = normalize(value || '');
  if (!query) return rows;
  const queryWords = words(query);
  const meaningful = queryWords.filter(word => !stopWords.has(word));
  const terms = [...new Set(meaningful.length ? meaningful : queryWords)];
  if (!terms.length) return rows;

  const ranked = [];
  for (const row of rows) {
    const fields = getFields(row);
    const titles = prepare(fields.titles);
    const details = prepare(fields.details);
    const titleTokens = new Set(titles.flatMap(words));
    const detailTokens = new Set(details.flatMap(words));
    const scores = terms.map(term => Math.max(termScore(term, titleTokens), termScore(term, detailTokens) * 0.75));
    if (scores.some(score => score === 0)) continue;

    const phrase = ` ${query} `;
    const bonus = titles.includes(query) ? 24
      : titles.some(text => ` ${text} `.includes(phrase)) ? 12
        : details.some(text => ` ${text} `.includes(phrase)) ? 3 : 0;
    ranked.push({ row, score: bonus + scores.reduce((sum, score) => sum + score, 0) });
  }
  return ranked.sort((first, second) => second.score - first.score).map(({ row }) => row);
}
