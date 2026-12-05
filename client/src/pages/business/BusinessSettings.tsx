import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';

export default function BusinessSettings() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  // Expandable sections state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showPrivacySettings, setShowPrivacySettings] = useState(false);
  
  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Privacy toggles state
  const [hideGlobally, setHideGlobally] = useState(false);
  const [requestDeletion, setRequestDeletion] = useState(false);

  // Business form state
  const [businessForm, setBusinessForm] = useState({
    businessName: '',
    ownerName: '',
    category: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    logo: '',
    discountPercentage: ''
  });

  // Fetch business data
  const { data: businessData, isLoading } = useQuery({
    queryKey: ['businessSettings'],
    queryFn: async () => {
      const res = await fetch('/api/merchant/settings', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error('Failed to fetch business settings');
      const data = await res.json();
      
      // Populate form with fetched data
      if (data.establishment) {
        setBusinessForm({
          businessName: data.establishment.businessName || '',
          ownerName: data.establishment.ownerName || '',
          category: data.establishment.category || '',
          phone: data.establishment.phone || '',
          email: data.establishment.email || '',
          address: data.establishment.address || '',
          city: data.establishment.city || '',
          logo: data.establishment.logo || '',
          discountPercentage: data.establishment.discountPercentage?.toString() || ''
        });
      }
      
      return data;
    }
  });

  // Update business settings mutation
  const updateBusinessMutation = useMutation({
    mutationFn: async (data: typeof businessForm) => {
      const res = await fetch('/api/merchant/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to update settings');
      }
      
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessSettings'] });
      queryClient.invalidateQueries({ queryKey: ['businessUser'] });
      alert('Business settings updated successfully!');
    },
    onError: (error: any) => {
      alert(`Error: ${error.message}`);
    }
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: typeof passwordForm) => {
      if (data.newPassword !== data.confirmPassword) {
        throw new Error('Las contraseñas no coinciden');
      }
      
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword
        })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to change password');
      }
      
      return res.json();
    },
    onSuccess: () => {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordChange(false);
      alert('Contraseña cambiada exitosamente!');
    },
    onError: (error: any) => {
      alert(`Error: ${error.message}`);
    }
  });

  const handleBusinessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessMutation.mutate(businessForm);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    changePasswordMutation.mutate(passwordForm);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBusinessForm({...businessForm, logo: reader.result as string});
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteLogo = () => {
    setBusinessForm({...businessForm, logo: ''});
  };

  return (
    <BusinessLayout activeSection="settings">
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

        .settings-container {
          width: 100%;
          max-width: 100%;
          animation: fadeIn 0.4s ease;
        }

        .editorial-header {
          display: flex;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 48px;
          padding-bottom: 32px;
          border-bottom: 1px solid var(--border);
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
          color: var(--ink);
          margin-bottom: 8px;
          letter-spacing: -0.5px;
        }

        .section-description {
          font-size: 15px;
          color: var(--muted);
          line-height: 1.6;
        }

        .settings-section {
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid var(--border);
          padding: 40px;
          margin-bottom: 32px;
          animation: fadeIn 0.5s ease;
          animation-fill-mode: both;
        }

        .settings-section:nth-child(2) {
          animation-delay: 0.1s;
        }

        .settings-section:nth-child(3) {
          animation-delay: 0.2s;
        }

        .settings-section-title {
          font-size: 20px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 32px;
          padding-bottom: 20px;
          border-bottom: 1px solid var(--border);
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 24px;
        }

        .form-group {
          display: flex;
          flex-direction: column;
        }

        .form-group.full-width {
          grid-column: 1 / -1;
        }

        .form-label {
          font-size: 14px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 10px;
        }

        .form-input,
        .form-select {
          padding: 14px 16px;
          border: 1px solid var(--border);
          border-radius: 10px;
          font-size: 14px;
          font-family: 'Inter', sans-serif;
          transition: all 200ms ease;
          background: #ffffff;
        }

        .form-input:hover,
        .form-select:hover {
          border-color: rgba(15, 23, 42, 0.16);
        }

        .form-input:focus,
        .form-select:focus {
          outline: none;
          border-color: var(--ink);
          box-shadow: 0 0 0 3px rgba(14, 17, 22, 0.05);
        }

        .form-actions {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          margin-top: 32px;
          padding-top: 32px;
          border-top: 1px solid var(--border);
        }

        .btn {
          padding: 14px 28px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 200ms ease;
          border: 1px solid var(--border);
          background: #ffffff;
          color: var(--ink);
        }

        .btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }

        .btn-primary {
          background: var(--ink);
          color: #ffffff;
          border-color: var(--ink);
        }

        .btn-primary:hover {
          background: #1a1f28;
          box-shadow: 0 4px 12px rgba(14, 17, 22, 0.2);
        }

        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
        }

        /* Image Upload Area */
        .logo-upload-area {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .logo-preview {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 24px;
          background: rgba(14, 17, 22, 0.02);
          border-radius: 12px;
          border: 1px solid var(--border);
          transition: all 200ms ease;
        }

        .logo-preview:hover {
          background: rgba(14, 17, 22, 0.03);
        }

        .logo-preview img {
          width: 100px;
          height: 100px;
          object-fit: cover;
          border-radius: 10px;
          border: 1px solid var(--border);
        }

        .logo-preview-actions {
          display: flex;
          gap: 10px;
        }

        .logo-upload-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 16px 24px;
          border: 2px dashed var(--border);
          border-radius: 12px;
          background: rgba(14, 17, 22, 0.02);
          color: var(--muted);
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 200ms ease;
        }

        .logo-upload-button:hover {
          border-color: var(--ink);
          background: rgba(14, 17, 22, 0.04);
          color: var(--ink);
          transform: translateY(-2px);
        }

        .logo-upload-button svg {
          width: 20px;
          height: 20px;
          stroke: currentColor;
        }

        /* Expandable Sections */
        .expandable-section {
          margin-bottom: 16px;
        }

        .expandable-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
          background: rgba(14, 17, 22, 0.02);
          border: 1px solid var(--border);
          border-radius: 12px;
          cursor: pointer;
          transition: all 200ms ease;
        }

        .expandable-header:hover {
          background: rgba(14, 17, 22, 0.04);
          border-color: rgba(15, 23, 42, 0.16);
          transform: translateX(4px);
        }

        .expandable-title {
          font-size: 15px;
          font-weight: 600;
          color: var(--ink);
        }

        .expandable-icon {
          width: 20px;
          height: 20px;
          transition: transform 250ms ease;
        }

        .expandable-icon.open {
          transform: rotate(180deg);
        }

        .expandable-content {
          padding: 28px 24px;
          border: 1px solid var(--border);
          border-top: none;
          border-radius: 0 0 12px 12px;
          background: #ffffff;
          animation: fadeIn 0.3s ease;
        }

        /* Toggle Switch */
        .toggle-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 0;
        }

        .toggle-item:not(:last-child) {
          border-bottom: 1px solid var(--border);
        }

        .toggle-info {
          flex: 1;
        }

        .toggle-label {
          font-size: 15px;
          font-weight: 600;
          color: var(--ink);
          margin-bottom: 6px;
        }

        .toggle-description {
          font-size: 13px;
          color: var(--muted);
          line-height: 1.6;
        }

        .toggle-switch {
          position: relative;
          width: 52px;
          height: 30px;
          background: #cbd5e1;
          border-radius: 15px;
          cursor: pointer;
          transition: background 250ms ease;
        }

        .toggle-switch:hover {
          background: #b0bac9;
        }

        .toggle-switch.active {
          background: #3b82f6;
        }

        .toggle-switch.active:hover {
          background: #2563eb;
        }

        .toggle-switch.danger.active {
          background: #ef4444;
        }

        .toggle-switch.danger.active:hover {
          background: #dc2626;
        }

        .toggle-knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 24px;
          height: 24px;
          background: #ffffff;
          border-radius: 50%;
          transition: transform 250ms ease;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15);
        }

        .toggle-switch.active .toggle-knob {
          transform: translateX(22px);
        }

        @media (max-width: 1024px) {
          .form-grid {
            grid-template-columns: 1fr;
          }

          .settings-section {
            padding: 32px 24px;
          }
        }

        @media (max-width: 768px) {
          .settings-container {
            padding: 0;
          }

          .settings-section {
            padding: 24px 20px;
          }
        }
      `}</style>

      <div className="settings-container">
        <div className="editorial-header">
          <span className="section-number">08</span>
          <div className="header-content">
            <h1 className="section-title">Configuración</h1>
            <p className="section-description">Gestiona la información y ajustes de tu negocio</p>
          </div>
        </div>

        {/* Business Information */}
        <div className="settings-section">
          <h2 className="settings-section-title">Información del Negocio</h2>
          
          {isLoading ? (
            <p style={{ color: 'var(--muted)' }}>Cargando configuración...</p>
          ) : (
            <form onSubmit={handleBusinessSubmit}>
              {/* Logo Upload */}
              <div className="form-group full-width">
                <label className="form-label">Logo del Negocio</label>
                <div className="logo-upload-area">
                  {businessForm.logo ? (
                    <div className="logo-preview">
                      <img src={businessForm.logo} alt="Logo" />
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>Logo actual</p>
                        <p style={{ fontSize: '12px', color: 'var(--muted)' }}>Haz clic en "Cambiar" para actualizar</p>
                      </div>
                      <div className="logo-preview-actions">
                        <label className="btn">
                          Cambiar
                          <input 
                            type="file" 
                            accept="image/*" 
                            onChange={handleLogoUpload}
                            style={{ display: 'none' }}
                          />
                        </label>
                        <button type="button" className="btn" onClick={handleDeleteLogo} style={{ color: 'var(--error)' }}>
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="logo-upload-button">
                      <svg viewBox="0 0 24 24" fill="none" strokeWidth="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="17 8 12 3 7 8"/>
                        <line x1="12" y1="3" x2="12" y2="15"/>
                      </svg>
                      <span>Subir Logo</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleLogoUpload}
                        style={{ display: 'none' }}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="form-grid" style={{ marginTop: '24px' }}>
                <div className="form-group">
                  <label className="form-label">Nombre del Negocio</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={businessForm.businessName}
                    onChange={(e) => setBusinessForm({...businessForm, businessName: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Nombre del Dueño</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={businessForm.ownerName}
                    onChange={(e) => setBusinessForm({...businessForm, ownerName: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Categoría</label>
                  <select
                    className="form-select"
                    value={businessForm.category}
                    onChange={(e) => setBusinessForm({...businessForm, category: e.target.value})}
                    required
                  >
                    <option value="">Seleccionar categoría</option>
                    <option value="restaurant">Restaurante</option>
                    <option value="retail">Retail</option>
                    <option value="services">Servicios</option>
                    <option value="entertainment">Entretenimiento</option>
                    <option value="health">Salud</option>
                    <option value="education">Educación</option>
                    <option value="other">Otro</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Teléfono</label>
                  <input 
                    type="tel"
                    className="form-input"
                    value={businessForm.phone}
                    onChange={(e) => setBusinessForm({...businessForm, phone: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={businessForm.email}
                    onChange={(e) => setBusinessForm({...businessForm, email: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Ciudad</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={businessForm.city}
                    onChange={(e) => setBusinessForm({...businessForm, city: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Dirección</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={businessForm.address}
                    onChange={(e) => setBusinessForm({...businessForm, address: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Descuento Base (%)</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={businessForm.discountPercentage}
                    onChange={(e) => setBusinessForm({...businessForm, discountPercentage: e.target.value})}
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={updateBusinessMutation.isPending}>
                  {updateBusinessMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Account Settings */}
        <div className="settings-section">
          <h2 className="settings-section-title">Configuración de Cuenta</h2>

          {/* Cambiar Contraseña - Expandable */}
          <div className="expandable-section">
            <div 
              className="expandable-header"
              onClick={() => setShowPasswordChange(!showPasswordChange)}
            >
              <span className="expandable-title">Cambiar Contraseña</span>
              <svg 
                className={`expandable-icon ${showPasswordChange ? 'open' : ''}`}
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="#64748b" 
                strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
            
            {showPasswordChange && (
              <div className="expandable-content">
                <form onSubmit={handlePasswordSubmit}>
                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <label className="form-label">Contraseña Actual</label>
                    <input 
                      type="password"
                      className="form-input"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '16px' }}>
                    <label className="form-label">Nueva Contraseña</label>
                    <input 
                      type="password"
                      className="form-input"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label className="form-label">Confirmar Nueva Contraseña</label>
                    <input 
                      type="password"
                      className="form-input"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={changePasswordMutation.isPending}>
                    {changePasswordMutation.isPending ? 'Cambiando...' : 'Cambiar Contraseña'}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Privacidad - Expandable */}
          <div className="expandable-section">
            <div 
              className="expandable-header"
              onClick={() => setShowPrivacySettings(!showPrivacySettings)}
            >
              <span className="expandable-title">Privacidad</span>
              <svg 
                className={`expandable-icon ${showPrivacySettings ? 'open' : ''}`}
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="#64748b" 
                strokeWidth="2"
              >
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
            
            {showPrivacySettings && (
              <div className="expandable-content">
                <div className="toggle-item">
                  <div className="toggle-info">
                    <div className="toggle-label">Ocultar de búsquedas globales</div>
                    <div className="toggle-description">
                      Tu negocio no aparecerá en búsquedas públicas de la app
                    </div>
                  </div>
                  <div 
                    className={`toggle-switch ${hideGlobally ? 'active' : ''}`}
                    onClick={() => setHideGlobally(!hideGlobally)}
                  >
                    <div className="toggle-knob"></div>
                  </div>
                </div>

                <div className="toggle-item">
                  <div className="toggle-info">
                    <div className="toggle-label">Solicitar eliminación de cuenta</div>
                    <div className="toggle-description">
                      Marca esta opción para iniciar el proceso de eliminación de tu cuenta
                    </div>
                  </div>
                  <div 
                    className={`toggle-switch danger ${requestDeletion ? 'active' : ''}`}
                    onClick={() => {
                      if (!requestDeletion) {
                        if (confirm('¿Estás seguro de que deseas solicitar la eliminación de tu cuenta? Esta acción no se puede deshacer.')) {
                          setRequestDeletion(true);
                        }
                      } else {
                        setRequestDeletion(false);
                      }
                    }}
                  >
                    <div className="toggle-knob"></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
