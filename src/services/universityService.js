import api from './api';

const DEFAULT_ADMISSION_STEPS = [
  {
    step: '01',
    title: 'Explore programs & requirements',
    detail: 'Review available majors and confirm the BacII subject requirements for your chosen program.',
  },
  {
    step: '02',
    title: 'Prepare your documents',
    detail: 'Gather your high school diploma (BacII), transcript, national ID, and passport photos.',
  },
  {
    step: '03',
    title: 'Submit application & entrance exam',
    detail: 'Confirm the official application deadline and entrance examination schedule with the university.',
  },
];

function capitalize(str, fallback = 'Public') {
  if (!str) return fallback;
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function normalizeUniversity(uni) {
  if (!uni) return null;

  const type = capitalize(uni.type, 'Public');
  const location = uni.location || (uni.province ? `${uni.province}, Cambodia` : 'Phnom Penh, Cambodia');
  const rawMajors = Array.isArray(uni.majors) ? uni.majors : [];

  const programs = Array.isArray(uni.programs)
    ? uni.programs
    : rawMajors.map((m, idx) => {
        const name = typeof m === 'string' ? m : m.name;
        const degree = typeof m === 'string' ? 'Bachelor Degree' : `${m.degreeLevel || 'Bachelor'} Degree`;
        return {
          id: typeof m === 'object' && m.id ? m.id : `${uni.id}-prog-${idx}`,
          name,
          degree,
          duration: '4 Years',
          faculty: uni.departments ? uni.departments.split(',')[0].trim() : 'Academic Faculty',
          credits: 120,
          description: `Explore the ${name} curriculum at ${uni.shortName || uni.name}.`,
        };
      });

  return {
    ...uni,
    type,
    location,
    address: uni.address || location,
    ranking: uni.ranking || (uni.isFeatured ? 'Featured' : type),
    established: uni.established || 'Cambodia',
    image: uni.image || uni.imageUrl || '/assets/rupp-campus.png',
    website: uni.website || uni.sourceUrl || '#',
    overviewText: uni.overviewText || uni.description || '',
    programs,
    admissionSteps: Array.isArray(uni.admissionSteps)
      ? uni.admissionSteps
      : uni.admissionRequirements
        ? [
            {
              step: '01',
              title: 'Admission Requirements',
              detail: uni.admissionRequirements,
            },
            ...DEFAULT_ADMISSION_STEPS.slice(1),
          ]
        : DEFAULT_ADMISSION_STEPS,
    scholarshipsAvailable: Array.isArray(uni.scholarshipsAvailable)
      ? uni.scholarshipsAvailable
      : ['MoEYS Merit Scholarship', 'University Tuition Waiver'],
  };
}

export const universityService = {
  async getAll(params) {
    const { data: res } = await api.get('/universities', { params });
    return {
      ...res,
      data: (res?.data || []).map(normalizeUniversity),
    };
  },
  async getFilters() {
    const { data } = await api.get('/universities/filters');
    return data;
  },
  async getById(id) {
    const { data: res } = await api.get(`/universities/${id}`);
    return {
      ...res,
      data: normalizeUniversity(res?.data),
    };
  },
  async getHomepage(limit = 4) {
    const { data: res } = await api.get('/homepage', { params: { limit } });
    return {
      ...res,
      data: {
        ...res?.data,
        featuredUniversities: (res?.data?.featuredUniversities || []).map(normalizeUniversity),
      },
    };
  },
};
