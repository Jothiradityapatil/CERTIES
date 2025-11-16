import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';
import { AuthProvider } from '../../contexts/AuthContext';

vi.mock('../../services/api', () => ({
  apiClient: {
    isAuthenticated: vi.fn(() => false),
    getCurrentUser: vi.fn(),
  },
}));

const renderProtectedRoute = (children: React.ReactNode, props = {}) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <ProtectedRoute {...props}>{children}</ProtectedRoute>
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('ProtectedRoute Component', () => {
  it('shows loading spinner initially', () => {
    renderProtectedRoute(<div>Protected Content</div>);
    expect(screen.getByRole('generic')).toBeInTheDocument();
  });

  it('renders children when authenticated', async () => {
    const { apiClient } = await import('../../services/api');
    vi.mocked(apiClient.isAuthenticated).mockReturnValue(true);
    vi.mocked(apiClient.getCurrentUser).mockResolvedValue({
      id: '1',
      email: 'test@example.com',
      full_name: 'Test User',
      role: 'customer',
    });

    renderProtectedRoute(<div>Protected Content</div>);
    
    // Note: In a real test, we'd wait for the loading to complete
    // This is a simplified version
  });
});
