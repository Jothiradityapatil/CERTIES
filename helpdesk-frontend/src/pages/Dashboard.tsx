import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../services/api';
import Layout from '../components/Layout';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  reporter_name: string;
  created_at: string;
  service?: {
    name: string;
  };
  assigned_to?: {
    full_name: string;
  };
}

interface Service {
  id: string;
  name: string;
}

const Dashboard: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [sortBy, setSortBy] = useState('priority');

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [statusFilter, priorityFilter, serviceFilter, sortBy]);

  const fetchData = async () => {
    try {
      const servicesData = await apiClient.getServices();
      setServices(servicesData);
    } catch (error) {
      console.error('Failed to fetch services:', error);
    }
  };

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (serviceFilter) params.service = serviceFilter;
      if (sortBy) params.sort_by = sortBy;

      const data = await apiClient.getTickets(params);
      setTickets(data);
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickClaim = async (ticketId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await apiClient.claimTicket(ticketId);
      await fetchTickets();
    } catch (error) {
      console.error('Failed to claim ticket:', error);
    }
  };

  const handleQuickResolve = async (ticketId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const resolution = prompt('Enter resolution notes:');
    if (resolution) {
      try {
        await apiClient.resolveTicket(ticketId, resolution);
        await fetchTickets();
      } catch (error) {
        console.error('Failed to resolve ticket:', error);
      }
    }
  };

  const handleQuickComment = async (ticketId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const comment = prompt('Enter your comment:');
    if (comment) {
      try {
        await apiClient.addComment(ticketId, comment, false);
        toast.success('Comment added successfully');
      } catch (error) {
        console.error('Failed to add comment:', error);
      }
    }
  };

  const getPriorityBadgeClass = (priority: string) => {
    const classes: Record<string, string> = {
      low: 'badge-low',
      medium: 'badge-medium',
      high: 'badge-high',
      critical: 'badge-critical',
    };
    return `badge ${classes[priority] || 'badge-low'}`;
  };

  const getStatusBadgeClass = (status: string) => {
    const classes: Record<string, string> = {
      open: 'badge-open',
      'in-progress': 'badge-in-progress',
      resolved: 'badge-resolved',
      closed: 'badge-closed',
    };
    return `badge ${classes[status] || 'badge-open'}`;
  };

  const stats = {
    total: tickets.length,
    open: tickets.filter((t) => t.status === 'open').length,
    inProgress: tickets.filter((t) => t.status === 'in-progress').length,
    critical: tickets.filter((t) => t.priority === 'critical').length,
  };

  return (
    <Layout>
      <div>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Technician Dashboard</h1>
          <p className="text-gray-600">Manage and respond to support tickets</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Total Tickets</div>
            <div className="text-3xl font-bold text-gray-900">{stats.total}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Open</div>
            <div className="text-3xl font-bold text-blue-600">{stats.open}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">In Progress</div>
            <div className="text-3xl font-bold text-purple-600">{stats.inProgress}</div>
          </div>
          <div className="card">
            <div className="text-sm text-gray-600 mb-1">Critical</div>
            <div className="text-3xl font-bold text-red-600">{stats.critical}</div>
          </div>
        </div>

        <div className="card mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                id="status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="input-field"
              >
                <option value="">All Statuses</option>
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </label>
              <select
                id="priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="input-field"
              >
                <option value="">All Priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="service" className="block text-sm font-medium text-gray-700 mb-2">
                Service
              </label>
              <select
                id="service"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                className="input-field"
              >
                <option value="">All Services</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sort" className="block text-sm font-medium text-gray-700 mb-2">
                Sort By
              </label>
              <select
                id="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="input-field"
              >
                <option value="priority">Priority</option>
                <option value="created_at">Date Created</option>
                <option value="status">Status</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : tickets.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500">No tickets found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="card block hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="text-sm font-mono text-gray-500">
                        #{ticket.ticket_number}
                      </span>
                      <span className={getPriorityBadgeClass(ticket.priority)}>
                        {ticket.priority}
                      </span>
                      <span className={getStatusBadgeClass(ticket.status)}>
                        {ticket.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {ticket.subject}
                    </h3>
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>Reporter: {ticket.reporter_name}</span>
                      {ticket.service && <span>Service: {ticket.service.name}</span>}
                      {ticket.assigned_to && (
                        <span>Assigned: {ticket.assigned_to.full_name}</span>
                      )}
                      <span>
                        Created: {format(new Date(ticket.created_at), 'MMM dd, yyyy')}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4 flex flex-col space-y-2">
                    {ticket.status === 'open' && (
                      <button
                        onClick={(e) => handleQuickClaim(ticket.id, e)}
                        className="btn-primary text-sm px-3 py-1"
                      >
                        Claim
                      </button>
                    )}
                    {ticket.status === 'in-progress' && (
                      <button
                        onClick={(e) => handleQuickResolve(ticket.id, e)}
                        className="btn-primary text-sm px-3 py-1"
                      >
                        Resolve
                      </button>
                    )}
                    <button
                      onClick={(e) => handleQuickComment(ticket.id, e)}
                      className="btn-secondary text-sm px-3 py-1"
                    >
                      Comment
                    </button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
