import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

class ApiClient {
  private client: AxiosInstance;
  private refreshTokenPromise: Promise<string> | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const token = this.getAccessToken();
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

        // Handle 401 errors (unauthorized)
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const newAccessToken = await this.refreshAccessToken();
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
            }
            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh token failed, logout user
            this.logout();
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        // Handle other errors
        this.handleError(error);
        return Promise.reject(error);
      }
    );
  }

  private handleError(error: AxiosError) {
    if (error.response) {
      const message = (error.response.data as any)?.detail || 
                     (error.response.data as any)?.message || 
                     'An error occurred';
      
      switch (error.response.status) {
        case 400:
          toast.error(`Bad Request: ${message}`);
          break;
        case 403:
          toast.error('Access forbidden');
          break;
        case 404:
          toast.error('Resource not found');
          break;
        case 500:
          toast.error('Server error. Please try again later.');
          break;
        default:
          toast.error(message);
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('An unexpected error occurred');
    }
  }

  private async refreshAccessToken(): Promise<string> {
    // Prevent multiple simultaneous refresh requests
    if (this.refreshTokenPromise) {
      return this.refreshTokenPromise;
    }

    this.refreshTokenPromise = (async () => {
      try {
        const refreshToken = this.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        const response = await axios.post<TokenResponse>(
          `${API_BASE_URL}/auth/refresh`,
          { refresh_token: refreshToken }
        );

        const { access_token, refresh_token } = response.data;
        this.setTokens(access_token, refresh_token);
        return access_token;
      } finally {
        this.refreshTokenPromise = null;
      }
    })();

    return this.refreshTokenPromise;
  }

  // Token management
  private getAccessToken(): string | null {
    return localStorage.getItem('access_token');
  }

  private getRefreshToken(): string | null {
    return localStorage.getItem('refresh_token');
  }

  private setTokens(accessToken: string, refreshToken: string) {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
  }

  // Authentication methods
  async login(email: string, password: string): Promise<TokenResponse> {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    const response = await this.client.post<TokenResponse>('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    const { access_token, refresh_token } = response.data;
    this.setTokens(access_token, refresh_token);
    toast.success('Login successful!');
    return response.data;
  }

  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    toast.success('Logged out successfully');
  }

  isAuthenticated(): boolean {
    return !!this.getAccessToken();
  }

  // User methods
  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    localStorage.setItem('user', JSON.stringify(response.data));
    return response.data;
  }

  // Ticket methods
  async createTicket(data: FormData) {
    const response = await this.client.post('/tickets', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    toast.success('Ticket created successfully!');
    return response.data;
  }

  async getTickets(params?: {
    status?: string;
    priority?: string;
    service?: string;
    assigned_to?: string;
    sort_by?: string;
    skip?: number;
    limit?: number;
  }) {
    const response = await this.client.get('/tickets', { params });
    return response.data;
  }

  async getTicket(id: string) {
    const response = await this.client.get(`/tickets/${id}`);
    return response.data;
  }

  async updateTicket(id: string, data: any) {
    const response = await this.client.put(`/tickets/${id}`, data);
    toast.success('Ticket updated successfully!');
    return response.data;
  }

  async claimTicket(id: string) {
    const response = await this.client.post(`/tickets/${id}/claim`);
    toast.success('Ticket claimed successfully!');
    return response.data;
  }

  async resolveTicket(id: string, resolution: string) {
    const response = await this.client.post(`/tickets/${id}/resolve`, { resolution });
    toast.success('Ticket resolved successfully!');
    return response.data;
  }

  async addComment(ticketId: string, content: string, isInternal: boolean = false) {
    const response = await this.client.post(`/tickets/${ticketId}/comments`, {
      content,
      is_internal: isInternal,
    });
    toast.success('Comment added successfully!');
    return response.data;
  }

  async getComments(ticketId: string) {
    const response = await this.client.get(`/tickets/${ticketId}/comments`);
    return response.data;
  }

  async getActivityLog(ticketId: string) {
    const response = await this.client.get(`/tickets/${ticketId}/activity`);
    return response.data;
  }

  // Service methods
  async getServices() {
    const response = await this.client.get('/services');
    return response.data;
  }

  // User methods for technician assignment
  async getTechnicians() {
    const response = await this.client.get('/users/technicians');
    return response.data;
  }

  // Generic request method for custom calls
  async request(config: any) {
    return this.client.request(config);
  }
}

export const apiClient = new ApiClient();
export default apiClient;
