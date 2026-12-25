import apiClient from './apiClient';
import { normalizeListResponse } from '../utils/formatters';

export const analyticsService = {
  async getRevenue() {
    const response = await apiClient.get('/api/analytics/revenue/');
    return response.data;
  },

  async getProfit() {
    const response = await apiClient.get('/api/analytics/profit/');
    return response.data;
  },

  async getTopSold() {
    const response = await apiClient.get('/api/analytics/top-sold/');
    return normalizeListResponse(response.data);
  },

  async getMonthlySales() {
    const response = await apiClient.get('/api/analytics/monthly-sales/');
    return normalizeListResponse(response.data);
  },

  async getCategorySales() {
    const response = await apiClient.get('/api/analytics/category-sales/');
    return normalizeListResponse(response.data);
  },

  async getLowStock() {
    const response = await apiClient.get('/api/analytics/low-stock/');
    return normalizeListResponse(response.data);
  },

  async getOutOfStock() {
    const response = await apiClient.get('/api/analytics/out_stock/');
    return normalizeListResponse(response.data);
  },

  async getSalesAnalysis() {
    const response = await apiClient.get('/api/analytics/sales-analysis/');
    return response.data;
  },

  async getAverageOrderValue() {
    const response = await apiClient.get('/api/analytics/average-order/');
    return response.data;
  },

  async getCompletedSales() {
    const response = await apiClient.get('/api/analytics/completed-sales/');
    return response.data;
  },

  async getInventoryValue() {
    const response = await apiClient.get('/api/analytics/inventory-value/');
    return response.data;
  },
};
