import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';
import ArrowFillButton from '../../components/ui/ArrowFillButton';

export default function BusinessEvents() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventDate: '',
    location: '',
    capacity: '',
    ticketPrice: '',
    image: ''
  });
  const [isDragging, setIsDragging] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Fetch real events from database
  const { data: eventsData, isLoading, error } = useQuery({
    queryKey: ['businessEvents'],
    queryFn: async () => {
      const res = await fetch('/api/merchant/events', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error('Failed to fetch events');
      return res.json();
    },
    refetchOnWindowFocus: false,
    staleTime: 60000,
  });

  const allEvents = eventsData?.events || [];
  
  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Prepare data - convert empty strings to null/undefined
      const eventData = {
        title: data.title,
        description: data.description || undefined,
        eventDate: data.eventDate, // Send as ISO string
        location: data.location || undefined,
        capacity: data.capacity ? parseInt(data.capacity) : undefined,
        ticketPrice: data.ticketPrice ? data.ticketPrice : undefined,
        image: data.image || undefined
      };
      
      const res = await fetch('/api/merchant/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(eventData)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to create event');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessEvents'] });
      setShowCreateModal(false);
      setFormData({
        title: '',
        description: '',
        eventDate: '',
        location: '',
        capacity: '',
        ticketPrice: '',
        image: ''
      });
    },
    onError: (error: any) => {
      let userMessage = 'Ocurrió un error al crear el evento. Por favor intenta de nuevo.';
      
      if (error.message.includes('Unauthorized')) {
        userMessage = 'Tu sesión ha expirado. Por favor inicia sesión de nuevo.';
      } else if (error.message.includes('Missing required fields')) {
        userMessage = 'Faltan campos requeridos. Por favor completa todos los campos marcados con *.';
      } else if (error.message.includes('pattern')) {
        userMessage = 'Algunos datos no tienen el formato correcto. Revisa la fecha y el precio.';
      }
      
      alert(userMessage);
    }
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof formData }) => {
      // Prepare data similar to create
      const eventData: any = {
        title: data.title,
        description: data.description || undefined,
        eventDate: typeof data.eventDate === 'string' ? new Date(data.eventDate) : data.eventDate,
        location: data.location || undefined,
        capacity: data.capacity ? parseInt(data.capacity) : undefined,
        image: data.image || undefined
      };
      
      // Only add ticketPrice if it exists and convert to string for decimal type
      if (data.ticketPrice !== undefined && data.ticketPrice !== null && data.ticketPrice !== '') {
        eventData.ticketPrice = String(data.ticketPrice);
      }
      
      const res = await fetch(`/api/merchant/events/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(eventData)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update event');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessEvents'] });
      setEditingEvent(null);
      resetForm();
    },
    onError: (error: any) => {
      let userMessage = 'Ocurrió un error al actualizar el evento. Por favor intenta de nuevo.';
      
      if (error.message.includes('Unauthorized')) {
        userMessage = 'Tu sesión ha expirado. Por favor inicia sesión de nuevo.';
      } else if (error.message.includes('Missing required fields')) {
        userMessage = 'Faltan campos requeridos. Por favor completa todos los campos marcados con *.';
      } else if (error.message.includes('pattern')) {
        userMessage = 'Algunos datos no tienen el formato correcto. Revisa la fecha y el precio.';
      }
      
      alert(userMessage);
    }
  });

  const handleEdit = (event: any) => {
    setEditingEvent(event);
    setFormData({
      title: event.title,
      description: event.description || '',
      eventDate: event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 16) : '',
      location: event.location || '',
      capacity: event.capacity?.toString() || '',
      ticketPrice: event.ticketPrice || '',
      image: event.image || ''
    });
  };

  const resetForm = () => {
    setEditingEvent(null);
    setShowCreateModal(false);
    setFormData({
      title: '',
      description: '',
      eventDate: '',
      location: '',
      capacity: '',
      ticketPrice: '',
      image: ''
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Limpiar errores previos
    const newErrors: Record<string, string> = {};
    
    if (!formData.title.trim()) {
      newErrors['title'] = 'El título es obligatorio';
    } else if (formData.title.length < 3) {
      newErrors['title'] = 'Mínimo 3 caracteres';
    }
    
    if (!formData.eventDate) {
      newErrors['eventDate'] = 'La fecha es obligatoria';
    } else {
      const dateObj = new Date(formData.eventDate);
      if (isNaN(dateObj.getTime())) {
        newErrors['eventDate'] = 'Fecha no válida';
      }
    }
    
    if (!formData.description.trim()) {
      newErrors['description'] = 'La descripción es obligatoria';
    }
    
    if (formData.capacity && formData.capacity.trim()) {
      const capNum = parseInt(formData.capacity);
      if (isNaN(capNum) || capNum < 1) {
        newErrors['capacity'] = 'Debe ser un número mayor a 0';
      }
    }
    
    if (formData.ticketPrice && formData.ticketPrice.trim()) {
      const priceNum = parseFloat(formData.ticketPrice);
      if (isNaN(priceNum) || priceNum < 0) {
        newErrors['ticketPrice'] = 'Número válido requerido';
      }
    }
    
    setFieldErrors(newErrors);
    
    if (Object.keys(newErrors).length > 0) {
      return;
    }
    
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, data: formData });
    } else {
      createMutation.mutate(formData);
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

  const handleRemoveImage = () => {
    setFormData({...formData, image: ''});
  };
  
  // Filter events based on status
  const getEventStatus = (event: any) => {
    const now = new Date();
    const eventDate = new Date(event.eventDate);
    
    if (!event.active) return 'draft';
    if (eventDate > now) return 'upcoming';
    if (eventDate < now) return 'past';
    return 'upcoming'; // Default
  };

  const events = allEvents.filter((event: any) => {
    if (activeFilter === 'all') return true;
    return getEventStatus(event) === activeFilter;
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/merchant/events/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to delete event');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessEvents'] });
    }
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this event?')) {
      deleteMutation.mutate(id);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      month: date.toLocaleString('en', { month: 'short' }),
      day: date.getDate()
    };
  };

  return (
    <BusinessLayout activeSection="events">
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
          padding: 20px;
          overflow-y: auto;
        }

        .modal-content {
          background: #ffffff;
          padding: 40px;
          border-radius: 16px;
          max-width: 900px;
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
          color: var(--ink);
          margin: 0;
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
          font-size: 13px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 8px;
        }

        .form-field input,
        .form-field textarea,
        .form-field select {
          width: 100%;
          padding: 12px 16px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          font-size: 13px;
          font-family: inherit;
          color: var(--ink);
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
          border-color: var(--ink);
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.08);
        }

        .form-field.error input,
        .form-field.error textarea,
        .form-field.error select {
          border-color: #dc2626;
        }

        .form-field.error input:focus,
        .form-field.error textarea:focus,
        .form-field.error select:focus {
          border-color: #dc2626;
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1);
        }

        .field-error {
          font-size: 12px;
          color: #dc2626;
          margin-top: 4px;
          font-weight: 500;
        }

        .form-field textarea {
          resize: vertical;
          min-height: 100px;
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
          color: var(--muted);
          margin-top: 6px;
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
          border-color: var(--ink);
          background: rgba(14, 17, 22, 0.04);
        }

        .upload-zone svg {
          width: 48px;
          height: 48px;
          margin: 0 auto 16px;
          stroke: #cbd5e1;
        }

        .upload-zone p {
          font-size: 13px;
          color: var(--muted);
          margin: 0;
        }

        .upload-zone strong {
          color: var(--ink);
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
          stroke: var(--ink);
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
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 180ms ease;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: var(--ink);
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .modal-btn:hover {
          background: #f8f9fa;
          border-color: #cbd5e1;
        }

        .modal-btn-primary {
          background: var(--ink);
          color: #ffffff;
          border-color: var(--ink);
          min-width: 160px;
        }

        .modal-btn-primary:hover {
          background: #1a1f28;
        }

        .modal-btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .editorial-header {
            display: flex;
            align-items: flex-start;
            gap: 20px;
            margin-bottom: 40px;
            padding-bottom: 32px;
            border-bottom: 1px solid var(--border);
            animation: slideIn 0.3s ease;
        }
        
        .editorial-header .header-content {
            flex: 1;
        }
        
        .editorial-header > button {
            margin-top: 8px;
            margin-right: 20px;
        }

        .section-number {
            font-size: 13px;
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
            color: var(--ink);
            margin-bottom: 8px;
            letter-spacing: -0.5px;
        }

        .section-description {
            font-size: 15px;
            color: var(--muted);
            line-height: 1.6;
        }

        .header-actions {
            display: flex;
            gap: 12px;
        }

        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 12px 20px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 180ms ease;
            border: 1px solid var(--border);
            background: #ffffff;
            color: var(--ink);
        }

        .btn:hover {
            border-color: var(--ink);
            transform: translateY(-1px);
        }

        .btn-primary {
            background: var(--ink);
            color: #ffffff;
            border-color: var(--ink);
        }

        .btn-primary:hover {
            background: #1a1f28;
        }

        .btn svg {
            width: 16px;
            height: 16px;
            stroke: currentColor;
        }

        /* Event Filter Tabs */
        .event-filters {
            display: flex;
            gap: 8px;
            margin-bottom: 24px;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--border);
            animation: fadeIn 0.4s ease;
            animation-delay: 0.1s;
            animation-fill-mode: both;
        }

        .filter-tab {
            padding: 8px 16px;
            border-radius: 999px;
            font-size: 13px;
            font-weight: 600;
            color: var(--muted);
            cursor: pointer;
            transition: all 180ms ease;
            border: 1px solid transparent;
        }

        .filter-tab:hover {
            color: var(--ink);
            background: rgba(14, 17, 22, 0.04);
        }

        .filter-tab.active {
            background: var(--ink);
            color: #ffffff;
        }

        /* Events List */
        .events-list {
            display: grid;
            gap: 20px;
            width: 100%;
            animation: fadeIn 0.5s ease;
            animation-delay: 0.3s;
            animation-fill-mode: both;
        }

        .event-card {
            background: #ffffff;
            border-radius: 16px;
            border: 1px solid var(--border);
            overflow: hidden;
            transition: all 200ms ease;
            animation: fadeIn 0.4s ease;
            animation-fill-mode: both;
        }

        .event-card:nth-child(1) { animation-delay: 0.05s; }
        .event-card:nth-child(2) { animation-delay: 0.1s; }
        .event-card:nth-child(3) { animation-delay: 0.15s; }
        .event-card:nth-child(4) { animation-delay: 0.2s; }
        .event-card:nth-child(5) { animation-delay: 0.25s; }

        .event-card:hover {
            border-color: rgba(15, 23, 42, 0.16);
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
            transform: translateY(-2px);
        }

        .event-content {
            display: grid;
            grid-template-columns: auto 1fr auto;
            gap: 24px;
            padding: 24px;
        }

        .event-date {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 80px;
            height: 80px;
            background: rgba(14, 17, 22, 0.04);
            border-radius: 12px;
            border: 1px solid var(--border);
        }

        .event-month {
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--muted);
        }

        .event-day {
            font-size: 32px;
            font-weight: 700;
            color: var(--ink);
            line-height: 1;
        }

        .event-details {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .event-header-row {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .event-status {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 4px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }

        .event-status.upcoming {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
        }

        .event-status.live {
            background: rgba(16, 185, 129, 0.1);
            color: var(--success);
        }

        .event-status.past {
            background: rgba(91, 100, 114, 0.1);
            color: var(--muted);
        }

        .event-title {
            font-size: 20px;
            font-weight: 700;
            color: var(--ink);
            margin: 0;
        }

        .event-description {
            font-size: 13px;
            color: var(--muted);
            line-height: 1.5;
        }

        .event-meta {
            display: flex;
            gap: 20px;
            margin-top: 8px;
        }

        .event-meta-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 13px;
            color: var(--muted);
        }

        .event-meta-item svg {
            width: 16px;
            height: 16px;
            stroke: currentColor;
        }

        .event-stats {
            display: flex;
            flex-direction: column;
            gap: 16px;
            padding-left: 24px;
            border-left: 1px solid var(--border);
        }

        .event-stat {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
        }

        .event-stat-label {
            font-size: 11px;
            color: var(--muted);
            text-transform: uppercase;
            letter-spacing: 0.05em;
            font-weight: 600;
        }

        .event-stat-value {
            font-size: 24px;
            font-weight: 700;
            color: var(--ink);
        }

        .event-actions {
            display: flex;
            gap: 8px;
            padding: 16px 24px;
            border-top: 1px solid var(--border);
            background: rgba(14, 17, 22, 0.02);
        }

        .event-btn {
            flex: 1;
            padding: 10px 16px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 180ms ease;
            border: 1px solid var(--border);
            background: #ffffff;
            color: var(--ink);
        }

        .event-btn:hover {
            background: rgba(14, 17, 22, 0.04);
        }

        @media (max-width: 1024px) {
            .page-header {
                flex-direction: column;
                align-items: flex-start;
                gap: 16px;
            }

            .event-content {
                grid-template-columns: 1fr;
                gap: 16px;
            }

            .event-stats {
                flex-direction: row;
                padding-left: 0;
                padding-top: 16px;
                border-left: none;
                border-top: 1px solid var(--border);
            }

            .event-stat {
                flex: 1;
                align-items: flex-start;
            }
        }
      `}</style>

      <div className="editorial-header">
        <span className="section-number">02</span>
        <div className="header-content">
          <h1 className="section-title">Events</h1>
          <p className="section-description">Create and manage events, experiences, and ticketing</p>
        </div>
        <ArrowFillButton
          btnText="Create Event"
          onClick={() => setShowCreateModal(true)}
        />
      </div>

      {/* Event Filters */}
      <div className="event-filters">
        <div className={`filter-tab ${activeFilter === 'all' ? 'active' : ''}`} onClick={() => setActiveFilter('all')}>All Events</div>
        <div className={`filter-tab ${activeFilter === 'upcoming' ? 'active' : ''}`} onClick={() => setActiveFilter('upcoming')}>Upcoming</div>
        <div className={`filter-tab ${activeFilter === 'live' ? 'active' : ''}`} onClick={() => setActiveFilter('live')}>Live</div>
        <div className={`filter-tab ${activeFilter === 'past' ? 'active' : ''}`} onClick={() => setActiveFilter('past')}>Past</div>
        <div className={`filter-tab ${activeFilter === 'draft' ? 'active' : ''}`} onClick={() => setActiveFilter('draft')}>Draft</div>
      </div>

      {/* Events List */}
      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--muted)' }}>
          Loading events...
        </div>
      ) : events.length === 0 ? (
        <div style={{ 
          background: '#ffffff', 
          padding: '60px 40px', 
          borderRadius: '16px', 
          border: '1px solid var(--border)', 
          textAlign: 'center' 
        }}>
          <h3 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px' }}>
            {activeFilter === 'all' ? 'No events yet' : `No ${activeFilter} events`}
          </h3>
          <p style={{ fontSize: '15px', color: 'var(--muted)', marginBottom: '24px' }}>
            Create your first event to start engaging with customers
          </p>
          <ArrowFillButton
            btnText="Create Event"
            onClick={() => setShowCreateModal(true)}
          />
        </div>
      ) : (
        <div className="events-list">
          {events.map((event: any) => {
            const status = getEventStatus(event);
            const dateInfo = formatDate(event.eventDate);
            return (
              <div key={event.id} className="event-card">
                <div className="event-content">
                  <div className="event-date">
                    <span className="event-month">{dateInfo.month}</span>
                    <span className="event-day">{dateInfo.day}</span>
                  </div>
                  <div className="event-details">
                    <div className="event-header-row">
                      <span className={`event-status ${status}`}>
                        {status === 'live' ? 'Live Now' : status.charAt(0).toUpperCase() + status.slice(1)}
                      </span>
                      <h3 className="event-title">{event.title}</h3>
                    </div>
                    <p className="event-description">
                      {event.description || 'No description provided'}
                    </p>
                    <div className="event-meta">
                      {event.location && (
                        <div className="event-meta-item">
                          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                            <circle cx="12" cy="10" r="3"/>
                          </svg>
                          <span>{event.location}</span>
                        </div>
                      )}
                      {event.ticketPrice && parseFloat(event.ticketPrice) > 0 && (
                        <div className="event-meta-item">
                          <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                            <path d="M12 2v20M2 12h20"/>
                          </svg>
                          <span>RD${parseFloat(event.ticketPrice).toFixed(0)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="event-stats">
                    <div className="event-stat">
                      <span className="event-stat-label">Capacity</span>
                      <span className="event-stat-value">{event.capacity || 'Unlimited'}</span>
                    </div>
                    {event.currentAttendees !== undefined && (
                      <div className="event-stat">
                        <span className="event-stat-label">Attending</span>
                        <span className="event-stat-value">{event.currentAttendees}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="event-actions">
                  <button className="event-btn" onClick={(e) => { 
                    e.stopPropagation();
                    setEditingEvent(null);
                    setFormData({
                      title: event.title,
                      description: event.description || '',
                      eventDate: event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 16) : '',
                      location: event.location || '',
                      capacity: event.capacity?.toString() || '',
                      ticketPrice: event.ticketPrice || '',
                      image: event.image || ''
                    });
                    setShowCreateModal(true);
                  }}>Ver Detalles</button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleEdit(event); }}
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
                    Editar
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(event.id); }}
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
            );
          })}
        </div>
      )}

      {(showCreateModal || editingEvent) && (
        <div className="modal-overlay" onClick={() => resetForm()}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit}>
              {/* Title (Full Width) */}
              <div className={`form-field full-width ${fieldErrors.title ? 'error' : ''}`}>
                <label>Event Title *</label>
                <input 
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({...formData, title: e.target.value});
                    if (fieldErrors.title) setFieldErrors({...fieldErrors, title: ''});
                  }}
                  placeholder="e.g., Weekend Brunch Special"
                />
                {fieldErrors.title && <div className="field-error">{fieldErrors.title}</div>}
              </div>

              {/* Description (Full Width) */}
              <div className={`form-field full-width ${fieldErrors.description ? 'error' : ''}`}>
                <label>Description</label>
                <textarea 
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({...formData, description: e.target.value});
                    if (fieldErrors.description) setFieldErrors({...fieldErrors, description: ''});
                  }}
                  placeholder="Describe your event..."
                />
                {fieldErrors.description && <div className="field-error">{fieldErrors.description}</div>}
              </div>

              {/* Two Column Row: Date & Location */}
              <div className="form-row">
                <div className={`form-field ${fieldErrors.eventDate ? 'error' : ''}`}>
                  <label>Event Date & Time *</label>
                  <input 
                    type="datetime-local"
                    required
                    value={formData.eventDate}
                    onChange={(e) => {
                      setFormData({...formData, eventDate: e.target.value});
                      if (fieldErrors.eventDate) setFieldErrors({...fieldErrors, eventDate: ''});
                    }}
                  />
                  {fieldErrors.eventDate && <div className="field-error">{fieldErrors.eventDate}</div>}
                </div>
                <div className="form-field">
                  <label>Location</label>
                  <input 
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="e.g., Main Dining Room"
                  />
                </div>
              </div>

              {/* Two Column Row: Capacity & Price */}
              <div className="form-row">
                <div className={`form-field ${fieldErrors.capacity ? 'error' : ''}`}>
                  <label>Capacity</label>
                  <input 
                    type="number"
                    value={formData.capacity}
                    onChange={(e) => {
                      setFormData({...formData, capacity: e.target.value});
                      if (fieldErrors.capacity) setFieldErrors({...fieldErrors, capacity: ''});
                    }}
                    placeholder="e.g., 50"
                    min="1"
                  />
                  {fieldErrors.capacity && <div className="field-error">{fieldErrors.capacity}</div>}
                  <small>Leave empty for unlimited</small>
                </div>
                <div className={`form-field ${fieldErrors.ticketPrice ? 'error' : ''}`}>
                  <label>Ticket Price (RD$)</label>
                  <input 
                    type="number"
                    value={formData.ticketPrice}
                    onChange={(e) => {
                      setFormData({...formData, ticketPrice: e.target.value});
                      if (fieldErrors.ticketPrice) setFieldErrors({...fieldErrors, ticketPrice: ''});
                    }}
                    placeholder="e.g., 1500"
                    min="0"
                    step="0.01"
                  />
                  {fieldErrors.ticketPrice && <div className="field-error">{fieldErrors.ticketPrice}</div>}
                  <small>0 for free events</small>
                </div>
              </div>

              {/* Image Upload (Full Width with Drag & Drop) */}
              <div className="form-field full-width">
                <label>Cover Image</label>
                {!formData.image ? (
                  <>
                    <input 
                      type="file"
                      id="event-image-upload"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                    <div 
                      className={`upload-zone ${isDragging ? 'drag-over' : ''}`}
                      onClick={() => document.getElementById('event-image-upload')?.click()}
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
                    <img src={formData.image} alt="Event preview" />
                    <div className="image-preview-actions">
                      <button 
                        type="button" 
                        className="image-preview-btn"
                        onClick={() => document.getElementById('event-image-upload')?.click()}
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
                      id="event-image-upload"
                      accept="image/*"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                    />
                  </div>
                )}
                <small>Opcional - agrega una imagen para tu evento</small>
              </div>

              {/* Modal Actions */}
              <div className="modal-actions">
                <button 
                  type="button"
                  className="modal-btn" 
                  onClick={() => resetForm()}
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="modal-btn modal-btn-primary"
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {(createMutation.isPending || updateMutation.isPending) 
                    ? (editingEvent ? 'Updating...' : 'Creating...') 
                    : (editingEvent ? 'Update Event' : 'Create Event')
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OLD HARDCODED EVENTS - REMOVED */}
      <div style={{ display: 'none' }}>
        {/* Live Event */}
        <div className="event-card">
          <div className="event-content">
            <div className="event-date">
              <span className="event-month">Aug</span>
              <span className="event-day">30</span>
            </div>
            <div className="event-details">
              <div className="event-header-row">
                <span className="event-status live">Live Now</span>
                <h3 className="event-title">Weekend Brunch Special</h3>
              </div>
              <p className="event-description">
                Unlimited brunch buffet with live music. TAPP members get complimentary mimosas and 2X points on all purchases.
              </p>
              <div className="event-meta">
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 6v6l4 2"/>
                  </svg>
                  <span>10:00 AM - 3:00 PM</span>
                </div>
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <path d="M12 2v20M2 12h20"/>
                  </svg>
                  <span>RD$1,500/person</span>
                </div>
              </div>
            </div>
            <div className="event-stats">
              <div className="event-stat">
                <span className="event-stat-label">Attending</span>
                <span className="event-stat-value">127</span>
              </div>
              <div className="event-stat">
                <span className="event-stat-label">Revenue</span>
                <span className="event-stat-value">RD$190K</span>
              </div>
            </div>
          </div>
          <div className="event-actions">
            <button className="event-btn">View Details</button>
            <button className="event-btn">Manage Tickets</button>
            <button className="event-btn">Edit</button>
          </div>
        </div>

        {/* Upcoming Event */}
        <div className="event-card">
          <div className="event-content">
            <div className="event-date">
              <span className="event-month">Sep</span>
              <span className="event-day">05</span>
            </div>
            <div className="event-details">
              <div className="event-header-row">
                <span className="event-status upcoming">Upcoming</span>
                <h3 className="event-title">Wine Tasting Night</h3>
              </div>
              <p className="event-description">
                Premium wine selection from local vineyards. Includes 5-course pairing menu and sommelier guide. Limited to 50 seats.
              </p>
              <div className="event-meta">
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 6v6l4 2"/>
                  </svg>
                  <span>7:00 PM - 11:00 PM</span>
                </div>
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <path d="M12 2v20M2 12h20"/>
                  </svg>
                  <span>RD$2,800/person</span>
                </div>
              </div>
            </div>
            <div className="event-stats">
              <div className="event-stat">
                <span className="event-stat-label">Tickets Sold</span>
                <span className="event-stat-value">38/50</span>
              </div>
              <div className="event-stat">
                <span className="event-stat-label">Revenue</span>
                <span className="event-stat-value">RD$106K</span>
              </div>
            </div>
          </div>
          <div className="event-actions">
            <button className="event-btn">View Details</button>
            <button className="event-btn">Manage Tickets</button>
            <button className="event-btn">Edit</button>
          </div>
        </div>

        {/* Past Event */}
        <div className="event-card">
          <div className="event-content">
            <div className="event-date">
              <span className="event-month">Aug</span>
              <span className="event-day">22</span>
            </div>
            <div className="event-details">
              <div className="event-header-row">
                <span className="event-status past">Past</span>
                <h3 className="event-title">Live Jazz Thursday</h3>
              </div>
              <p className="event-description">
                Smooth jazz performances by local artists. Signature cocktails and tapas menu available all night.
              </p>
              <div className="event-meta">
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 6v6l4 2"/>
                  </svg>
                  <span>8:00 PM - 12:00 AM</span>
                </div>
                <div className="event-meta-item">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                    <path d="M12 2v20M2 12h20"/>
                  </svg>
                  <span>RD$800/person</span>
                </div>
              </div>
            </div>
            <div className="event-stats">
              <div className="event-stat">
                <span className="event-stat-label">Attended</span>
                <span className="event-stat-value">89</span>
              </div>
              <div className="event-stat">
                <span className="event-stat-label">Revenue</span>
                <span className="event-stat-value">RD$71K</span>
              </div>
            </div>
          </div>
          <div className="event-actions">
            <button className="event-btn">View Report</button>
            <button className="event-btn">Customer Feedback</button>
            <button className="event-btn">Duplicate Event</button>
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
