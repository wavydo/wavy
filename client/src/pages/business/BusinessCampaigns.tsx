import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';
import ArrowFillButton from '../../components/ui/ArrowFillButton';

type CampaignType = 'email' | 'sms' | 'push' | 'in-app';
type CampaignStatus = 'draft' | 'scheduled' | 'active' | 'completed' | 'paused';

interface Campaign {
  id: string;
  type: CampaignType;
  name: string;
  subject?: string;
  message: string;
  targetAudience: string;
  scheduledDate?: string;
  status: CampaignStatus;
  createdAt: string;
  image?: string;
  sent?: number;
  opened?: number;
  clicked?: number;
}

export default function BusinessCampaigns() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Fetch campaigns from API
  const { data: campaignsData, isLoading } = useQuery({
    queryKey: ['businessCampaigns'],
    queryFn: async () => {
      const res = await fetch('/api/merchant/campaigns', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error('Failed to fetch campaigns');
      return res.json();
    },
    refetchOnWindowFocus: false,
    staleTime: 60000,
  });

  const campaigns = campaignsData?.campaigns || [];
  
  const [formData, setFormData] = useState({
    type: 'email' as CampaignType,
    name: '',
    subject: '',
    message: '',
    targetAudience: 'all',
    scheduledDate: '',
    image: ''
  });

  // Text formatting states
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch('/api/merchant/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create campaign');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessCampaigns'] });
      setShowCreateModal(false);
      resetForm();
    },
    onError: (error: any) => {
      alert(`Error: ${error.message}`);
    }
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof formData }) => {
      const res = await fetch(`/api/merchant/campaigns/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update campaign');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessCampaigns'] });
      resetForm();
    },
    onError: (error: any) => {
      alert(`Error: ${error.message}`);
    }
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/merchant/campaigns/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to delete campaign');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessCampaigns'] });
    }
  });

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({...formData, image: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({...formData, image: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setFormData({...formData, image: ''});
  };

  const applyFormatting = (format: 'bold' | 'italic' | 'underline') => {
    document.execCommand(format, false);
    if (format === 'bold') setIsBold(!isBold);
    if (format === 'italic') setIsItalic(!isItalic);
    if (format === 'underline') setIsUnderline(!isUnderline);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const resetForm = () => {
    setFormData({
      type: 'email',
      name: '',
      subject: '',
      message: '',
      targetAudience: 'all',
      scheduledDate: '',
      image: ''
    });
    setShowCreateModal(false);
  };

  const deleteCampaign = (id: string) => {
    if (confirm('Are you sure you want to delete this campaign?')) {
      deleteMutation.mutate(id);
    }
  };

  const editCampaign = (campaign: Campaign) => {
    setFormData({
      type: campaign.type,
      name: campaign.name,
      subject: campaign.subject || '',
      message: campaign.message,
      targetAudience: campaign.targetAudience,
      scheduledDate: campaign.scheduledDate ? new Date(campaign.scheduledDate).toISOString().slice(0, 16) : '',
      image: campaign.image || ''
    });
    setShowCreateModal(true);
  };

  const duplicateCampaign = (campaign: Campaign) => {
    setFormData({
      type: campaign.type,
      name: `${campaign.name} (Copy)`,
      subject: campaign.subject || '',
      message: campaign.message,
      targetAudience: campaign.targetAudience,
      scheduledDate: '',
      image: campaign.image || ''
    });
    setShowCreateModal(true);
  };

  const getCampaignIcon = (type: CampaignType) => {
    switch(type) {
      case 'email':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 7l9 6 9-6" />
          </svg>
        );
      case 'sms':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            <path d="M9 10h6M9 14h3"/>
          </svg>
        );
      case 'push':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
        );
      case 'in-app':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
            <path d="M12 18h.01"/>
            <path d="M8 6h8"/>
          </svg>
        );
    }
  };

  const getStatusColor = (status: CampaignStatus) => {
    switch(status) {
      case 'draft': return '#94a3b8';
      case 'scheduled': return '#3b82f6';
      case 'active': return '#10b981';
      case 'completed': return '#6366f1';
      case 'paused': return '#f59e0b';
      default: return '#94a3b8';
    }
  };

  return (
    <BusinessLayout activeSection="campaigns">
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 24px;
          overflow-y: auto;
        }

        .modal-content {
          background: #ffffff;
          padding: 40px;
          border-radius: 16px;
          max-width: 1000px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-header {
          margin-bottom: 32px;
        }

        .modal-title {
          font-size: 24px;
          font-weight: 700;
          color: #0e1116;
          margin: 0;
        }

        .campaign-type-selector {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin-bottom: 32px;
        }

        .type-option {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 20px 16px;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          cursor: pointer;
          transition: all 180ms ease;
          background: #ffffff;
        }

        .type-option:hover {
          border-color: #cbd5e1;
          background: #f8f9fa;
        }

        .type-option.active {
          border-color: #0e1116;
          background: rgba(14, 17, 22, 0.04);
        }

        .type-option svg {
          width: 32px;
          height: 32px;
          stroke: #0e1116;
        }

        .type-option span {
          font-size: 13px;
          font-weight: 600;
          color: #0e1116;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin-bottom: 20px;
        }

        .form-field {
          display: flex;
          flex-direction: column;
        }

        .form-field.full-width {
          grid-column: 1 / -1;
        }

        .form-field label {
          font-size: 14px;
          font-weight: 600;
          color: #0e1116;
          margin-bottom: 8px;
        }

        .form-field input,
        .form-field textarea,
        .form-field select {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 14px;
          font-family: inherit;
          color: #0e1116;
          background: #ffffff;
          transition: all 180ms ease;
        }

        .form-field input:hover,
        .form-field textarea:hover,
        .form-field select:hover {
          border-color: #cbd5e1;
        }

        .form-field input:focus,
        .form-field textarea:focus,
        .form-field select:focus {
          outline: none;
          border-color: #0e1116;
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.08);
        }

        .form-field textarea {
          resize: vertical;
          min-height: 120px;
        }

        .form-field select {
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%230e1116' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 16px center;
          padding-right: 40px;
        }

        .form-field small {
          font-size: 12px;
          color: #5b6472;
          margin-top: 6px;
        }

        /* Rich Text Editor */
        .editor-wrapper {
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          overflow: hidden;
          transition: all 180ms ease;
        }

        .editor-wrapper:focus-within {
          border-color: #0e1116;
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.08);
        }

        .editor-toolbar {
          display: flex;
          gap: 4px;
          padding: 8px;
          background: #f8f9fa;
          border-bottom: 1px solid #e2e8f0;
        }

        .editor-btn {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          background: transparent;
          border-radius: 6px;
          cursor: pointer;
          transition: all 150ms ease;
        }

        .editor-btn:hover {
          background: #e2e8f0;
        }

        .editor-btn.active {
          background: #cbd5e1;
        }

        .editor-btn svg {
          width: 16px;
          height: 16px;
          stroke: #0e1116;
        }

        .editor-content {
          padding: 12px 16px;
          min-height: 120px;
          max-height: 300px;
          overflow-y: auto;
          font-size: 14px;
          line-height: 1.6;
          color: #0e1116;
        }

        .editor-content:focus {
          outline: none;
        }

        .editor-content:empty:before {
          content: attr(data-placeholder);
          color: #94a3b8;
        }

        .upload-zone {
          border: 2px dashed #e2e8f0;
          border-radius: 12px;
          padding: 32px;
          text-align: center;
          cursor: pointer;
          transition: all 200ms ease;
          background: #f8f9fa;
        }

        .upload-zone:hover {
          border-color: #cbd5e1;
          background: #f1f3f5;
        }

        .upload-zone.drag-over {
          border-color: #0e1116;
          background: rgba(14, 17, 22, 0.04);
        }

        .upload-zone svg {
          width: 48px;
          height: 48px;
          margin: 0 auto 16px;
          stroke: #cbd5e1;
        }

        .upload-zone p {
          font-size: 14px;
          color: #5b6472;
          margin: 0;
        }

        .upload-zone strong {
          color: #0e1116;
          font-weight: 600;
        }

        .image-preview {
          position: relative;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid #e2e8f0;
        }

        .image-preview img {
          width: 100%;
          height: 200px;
          object-fit: cover;
        }

        .image-preview-actions {
          position: absolute;
          top: 12px;
          right: 12px;
          display: flex;
          gap: 8px;
        }

        .image-preview-btn {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.95);
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 180ms ease;
          backdrop-filter: blur(8px);
        }

        .image-preview-btn:hover {
          background: #ffffff;
          transform: scale(1.05);
        }

        .image-preview-btn svg {
          width: 18px;
          height: 18px;
          stroke: #0e1116;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 20px;
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid #e2e8f0;
        }

        .modal-btn {
          padding: 12px 24px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 180ms ease;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #0e1116;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .modal-btn:hover {
          background: #f8f9fa;
          border-color: #cbd5e1;
        }

        .modal-btn-primary {
          background: #0e1116;
          color: #ffffff;
          border-color: #0e1116;
          min-width: 160px;
        }

        .modal-btn-primary:hover {
          background: #1a1f28;
        }

        .modal-btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        /* Campaign Cards */
        .campaigns-grid {
          display: grid;
          gap: 20px;
          animation: fadeIn 0.5s ease;
          animation-delay: 0.2s;
          animation-fill-mode: both;
        }

        .campaign-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: 16px;
          overflow: hidden;
          transition: all 200ms ease;
          animation: fadeIn 0.4s ease;
          animation-fill-mode: both;
        }

        .campaign-card:nth-child(1) { animation-delay: 0.05s; }
        .campaign-card:nth-child(2) { animation-delay: 0.1s; }
        .campaign-card:nth-child(3) { animation-delay: 0.15s; }
        .campaign-card:nth-child(4) { animation-delay: 0.2s; }
        .campaign-card:nth-child(5) { animation-delay: 0.25s; }

        .campaign-card:hover {
          border-color: rgba(15, 23, 42, 0.16);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
          transform: translateY(-2px);
        }

        .campaign-card-content {
          padding: 24px;
        }

        .campaign-image-banner {
          width: 100%;
          height: 160px;
          object-fit: cover;
          background: #f8f9fa;
        }

        .campaign-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 12px;
        }

        .campaign-icon {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #f8f9fa;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .campaign-icon svg {
          width: 20px;
          height: 20px;
          stroke: #0e1116;
        }

        .campaign-info {
          flex: 1;
        }

        .campaign-title {
          font-size: 15px;
          font-weight: 700;
          color: #0e1116;
          margin-bottom: 2px;
        }

        .campaign-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          color: #5b6472;
        }

        .campaign-status {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 6px;
          border-radius: 999px;
          font-size: 9px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .campaign-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin: 10px 0;
          padding: 10px 0;
          border-top: 1px solid #e2e8f0;
          border-bottom: 1px solid #e2e8f0;
        }

        .campaign-stat {
          text-align: center;
        }

        .campaign-stat-value {
          font-size: 14px;
          font-weight: 700;
          color: #0e1116;
          display: block;
        }

        .campaign-stat-label {
          font-size: 9px;
          color: #5b6472;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 600;
          margin-top: 1px;
        }

        .campaign-actions {
          display: flex;
          gap: 6px;
          padding: 12px 16px;
          border-top: 1px solid #e2e8f0;
          background: rgba(14, 17, 22, 0.02);
        }

        .campaign-btn {
          flex: 1;
          padding: 8px 12px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 180ms ease;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #0e1116;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
        }

        .campaign-btn:hover {
          background: rgba(14, 17, 22, 0.04);
          border-color: #cbd5e1;
        }

        .campaign-btn.danger {
          color: #dc2626;
        }

        .campaign-btn.danger:hover {
          background: rgba(220, 38, 38, 0.08);
          border-color: #dc2626;
        }

        .campaign-btn svg {
          width: 16px;
          height: 16px;
          stroke: currentColor;
        }

        .campaign-message-preview {
          font-size: 12px;
          color: #5b6472;
          margin: 8px 0;
          line-height: 1.3;
          max-height: 30px;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
        }

        .campaigns-wrapper {
          width: 100%;
          max-width: none;
          animation: fadeIn 0.4s ease;
        }

        .editorial-header {
          display: flex;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 40px;
          padding-bottom: 32px;
          border-bottom: 1px solid rgba(0, 0, 0, 0.08);
          animation: slideIn 0.3s ease;
        }

        .section-number {
          font-size: 14px;
          font-weight: 600;
          color: #cbd5e1;
          min-width: 32px;
          padding-top: 4px;
        }

        .header-content {
          flex: 1;
        }

        .section-title {
          font-size: 32px;
          font-weight: 300;
          color: #0e1116;
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .section-description {
          font-size: 15px;
          color: #5b6472;
          line-height: 1.6;
        }

        .editorial-header > button {
          margin-top: 8px;
          margin-right: 20px;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 100px 60px;
          text-align: center;
          background: #f8f9fa;
          border-radius: 16px;
          border: 1px solid rgba(0, 0, 0, 0.08);
          margin-top: 80px;
          max-width: 100%;
          margin-left: auto;
          margin-right: auto;
          animation: fadeIn 0.5s ease;
          animation-delay: 0.2s;
          animation-fill-mode: both;
        }

        .empty-icon {
          width: 80px;
          height: 80px;
          margin-bottom: 24px;
          opacity: 0.3;
          color: #0e1116;
        }

        .empty-title {
          font-size: 20px;
          font-weight: 600;
          color: #0e1116;
          margin-bottom: 8px;
        }

        .empty-text {
          font-size: 14px;
          color: #5b6472;
          margin-bottom: 24px;
          max-width: 400px;
        }
      `}</style>

      <div className="campaigns-wrapper">
        <div className="editorial-header">
          <span className="section-number">03</span>
          <div className="header-content">
            <h1 className="section-title">Campaigns</h1>
            <p className="section-description">Create and manage marketing campaigns</p>
          </div>
          <ArrowFillButton
            btnText="Create Campaign"
            onClick={() => setShowCreateModal(true)}
          />
        </div>

        {campaigns.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 20h9"/>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
            <h2 className="empty-title">No campaigns yet</h2>
            <p className="empty-text">
              Start creating campaigns to promote your business and engage with customers
            </p>
            <ArrowFillButton
              btnText="Create Campaign"
              onClick={() => setShowCreateModal(true)}
            />
          </div>
        ) : isLoading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#5b6472' }}>
            Loading campaigns...
          </div>
        ) : (
          <div className="campaigns-grid">
            {campaigns.map((campaign) => (
              <div key={campaign.id} className="campaign-card">
                {/* Campaign Image Banner */}
                {campaign.image && (
                  <img 
                    src={campaign.image} 
                    alt={campaign.name}
                    className="campaign-image-banner"
                  />
                )}

                {/* Campaign Content */}
                <div className="campaign-card-content">
                  <div className="campaign-header">
                    <div className="campaign-icon">
                      {getCampaignIcon(campaign.type)}
                    </div>
                    <div className="campaign-info">
                      <h3 className="campaign-title">{campaign.name}</h3>
                      <div className="campaign-meta">
                        <span 
                          className="campaign-status" 
                          style={{ 
                            background: `${getStatusColor(campaign.status)}22`,
                            color: getStatusColor(campaign.status)
                          }}
                        >
                          {campaign.status}
                        </span>
                        <span>{campaign.type.toUpperCase()}</span>
                        {campaign.scheduledDate && (
                          <span>• Scheduled: {new Date(campaign.scheduledDate).toLocaleDateString()}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {campaign.subject && (
                    <p style={{ fontSize: '14px', color: '#5b6472', marginTop: '12px' }}>
                      <strong>Subject:</strong> {campaign.subject}
                    </p>
                  )}

                  {/* Message Preview */}
                  {campaign.message && (
                    <div 
                      className="campaign-message-preview"
                      dangerouslySetInnerHTML={{ __html: campaign.message }}
                    />
                  )}

                  <div className="campaign-stats">
                    <div className="campaign-stat">
                      <span className="campaign-stat-value">{campaign.sent || 0}</span>
                      <span className="campaign-stat-label">Sent</span>
                    </div>
                    <div className="campaign-stat">
                      <span className="campaign-stat-value">{campaign.opened || 0}</span>
                      <span className="campaign-stat-label">Opened</span>
                    </div>
                    <div className="campaign-stat">
                      <span className="campaign-stat-value">{campaign.clicked || 0}</span>
                      <span className="campaign-stat-label">Clicked</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="campaign-actions">
                  <button 
                    onClick={() => editCampaign(campaign)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      fontSize: '13px',
                      fontWeight: 600,
                      backgroundColor: '#0e1116',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '20px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#24292f'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0e1116'}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    Edit
                  </button>
                  <button 
                    onClick={() => deleteCampaign(campaign.id)}
                    style={{
                      padding: '8px 12px',
                      fontSize: '13px',
                      fontWeight: 600,
                      backgroundColor: '#fee2e2',
                      color: '#7f1d1d',
                      border: 'none',
                      borderRadius: '20px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fca5a5'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#fee2e2'}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Campaign Modal */}
        {showCreateModal && (
          <div className="modal-overlay" onClick={resetForm}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Create New Campaign</h2>
              </div>

              <form onSubmit={handleSubmit}>
                {/* Campaign Type Selector */}
                <div className="campaign-type-selector">
                  <div 
                    className={`type-option ${formData.type === 'email' ? 'active' : ''}`}
                    onClick={() => setFormData({...formData, type: 'email'})}
                  >
                    {getCampaignIcon('email')}
                    <span>Email</span>
                  </div>
                  <div 
                    className={`type-option ${formData.type === 'sms' ? 'active' : ''}`}
                    onClick={() => setFormData({...formData, type: 'sms'})}
                  >
                    {getCampaignIcon('sms')}
                    <span>SMS</span>
                  </div>
                  <div 
                    className={`type-option ${formData.type === 'push' ? 'active' : ''}`}
                    onClick={() => setFormData({...formData, type: 'push'})}
                  >
                    {getCampaignIcon('push')}
                    <span>Push</span>
                  </div>
                  <div 
                    className={`type-option ${formData.type === 'in-app' ? 'active' : ''}`}
                    onClick={() => setFormData({...formData, type: 'in-app'})}
                  >
                    {getCampaignIcon('in-app')}
                    <span>In-App</span>
                  </div>
                </div>

                {/* Campaign Name */}
                <div className="form-field full-width">
                  <label>Campaign Name *</label>
                  <input 
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g., Summer Sale 2024"
                  />
                </div>

                {/* Subject Line (Email & Push only) */}
                {(formData.type === 'email' || formData.type === 'push') && (
                  <div className="form-field full-width">
                    <label>{formData.type === 'email' ? 'Email Subject' : 'Notification Title'} *</label>
                    <input 
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({...formData, subject: e.target.value})}
                      placeholder={formData.type === 'email' ? 'e.g., Get 50% Off This Weekend!' : 'e.g., Special Offer Just for You'}
                    />
                  </div>
                )}

                {/* Message with Rich Text Editor */}
                <div className="form-field full-width">
                  <label>Message Content *</label>
                  <div className="editor-wrapper">
                    <div className="editor-toolbar">
                      <button
                        type="button"
                        className={`editor-btn ${isBold ? 'active' : ''}`}
                        onClick={() => applyFormatting('bold')}
                        title="Bold"
                      >
                        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
                          <path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>
                        </svg>
                      </button>
                      <button
                        type="button"
                        className={`editor-btn ${isItalic ? 'active' : ''}`}
                        onClick={() => applyFormatting('italic')}
                        title="Italic"
                      >
                        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="19" y1="4" x2="10" y2="4"/>
                          <line x1="14" y1="20" x2="5" y2="20"/>
                          <line x1="15" y1="4" x2="9" y2="20"/>
                        </svg>
                      </button>
                      <button
                        type="button"
                        className={`editor-btn ${isUnderline ? 'active' : ''}`}
                        onClick={() => applyFormatting('underline')}
                        title="Underline"
                      >
                        <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/>
                          <line x1="4" y1="21" x2="20" y2="21"/>
                        </svg>
                      </button>
                    </div>
                    <div 
                      className="editor-content"
                      contentEditable
                      data-placeholder="Write your campaign message here..."
                      onInput={(e) => setFormData({...formData, message: e.currentTarget.innerHTML})}
                      dangerouslySetInnerHTML={{ __html: formData.message }}
                    />
                  </div>
                  <small>Use the toolbar to format your message</small>
                </div>

                {/* Two Column Row: Target Audience & Schedule */}
                <div className="form-row">
                  <div className="form-field">
                    <label>Target Audience *</label>
                    <select 
                      value={formData.targetAudience}
                      onChange={(e) => setFormData({...formData, targetAudience: e.target.value})}
                      required
                    >
                      <option value="all">All Customers</option>
                      <option value="active">Active Customers</option>
                      <option value="new">New Customers</option>
                      <option value="membership">Membership Members</option>
                      <option value="inactive">Inactive Customers</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Schedule Send</label>
                    <input 
                      type="datetime-local"
                      value={formData.scheduledDate}
                      onChange={(e) => setFormData({...formData, scheduledDate: e.target.value})}
                    />
                    <small>Leave empty to save as draft</small>
                  </div>
                </div>

                {/* Image Upload (Email & In-App) */}
                {(formData.type === 'email' || formData.type === 'in-app') && (
                  <div className="form-field full-width">
                    <label>Campaign Image</label>
                    {!formData.image ? (
                      <>
                        <input 
                          type="file"
                          id="campaign-image-upload"
                          accept="image/*"
                          onChange={handleImageUpload}
                          style={{ display: 'none' }}
                        />
                        <div 
                          className={`upload-zone ${isDragging ? 'drag-over' : ''}`}
                          onClick={() => document.getElementById('campaign-image-upload')?.click()}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                        >
                          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="17 8 12 3 7 8"/>
                            <line x1="12" y1="3" x2="12" y2="15"/>
                          </svg>
                          <p>
                            <strong>Click to upload</strong> or drag and drop<br/>
                            PNG, JPG or GIF (max. 5MB)
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="image-preview">
                        <img src={formData.image} alt="Campaign preview" />
                        <div className="image-preview-actions">
                          <button 
                            type="button" 
                            className="image-preview-btn"
                            onClick={() => document.getElementById('campaign-image-upload')?.click()}
                            title="Change image"
                          >
                            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button 
                            type="button" 
                            className="image-preview-btn"
                            onClick={handleRemoveImage}
                            title="Remove image"
                          >
                            <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <line x1="18" y1="6" x2="6" y2="18"/>
                              <line x1="6" y1="6" x2="18" y2="18"/>
                            </svg>
                          </button>
                        </div>
                        <input 
                          type="file"
                          id="campaign-image-upload"
                          accept="image/*"
                          onChange={handleImageUpload}
                          style={{ display: 'none' }}
                        />
                      </div>
                    )}
                    <small>Optional - Add a visual to your campaign</small>
                  </div>
                )}

                {/* Modal Actions */}
                <div className="modal-actions">
                  <button 
                    type="button"
                    className="modal-btn" 
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="modal-btn modal-btn-primary"
                  >
                    Create Campaign
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </BusinessLayout>
  );
}
