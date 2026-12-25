import apiClient from './apiClient';

export const authService = {
  async login(credentials) {
    const response = await apiClient.post('/api/token/', credentials);
    return response.data;
  },

  async refresh(refreshToken) {
    const response = await apiClient.post('/api/token/refresh/', {
      refresh: refreshToken,
    });
    return response.data;
  },
};
