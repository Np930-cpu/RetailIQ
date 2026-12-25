import apiClient from './apiClient';
import { normalizeListResponse } from '../utils/formatters';

export const inventoryService = {
  async getMovements() {
    const response = await apiClient.get('/api/inventory/movements/');
    return normalizeListResponse(response.data);
  },

  async stockIn({ product_id, quantity, notes = '' }) {
    const response = await apiClient.post('/api/inventory/stock-in/', {
      product_id: Number(product_id),
      quantity: Number(quantity),
      notes,
    });
    return response.data;
  },

  async stockOut({ product_id, quantity, notes = '' }) {
    const response = await apiClient.post('/api/inventory/stock-out/', {
      product_id: Number(product_id),
      quantity: Number(quantity),
      notes,
    });
    return response.data;
  },
};
