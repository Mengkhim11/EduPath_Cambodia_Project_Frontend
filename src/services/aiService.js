import api from './api';

const guestKey = 'edupath_ai_guest_id';
let browserGuestId;
function guestOptions(id) {
  if (!id && !browserGuestId) {
    try {
      browserGuestId = localStorage.getItem(guestKey) || crypto.randomUUID();
      localStorage.setItem(guestKey, browserGuestId);
    } catch {
      browserGuestId ||= crypto.randomUUID();
    }
  }
  return { headers: { 'X-AI-Guest': id || browserGuestId } };
}

export const aiService = {
  health: async () => {
    const { data } = await api.get('/ai/health');
    return data;
  },
  chat: async (payload) => {
    const { data } = await api.post('/ai/chat', payload, guestOptions());
    return data;
  },
  guestStatus: async () => {
    const { data } = await api.get('/ai/guest/status', guestOptions());
    return data;
  },
  importGuestChat: async (id, session) => {
    await api.post('/ai/guest/import', session, guestOptions(id));
  },
  listImportedChats: async () => {
    const { data } = await api.get('/ai/guest/imports');
    return data.conversations;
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
    const { data } = await api.post('/ai/major-assessment/analyze', payload, guestOptions());
    return data;
  },
  generate: async (payload) => {
    const { data } = await api.post('/ai/generate', payload);
    return data;
  },
};
