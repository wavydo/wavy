import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import BusinessLayout from '../../components/business/BusinessLayout';
import ArrowFillButton from '../../components/ui/ArrowFillButton';
import BeaconConfigModal from '../../components/business/BeaconConfigModal';

export default function BusinessDevices() {
  const [, setLocation] = useLocation();
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<any>(null);
  const [deletingDevice, setDeletingDevice] = useState<string | null>(null);
  const [updatingDevice, setUpdatingDevice] = useState<string | null>(null);
  const [showVideoInCard, setShowVideoInCard] = useState<string | null>(null);
  const [fadingOutCard, setFadingOutCard] = useState<string | null>(null);
  const [fadingInCard, setFadingInCard] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Fetch beacons
  const { data: devicesData, isLoading } = useQuery({
    queryKey: ['businessBeacons'],
    queryFn: async () => {
      const res = await fetch('/api/merchant/beacons', { credentials: 'include' });
      if (res.status === 401 || res.status === 403) {
        setLocation('/auth');
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error('Failed to fetch beacons');
      return res.json();
    },
    refetchOnWindowFocus: true,
    refetchInterval: 10000, // Refetch cada 10 segundos para ver cambios del admin
    staleTime: 5000,
  });

  const devices = devicesData?.devices || [];

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/merchant/beacons/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Failed to delete device');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['businessBeacons'] });
      setDeletingDevice(null);
    },
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this device?')) {
      deleteMutation.mutate(id);
    }
  };
  return (
    <BusinessLayout activeSection="devices">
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

        @keyframes fadeOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes fadeInSlow {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes fadeInSlowContent {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .card-content-fade-out {
          animation: fadeOut 0.6s ease forwards;
        }

        .card-content-fade-in {
          animation: fadeInSlowContent 1.2s ease forwards;
        }

        .devices-wrapper {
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
          font-size: 24px;
          font-weight: 700;
          color: #0e1116;
          margin-bottom: 12px;
        }

        .empty-text {
          font-size: 15px;
          color: #5b6472;
          margin-bottom: 32px;
          max-width: 400px;
        }
      `}</style>

      <div className="devices-wrapper">
        <div className="editorial-header">
          <span className="section-number">04</span>
          <div className="header-content">
            <h1 className="section-title">Devices</h1>
            <p className="section-description">Manage Wavy terminals and devices</p>
          </div>
          <ArrowFillButton
            btnText="Link Device"
            onClick={() => setShowConfigModal(true)}
          />
        </div>

        {devices.length === 0 ? (
          <div className="empty-state">
            <svg className="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
              <line x1="12" y1="18" x2="12.01" y2="18"/>
            </svg>
            <h2 className="empty-title">No devices linked</h2>
            <p className="empty-text">
              Link your NFC devices and payment terminals to start accepting Wavy payments
            </p>
            <ArrowFillButton
              btnText="Link Device"
              onClick={() => setShowConfigModal(true)}
            />
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(520px, 1fr))', gap: '24px', marginTop: '32px' }}>
            {devices.map((device: any, index: number) => (
              <div key={device.id} style={{
                position: 'relative',
                padding: '32px',
                border: '1px solid rgba(0, 0, 0, 0.08)',
                borderRadius: '16px',
                backgroundColor: '#ffffff',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                transition: 'all 0.3s ease',
                animation: 'fadeIn 0.4s ease',
                animationDelay: `${index * 0.1}s`,
                animationFillMode: 'both',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.12)';
                e.currentTarget.style.transform = 'translateY(-4px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
              >
                {/* Si está actualizándose, mostrar solo el video */}
                {showVideoInCard === device.id ? (
                  <div 
                    key={`video-${device.id}-${Date.now()}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '400px',
                      animation: 'fadeInSlow 0.6s ease forwards',
                    }}
                  >
                    <video
                      key={`video-element-${device.id}-${showVideoInCard}`}
                      autoPlay
                      muted
                      playsInline
                      style={{
                        width: '100%',
                        maxWidth: '300px',
                        height: 'auto',
                        borderRadius: '12px',
                      }}
                      onLoadedMetadata={(e) => {
                        console.log('📹 Video loaded for device:', device.id);
                        // Aumentar velocidad de reproducción
                        (e.target as HTMLVideoElement).playbackRate = 1.3;
                      }}
                      onPlay={() => {
                        console.log('▶️ Video playing for device:', device.id);
                      }}
                      onEnded={() => {
                        console.log('✅ Video ended for device:', device.id);
                        // Cuando el video termina, iniciar fade in del contenido
                        setShowVideoInCard(null);
                        setFadingInCard(device.id);
                        
                        // Limpiar el estado de fade in después de la animación
                        setTimeout(() => {
                          setFadingInCard(null);
                        }, 1200); // Duración de fadeInSlowContent
                      }}
                    >
                      <source src="/wavy.MP4" type="video/mp4" />
                    </video>
                  </div>
                ) : (
                  <div className={
                    fadingOutCard === device.id 
                      ? 'card-content-fade-out' 
                      : fadingInCard === device.id 
                        ? 'card-content-fade-in' 
                        : ''
                  }>
                {/* Header con imagen del beacon */}
                <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: '20px', gap: '16px' }}>
                  <div style={{
                    width: '110px',
                    height: '110px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '-12px',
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
                      fontSize: '19px', 
                      fontWeight: 600, 
                      color: '#0e1116',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {device.deviceName}
                    </h3>
                    <p style={{ margin: '0 0 4px 0', fontSize: '14px', color: '#5b6472', fontWeight: 500 }}>
                      {device.deviceModel}
                    </p>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 10px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: device.adminStatus === 'active' ? '#d1fae5' : device.adminStatus === 'pending' ? '#fef3c7' : device.adminStatus === 'updating' ? '#dbeafe' : '#fecaca',
                        color: device.adminStatus === 'active' ? '#065f46' : device.adminStatus === 'pending' ? '#92400e' : device.adminStatus === 'updating' ? '#1e40af' : '#7f1d1d',
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                      }}>
                        {device.adminStatus}
                      </span>
                      {device.hasPendingUpdate && (
                        <span style={{
                          display: 'inline-block',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: 600,
                          backgroundColor: '#fef3c7',
                          color: '#92400e',
                          borderRadius: '6px',
                        }}>
                          Pending Modification
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Detalles */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6472" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                      <circle cx="12" cy="10" r="3"/>
                    </svg>
                    <span style={{ fontSize: '14px', color: '#5b6472' }}>
                      {device.installationArea} • {device.establishmentType}
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6472" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"/>
                      <path d="M12 6v6l4 2"/>
                    </svg>
                    <span style={{ fontSize: '14px', color: '#5b6472' }}>
                      Range: <strong style={{ color: '#0e1116' }}>{device.detectionRadius}m</strong>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6472" strokeWidth="2">
                      <rect x="2" y="6" width="20" height="12" rx="2"/>
                      <path d="M12 12h.01"/>
                    </svg>
                    <span style={{ fontSize: '14px', color: '#5b6472' }}>
                      S/N: <strong style={{ color: '#0e1116', fontFamily: 'monospace' }}>{device.serialNumber}</strong>
                    </span>
                  </div>
                </div>

                {/* Stats */}
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(2, 1fr)', 
                  gap: '12px',
                  padding: '16px',
                  backgroundColor: '#f8f9fa',
                  borderRadius: '12px',
                  marginBottom: '16px'
                }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Trigger
                    </div>
                    <div style={{ fontSize: '14px', color: '#0e1116', fontWeight: 600, textTransform: 'capitalize' }}>
                      {device.triggerType}
                    </div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '11px', color: '#5b6472', fontWeight: 600, marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Experience
                    </div>
                    <div style={{ fontSize: '14px', color: '#0e1116', fontWeight: 600 }}>
                      {device.experienceType.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                {/* Acciones */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('Edit clicked for device:', device.id);
                      
                      // Limpiar cualquier estado previo antes de abrir el modal
                      setShowVideoInCard(null);
                      setFadingOutCard(null);
                      setFadingInCard(null);
                      
                      // Luego establecer el dispositivo y abrir el modal
                      setEditingDevice(device);
                      setShowConfigModal(true);
                    }}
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
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('Delete clicked for device:', device.id);
                      handleDelete(device.id);
                    }}
                    disabled={deletingDevice === device.id}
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
                      opacity: deletingDevice === device.id ? 0.5 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onMouseEnter={(e) => {
                      if (deletingDevice !== device.id) {
                        e.currentTarget.style.backgroundColor = '#fca5a5';
                      }
                    }}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#fee2e2'}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                  </button>

                  <button 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      console.log('View more clicked for device:', device.id);
                      alert('Analytics and logs coming soon!');
                    }}
                    style={{
                      padding: '8px 12px',
                      fontSize: '13px',
                      fontWeight: 600,
                      backgroundColor: '#f3f4f6',
                      color: '#0e1116',
                      border: '1px solid #d0d7de',
                      borderRadius: '20px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e5e7eb'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  </button>
                </div>
                </div>
                )}
              </div>
            ))}
          </div>
        )}

        {showConfigModal && (
          <BeaconConfigModal 
            onClose={() => { 
              setShowConfigModal(false); 
              setEditingDevice(null);
              setShowVideoInCard(null);
              setFadingOutCard(null);
              setFadingInCard(null);
            }} 
            editingDevice={editingDevice}
            onSaving={(deviceId) => {
              // Cuando empieza a guardar una edición
              if (editingDevice && deviceId) {
                console.log('🎬 Starting video animation for device:', deviceId);
                
                // Limpiar cualquier estado previo
                setShowVideoInCard(null);
                setFadingOutCard(null);
                setFadingInCard(null);
                
                // Paso 1: Iniciar fade out del contenido (600ms)
                setTimeout(() => {
                  setFadingOutCard(deviceId);
                }, 50);
                
                // Paso 2: Después del fade out + cierre del modal, mostrar el video
                setTimeout(() => {
                  setFadingOutCard(null);
                  setShowVideoInCard(deviceId);
                  console.log('📺 Video should now be visible for device:', deviceId);
                  // El video se encargará de activar el fade in cuando termine con onEnded
                }, 1050); // 600ms fade out + 400ms cierre modal + 50ms buffer
              }
            }}
          />
        )}
      </div>
    </BusinessLayout>
  );
}
