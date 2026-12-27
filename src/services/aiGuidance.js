export function getMajorAssessmentLanguage(text) {
  const prompt = text.normalize('NFC').toLowerCase();
  if (/ជំនាញ/u.test(prompt) && /ណែនាំ|ផ្តល់យោបល់|ផ្ដល់យោបល់|ជ្រើសរើស|ស័ក្តិសម|សាកសម|គួររៀន|គួរជ្រើស|សមនឹងខ្ញុំ/u.test(prompt)) {
    return 'km';
  }
  if (!/\b(?:majors?|fields? of study|degree programs?)\b/.test(prompt)) return null;
  const recommendation = /\b(?:suggest|recommend|pick|choose|find)\b[^.!?]*\b(?:majors?|fields? of study|degree programs?)\b/;
  const personalChoice = /\b(?:what|which)\b[^.!?]*\b(?:majors?|fields? of study|degree programs?)\b[^.!?]*\b(?:should i|suits? me|for me|fit(?:s)? me)\b/;
  const choosing = /\bwhat should i major in\b|\b(?:best|right) major for me\b/;
  return recommendation.test(prompt) || personalChoice.test(prompt) || choosing.test(prompt) ? 'en' : null;
}

const campusPhotos = [
  ['rupp-campus.png', 'RUPP', 'Royal University of Phnom Penh', 'សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ'],
  ['itc-campus.png', 'ITC', 'Institute of Technology of Cambodia', 'វិទ្យាស្ថានបច្ចេកវិទ្យាកម្ពុជា'],
  ['cadt-campus.png', 'CADT', 'Cambodia Academy of Digital Technology', 'បណ្ឌិត្យសភាបច្ចេកវិទ្យាឌីជីថលកម្ពុជា'],
  ['paragon-campus.jpg', 'Paragon', 'Paragon International University'],
  ['num-campus.jpg', 'NUM', 'National University of Management', 'សាកលវិទ្យាល័យជាតិគ្រប់គ្រង'],
  ['rule-campus.jpg', 'RULE', 'Royal University of Law and Economics', 'សាកលវិទ្យាល័យភូមិន្ទនីតិសាស្ត្រ និងវិទ្យាសាស្ត្រសេដ្ឋកិច្ច'],
  ['uhs-campus.jpg', 'UHS', 'University of Health Sciences', 'University of Health Sciences Cambodia', 'សាកលវិទ្យាល័យវិទ្យាសាស្ត្រសុខាភិបាល'],
];

const schoolKey = (name = '') => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const schoolName = (name) => name.replace(/\s*(?:\([A-Za-z]{2,12}\)|[-–—]\s+[A-Za-z]{2,12})\s*$/, '').trim();

export function findRecommendedSchool(name, directory) {
  const keys = [schoolKey(name), schoolKey(schoolName(name))].filter(Boolean);
  const photos = campusPhotos.find(([, ...aliases]) => aliases.some(alias => keys.includes(schoolKey(alias))));
  if (photos) keys.push(...photos.slice(1).map(schoolKey));
  const matches = directory.filter(row => [row.name, row.shortName, row.slug].some(value => value && keys.includes(schoolKey(value))));
  const university = matches.length === 1 ? matches[0] : null;
  return { university, searchName: photos?.[2] || schoolName(name), image: university?.image || (photos ? `/assets/${photos[0]}` : null) };
}
