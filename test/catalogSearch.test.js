import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogSearchFields, rankSearch } from '../src/services/catalogSearch.js';

const search = (type, rows, query) => rankSearch(rows, query, row => catalogSearchFields(type, row));

test('ranks exact university names above prefixes and description matches', () => {
  const description = { name: 'Regional Institute', description: 'Partner of Mekong University' };
  const prefix = { name: 'Mekong University Campus' };
  const exact = { name: 'Mekong University' };
  assert.deepEqual(search('universities', [description, prefix, exact], 'mekong university'), [exact, prefix, description]);
  assert.deepEqual(search('universities', [description, exact], 'mekong univ'), [exact, description]);
});

test('combines words from linked programs and location, in either order', () => {
  const match = { name: 'Regional University', province: 'Kampot', programs: [{ name: 'Computer Science' }] };
  const wrongProvince = { ...match, province: 'Kep' };
  const wrongProgram = { ...match, programs: [{ name: 'History' }] };
  assert.deepEqual(search('universities', [wrongProvince, wrongProgram, match], 'Kampot computer'), [match]);
});

test('handles transpositions without expanding two-letter acronyms', () => {
  const match = { name: 'Software Engineering' };
  assert.deepEqual(search('majors', [match, { name: 'History' }], 'softwrae engineering'), [match]);
  assert.deepEqual(search('majors', [{ name: 'IT' }, { name: 'Information Technology' }], 'it'), [{ name: 'IT' }]);
});

test('matches catalog aliases and accepts the existing category filter result', () => {
  const undergraduate = { title: 'Mekong Grant', degree_level: 'bachelor', country: 'Cambodia' };
  const graduate = { title: 'Mekong Grant', degree_level: 'master', country: 'Cambodia' };
  const eligible = [undergraduate, graduate].filter(row => row.degree_level === 'bachelor');
  assert.deepEqual(search('scholarships', eligible, 'undergraduate scholarship'), [undergraduate]);
  assert.deepEqual(search('scholarships', eligible, 'postgraduate scholarship'), []);
  const event = { title: 'Admissions webinar', organizer: 'Regional University' };
  assert.deepEqual(search('events', [event], 'online admissions'), [event]);
});

test('preserves empty-query order, supports Khmer and folds Latin accents', () => {
  const rows = [{ title: 'Café Career Fair' }, { title: 'ពិព័រណ៍ការងារ' }];
  assert.equal(search('events', rows, '   '), rows);
  assert.deepEqual(search('events', rows, 'cafe'), [rows[0]]);
  assert.deepEqual(search('events', rows, 'ការងារ'), [rows[1]]);
  assert.deepEqual(search('events', rows, 'architecture'), []);
});
