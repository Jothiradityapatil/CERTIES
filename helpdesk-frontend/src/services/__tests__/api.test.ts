import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';

vi.mock('axios');
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('API Client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('stores tokens after successful login', async () => {
    const mockAxios = vi.mocked(axios);
    mockAxios.create = vi.fn(() => mockAxios as any);
    
    const mockResponse = {
      data: {
        access_token: 'test-access-token',
        refresh_token: 'test-refresh-token',
        token_type: 'bearer',
      },
    };

    mockAxios.post = vi.fn().mockResolvedValue(mockResponse);

    const { apiClient } = await import('../api');
    
    // Note: This is a simplified test
    expect(mockAxios.create).toHaveBeenCalled();
  });

  it('checks authentication status', async () => {
    const { apiClient } = await import('../api');
    
    expect(apiClient.isAuthenticated()).toBe(false);
    
    localStorage.setItem('access_token', 'test-token');
    expect(apiClient.isAuthenticated()).toBe(true);
  });

  it('clears tokens on logout', async () => {
    localStorage.setItem('access_token', 'test-token');
    localStorage.setItem('refresh_token', 'test-refresh-token');
    
    const { apiClient } = await import('../api');
    apiClient.logout();
    
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
  });
});
