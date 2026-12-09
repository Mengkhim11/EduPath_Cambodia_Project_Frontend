import api from './api';

export const userService = {
  getUserProfile: async () => {
    const { data } = await api.get('/users/profile');
    return data;
  },
  updateUserProfile: async (payload) => {
    const { data } = await api.patch('/users/profile', payload);
    return data;
  },
  getStudentProfile: async () => {
    const { data } = await api.get('/students/profile');
    return data;
  },
  updateStudentProfile: async (payload) => {
    const { data } = await api.patch('/students/profile', payload);
    return data;
  },
};
