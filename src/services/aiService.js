import { apiRequest } from './apiClient';

export const aiService = {
  health: () => apiRequest('/ai/health'),
  chat: (payload) => apiRequest('/ai/chat', { method: 'POST', body: payload }),
  recommendMajor: (payload) =>
    apiRequest('/ai/recommend-major', { method: 'POST', body: payload }),
  getMajorAssessmentQuestions: (lang) =>
    apiRequest('/ai/major-assessment/questions', {
      params: lang ? { lang } : undefined,
    }),
  analyzeMajorAssessment: (payload) =>
    apiRequest('/ai/major-assessment/analyze', { method: 'POST', body: payload }),
  generate: (payload) => apiRequest('/ai/generate', { method: 'POST', body: payload }),
};
