import { apiRequest } from './apiClient';

export const userService = {
  getUserProfile: () => apiRequest('/users/profile', { auth: true }),
  updateUserProfile: (data) =>
    apiRequest('/users/profile', { method: 'PATCH', body: data, auth: true }),
  getStudentProfile: () => apiRequest('/students/profile', { auth: true }),
  updateStudentProfile: (data) =>
    apiRequest('/students/profile', { method: 'PATCH', body: data, auth: true }),
};
