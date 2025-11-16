import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Layout from '../components/Layout';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  reporter_name: string;
  reporter_email: string;
  created_at: string;
  updated_at: string;
  service?: {
    name: string;
  };
  assigned_to?: {
    full_name: string;
  };
}

interface Comment {
  id: string;
  content: string;
  is_internal: boolean;
  created_at: string;
  author: {
    full_name: string;
    role: string;
  };
}

interface Activity {
  id: string;
  action: string;
  details: string;
  created_at: string;
  user?: {
    full_name: string;
  };
}

const TicketDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isTechnician } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [activeTab, setActiveTab] = useState<'comments' | 'activity'>('comments');

  useEffect(() => {
    if (id) {
      fetchTicketData();
    }
  }, [id]);

  const fetchTicketData = async () => {
    setLoading(true);
    try {
      const [ticketData, commentsData, activityData] = await Promise.all([
        apiClient.getTicket(id!),
        apiClient.getComments(id!),
        apiClient.getActivityLog(id!),
      ]);
      setTicket(ticketData);
      setComments(commentsData);
      setActivities(activityData);
    } catch (error) {
      console.error('Failed to fetch ticket data:', error);
      toast.error('Failed to load ticket');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) {
      toast.error('Comment cannot be empty');
      return;
    }

    try {
      await apiClient.addComment(id!, newComment, isInternal);
      setNewComment('');
      setIsInternal(false);
      await fetchTicketData();
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const handleClaim = async () => {
    try {
      await apiClient.claimTicket(id!);
      await fetchTicketData();
    } catch (error) {
      console.error('Failed to claim ticket:', error);
    }
  };

  const handleResolve = async () => {
    const resolution = prompt('Enter resolution notes:');
    if (resolution) {
      try {
        await apiClient.resolveTicket(id!, resolution);
        await fetchTicketData();
      } catch (error) {
        console.error('Failed to resolve ticket:', error);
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

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </Layout>
    );
  }

  if (!ticket) {
    return (
      <Layout>
        <div className="card text-center py-12">
          <p className="text-gray-500">Ticket not found</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/tickets')}
            className="text-primary-600 hover:text-primary-700 flex items-center"
          >
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Tickets
          </button>

          {isTechnician && ticket.status !== 'closed' && (
            <div className="flex space-x-3">
              {ticket.status === 'open' && (
                <button onClick={handleClaim} className="btn-primary">
                  Claim Ticket
                </button>
              )}
              {ticket.status === 'in-progress' && (
                <button onClick={handleResolve} className="btn-primary">
                  Resolve Ticket
                </button>
              )}
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <span className="text-lg font-mono text-gray-500">#{ticket.ticket_number}</span>
                <span className={getPriorityBadgeClass(ticket.priority)}>{ticket.priority}</span>
                <span className={getStatusBadgeClass(ticket.status)}>{ticket.status}</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{ticket.subject}</h1>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-sm">
            <div>
              <span className="text-gray-600">Reporter:</span>
              <span className="ml-2 font-medium">{ticket.reporter_name}</span>
            </div>
            <div>
              <span className="text-gray-600">Email:</span>
              <span className="ml-2 font-medium">{ticket.reporter_email}</span>
            </div>
            {ticket.service && (
              <div>
                <span className="text-gray-600">Service:</span>
                <span className="ml-2 font-medium">{ticket.service.name}</span>
              </div>
            )}
            {ticket.assigned_to && (
              <div>
                <span className="text-gray-600">Assigned to:</span>
                <span className="ml-2 font-medium">{ticket.assigned_to.full_name}</span>
              </div>
            )}
            <div>
              <span className="text-gray-600">Created:</span>
              <span className="ml-2 font-medium">
                {format(new Date(ticket.created_at), 'MMM dd, yyyy HH:mm')}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Last Updated:</span>
              <span className="ml-2 font-medium">
                {format(new Date(ticket.updated_at), 'MMM dd, yyyy HH:mm')}
              </span>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
            <div
              className="prose max-w-none text-gray-900"
              dangerouslySetInnerHTML={{ __html: ticket.description }}
            />
          </div>
        </div>

        <div className="card">
          <div className="border-b border-gray-200 mb-4">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('comments')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'comments'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Comments ({comments.length})
              </button>
              <button
                onClick={() => setActiveTab('activity')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'activity'
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Activity Log ({activities.length})
              </button>
            </nav>
          </div>

          {activeTab === 'comments' ? (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className={`p-4 rounded-lg ${
                    comment.is_internal ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900">{comment.author.full_name}</span>
                      <span className="text-xs text-gray-500 capitalize">({comment.author.role})</span>
                      {comment.is_internal && (
                        <span className="badge bg-yellow-100 text-yellow-800">Internal</span>
                      )}
                    </div>
                    <span className="text-sm text-gray-500">
                      {format(new Date(comment.created_at), 'MMM dd, yyyy HH:mm')}
                    </span>
                  </div>
                  <p className="text-gray-700">{comment.content}</p>
                </div>
              ))}

              <form onSubmit={handleAddComment} className="mt-6">
                <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">
                  Add Comment
                </label>
                <textarea
                  id="comment"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={4}
                  className="input-field"
                  placeholder="Type your comment here..."
                />
                {isTechnician && (
                  <div className="mt-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="ml-2 text-sm text-gray-700">Internal comment (not visible to customer)</span>
                    </label>
                  </div>
                )}
                <div className="mt-3 flex justify-end">
                  <button type="submit" className="btn-primary">
                    Add Comment
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start space-x-3 text-sm">
                  <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-primary-600"></div>
                  <div className="flex-1">
                    <p className="text-gray-900">
                      <span className="font-medium">{activity.user?.full_name || 'System'}</span>{' '}
                      {activity.action}
                    </p>
                    {activity.details && <p className="text-gray-600 mt-1">{activity.details}</p>}
                    <p className="text-gray-500 text-xs mt-1">
                      {format(new Date(activity.created_at), 'MMM dd, yyyy HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default TicketDetail;
