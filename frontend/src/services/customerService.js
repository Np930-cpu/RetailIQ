import apiClient from './apiClient';
import { normalizeListResponse } from '../utils/formatters';

export const customerService = {
  async getAll() {
    const response = await apiClient.get('/api/customers/');
    return normalizeListResponse(response.data);
  },

  async getById(id) {
    const response = await apiClient.get(`/api/customers/${id}/`);
    return response.data;
  },

  async create(payload) {
    const response = await apiClient.post('/api/customers/', payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await apiClient.patch(`/api/customers/${id}/update/`, payload);
    return response.data;
  },

  async remove(id) {
    await apiClient.delete(`/api/customers/${id}/delete/`);
  },
};
