import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';
import ArrowFillButton from '../../components/ui/ArrowFillButton';

export default function BusinessPerks() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPerk, setEditingPerk] = useState<any>(null);
  const [imageInputType, setImageInputType] = useState<'url' | 'upload'>('url');
  const [isDragging, setIsDragging] = useState(false);
  const [formData, setFormData] = useState({
    type: 'discount',
    title: '',
    description: '',
    value: '',
    image: '',
    validFrom: '',
    validUntil: '',
    maxRedemptions: ''
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Fetch real perks from database
  const { data: perksData, isLoading } = useQuery({
    queryKey: ['businessPerks'],
    queryFn: async () => {
      const res = await fetch('/api/merchant/perks', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error('Failed to fetch perks');
      return res.json();
    },
    refetchOnWindowFocus: false,
    staleTime: 60000,
  });

  const perks = perksData?.perks || [];

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      // Prepare data - convert empty strings to null/undefined
      const perkData: any = {
        type: data.type,
        title: data.title,
        description: data.description || undefined,
        value: data.value,
      };
      
      // Solo agregar image si tiene valor
      if (data.image && data.image.trim()) {
        perkData.image = data.image;
      }
      
      // Solo agregar fechas si ambas tienen valor
      if (data.validFrom && data.validFrom.trim() && data.validUntil && data.validUntil.trim()) {
        perkData.validFrom = data.validFrom;
        perkData.validUntil = data.validUntil;
      }
      
      // Solo agregar maxRedemptions si tiene valor
      if (data.maxRedemptions && data.maxRedemptions.trim()) {
        perkData.maxRedemptions = parseInt(data.maxRedemptions);
      }
      
      const res = await fetch('/api/merchant/perks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(perkData)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        console.error('Perk creation error:', errorData);
        throw new Error(errorData.error || 'Failed to create perk');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessPerks'] });
      setShowCreateModal(false);
      setFormData({ 
        type: 'discount', 
        title: '', 
        description: '', 
        value: '', 
        image: '',
        validFrom: '',
        validUntil: '',
        maxRedemptions: ''
      });
    },
    onError: (error: any) => {
      let userMessage = 'Ocurrió un error al crear el perk. Por favor intenta de nuevo.';
      
      if (error.message.includes('Unauthorized')) {
        userMessage = 'Tu sesión ha expirado. Por favor inicia sesión de nuevo.';
      } else if (error.message.includes('Missing required fields')) {
        userMessage = 'Faltan campos requeridos. Por favor completa todos los campos marcados con *.';
      } else if (error.message.includes('pattern') || error.message.includes('url')) {
        userMessage = 'Algunos datos no tienen el formato correcto. Verifica que las fechas sean válidas.';
      } else {
        userMessage = `Error: ${error.message}`;
      }
      
      alert(userMessage);
    }
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: typeof formData }) => {
      // Prepare data similar to create
      const perkData: any = {
        type: data.type,
        title: data.title,
        description: data.description || undefined,
        value: String(data.value),
        image: data.image || undefined,
        validFrom: typeof data.validFrom === 'string' ? new Date(data.validFrom) : data.validFrom,
        validUntil: typeof data.validUntil === 'string' ? new Date(data.validUntil) : data.validUntil,
        maxRedemptions: data.maxRedemptions ? parseInt(data.maxRedemptions) : undefined
      };
      
      const res = await fetch(`/api/merchant/perks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(perkData)
      });
      
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update perk');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessPerks'] });
      setEditingPerk(null);
      setFormData({ 
        type: 'discount', 
        title: '', 
        description: '', 
        value: '', 
        image: '',
        validFrom: '',
        validUntil: '',
        maxRedemptions: ''
      });
    },
    onError: (error: any) => {
      let userMessage = 'Ocurrió un error al actualizar el perk. Por favor intenta de nuevo.';
      
      if (error.message.includes('Unauthorized')) {
        userMessage = 'Tu sesión ha expirado. Por favor inicia sesión de nuevo.';
      } else if (error.message.includes('Missing required fields')) {
        userMessage = 'Faltan campos requeridos. Por favor completa todos los campos marcados con *.';
      } else if (error.message.includes('pattern') || error.message.includes('url')) {
        userMessage = 'Algunos datos no tienen el formato correcto. Verifica que las fechas sean válidas.';
      }
      
      alert(userMessage);
    }
  });

  const handleEdit = (perk: any) => {
    setEditingPerk(perk);
    setFormData({
      type: perk.type,
      title: perk.title,
      description: perk.description || '',
      value: perk.value,
      image: perk.image || '',
      validFrom: perk.validFrom ? new Date(perk.validFrom).toISOString().slice(0, 16) : '',
      validUntil: perk.validUntil ? new Date(perk.validUntil).toISOString().slice(0, 16) : '',
      maxRedemptions: perk.maxRedemptions?.toString() || ''
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validación clara en lenguaje llano
    const errors: string[] = [];
    
    if (!formData.title.trim()) {
      errors.push('El título del perk es obligatorio');
    } else if (formData.title.length < 3) {
      errors.push('El título debe tener al menos 3 caracteres');
    }
    
    if (!formData.description.trim()) {
      errors.push('La descripción del perk es obligatoria');
    }
    
    if (!formData.value.trim()) {
      errors.push('El valor o descuento es obligatorio');
    }
    
    if (formData.validFrom && formData.validUntil) {
      const fromDate = new Date(formData.validFrom);
      const untilDate = new Date(formData.validUntil);
      
      if (isNaN(fromDate.getTime())) {
        errors.push('La fecha inicial no es válida');
      } else if (isNaN(untilDate.getTime())) {
        errors.push('La fecha final no es válida');
      } else if (untilDate <= fromDate) {
        errors.push('La fecha final debe ser después de la fecha inicial');
      }
    } else if (formData.validFrom || formData.validUntil) {
      errors.push('Si estableces una fecha, debes llenar ambas (inicio y fin)');
    }
    
    if (formData.maxRedemptions && formData.maxRedemptions.trim()) {
      const maxNum = parseInt(formData.maxRedemptions);
      if (isNaN(maxNum) || maxNum < 1) {
        errors.push('El número máximo de usos debe ser un número mayor a 0');
      }
    }
    
    if (errors.length > 0) {
      alert('Por favor corrige los siguientes errores:\n\n' + errors.join('\n'));
      return;
    }
    
    if (editingPerk) {
      updateMutation.mutate({ id: editingPerk.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const resetForm = () => {
    setEditingPerk(null);
    setShowCreateModal(false);
    setFormData({ 
      type: 'discount', 
      title: '', 
      description: '', 
      value: '', 
      image: '',
      validFrom: '',
      validUntil: '',
      maxRedemptions: ''
    });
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
    
    const file = e.dataTransfer.files[0];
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

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/merchant/perks/${id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Failed to delete perk');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessPerks'] });
    }
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this perk?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <BusinessLayout activeSection="perks">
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

        .editorial-header {
            display: flex;
            align-items: flex-start;
            gap: 20px;
            margin-bottom: 40px;
            padding-bottom: 32px;
            border-bottom: 1px solid var(--border);
            animation: slideIn 0.3s ease;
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

        .editorial-header > button {
            margin-top: 8px;
            margin-right: 20px;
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

        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 14px 28px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 180ms ease;
            border: 1px solid var(--border);
            background: #ffffff;
            color: var(--ink);
            min-width: 160px;
            justify-content: center;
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

        .empty-state {
            background: #f8f9fa;
            padding: 100px 60px;
            border-radius: 14px;
            border: 1px solid var(--border);
            text-align: center;
            margin-top: 80px;
            max-width: 100%;
            margin-left: auto;
            margin-right: auto;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.5s ease;
            animation-delay: 0.2s;
            animation-fill-mode: both;
        }

        .empty-state h3 {
            font-size: 24px;
            font-weight: 700;
            color: var(--ink);
            margin-bottom: 12px;
        }

        .empty-state p {
            font-size: 15px;
            color: var(--muted);
            margin-bottom: 32px;
        }

        .perks-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(450px, 1fr));
            gap: 24px;
            width: 100%;
            animation: fadeIn 0.5s ease;
            animation-delay: 0.2s;
            animation-fill-mode: both;
        }

        @media (max-width: 1400px) {
            .perks-grid {
                grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
            }
        }

        @media (max-width: 1024px) {
            .perks-grid {
                grid-template-columns: 1fr;
            }
        }

        .perk-card {
            background: #ffffff;
            padding: 24px;
            border-radius: 14px;
            border: 1px solid rgba(0, 0, 0, 0.08);
            transition: all 200ms ease;
            display: flex;
            flex-direction: column;
            animation: fadeIn 0.4s ease;
            animation-fill-mode: both;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
        }

        .perk-card:nth-child(1) { animation-delay: 0.05s; }
        .perk-card:nth-child(2) { animation-delay: 0.1s; }
        .perk-card:nth-child(3) { animation-delay: 0.15s; }
        .perk-card:nth-child(4) { animation-delay: 0.2s; }
        .perk-card:nth-child(5) { animation-delay: 0.25s; }
        .perk-card:nth-child(6) { animation-delay: 0.3s; }

        .perk-card:hover {
            border-color: rgba(14, 17, 22, 0.2);
            transform: translateY(-6px);
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
        }

        .perk-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            margin-bottom: 20px;
        }

        .perk-type {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 14px;
            background: rgba(14, 17, 22, 0.04);
            border-radius: 8px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--muted);
        }

        .perk-type.discount {
            background: rgba(16, 185, 129, 0.1);
            color: var(--success);
        }

        .perk-type.cashback {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
        }

        .perk-type.points {
            background: rgba(168, 85, 247, 0.1);
            color: #a855f7;
        }

        .perk-title {
            font-size: 16px;
            font-weight: 600;
            color: var(--ink);
            margin-bottom: 8px;
            line-height: 1.4;
        }

        .perk-description {
            font-size: 13px;
            color: var(--muted);
            line-height: 1.6;
            margin-bottom: 16px;
            flex: 1;
        }

        .perk-value {
            font-size: 28px;
            font-weight: 700;
            color: var(--ink);
            margin-bottom: 6px;
            display: flex;
            align-items: baseline;
            gap: 8px;
        }

        .perk-value-suffix {
            font-size: 16px;
            font-weight: 600;
            color: var(--muted);
        }

        .perk-dates {
            font-size: 12px;
            color: var(--muted);
            margin-top: 16px;
            padding-top: 16px;
            border-top: 1px solid rgba(0, 0, 0, 0.06);
        }

        .perk-actions {
            display: flex;
            gap: 8px;
            margin-top: 20px;
        }

        .perk-btn {
            flex: 1;
            padding: 10px 16px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            transition: all 180ms ease;
            border: 1px solid var(--border);
            background: transparent;
            color: var(--ink);
            text-align: center;
        }

        .perk-btn:hover {
            background: rgba(14, 17, 22, 0.04);
        }

        .perk-btn-primary {
            background: var(--ink);
            color: #ffffff;
            border-color: var(--ink);
        }

        .perk-btn-danger {
            color: var(--error);
            border-color: var(--error);
        }

        .perk-btn-danger:hover {
            background: rgba(239, 68, 68, 0.1);
        }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
          animation: fadeIn 0.2s ease;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          background: #ffffff;
          padding: 40px;
          border-radius: 14px;
          max-width: 900px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          animation: slideIn 0.3s ease;
        }

        .modal-header {
          margin-bottom: 32px;
          padding-bottom: 24px;
          border-bottom: 1px solid var(--border);
        }

        .modal-title {
          font-size: 28px;
          font-weight: 600;
          color: var(--ink);
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 24px;
        }

        .form-row.single {
          grid-template-columns: 1fr;
        }

        .form-field {
          display: flex;
          flex-direction: column;
        }

        .form-field label {
          display: block;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 10px;
          color: var(--ink);
        }

        .form-field input,
        .form-field select,
        .form-field textarea {
          width: 100%;
          padding: 14px 16px;
          border: 1px solid var(--border);
          border-radius: 10px;
          font-size: 13px;
          font-family: 'Inter', sans-serif;
          transition: all 200ms ease;
          background: #ffffff;
        }

        .form-field input:hover,
        .form-field select:hover,
        .form-field textarea:hover {
          border-color: rgba(15, 23, 42, 0.16);
        }

        .form-field input:focus,
        .form-field select:focus,
        .form-field textarea:focus {
          outline: none;
          border-color: var(--ink);
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.05);
        }

        .form-field select {
          cursor: pointer;
          appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%235b6472' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 16px center;
          padding-right: 40px;
        }

        .form-field textarea {
          resize: vertical;
          min-height: 100px;
        }

        .form-field small {
          font-size: 12px;
          color: var(--muted);
          margin-top: 6px;
        }

        /* File Upload Zone */
        .upload-zone {
          border: 2px dashed var(--border);
          border-radius: 12px;
          padding: 24px;
          text-align: center;
          background: rgba(14, 17, 22, 0.02);
          transition: all 200ms ease;
          cursor: pointer;
        }

        .upload-zone:hover,
        .upload-zone.drag-over {
          border-color: var(--ink);
          background: rgba(14, 17, 22, 0.04);
        }

        .upload-zone-icon {
          width: 48px;
          height: 48px;
          margin: 0 auto 16px;
          color: var(--muted);
        }

        .upload-zone-text {
          font-size: 13px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 4px;
        }

        .upload-zone-hint {
          font-size: 13px;
          color: var(--muted);
        }

        .image-preview {
          position: relative;
          width: 100%;
          border-radius: 10px;
          overflow: hidden;
          margin-top: 16px;
          border: 1px solid var(--border);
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
          padding: 8px 12px;
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid var(--border);
          border-radius: 8px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 150ms ease;
        }

        .image-preview-btn:hover {
          background: #ffffff;
          transform: scale(1.05);
        }

        .image-preview-btn.delete {
          color: var(--error);
        }

        /* Modal Actions */
        .modal-actions {
          display: flex;
          gap: 20px;
          justify-content: flex-end;
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid var(--border);
        }

        .modal-btn {
          padding: 12px 28px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 200ms ease;
          border: 1px solid var(--border);
          background: #ffffff;
          color: var(--ink);
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .modal-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }

        .modal-btn-primary {
          background: var(--ink);
          color: #ffffff;
          border-color: var(--ink);
          padding: 12px 36px;
          min-width: 160px;
        }
          border-color: var(--ink);
        }

        .modal-btn-primary:hover {
          background: #1a1f28;
          box-shadow: 0 4px 12px rgba(14, 17, 22, 0.2);
        }

        .modal-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
        }

        @media (max-width: 768px) {
          .modal-content {
            padding: 24px;
          }

          .form-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="editorial-header">
        <span className="section-number">01</span>
        <div className="header-content">
          <h1 className="section-title">Perks & Discounts</h1>
          <p className="section-description">Manage cashback rates, discounts, and rewards for your customers</p>
        </div>
        <ArrowFillButton
          btnText="Create New Perk"
          onClick={() => setShowCreateModal(true)}
        />
      </div>

      {isLoading ? (
        <div className="empty-state">
          <p>Loading your perks...</p>
        </div>
      ) : perks.length === 0 ? (
        <div className="empty-state">
          <h3>No perks created yet</h3>
          <p>Create your first perk to start rewarding your customers</p>
          <ArrowFillButton
            btnText="Create Your First Perk"
            onClick={() => setShowCreateModal(true)}
          />
        </div>
      ) : (
        <div className="perks-grid">
          {perks.map((perk: any) => (
            <div key={perk.id} className="perk-card">
              <div className="perk-header">
                <span className={`perk-type ${perk.type}`}>{perk.type}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '8px' }}>
                <div className="perk-value">
                  {perk.value}
                  <span className="perk-value-suffix">
                    {perk.type === 'points' ? 'pts' : '%'}
                  </span>
                </div>
              </div>
              <h3 className="perk-title">{perk.title}</h3>
              <p className="perk-description">{perk.description || 'No description'}</p>
              <div className="perk-dates">
                Válido hasta: {new Date(perk.validUntil).toLocaleDateString('es-ES', { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                })}
              </div>
              <div className="perk-actions">
                <button 
                  onClick={() => handleEdit(perk)}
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
                  onClick={() => handleDelete(perk.id)}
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

      {(showCreateModal || editingPerk) && (
        <div className="modal-overlay" onClick={() => resetForm()}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingPerk ? 'Edit Perk' : 'Create New Perk'}
              </h2>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-field">
                  <label>Type</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                  >
                    <option value="discount">Discount (%)</option>
                    <option value="cashback">Cashback (%)</option>
                    <option value="points">Points</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Value * {formData.type === 'points' ? '(points)' : '(%)'}</label>
                  <input 
                    type="number"
                    required
                    value={formData.value}
                    onChange={(e) => setFormData({...formData, value: e.target.value})}
                    placeholder={formData.type === 'points' ? '100' : '20'}
                    min="0"
                    max={formData.type === 'points' ? undefined : 100}
                    step={formData.type === 'points' ? '1' : '0.1'}
                  />
                </div>
              </div>

              <div className="form-row single">
                <div className="form-field">
                  <label>Title *</label>
                  <input 
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="e.g., 20% Off All Items"
                  />
                </div>
              </div>

              <div className="form-row single">
                <div className="form-field">
                  <label>Description</label>
                  <textarea 
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Describe this perk..."
                  />
                </div>
              </div>

              <div className="form-row single">
                <div className="form-field">
                  <label>Image</label>
                  
                  {!formData.image ? (
                    <div
                      className={`upload-zone ${isDragging ? 'drag-over' : ''}`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById('perk-image-upload')?.click()}
                    >
                      <svg className="upload-zone-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/>
                        <line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <div className="upload-zone-text">Arrastra una imagen aquí</div>
                      <div className="upload-zone-hint">o haz clic para seleccionar un archivo</div>
                      <input 
                        id="perk-image-upload"
                        type="file" 
                        accept="image/*" 
                        onChange={handleImageUpload}
                        style={{ display: 'none' }}
                      />
                    </div>
                  ) : (
                    <div className="image-preview">
                      <img src={formData.image} alt="Preview" />
                      <div className="image-preview-actions">
                        <label className="image-preview-btn">
                          Cambiar
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleImageUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                        <button 
                          type="button"
                          className="image-preview-btn delete" 
                          onClick={handleRemoveImage}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  )}
                  <small>Opcional - agrega una imagen para este perk</small>
                </div>
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Valid From *</label>
                  <input 
                    type="datetime-local"
                    required
                    value={formData.validFrom}
                    onChange={(e) => setFormData({...formData, validFrom: e.target.value})}
                  />
                </div>

                <div className="form-field">
                  <label>Valid Until *</label>
                  <input 
                    type="datetime-local"
                    required
                    value={formData.validUntil}
                    onChange={(e) => setFormData({...formData, validUntil: e.target.value})}
                  />
                </div>
              </div>

              <div className="form-row single">
                <div className="form-field">
                  <label>Max Redemptions</label>
                  <input 
                    type="number"
                    value={formData.maxRedemptions}
                    onChange={(e) => setFormData({...formData, maxRedemptions: e.target.value})}
                    placeholder="e.g., 100"
                    min="1"
                  />
                  <small>Leave empty for unlimited redemptions</small>
                </div>
              </div>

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
                    ? (editingPerk ? 'Updating...' : 'Creating...') 
                    : (editingPerk ? 'Update Perk' : 'Create Perk')
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </BusinessLayout>
  );
}
