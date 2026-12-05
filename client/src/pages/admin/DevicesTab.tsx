import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import BeaconConfigModal from '../../components/business/BeaconConfigModal';

interface BeaconDevice {
  id: string;
  deviceName: string;
  deviceModel: string;
  serialNumber: string;
  establishmentId: string;
  establishmentType: string;
  businessLocation: string;
  installationArea: string;
  detectionRadius: number;
  connectionStatus: string;
  adminStatus: string;
  hasPendingUpdate: boolean;
  pendingUpdateData: string | null;
  triggerType: string;
  experienceType: string;
  targetedSegments: string;
  lockedFields: string;
  adminNotes: string | null;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface BeaconWithEstablishment {
  device: BeaconDevice;
  establishment: {
    id: string;
    businessName: string;
    email: string;
  } | null;
}

export default function DevicesTab() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<BeaconWithEstablishment | null>(null);
  const [showFieldLockModal, setShowFieldLockModal] = useState(false);
  const [lockingField, setLockingField] = useState<{ field: string; reason: string }>({ field: '', reason: '' });

  // Fetch devices with filters
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['adminBeacons', searchTerm, statusFilter, showPendingOnly],
    queryFn: async () => {
      console.log('🔍 Fetching admin beacons...');
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (showPendingOnly) params.append('hasPendingUpdate', 'true');
      
      const url = `/api/admin/beacons?${params}`;
      console.log('📡 Fetching from:', url);
      
      const res = await fetch(url, {
        credentials: 'include',
      });
      
      console.log('📥 Response status:', res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.error('❌ Error response:', errorText);
        throw new Error('Failed to fetch devices');
      }
      
      const json = await res.json();
      console.log('✅ Devices fetched:', json);
      return json;
    },
  });

  // Fetch statistics
  const { data: stats } = useQuery({
    queryKey: ['beaconStats'],
    queryFn: async () => {
      const res = await fetch('/api/admin/beacons/stats', {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to fetch stats');
      return res.json();
    },
  });

  // Approve update mutation
  const approveMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await fetch(`/api/admin/beacons/${deviceId}/approve-update`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to approve update');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
      queryClient.invalidateQueries({ queryKey: ['beaconStats'] });
    },
  });

  // Reject update mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ deviceId, reason }: { deviceId: string; reason: string }) => {
      const res = await fetch(`/api/admin/beacons/${deviceId}/reject-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) throw new Error('Failed to reject update');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
      queryClient.invalidateQueries({ queryKey: ['beaconStats'] });
    },
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ deviceId, status, reason }: { deviceId: string; status: string; reason?: string }) => {
      const res = await fetch(`/api/admin/beacons/${deviceId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status, reason }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
      queryClient.invalidateQueries({ queryKey: ['beaconStats'] });
    },
  });

  // Lock/unlock field mutation
  const lockFieldMutation = useMutation({
    mutationFn: async ({ deviceId, field, reason, unlock }: { deviceId: string; field: string; reason: string; unlock: boolean }) => {
      const res = await fetch(`/api/admin/beacons/${deviceId}/lock-field`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ field, reason, unlock }),
      });
      if (!res.ok) throw new Error('Failed to update field lock');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
      setShowFieldLockModal(false);
      setLockingField({ field: '', reason: '' });
    },
  });

  // Delete device mutation
  const deleteMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const res = await fetch(`/api/admin/beacons/${deviceId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to delete device');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
      queryClient.invalidateQueries({ queryKey: ['beaconStats'] });
    },
  });

  const beacons: BeaconWithEstablishment[] = data?.beacons || [];

  const handleApproveUpdate = (deviceId: string) => {
    if (confirm('¿Aprobar esta actualización?')) {
      approveMutation.mutate(deviceId);
    }
  };

  const handleRejectUpdate = (deviceId: string) => {
    const reason = prompt('Razón del rechazo:');
    if (reason) {
      rejectMutation.mutate({ deviceId, reason });
    }
  };

  const handleUpdateStatus = (deviceId: string, newStatus: string) => {
    if (newStatus === 'rejected') {
      const reason = prompt('Razón del rechazo:');
      if (reason) {
        updateStatusMutation.mutate({ deviceId, status: newStatus, reason });
      }
    } else {
      if (confirm(`¿Cambiar estado a ${newStatus}?`)) {
        updateStatusMutation.mutate({ deviceId, status: newStatus });
      }
    }
  };

  const handleDelete = (deviceId: string) => {
    if (confirm('¿Estás seguro de eliminar este dispositivo? Esta acción no se puede deshacer.')) {
      deleteMutation.mutate(deviceId);
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    const baseStyle = {
      padding: '4px 12px',
      borderRadius: '12px',
      fontSize: '11px',
      fontWeight: 600,
      textTransform: 'uppercase' as const,
      letterSpacing: '0.5px',
    };

    switch (status) {
      case 'active':
        return { ...baseStyle, backgroundColor: '#d1fae5', color: '#065f46' };
      case 'pending':
        return { ...baseStyle, backgroundColor: '#fef3c7', color: '#92400e' };
      case 'updating':
        return { ...baseStyle, backgroundColor: '#dbeafe', color: '#1e40af' };
      case 'rejected':
        return { ...baseStyle, backgroundColor: '#fecaca', color: '#7f1d1d' };
      default:
        return { ...baseStyle, backgroundColor: '#f3f4f6', color: '#6b7280' };
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '14px', color: '#6b7280' }}>Cargando dispositivos...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div style={{ fontSize: '18px', color: '#ef4444', fontWeight: 600, marginBottom: '8px' }}>
          Error al cargar dispositivos
        </div>
        <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '16px' }}>
          {(error as Error).message}
        </div>
        <button
          onClick={() => refetch()}
          style={{
            padding: '10px 20px',
            fontSize: '14px',
            fontWeight: 600,
            backgroundColor: '#0e1116',
            color: '#ffffff',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '0 24px 24px' }}>
      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <div style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase' }}>
            Total
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0e1116' }}>
            {stats?.stats?.total || 0}
          </div>
        </div>

        <div style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase' }}>
            Pendientes
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0e1116' }}>
            {stats?.stats?.pending || 0}
          </div>
        </div>

        <div style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase' }}>
            Activos
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0e1116' }}>
            {stats?.stats?.active || 0}
          </div>
        </div>

        <div style={{
          backgroundColor: '#ffffff',
          padding: '20px',
          borderRadius: '12px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase' }}>
            Actualizaciones
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0e1116' }}>
            {stats?.stats?.hasPendingUpdate || 0}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '24px',
        flexWrap: 'wrap',
      }}>
        <input
          type="text"
          placeholder="Buscar por negocio, dispositivo, serial..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            flex: '0 1 400px',
            padding: '10px 16px',
            border: '1px solid #d0d7de',
            borderRadius: '8px',
            fontSize: '14px',
          }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: '10px 24px',
            border: '1px solid #d0d7de',
            borderRadius: '8px',
            fontSize: '14px',
            backgroundColor: '#ffffff',
            cursor: 'pointer',
            minWidth: '180px',
            color: '#0e1116',
          }}
        >
          <option value="all">Todos los estados</option>
          <option value="pending">Pendiente</option>
          <option value="active">Activo</option>
          <option value="updating">Actualizando</option>
          <option value="rejected">Rechazado</option>
        </select>

        <button
          onClick={() => setShowPendingOnly(!showPendingOnly)}
          style={{
            padding: '10px 24px',
            border: showPendingOnly ? '2px solid #1a1a1a' : '1px solid #d0d7de',
            borderRadius: '8px',
            fontSize: '14px',
            backgroundColor: showPendingOnly ? '#1a1a1a' : '#ffffff',
            color: showPendingOnly ? '#ffffff' : '#0e1116',
            cursor: 'pointer',
            fontWeight: 600,
            minWidth: '260px',
            whiteSpace: 'nowrap',
          }}
        >
          Solo actualizaciones pendientes
        </button>
      </div>

      {/* Devices Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(520px, 1fr))',
        gap: '24px',
      }}>
        {beacons.map((item) => {
          const device = item.device;
          const establishment = item.establishment;
          const lockedFields = device.lockedFields ? JSON.parse(device.lockedFields) : {};
          
          return (
            <div
              key={device.id}
              style={{
                position: 'relative',
                padding: '32px',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '16px',
                backgroundColor: '#ffffff',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                transition: 'all 0.3s ease',
              }}
            >
              {/* Pending Update Badge */}
              {device.hasPendingUpdate && (
                <div style={{
                  position: 'absolute',
                  top: '16px',
                  right: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  backgroundColor: '#dbeafe',
                  borderRadius: '20px',
                  border: '1px solid #3b82f6',
                }}>
                  <span style={{ fontSize: '11px', color: '#1e40af', fontWeight: 600 }}>
                    ACTUALIZACIÓN PENDIENTE
                  </span>
                </div>
              )}

              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '20px', gap: '16px' }}>
                <div style={{
                  width: '90px',
                  height: '90px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <img 
                    src="/wavycon.PNG" 
                    alt="Wavy Beacon"
                    style={{ 
                      width: '100%', 
                      height: '100%', 
                      objectFit: 'contain',
                      filter: 'brightness(1.35) contrast(1.1)',
                    }}
                  />
                </div>
                
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ 
                    margin: '0 0 6px 0', 
                    fontSize: '18px', 
                    fontWeight: 600, 
                    color: '#0e1116',
                  }}>
                    {device.deviceName}
                  </h3>
                  <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#5b6472', fontWeight: 500 }}>
                    {device.deviceModel} • {device.serialNumber}
                  </p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={getStatusBadgeStyle(device.adminStatus)}>
                      {device.adminStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Establishment Info */}
              {establishment && (
                <div style={{
                  padding: '12px',
                  backgroundColor: '#f8f9fa',
                  borderRadius: '8px',
                  marginBottom: '16px',
                }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600, marginBottom: '4px' }}>
                    NEGOCIO
                  </div>
                  <div style={{ fontSize: '14px', color: '#0e1116', fontWeight: 600 }}>
                    {establishment.businessName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#5b6472' }}>
                    {establishment.email}
                  </div>
                </div>
              )}

              {/* Device Details */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '12px',
                padding: '16px',
                backgroundColor: '#f8f9fa',
                borderRadius: '12px',
                marginBottom: '16px',
              }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px' }}>
                    UBICACIÓN
                  </div>
                  <div style={{ fontSize: '13px', color: '#0e1116', fontWeight: 600 }}>
                    {device.installationArea}
                  </div>
                </div>
                
                <div>
                  <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px' }}>
                    RANGO
                  </div>
                  <div style={{ fontSize: '13px', color: '#0e1116', fontWeight: 600 }}>
                    {device.detectionRadius}m
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px' }}>
                    TRIGGER
                  </div>
                  <div style={{ fontSize: '13px', color: '#0e1116', fontWeight: 600, textTransform: 'capitalize' }}>
                    {device.triggerType}
                  </div>
                </div>
                
                <div>
                  <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px' }}>
                    EXPERIENCE
                  </div>
                  <div style={{ fontSize: '13px', color: '#0e1116', fontWeight: 600 }}>
                    {device.experienceType.replace('_', ' ')}
                  </div>
                </div>
              </div>

              {/* Locked Fields Count */}
              {Object.keys(lockedFields).length > 0 && (
                <div style={{
                  padding: '10px 12px',
                  backgroundColor: '#fef3c7',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  fontSize: '12px',
                  color: '#92400e',
                  fontWeight: 600,
                }}>
                  🔒 {Object.keys(lockedFields).length} campo(s) bloqueado(s)
                </div>
              )}

              {/* Pending Update Actions */}
              {device.hasPendingUpdate && (
                <div style={{
                  padding: '16px',
                  backgroundColor: '#eff6ff',
                  borderRadius: '12px',
                  marginBottom: '16px',
                  border: '1px solid #3b82f6',
                }}>
                  <div style={{ fontSize: '12px', color: '#1e40af', fontWeight: 600, marginBottom: '12px' }}>
                    ACTUALIZACIÓN PENDIENTE DE APROBACIÓN
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleApproveUpdate(device.id)}
                      style={{
                        flex: 1,
                        padding: '8px 20px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#10b981',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        minWidth: '110px',
                      }}
                    >
                      Aprobar
                    </button>
                    <button
                      onClick={() => handleRejectUpdate(device.id)}
                      style={{
                        flex: 1,
                        padding: '8px 20px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#ef4444',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        minWidth: '110px',
                      }}
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              )}

              {/* Admin Actions */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  className="device-action-btn"
                  onClick={() => {
                    setEditingDevice(device);
                    setShowConfigModal(true);
                  }}
                  style={{
                    flex: 1,
                    minWidth: '110px',
                    padding: '7px 14px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: '#0e1116',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  Editar
                </button>

                <select
                  value={device.adminStatus}
                  onChange={(e) => handleUpdateStatus(device.id, e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: '110px',
                    padding: '7px 12px',
                    fontSize: '11px',
                    fontWeight: 600,
                    border: '1px solid #d0d7de',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'center',
                    color: '#0e1116',
                  }}
                >
                  <option value="pending">Pendiente</option>
                  <option value="active">Activo</option>
                  <option value="updating">Actualizando</option>
                  <option value="rejected">Rechazado</option>
                </select>

                <button
                  className="device-action-btn-delete"
                  onClick={() => handleDelete(device.id)}
                  style={{
                    padding: '7px 14px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: '#fee2e2',
                    color: '#7f1d1d',
                    border: '1px solid #fca5a5',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    minWidth: '110px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  Eliminar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {beacons.length === 0 && (
        <div style={{
          padding: '60px',
          textAlign: 'center',
          backgroundColor: '#f8f9fa',
          borderRadius: '16px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 600, color: '#0e1116', marginBottom: '8px' }}>
            No se encontraron dispositivos
          </div>
          <div style={{ fontSize: '14px', color: '#5b6472' }}>
            Ajusta los filtros o espera a que los negocios registren dispositivos
          </div>
        </div>
      )}

      {/* Config Modal */}
      {showConfigModal && (
        <BeaconConfigModal
          onClose={() => {
            setShowConfigModal(false);
            setEditingDevice(null);
          }}
          editingDevice={editingDevice}
          isAdminView={true}
        />
      )}

      {/* Field Lock Modal */}
      {showFieldLockModal && selectedDevice && (
        <FieldLockModal
          device={selectedDevice.device}
          onClose={() => {
            setShowFieldLockModal(false);
            setSelectedDevice(null);
          }}
          onLock={(field, reason) => {
            lockFieldMutation.mutate({
              deviceId: selectedDevice.device.id,
              field,
              reason,
              unlock: false,
            });
          }}
          onUnlock={(field) => {
            lockFieldMutation.mutate({
              deviceId: selectedDevice.device.id,
              field,
              reason: '',
              unlock: true,
            });
          }}
        />
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
}

function FieldLockModal({ device, onClose, onLock, onUnlock }: {
  device: BeaconDevice;
  onClose: () => void;
  onLock: (field: string, reason: string) => void;
  onUnlock: (field: string) => void;
}) {
  const lockedFields = device.lockedFields ? JSON.parse(device.lockedFields) : {};
  const [newLockField, setNewLockField] = useState('');
  const [newLockReason, setNewLockReason] = useState('');

  const availableFields = [
    { value: 'detectionRadius', label: 'Radio de detección' },
    { value: 'triggerType', label: 'Tipo de trigger' },
    { value: 'experienceType', label: 'Tipo de experiencia' },
    { value: 'targetedSegments', label: 'Segmentos objetivo' },
    { value: 'deviceModel', label: 'Modelo de dispositivo' },
    { value: 'installationArea', label: 'Área de instalación' },
  ];

  const handleLock = () => {
    if (newLockField && newLockReason) {
      onLock(newLockField, newLockReason);
      setNewLockField('');
      setNewLockReason('');
    }
  };

  return (
    <div style={{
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
    }} onClick={onClose}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
        width: '100%',
        maxWidth: '600px',
        maxHeight: '80vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{
          padding: '24px 28px',
          borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#0e1116' }}>
              🔒 Gestionar Bloqueos de Campos
            </h3>
            <button
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '24px',
                color: '#8a9099',
                cursor: 'pointer',
                padding: '0 8px',
              }}
            >
              ✕
            </button>
          </div>
          <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#5b6472' }}>
            {device.deviceName}
          </p>
        </div>

        {/* Content */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '24px 28px',
        }}>
          {/* Currently Locked Fields */}
          <div style={{ marginBottom: '24px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
              Campos Bloqueados Actualmente
            </div>
            {Object.keys(lockedFields).length === 0 ? (
              <div style={{
                padding: '16px',
                backgroundColor: '#f8f9fa',
                borderRadius: '8px',
                fontSize: '13px',
                color: '#5b6472',
                textAlign: 'center',
              }}>
                No hay campos bloqueados
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {Object.entries(lockedFields).map(([field, reason]) => (
                  <div key={field} style={{
                    padding: '16px',
                    backgroundColor: '#fef3c7',
                    borderRadius: '8px',
                    border: '1px solid #fbbf24',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#92400e', marginBottom: '4px' }}>
                          {availableFields.find(f => f.value === field)?.label || field}
                        </div>
                        <div style={{ fontSize: '12px', color: '#92400e' }}>
                          {reason as string}
                        </div>
                      </div>
                      <button
                        onClick={() => onUnlock(field)}
                        style={{
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: 600,
                          backgroundColor: '#ef4444',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        Desbloquear
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Lock */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280', marginBottom: '12px', textTransform: 'uppercase' }}>
              Bloquear Nuevo Campo
            </div>
            
            <select
              value={newLockField}
              onChange={(e) => setNewLockField(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '8px',
                marginBottom: '12px',
                backgroundColor: '#ffffff',
              }}
            >
              <option value="">Seleccionar campo...</option>
              {availableFields
                .filter(f => !lockedFields[f.value])
                .map(f => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
            </select>

            <textarea
              value={newLockReason}
              onChange={(e) => setNewLockReason(e.target.value)}
              placeholder="Razón del bloqueo (ej: Este campo se bloqueó por motivos de seguridad)"
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '8px',
                fontFamily: 'inherit',
                resize: 'vertical',
                minHeight: '80px',
                marginBottom: '12px',
              }}
            />

            <button
              onClick={handleLock}
              disabled={!newLockField || !newLockReason}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '14px',
                fontWeight: 600,
                backgroundColor: !newLockField || !newLockReason ? '#e5e7eb' : '#0e1116',
                color: !newLockField || !newLockReason ? '#9ca3af' : '#ffffff',
                border: 'none',
                borderRadius: '8px',
                cursor: !newLockField || !newLockReason ? 'not-allowed' : 'pointer',
              }}
            >
              🔒 Bloquear Campo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
