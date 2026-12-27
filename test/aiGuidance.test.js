import assert from 'node:assert/strict';
import test from 'node:test';
import { findRecommendedSchool, getMajorAssessmentLanguage } from '../src/services/aiGuidance.js';

test('routes English and Khmer major recommendation prompts to the assessment', () => {
  assert.equal(getMajorAssessmentLanguage('Hi, can you suggest a major for me?'), 'en');
  assert.equal(getMajorAssessmentLanguage('What should I major in?'), 'en');
  assert.equal(getMajorAssessmentLanguage('Which major suits me?'), 'en');
  assert.equal(getMajorAssessmentLanguage('តើខ្ញុំគួររៀនជំនាញអ្វី?'), 'km');
  assert.equal(getMajorAssessmentLanguage('សូមណែនាំមុខជំនាញសម្រាប់ខ្ញុំ'), 'km');
  assert.equal(getMajorAssessmentLanguage('What can I do with a computer science major?'), null);
  assert.equal(getMajorAssessmentLanguage('Tell me about studying medicine at UHS.'), null);
  assert.equal(getMajorAssessmentLanguage('តើជំនាញនេះរៀនអំពីអ្វី?'), null);
});

test('matches a directory photo by full campus name or acronym', () => {
  const school = { id: 7, name: 'Royal University of Phnom Penh', shortName: 'RUPP', image: '/campus.jpg' };
  assert.deepEqual(findRecommendedSchool('Royal University of Phnom Penh (RUPP)', [school]), {
    university: school, searchName: 'Royal University of Phnom Penh', image: '/campus.jpg',
  });
  assert.equal(findRecommendedSchool('RUPP', [school]).university.id, 7);
});

test('uses bundled photos for identified schools and omits unknown school photos', () => {
  assert.equal(findRecommendedSchool('Cambodia Academy of Digital Technology – CADT', []).image, '/assets/cadt-campus.png');
  assert.equal(findRecommendedSchool('សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ', []).image, '/assets/rupp-campus.png');
  assert.equal(findRecommendedSchool('Unverified school (ITC)', []).image, null);
});
