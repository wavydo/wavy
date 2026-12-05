import { useState, useEffect } from 'react';
import { MagnifyingGlass } from 'phosphor-react';

interface BusinessRequest {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  category: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

type FilterStatus = 'pending' | 'approved' | 'rejected';

export default function BusinessRequestsTab() {
  const [requests, setRequests] = useState<BusinessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<BusinessRequest | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [password, setPassword] = useState('');
  const [approving, setApproving] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/admin/requests', {
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        setRequests(data.requests);
      }
    } catch (error) {
      console.error('Error fetching requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedRequest || !password) return;
    
    setApproving(true);
    try {
      const response = await fetch(`/api/admin/requests/${selectedRequest.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'include',
      });
      
      if (response.ok) {
        alert('Business approved successfully!');
        setShowApproveModal(false);
        setPassword('');
        setSelectedRequest(null);
        fetchRequests();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to approve business');
      }
    } catch (error) {
      console.error('Error approving:', error);
      alert('Error approving business');
    } finally {
      setApproving(false);
    }
  };

  const handleReject = async (request: BusinessRequest) => {
    const reason = prompt('Razón del rechazo:');
    if (!reason) return;

    try {
      const response = await fetch(`/api/admin/requests/${request.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
        credentials: 'include',
      });
      
      if (response.ok) {
        alert('Solicitud rechazada');
        fetchRequests();
      }
    } catch (error) {
      console.error('Error rejecting:', error);
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const approvedRequests = requests.filter(r => r.status === 'approved');
  const rejectedRequests = requests.filter(r => r.status === 'rejected');

  // Get filtered requests based on active filter
  const filteredRequests = requests.filter(r => r.status === activeFilter);

  // Search within filtered requests
  const displayedRequests = filteredRequests.filter(request => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      request.businessName.toLowerCase().includes(query) ||
      request.ownerName.toLowerCase().includes(query) ||
      request.email.toLowerCase().includes(query) ||
      request.category.toLowerCase().includes(query) ||
      request.city.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '14px', color: '#6b7280' }}>Cargando solicitudes...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      {/* Header with Filters and Search */}
      <div style={{ marginBottom: '30px' }}>
        {/* Title */}
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ 
            margin: 0, 
            fontSize: '24px',
            color: '#1a1a1a',
            fontWeight: 600
          }}>
            Solicitudes de Negocios
          </h2>
          <p style={{ 
            margin: '5px 0 0 0', 
            color: '#666',
            fontSize: '14px'
          }}>
            Gestiona las solicitudes de alta de negocios
          </p>
        </div>

        {/* Filter Buttons */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActiveFilter('pending')}
            style={{
              padding: '12px 32px',
              background: activeFilter === 'pending' ? '#1a1a1a' : 'white',
              border: `1px solid ${activeFilter === 'pending' ? '#1a1a1a' : '#e0e0e0'}`,
              borderRadius: '30px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: activeFilter === 'pending' ? '#ffffff' : '#333',
              fontSize: '14px',
              fontWeight: 600,
              transition: 'all 0.2s',
              minWidth: '160px',
            }}
            onMouseEnter={(e) => {
              if (activeFilter !== 'pending') {
                e.currentTarget.style.background = '#f5f5f5';
                e.currentTarget.style.borderColor = '#d0d0d0';
              }
            }}
            onMouseLeave={(e) => {
              if (activeFilter !== 'pending') {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.borderColor = '#e0e0e0';
              }
            }}
          >
            Pendientes ({pendingRequests.length})
          </button>

          <button
            onClick={() => setActiveFilter('approved')}
            style={{
              padding: '12px 32px',
              background: activeFilter === 'approved' ? '#1a1a1a' : 'white',
              border: `1px solid ${activeFilter === 'approved' ? '#1a1a1a' : '#e0e0e0'}`,
              borderRadius: '30px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: activeFilter === 'approved' ? '#ffffff' : '#333',
              fontSize: '14px',
              fontWeight: 600,
              transition: 'all 0.2s',
              minWidth: '160px',
            }}
            onMouseEnter={(e) => {
              if (activeFilter !== 'approved') {
                e.currentTarget.style.background = '#f5f5f5';
                e.currentTarget.style.borderColor = '#d0d0d0';
              }
            }}
            onMouseLeave={(e) => {
              if (activeFilter !== 'approved') {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.borderColor = '#e0e0e0';
              }
            }}
          >
            Aprobadas ({approvedRequests.length})
          </button>

          <button
            onClick={() => setActiveFilter('rejected')}
            style={{
              padding: '12px 32px',
              background: activeFilter === 'rejected' ? '#1a1a1a' : 'white',
              border: `1px solid ${activeFilter === 'rejected' ? '#1a1a1a' : '#e0e0e0'}`,
              borderRadius: '30px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              color: activeFilter === 'rejected' ? '#ffffff' : '#333',
              fontSize: '14px',
              fontWeight: 600,
              transition: 'all 0.2s',
              minWidth: '160px',
            }}
            onMouseEnter={(e) => {
              if (activeFilter !== 'rejected') {
                e.currentTarget.style.background = '#f5f5f5';
                e.currentTarget.style.borderColor = '#d0d0d0';
              }
            }}
            onMouseLeave={(e) => {
              if (activeFilter !== 'rejected') {
                e.currentTarget.style.background = 'white';
                e.currentTarget.style.borderColor = '#e0e0e0';
              }
            }}
          >
            Rechazadas ({rejectedRequests.length})
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ position: 'relative' }}>
          <MagnifyingGlass 
            size={20} 
            weight="bold"
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#9ca3af',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Buscar por negocio, propietario, email, categoría o ciudad..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '14px 14px 14px 46px',
              fontSize: '14px',
              border: '1px solid #e0e0e0',
              borderRadius: '10px',
              outline: 'none',
              transition: 'all 0.2s',
              fontFamily: 'inherit',
              color: '#333',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#1a1a1a';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(26, 26, 26, 0.1)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#e0e0e0';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
        </div>
      </div>

      {/* Requests List */}
      {displayedRequests.length > 0 ? (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(2, 1fr)', 
          gap: '20px' 
        }}>
          {displayedRequests.map((request) => (
            <div
              key={request.id}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '12px',
                padding: '24px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
              }}
            >
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                  gap: '20px', 
                  marginBottom: '20px' 
                }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Negocio
                    </div>
                    <div style={{ fontWeight: 600, color: '#0e1116', fontSize: '15px' }}>
                      {request.businessName}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Propietario
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px' }}>
                      {request.ownerName}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Categoría
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px' }}>
                      {request.category}
                    </div>
                  </div>
                </div>

                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
                  gap: '20px', 
                  marginBottom: '20px',
                  paddingTop: '20px',
                  borderTop: '1px solid rgba(0, 0, 0, 0.06)',
                }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Email
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px' }}>{request.email}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Teléfono
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px' }}>{request.phone || 'N/A'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Ciudad
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px' }}>{request.city}</div>
                  </div>
                </div>

                {request.description && (
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase' }}>
                      Descripción
                    </div>
                    <div style={{ color: '#0e1116', fontSize: '14px', lineHeight: '1.6' }}>
                      {request.description}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '16px', justifyContent: 'space-between' }}>
                  {activeFilter === 'pending' && (
                    <>
                      <button
                        onClick={() => {
                          setSelectedRequest(request);
                          setShowApproveModal(true);
                        }}
                        style={{
                          padding: '10px 20px',
                          fontSize: '13px',
                          fontWeight: 600,
                          backgroundColor: '#10b981',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          minWidth: '110px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        Aprobar
                      </button>
                      <button
                        onClick={() => handleReject(request)}
                        style={{
                          padding: '10px 20px',
                          fontSize: '13px',
                          fontWeight: 600,
                          backgroundColor: '#ef4444',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          minWidth: '110px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        Rechazar
                      </button>
                    </>
                  )}
                  
                  {activeFilter === 'rejected' && request.rejectionReason && (
                    <div style={{
                      flex: 1,
                      padding: '12px',
                      backgroundColor: '#fef2f2',
                      border: '1px solid #fca5a5',
                      borderRadius: '30px',
                    }}>
                      <div style={{ fontSize: '11px', color: '#7f1d1d', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>
                        Razón del rechazo
                      </div>
                      <div style={{ fontSize: '13px', color: '#991b1b' }}>
                        {request.rejectionReason}
                      </div>
                    </div>
                  )}
                  
                  {activeFilter === 'approved' && request.reviewedAt && (
                    <div style={{
                      flex: 1,
                      padding: '12px',
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '30px',
                    }}>
                      <div style={{ fontSize: '11px', color: '#065f46', marginBottom: '4px', fontWeight: 600, textTransform: 'uppercase' }}>
                        Aprobado
                      </div>
                      <div style={{ fontSize: '13px', color: '#15803d' }}>
                        {new Date(request.reviewedAt).toLocaleString()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
      ) : (
        <div style={{
          padding: '60px',
          textAlign: 'center',
          backgroundColor: '#f8f9fa',
          borderRadius: '16px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 600, color: '#0e1116', marginBottom: '8px' }}>
            {searchQuery 
              ? 'No se encontraron resultados' 
              : `No hay solicitudes ${activeFilter === 'pending' ? 'pendientes' : activeFilter === 'approved' ? 'aprobadas' : 'rechazadas'}`
            }
          </div>
          <div style={{ fontSize: '14px', color: '#5b6472' }}>
            {searchQuery 
              ? 'Intenta con otros términos de búsqueda'
              : `Las solicitudes ${activeFilter === 'pending' ? 'pendientes' : activeFilter === 'approved' ? 'aprobadas' : 'rechazadas'} aparecerán aquí`
            }
          </div>
        </div>
      )}

      {/* Approve Modal */}
      {showApproveModal && selectedRequest && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
          }}
          onClick={() => setShowApproveModal(false)}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '500px',
              width: '90%',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#0e1116', marginBottom: '16px' }}>
              Aprobar Negocio
            </h3>
            <p style={{ fontSize: '14px', color: '#5b6472', marginBottom: '24px' }}>
              Estás por aprobar: <strong>{selectedRequest.businessName}</strong>
            </p>
            
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#0e1116', marginBottom: '8px' }}>
                Contraseña de confirmación *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '30px',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowApproveModal(false)}
                style={{
                  flex: 1,
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 600,
                  backgroundColor: '#f3f4f6',
                  color: '#0e1116',
                  border: '1px solid #d0d7de',
                  borderRadius: '30px',
                  cursor: 'pointer',
                }}
              >
                Cancelar
              </button>
              <button
                onClick={handleApprove}
                disabled={!password || approving}
                style={{
                  flex: 1,
                  padding: '12px 24px',
                  fontSize: '14px',
                  fontWeight: 600,
                  backgroundColor: !password || approving ? '#e5e7eb' : '#10b981',
                  color: !password || approving ? '#9ca3af' : '#ffffff',
                  border: 'none',
                  borderRadius: '30px',
                  cursor: !password || approving ? 'not-allowed' : 'pointer',
                }}
              >
                {approving ? 'Aprobando...' : 'Confirmar Aprobación'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
