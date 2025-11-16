import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout, isAuthenticated, isTechnician } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <Link to="/" className="flex items-center">
                <span className="text-2xl font-bold text-primary-600">Smart Helpdesk</span>
              </Link>
              
              {isAuthenticated && (
                <div className="hidden sm:ml-8 sm:flex sm:space-x-4">
                  <Link
                    to="/"
                    className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                      isActive('/') 
                        ? 'text-primary-600 bg-primary-50' 
                        : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
                    }`}
                  >
                    New Ticket
                  </Link>
                  <Link
                    to="/tickets"
                    className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                      isActive('/tickets') 
                        ? 'text-primary-600 bg-primary-50' 
                        : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
                    }`}
                  >
                    My Tickets
                  </Link>
                  {isTechnician && (
                    <Link
                      to="/dashboard"
                      className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-md ${
                        isActive('/dashboard') 
                          ? 'text-primary-600 bg-primary-50' 
                          : 'text-gray-700 hover:text-primary-600 hover:bg-gray-50'
                      }`}
                    >
                      Dashboard
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center">
              {isAuthenticated ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-700">
                    {user?.full_name}
                    {user?.role && (
                      <span className="ml-2 text-xs text-gray-500 capitalize">
                        ({user.role})
                      </span>
                    )}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="btn-secondary text-sm"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link to="/login" className="btn-primary text-sm">
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className="text-center text-sm text-gray-500">
            © 2025 Smart Helpdesk. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
