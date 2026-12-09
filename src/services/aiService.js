import api from './api';

export const aiService = {
  health: async () => {
    const { data } = await api.get('/ai/health');
    return data;
  },
  chat: async (payload) => {
    const { data } = await api.post('/ai/chat', payload);
    return data;
  },
  recommendMajor: async (payload) => {
    const { data } = await api.post('/ai/recommend-major', payload);
    return data;
  },
  getMajorAssessmentQuestions: async (lang) => {
    const { data } = await api.get('/ai/major-assessment/questions', {
      params: lang ? { lang } : undefined,
    });
    return data;
  },
  analyzeMajorAssessment: async (payload) => {
    const { data } = await api.post('/ai/major-assessment/analyze', payload);
    return data;
  },
  generate: async (payload) => {
    const { data } = await api.post('/ai/generate', payload);
    return data;
  },
};
