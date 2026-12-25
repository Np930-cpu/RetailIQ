import apiClient from './apiClient';
import { normalizeListResponse } from '../utils/formatters';

export const categoryService = {
  async getAll() {
    const response = await apiClient.get('/api/categories/');
    return normalizeListResponse(response.data);
  },

  async getById(id) {
    const response = await apiClient.get(`/api/categories/${id}/`);
    return response.data;
  },

  async create(payload) {
    const response = await apiClient.post('/api/categories/', payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await apiClient.patch(`/api/categories/${id}/update/`, payload);
    return response.data;
  },

  async remove(id) {
    await apiClient.delete(`/api/categories/${id}/delete/`);
  },
};
