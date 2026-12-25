import apiClient from './apiClient';
import { normalizeListResponse } from '../utils/formatters';

export const orderService = {
  async getAll() {
    const response = await apiClient.get('/api/orders/');
    return normalizeListResponse(response.data);
  },

  async getById(id) {
    const response = await apiClient.get(`/api/orders/${id}/`);
    return response.data;
  },

  async create(payload) {
    const response = await apiClient.post('/api/orders/', payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await apiClient.patch(`/api/orders/${id}/update/`, payload);
    return response.data;
  },

  async complete(id) {
    const response = await apiClient.post(`/api/orders/complete/${id}/`);
    return response.data;
  },

  async cancel(id) {
    const response = await apiClient.post(`/api/orders/cancel/${id}/`);
    return response.data;
  },

  async getReceipt(orderId) {
    const response = await apiClient.get(`/api/orders/${orderId}/receipt/`);
    return response.data;
  },

  async generateReceipt(orderId) {
    const response = await apiClient.post(`/api/orders/${orderId}/receipt/`);
    return response.data;
  },

  async reprintReceipt(orderId) {
    const response = await apiClient.post(`/api/orders/${orderId}/receipt/reprint/`);
    return response.data;
  },
};
