import { apiRequest } from './apiClient.js';

function capitalize(str, fallback = '') {
  if (!str) return fallback;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function normalizeUniversity(uni) {
  if (!uni) return null;

  const type = capitalize(uni.type);
  const location = uni.location || (uni.province ? `${uni.province}, Cambodia` : '');
  const rawMajors = Array.isArray(uni.majors) ? uni.majors : [];

  const requirements = Array.isArray(uni.admissionRequirements)
    ? uni.admissionRequirements.filter((item) => typeof item === 'string').join('\n')
    : typeof uni.admissionRequirements === 'string' ? uni.admissionRequirements : '';
  const programs = Array.isArray(uni.programs)
    ? uni.programs
    : rawMajors.map((m, idx) => {
        const name = typeof m === 'string' ? m : m.name;
        const degree = m.degreeLevel || '';
        return {
          id: typeof m === 'object' && m.id ? m.id : `${uni.id}-prog-${idx}`,
          name,
          degree,
          duration: m.duration || null,
          faculty: m.faculty || null,
          credits: m.credits || null,
          description: typeof m === 'object' ? m.description || '' : '',
        };
      });

  return {
    ...uni,
    hasCampusImage: Boolean(uni.image || uni.imageUrl),
    type,
    location,
    address: uni.address || location,
    ranking: uni.ranking || (uni.isFeatured ? 'Featured' : null),
    established: uni.established || null,
    image: uni.image || uni.imageUrl || null,
    website: uni.website || null,
    overviewText: uni.overviewText || uni.description || '',
    programs,
    admissionSteps: Array.isArray(uni.admissionSteps)
      ? uni.admissionSteps
      : requirements
        ? [
            {
              step: '01',
              title: 'Admission Requirements',
              detail: requirements,
            },
          ]
        : [],
    scholarshipsAvailable: Array.isArray(uni.scholarshipsAvailable)
      ? uni.scholarshipsAvailable
      : [],
  };
}

export const universityService = {
  async create(body) {
    const res = await apiRequest('/universities', { method: 'POST', body, auth: true });
    return normalizeUniversity(res.data);
  },
  async getAll(params) {
    const res = await apiRequest('/universities', { params });
    return {
      ...res,
      data: (res?.data || []).map(normalizeUniversity),
    };
  },
  async getDirectory() {
    const limit = 100;
    const first = await this.getAll({ page: 1, limit });
    const totalPages = first.pagination?.totalPages ?? 1;
    const remaining = await Promise.all(
      Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) =>
        this.getAll({ page: index + 2, limit })
      )
    );
    return [...first.data, ...remaining.flatMap((response) => response.data)];
  },
  async getFilters() {
    return apiRequest('/universities/filters');
  },
  async getEditable(id) {
    const res = await apiRequest(`/universities/${id}`);
    return res.data;
  },
  async update(id, body) {
    const res = await apiRequest(`/universities/${id}`, { method: 'PATCH', body, auth: true });
    return normalizeUniversity(res.data);
  },
  async checkDeletion(id) {
    const path = `/universities/${id}/guarded-delete`;
    const unavailable = 'University deletion is unavailable. The server could not verify support for safe deletion.';
    let capability;
    try {
      capability = await apiRequest(path, { auth: true });
    } catch (error) {
      if ([401, 403, 503].includes(error.status)) throw error;
      throw new Error(unavailable);
    }
    if (capability?.guardedUniversityDeletion !== 1) throw new Error(unavailable);
  },
  async remove(id) {
    await universityService.checkDeletion(id);
    return apiRequest(`/universities/${id}/guarded-delete`, { method: 'DELETE', auth: true });
  },
  async getById(id) {
    const res = await apiRequest(`/universities/${id}`);
    return {
      ...res,
      data: normalizeUniversity(res?.data),
    };
  },
  async getHomepage(limit = 4) {
    const res = await apiRequest('/homepage', { params: { limit } });
    return {
      ...res,
      data: {
        ...res?.data,
        featuredUniversities: (res?.data?.featuredUniversities || []).map(normalizeUniversity),
      },
    };
  },
};
