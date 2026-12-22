import { apiRequest } from './apiClient.js';
import { normalizeUniversity, universityService } from './universityService.js';

const label = (value) => (value || '').replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase());
const formatDate = (value, options) => value ? new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Phnom_Penh', ...options,
}).format(new Date(value)) : '';

export const catalogTypes = ['universities', 'majors', 'scholarships', 'events'];
export const catalogEntity = { universities: 'university', majors: 'major', scholarships: 'scholarship', events: 'event' };
export const normalizeRecord = {
  universities: normalizeUniversity,
  majors: (row) => ({
    ...row, degree: row.degreeLevel || '', category: row.degreeLevel || '', description: row.description || '',
    universitiesOffering: (row.universities || []).map(school => school.name),
  }),
  scholarships: (row) => ({
    ...row, image: row.university?.imageUrl, badge: label(row.funding_type), fundingType: label(row.funding_type),
    coverage: label(row.funding_type), meta: [row.country, label(row.degree_level)].filter(Boolean).join(' · '),
    organization: row.provider || row.university?.name, date: row.deadline ? 'Closes ' + row.deadline : '',
  }),
  events: (row) => ({
    ...row, image: row.university?.imageUrl, organizer: row.university?.name, category: label(row.event_type),
    type: label(row.event_type), venue: row.location || 'Venue to be announced', date: row.start_datetime,
    day: formatDate(row.start_datetime, { day: 'numeric' }), month: formatDate(row.start_datetime, { month: 'short' }),
    time: formatDate(row.start_datetime, { hour: 'numeric', minute: '2-digit' }) + ' ICT',
  }),
};

async function list(path, params, auth = false) {
  const first = await apiRequest(path, { params: { ...params, page: 1, limit: 100 }, auth });
  const rows = [...first.data];
  for (let page = 2; page <= (first.pagination?.totalPages || 1); page++) {
    const response = await apiRequest(path, { params: { ...params, page, limit: 100 }, auth });
    rows.push(...response.data);
  }
  return rows;
}

export const catalogService = {
  async list(type, params = {}) {
    return (await list('/' + type, params)).map(normalizeRecord[type]);
  },
  async preview(type, params = {}) {
    const response = await apiRequest('/' + type, { params: { ...params, limit: 4 } });
    return response.data.map(normalizeRecord[type]);
  },
  async detail(type, id) {
    const response = await apiRequest('/' + type + '/' + id);
    return normalizeRecord[type](response.data);
  },
  async save(type, body, id = null) {
    const url = '/' + type + (id ? '/' + id : '');
    const response = await apiRequest(url, { body, auth: true, method: id ? (type === 'universities' ? 'PATCH' : 'PUT') : 'POST' });
    return normalizeRecord[type](response.data);
  },
  remove: (type, id) => type === 'universities'
    ? universityService.remove(id)
    : apiRequest('/' + type + '/' + id, { auth: true, method: 'DELETE' }),
  async saved(type) {
    const rows = await list('/saved-' + type, {}, true);
    return rows.map(row => row[catalogEntity[type]]).filter(Boolean).map(normalizeRecord[type]);
  },
  async setSaved(type, id, saved) {
    try {
      const url = '/saved-' + type + (saved ? '' : '/' + id);
      return await apiRequest(url, { auth: true, method: saved ? 'POST' : 'DELETE',
        body: saved ? { [catalogEntity[type] + '_id']: Number(id) } : undefined });
    } catch (error) {
      if (saved && error.status === 409) return;
      if (!saved && error.status === 404) return;
      throw error;
    }
  },
  registration: (id, method = 'GET') => apiRequest('/events/' + id + '/registration', { method, auth: true }),
  subscribe: (email) => apiRequest('/newsletter/subscriptions', { method: 'POST', body: { email } }),
};
