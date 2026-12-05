import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface BeaconConfig {
  // Step 1
  deviceName: string;
  deviceModel: string;
  serialNumber: string;
  establishmentType: string;
  businessLocation: string;
  installationArea: string;
  detectionRadius: number;
  
  // Step 2
  targetedSegments: string[];
  triggerType: string;
  minimumDwellTime: string;
  experienceType: string;
  experienceMultiple: string[];
  
  // Step 3
  enableFirstVisitWelcome: boolean;
  enableReturningCustomerRecognition: boolean;
  enableWinBackCampaigns: boolean;
  winBackThresholdDays: string;
  enableVisitAnalytics: boolean;
  enableQuietHours: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

const ESTABLISHMENT_TYPES = [
  'Independent store', 'Shopping mall', 'Restaurant', 'Café', 'Bar / Nightclub',
  'Hotel / Resort', 'Shopping center', 'Office / Corporate', 'Event venue', 'Other'
];

const INSTALLATION_AREAS = [
  'Main entrance', 'Reception', 'Main customer area', 'Checkout / Cashier',
  'Dining area', 'Outdoor area', 'Specific floor', 'Custom area'
];

const DEVICE_MODELS = ['Wavy ULR01', 'Wavy CRB5', 'Wavy SRB7', 'Other / Future compatible'];

const CUSTOMER_SEGMENTS = [
  'All nearby WAVY users', 'First-time visitors', 'Returning customers',
  'Frequent visitors', 'Inactive customers', 'High-value customers'
];

const EXPERIENCE_TYPES = [
  'Welcome message', 'Exclusive discount', 'Cashback promotion',
  'Loyalty points reward', 'Special event announcement', 'Digital menu'
];

const EXPERIENCE_MULTIPLE = ['More than one', ...EXPERIENCE_TYPES];

export default function BeaconConfigModal({ onClose, editingDevice, onSaving, isAdminView }: { onClose: () => void; editingDevice?: any; onSaving?: (deviceId: string) => void; isAdminView?: boolean }) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showSuccessVideo, setShowSuccessVideo] = useState(false);
  const [typewriterText, setTypewriterText] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const [lockingField, setLockingField] = useState<string | null>(null);
  const [lockReason, setLockReason] = useState('');
  
  // Parse locked fields if editing
  const lockedFields = editingDevice?.lockedFields ? JSON.parse(editingDevice.lockedFields) : {};

  const handleLockField = async (fieldName: string, reason: string) => {
    if (!editingDevice?.id || !reason.trim()) return;
    
    try {
      const res = await fetch(`/api/admin/beacons/${editingDevice.id}/lock-field`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ field: fieldName, reason: reason.trim(), unlock: false }),
      });
      
      if (res.ok) {
        // Actualizar el editingDevice con el nuevo lockedFields
        const updatedDevice = await res.json();
        if (updatedDevice.device) {
          editingDevice.lockedFields = updatedDevice.device.lockedFields;
        }
        setLockingField(null);
        setLockReason('');
        window.location.reload(); // Recargar para actualizar
      }
    } catch (error) {
      console.error('Error locking field:', error);
    }
  };

  const handleUnlockField = async (fieldName: string) => {
    if (!editingDevice?.id) return;
    
    if (confirm('¿Desbloquear este campo?')) {
      try {
        const res = await fetch(`/api/admin/beacons/${editingDevice.id}/lock-field`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ field: fieldName, reason: '', unlock: true }),
        });
        
        if (res.ok) {
          window.location.reload();
        }
      } catch (error) {
        console.error('Error unlocking field:', error);
      }
    }
  };

  const [config, setConfig] = useState<BeaconConfig>({
    // Page 1
    deviceName: editingDevice?.deviceName || '',
    deviceModel: editingDevice?.deviceModel || 'Wavy ULR01',
    serialNumber: editingDevice?.serialNumber || '',
    establishmentType: editingDevice?.establishmentType || '',
    businessLocation: editingDevice?.businessLocation || '',
    installationArea: editingDevice?.installationArea || '',
    detectionRadius: editingDevice?.detectionRadius || 15,

    // Page 2
    targetedSegments: editingDevice?.targetedSegments ? JSON.parse(editingDevice.targetedSegments) : [],
    triggerType: editingDevice?.triggerType ? convertTriggerTypeToDisplay(editingDevice.triggerType) : 'Entering',
    minimumDwellTime: convertSecondsToLabel(editingDevice?.minimumDwellTime || 0),
    experienceType: editingDevice?.experienceType || '',
    experienceMultiple: [],

    // Step 3
    enableFirstVisitWelcome: editingDevice?.enableFirstVisitWelcome ?? true,
    enableReturningCustomerRecognition: editingDevice?.enableReturningCustomerRecognition ?? true,
    enableWinBackCampaigns: editingDevice?.enableWinBackCampaigns ?? false,
    winBackThresholdDays: editingDevice?.winBackThresholdDays?.toString() || '14',
    enableVisitAnalytics: editingDevice?.enableVisitAnalytics ?? true,
    enableQuietHours: editingDevice?.enableQuietHours ?? false,
    quietHoursStart: editingDevice?.quietHoursStart || '',
    quietHoursEnd: editingDevice?.quietHoursEnd || '',
  });

  function convertSecondsToLabel(seconds: number): string {
    if (seconds === 0) return 'Immediately';
    if (seconds === 10) return '10 seconds';
    if (seconds === 30) return '30 seconds';
    if (seconds === 60) return '1 minute';
    return 'Immediately';
  }

  function convertTriggerTypeToDisplay(triggerType: string): string {
    if (!triggerType) return 'Entering';
    if (triggerType === 'entering') return 'Entering';
    if (triggerType === 'dwell') return 'Dwell time';
    if (triggerType === 'returning') return 'Returning';
    if (triggerType === 'leaving') return 'Leaving';
    if (triggerType === 're_entering') return 'Re-entering';
    return 'Entering';
  }

  const validateStep1 = (): boolean => {
    const errors: Record<string, string> = {};
    if (!config.deviceName.trim()) errors.deviceName = 'Device name required';
    if (!config.serialNumber.trim()) errors.serialNumber = 'Serial number required';
    if (!config.establishmentType) errors.establishmentType = 'Type required';
    if (!config.businessLocation.trim()) errors.businessLocation = 'Location required';
    if (!config.installationArea) errors.installationArea = 'Area required';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep2 = (): boolean => {
    const errors: Record<string, string> = {};
    if (config.targetedSegments.length === 0) {
      errors.targetedSegments = 'Select at least one segment';
    }
    if (!config.experienceType) {
      errors.experienceType = 'Experience type required';
    }
    if (config.experienceType === 'More than one' && config.experienceMultiple.length === 0) {
      errors.experienceMultiple = 'Select at least one experience';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep3 = (): boolean => {
    const errors: Record<string, string> = {};
    if (config.enableQuietHours) {
      if (!config.quietHoursStart) errors.quietHoursStart = 'Start time required';
      if (!config.quietHoursEnd) errors.quietHoursEnd = 'End time required';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
      setFieldErrors({});
    } else if (step === 2 && validateStep2()) {
      setStep(3);
      setFieldErrors({});
    }
  };

  const handleBack = () => {
    setStep(step - 1);
    setFieldErrors({});
  };

  const convertDwellTime = (value: string): number => {
    const mapping: Record<string, number> = {
      'Immediately': 0,
      '10 seconds': 10,
      '30 seconds': 30,
      '1 minute': 60,
    };
    return mapping[value] || 0;
  };

  const handleSave = async () => {
    if (!validateStep3()) return;

    setIsLoading(true);
    
    // Notificar al padre si estamos editando
    if (editingDevice && onSaving) {
      onSaving(editingDevice.id);
    }
    
    try {
      let payload: any = {
        deviceName: config.deviceName,
        deviceModel: config.deviceModel,
        serialNumber: config.serialNumber,
        connectionStatus: 'pending',
        connectionMethod: 'manual',

        establishmentType: config.establishmentType,
        businessLocation: config.businessLocation,
        installationArea: config.installationArea,
        isMallLocation: false,
        isCommonArea: false,

        detectionRadius: config.detectionRadius,
        detectionSensitivity: 'balanced',
        coveragePurpose: 'entrance_detection',
        batteryOptimization: true,
        accelerometerEnabled: false,

        targetedSegments: JSON.stringify(config.targetedSegments),
        triggerType: config.triggerType.toLowerCase().replace(' time', '').replace(' ', '_'),
        minimumDwellTime: convertDwellTime(config.minimumDwellTime),
        repeatInteraction: 'once_per_visit',

        experienceType: config.experienceType === 'More than one' 
          ? (config.experienceMultiple[0] || 'welcome_message')
          : config.experienceType,
        enableFirstVisitWelcome: config.enableFirstVisitWelcome,
        enableReturningCustomerRecognition: config.enableReturningCustomerRecognition,
        enableWinBackCampaigns: config.enableWinBackCampaigns,
        winBackThresholdDays: config.winBackThresholdDays ? parseInt(config.winBackThresholdDays) : 14,

        enableVisitAnalytics: config.enableVisitAnalytics,
        enableDwellTimeAnalytics: true,
        enableReturningCustomerAnalysis: true,
        enableCampaignAttribution: true,
        enableZoneBasedAnalytics: false,
        enableAggregatedTrafficReports: true,

        enableQuietHours: config.enableQuietHours,
        quietHoursStart: config.quietHoursStart || undefined,
        quietHoursEnd: config.quietHoursEnd || undefined,

        useBusinessHours: true,
        campaignPriority: 'normal',
        conflictResolution: 'highest_priority',
        respectNotificationPreferences: true,
        requireExplicitConsent: true,
      };

      // Si estamos editando y NO somos admin, eliminar campos bloqueados del payload
      if (editingDevice && !isAdminView && lockedFields) {
        Object.keys(lockedFields).forEach(field => {
          if (payload.hasOwnProperty(field)) {
            delete payload[field];
          }
        });
      }

      console.log('📤 Sending payload:', payload);

      // Usar endpoint de admin si isAdminView es true
      const baseUrl = isAdminView ? '/api/admin/beacons' : '/api/merchant/beacons';
      const url = editingDevice 
        ? `${baseUrl}/${editingDevice.id}`
        : baseUrl;
      
      const method = editingDevice ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json();
        console.error('❌ Backend error:', error);
        
        // Si hay campos bloqueados, mostrar mensaje específico
        if (error.lockedFields && error.lockedFields.length > 0) {
          const lockedFieldsList = error.lockedFields
            .map((f: any) => `• ${f.field}: ${f.reason}`)
            .join('\n');
          
          alert(`No se puede guardar. Los siguientes campos están bloqueados por el administrador:\n\n${lockedFieldsList}`);
          setFieldErrors({ submit: 'Algunos campos están bloqueados y no pueden ser modificados' });
          setIsLoading(false);
          return;
        }
        
        const errorMsg = error.details 
          ? `Validation errors: ${error.details.map((d: any) => `${d.field}: ${d.message}`).join(', ')}`
          : error.error || 'Failed to save device';
        setFieldErrors({ submit: errorMsg });
        setIsLoading(false);
        return;
      }

      // Invalidar las queries correctas según el contexto
      if (isAdminView) {
        queryClient.invalidateQueries({ queryKey: ['adminBeacons'] });
        queryClient.invalidateQueries({ queryKey: ['beaconStats'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['businessBeacons'] });
      }
      
      if (!editingDevice) {
        // Si es un nuevo dispositivo, mostrar pantalla negra con video
        setShowSuccessVideo(true);
        
        // Animación typewriter
        const text = 'Dispositivo agregado correctamente';
        let index = 0;
        const typewriterInterval = setInterval(() => {
          if (index <= text.length) {
            setTypewriterText(text.substring(0, index));
            index++;
          } else {
            clearInterval(typewriterInterval);
          }
        }, 50);
        
        // No cerramos aquí, el video se encargará de cerrar con onEnded
      } else {
        // Si es edición, iniciar animación de cierre suave
        setIsClosing(true);
        setTimeout(() => {
          onClose();
        }, 400); // 400ms para la animación de cierre
      }
    } catch (error: any) {
      setFieldErrors({ submit: error.message || 'An error occurred' });
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.overlay} className="beacon-modal-wrapper" onClick={onClose}>
      <style>{`
        /* Override AdminPanel.css para el modal */
        .beacon-modal-wrapper * {
          color: inherit !important;
        }
        .beacon-modal-wrapper input,
        .beacon-modal-wrapper select,
        .beacon-modal-wrapper label,
        .beacon-modal-wrapper div,
        .beacon-modal-wrapper span {
          color: #0e1116 !important;
        }
        .beacon-modal-wrapper button {
          color: inherit !important;
        }
        /* Botones negros deben tener texto blanco */
        .beacon-modal-wrapper button[style*="background-color: rgb(14, 17, 22)"],
        .beacon-modal-wrapper button[style*="backgroundColor: rgb(14, 17, 22)"],
        .beacon-modal-wrapper button[style*="#0e1116"] {
          color: #ffffff !important;
        }
        
        input[type="checkbox"] {
          accentColor: #0e1116;
        }
        input[type="checkbox"]:hover {
          cursor: pointer;
        }
        @keyframes typewriter {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes modalFadeOut {
          from {
            opacity: 1;
            transform: scale(1);
          }
          to {
            opacity: 0;
            transform: scale(0.95);
          }
        }
        .modal-closing {
          animation: modalFadeOut 0.4s ease forwards;
        }
      `}</style>
      
      {/* Pantalla negra con video para nuevo dispositivo */}
      {showSuccessVideo && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: '#000000',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          gap: '32px'
        }}>
          <video
            autoPlay
            muted
            style={{
              width: '400px',
              height: 'auto',
              borderRadius: '16px',
            }}
            onLoadedMetadata={(e) => {
              // Aumentar velocidad de reproducción
              (e.target as HTMLVideoElement).playbackRate = 1.3;
            }}
            onEnded={() => {
              // Cuando el video termina, cerrar todo
              setShowSuccessVideo(false);
              setTypewriterText('');
              onClose();
            }}
          >
            <source src="/wavy2.mp4" type="video/mp4" />
          </video>
          <div style={{
            fontSize: '24px',
            fontWeight: 600,
            color: '#ffffff',
            textAlign: 'center',
            fontFamily: 'monospace',
            minHeight: '32px',
            animation: 'typewriter 0.1s ease',
          }}>
            {typewriterText}
          </div>
        </div>
      )}

      <div style={styles.modal} onClick={(e) => e.stopPropagation()} className={isClosing ? 'modal-closing' : ''}>
        {/* Overlay de carga cuando está guardando edición - también se desvanece con el modal */}
        {editingDevice && isLoading && !isClosing && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
            borderRadius: '16px',
            gap: '20px'
          }}>
            <div style={{
              width: '50px',
              height: '50px',
              border: '4px solid #e5e7eb',
              borderTopColor: '#0e1116',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            <p style={{
              fontSize: '15px',
              color: '#5b6472',
              fontWeight: 500,
            }}>
              Guardando cambios...
            </p>
          </div>
        )}
        
        {/* Header */}
        <div style={styles.header}>
          <div>
            <h2 style={styles.title}>{editingDevice ? 'Edit Device' : 'Configure Device'}</h2>
            <p style={styles.subtitle}>
              {step === 1 ? 'Device & Location'
                : step === 2 ? 'Customer Targeting'
                : 'Automations & Analytics'}
            </p>
          </div>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Progress */}
        <div style={styles.progressContainer}>
          <div style={styles.progressBar}>
            <div style={{ ...styles.progressFill, width: `${(step / 3) * 100}%` }} />
          </div>
          <span style={styles.progressText}>Step {step} of 3</span>
        </div>

        {/* Content */}
        <div style={styles.content}>
          {step === 1 && (
            <Step1 
              config={config} 
              setConfig={setConfig} 
              fieldErrors={fieldErrors} 
              lockedFields={lockedFields}
              isAdminView={isAdminView}
              lockingField={lockingField}
              lockReason={lockReason}
              onLockReasonChange={setLockReason}
              onLock={(field: string, save?: boolean) => {
                if (save && lockReason.trim()) {
                  handleLockField(field, lockReason);
                } else if (save) {
                  setLockingField(null);
                } else if (field) {
                  setLockingField(field);
                  setLockReason('');
                } else {
                  setLockingField(null);
                  setLockReason('');
                }
              }}
              onUnlock={handleUnlockField}
            />
          )}
          {step === 2 && (
            <Step2 
              config={config} 
              setConfig={setConfig} 
              fieldErrors={fieldErrors} 
              lockedFields={lockedFields}
              isAdminView={isAdminView}
              lockingField={lockingField}
              lockReason={lockReason}
              onLockReasonChange={setLockReason}
              onLock={(field: string, save?: boolean) => {
                if (save && lockReason.trim()) {
                  handleLockField(field, lockReason);
                } else if (save) {
                  setLockingField(null);
                } else if (field) {
                  setLockingField(field);
                  setLockReason('');
                } else {
                  setLockingField(null);
                  setLockReason('');
                }
              }}
              onUnlock={handleUnlockField}
            />
          )}
          {step === 3 && (
            <Step3 
              config={config} 
              setConfig={setConfig} 
              fieldErrors={fieldErrors} 
              lockedFields={lockedFields}
              isAdminView={isAdminView}
              lockingField={lockingField}
              lockReason={lockReason}
              onLockReasonChange={setLockReason}
              onLock={(field: string, save?: boolean) => {
                if (save && lockReason.trim()) {
                  handleLockField(field, lockReason);
                } else if (save) {
                  setLockingField(null);
                } else if (field) {
                  setLockingField(field);
                  setLockReason('');
                } else {
                  setLockingField(null);
                  setLockReason('');
                }
              }}
              onUnlock={handleUnlockField}
            />
          )}
          
          {fieldErrors.submit && (
            <div style={styles.errorBox}>{fieldErrors.submit}</div>
          )}
        </div>

        {/* Actions */}
        <div style={styles.actions}>
          {step > 1 && (
            <button style={styles.btnSecondary} onClick={handleBack} disabled={isLoading}>
              ← Back
            </button>
          )}
          {step < 3 && (
            <button style={styles.btnPrimary} onClick={handleNext}>
              Next →
            </button>
          )}
          {step === 3 && (
            <button style={styles.btnPrimary} onClick={handleSave} disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Device'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Step1({ config, setConfig, fieldErrors, lockedFields, isAdminView, lockingField, lockReason, onLockReasonChange, onLock, onUnlock }: any) {
  return (
    <div>
      <FormField
        label="Device name *"
        placeholder="e.g. Main Entrance Beacon"
        value={config.deviceName}
        onChange={(v) => setConfig({ ...config, deviceName: v })}
        error={fieldErrors.deviceName}
        fieldName="deviceName"
        lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
      />

      <div style={styles.row}>
        <FormField
          label="Device model"
          type="select"
          options={DEVICE_MODELS}
          value={config.deviceModel}
          onChange={(v) => setConfig({ ...config, deviceModel: v })}
          style={{ flex: 1 }}
          fieldName="deviceModel"
          lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        />
        <FormField
          label="Serial number *"
          placeholder="e.g. ABC123XYZ"
          value={config.serialNumber}
          onChange={(v) => setConfig({ ...config, serialNumber: v })}
          error={fieldErrors.serialNumber}
          style={{ flex: 1, marginLeft: '12px' }}
          fieldName="serialNumber"
          lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        />
      </div>

      <div style={styles.row}>
        <FormField
          label="Establishment type *"
          type="select"
          options={ESTABLISHMENT_TYPES}
          value={config.establishmentType}
          onChange={(v) => setConfig({ ...config, establishmentType: v })}
          error={fieldErrors.establishmentType}
          style={{ flex: 1 }}
          fieldName="establishmentType"
          lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        />
        <FormField
          label="Business location *"
          placeholder="e.g. Main Store, Downtown"
          value={config.businessLocation}
          onChange={(v) => setConfig({ ...config, businessLocation: v })}
          error={fieldErrors.businessLocation}
          style={{ flex: 1, marginLeft: '12px' }}
          fieldName="businessLocation"
          lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        />
      </div>

      <div style={styles.row}>
        <FormField
          label="Installation area *"
          type="select"
          options={INSTALLATION_AREAS}
          value={config.installationArea}
          onChange={(v) => setConfig({ ...config, installationArea: v })}
          error={fieldErrors.installationArea}
          style={{ flex: 1 }}
          fieldName="installationArea"
          lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
        />
        <div style={{ flex: 1, marginLeft: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <label style={styles.label}>Detection radius: <strong>{config.detectionRadius}m</strong></label>
            {isAdminView && (
              <button
                type="button"
                onClick={() => {
                  if (lockedFields && lockedFields['detectionRadius']) {
                    onUnlock('detectionRadius');
                  } else {
                    onLock('detectionRadius');
                  }
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '0',
                  display: 'flex',
                  alignItems: 'center',
                  color: (lockedFields && lockedFields['detectionRadius']) ? '#ef4444' : '#6b7280',
                }}
                title={(lockedFields && lockedFields['detectionRadius']) ? 'Desbloquear campo' : 'Bloquear campo'}
              >
                {(lockedFields && lockedFields['detectionRadius']) ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5-1.71 0-3.23.86-4.13 2.17l1.46 1.46C9.94 3.7 10.92 3 12 3c1.66 0 3 1.34 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
                  </svg>
                )}
              </button>
            )}
          </div>
          
          {lockingField === 'detectionRadius' && (
            <div style={{
              display: 'flex',
              gap: '6px',
              marginBottom: '8px',
              alignItems: 'stretch',
            }}>
              <input
                type="text"
                placeholder="Razón del bloqueo..."
                value={lockReason}
                onChange={(e) => onLockReasonChange(e.target.value)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  fontSize: '11px',
                  border: '1px solid #d0d7de',
                  borderRadius: '4px',
                  height: '28px',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (lockReason.trim()) {
                    onLock('detectionRadius', true);
                  }
                }}
                style={{
                  padding: '0 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: '#10b981',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  height: '28px',
                  minWidth: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ✓
              </button>
              <button
                type="button"
                onClick={() => onLock(null)}
                style={{
                  padding: '0 10px',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  height: '28px',
                  minWidth: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ✕
              </button>
            </div>
          )}
          
          <input
            type="range"
            min="1"
            max="600"
            value={config.detectionRadius}
            onChange={(e) => setConfig({ ...config, detectionRadius: parseInt(e.target.value) })}
            style={styles.slider}
            disabled={lockedFields && lockedFields['detectionRadius']}
          />
          {lockedFields && lockedFields['detectionRadius'] && !isAdminView && (
            <div style={{
              marginTop: '6px',
              padding: '8px 12px',
              backgroundColor: '#fee2e2',
              border: '1px solid #fca5a5',
              borderRadius: '6px',
              fontSize: '12px',
              color: '#991b1b',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
              </svg>
              <span>{lockedFields['detectionRadius']}</span>
            </div>
          )}
        </div>
      </div>

      <div style={styles.presetButtons}>
        {[{ label: 'Close (10m)', val: 10 }, { label: 'Medium (25m)', val: 25 }, { label: 'Far (100m)', val: 100 }, { label: 'Extended (300m)', val: 300 }].map((p) => (
          <button
            key={p.label}
            style={{
              ...styles.presetBtn,
              ...(config.detectionRadius === p.val ? styles.presetBtnActive : {}),
            }}
            onClick={() => setConfig({ ...config, detectionRadius: p.val })}
            disabled={lockedFields && lockedFields['detectionRadius']}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Step2({ config, setConfig, fieldErrors, lockedFields, isAdminView, lockingField, lockReason, onLockReasonChange, onLock, onUnlock }: any) {
  const isTargetedSegmentsLocked = lockedFields && lockedFields['targetedSegments'];
  const isTriggerTypeLocked = lockedFields && lockedFields['triggerType'];
  const isExperienceTypeLocked = lockedFields && lockedFields['experienceType'];
  
  return (
    <div>
      <div style={styles.sectionTitle}>Customer Segments *</div>
      {isTargetedSegmentsLocked && (
        <div style={{
          marginBottom: '12px',
          padding: '8px 12px',
          backgroundColor: '#fee2e2',
          border: '1px solid #fca5a5',
          borderRadius: '6px',
          fontSize: '12px',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <span>🔒</span>
          <span>{isTargetedSegmentsLocked}</span>
        </div>
      )}
      <div style={styles.checklistGrid}>
        {CUSTOMER_SEGMENTS.map((segment) => (
          <label key={segment} style={{ ...styles.checklistItem, ...(isTargetedSegmentsLocked ? { opacity: 0.6, cursor: 'not-allowed' } : {}) }}>
            <input
              type="checkbox"
              checked={config.targetedSegments.includes(segment)}
              onChange={(e) => {
                if (!isTargetedSegmentsLocked) {
                  if (e.target.checked) {
                    setConfig({
                      ...config,
                      targetedSegments: [...config.targetedSegments, segment],
                    });
                  } else {
                    setConfig({
                      ...config,
                      targetedSegments: config.targetedSegments.filter((s: string) => s !== segment),
                    });
                  }
                }
              }}
              style={styles.checklistCheckbox}
              disabled={isTargetedSegmentsLocked}
            />
            <span style={styles.checklistLabel}>{segment}</span>
          </label>
        ))}
      </div>
      {fieldErrors.targetedSegments && (
        <div style={styles.fieldError}>{fieldErrors.targetedSegments}</div>
      )}

      <div style={{ marginTop: '24px', marginBottom: '20px' }}>
        <div style={styles.row}>
          <div style={{ flex: 1 }}>
            <FormField
              label="Trigger type"
              type="select"
              options={['Entering', 'Dwell time', 'Returning', 'Leaving']}
              value={config.triggerType}
              onChange={(v) => setConfig({ ...config, triggerType: v })}
              fieldName="triggerType"
              lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
            />
          </div>
          <FormField
            label="Minimum dwell time"
            type="select"
            options={['Immediately', '10 seconds', '30 seconds', '1 minute']}
            value={config.minimumDwellTime}
            onChange={(v) => setConfig({ ...config, minimumDwellTime: v })}
            style={{ flex: 1, marginLeft: '12px' }}
          />
        </div>
      </div>

      <FormField
        label="Experience type *"
        type="select"
        options={EXPERIENCE_MULTIPLE}
        value={config.experienceType}
        onChange={(v) => setConfig({ ...config, experienceType: v, experienceMultiple: v === 'More than one' ? config.experienceMultiple : [] })}
        error={fieldErrors.experienceType}
        fieldName="experienceType"
        lockedFields={lockedFields}
        isAdminView={isAdminView}
        lockingField={lockingField}
        lockReason={lockReason}
        onLockReasonChange={onLockReasonChange}
        onLock={onLock}
        onUnlock={onUnlock}
      />

      {config.experienceType === 'More than one' && (
        <div style={{ marginTop: '16px' }}>
          <div style={styles.sectionTitle}>Select up to 3 experiences</div>
          <div style={styles.checklistGrid}>
            {EXPERIENCE_TYPES.map((exp) => (
              <label key={exp} style={styles.checklistItem}>
                <input
                  type="checkbox"
                  checked={config.experienceMultiple.includes(exp)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      if (config.experienceMultiple.length < 3) {
                        setConfig({
                          ...config,
                          experienceMultiple: [...config.experienceMultiple, exp],
                        });
                      }
                    } else {
                      setConfig({
                        ...config,
                        experienceMultiple: config.experienceMultiple.filter((e) => e !== exp),
                      });
                    }
                  }}
                  disabled={config.experienceMultiple.length >= 3 && !config.experienceMultiple.includes(exp)}
                  style={styles.checklistCheckbox}
                />
                <span style={styles.checklistLabel}>{exp}</span>
              </label>
            ))}
          </div>
          {fieldErrors.experienceMultiple && (
            <div style={styles.fieldError}>{fieldErrors.experienceMultiple}</div>
          )}
        </div>
      )}
    </div>
  );
}

function Step3({ config, setConfig, fieldErrors, lockedFields, isAdminView, lockingField, lockReason, onLockReasonChange, onLock, onUnlock }: any) {
  const CheckboxWithLock = ({ fieldName, checked, onChange, label }: any) => {
    const isLocked = lockedFields && lockedFields[fieldName];
    const isLocking = lockingField === fieldName;
    
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={checked}
              onChange={onChange}
              disabled={isLocked}
            />
            <span>{label}</span>
          </label>
          {isAdminView && (
            <button
              type="button"
              onClick={() => {
                if (isLocked) {
                  onUnlock(fieldName);
                } else {
                  onLock(fieldName);
                }
              }}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0',
                display: 'flex',
                alignItems: 'center',
                color: isLocked ? '#ef4444' : '#6b7280',
              }}
              title={isLocked ? 'Desbloquear campo' : 'Bloquear campo'}
            >
              {isLocked ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18 8h-1V6c0-2.76-2.24-5-5-5-1.71 0-3.23.86-4.13 2.17l1.46 1.46C9.94 3.7 10.92 3 12 3c1.66 0 3 1.34 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
                </svg>
              )}
            </button>
          )}
        </div>
        
        {isLocking && (
          <div style={{
            display: 'flex',
            gap: '6px',
            marginTop: '6px',
            marginBottom: '8px',
            marginLeft: '0px',
            alignItems: 'stretch',
          }}>
            <input
              type="text"
              placeholder="Razón del bloqueo..."
              value={lockReason}
              onChange={(e) => onLockReasonChange(e.target.value)}
              style={{
                flex: 1,
                padding: '6px 8px',
                fontSize: '11px',
                border: '1px solid #d0d7de',
                borderRadius: '4px',
                height: '28px',
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (lockReason.trim()) {
                  onLock(fieldName, true);
                }
              }}
              style={{
                padding: '0 10px',
                fontSize: '11px',
                fontWeight: 600,
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                height: '28px',
                minWidth: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✓
            </button>
            <button
              type="button"
              onClick={() => onLock(null)}
              style={{
                padding: '0 10px',
                fontSize: '11px',
                fontWeight: 600,
                backgroundColor: '#ef4444',
                color: '#ffffff',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                height: '28px',
                minWidth: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
          </div>
        )}
        
        {isLocked && !isAdminView && (
          <div style={{
            marginTop: '6px',
            marginBottom: '12px',
            padding: '8px 12px',
            backgroundColor: '#fee2e2',
            border: '1px solid #fca5a5',
            borderRadius: '6px',
            fontSize: '12px',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
            </svg>
            <span>{isLocked}</span>
          </div>
        )}
      </div>
    );
  };
  
  return (
    <div>
      <div style={styles.sectionTitle}>Smart Rules</div>

      <CheckboxWithLock
        fieldName="enableFirstVisitWelcome"
        checked={config.enableFirstVisitWelcome}
        onChange={(e: any) => setConfig({ ...config, enableFirstVisitWelcome: e.target.checked })}
        label="First-visit welcome"
      />

      <CheckboxWithLock
        fieldName="enableReturningCustomerRecognition"
        checked={config.enableReturningCustomerRecognition}
        onChange={(e: any) => setConfig({ ...config, enableReturningCustomerRecognition: e.target.checked })}
        label="Returning customer recognition"
      />

      <CheckboxWithLock
        fieldName="enableWinBackCampaigns"
        checked={config.enableWinBackCampaigns}
        onChange={(e: any) => setConfig({ ...config, enableWinBackCampaigns: e.target.checked })}
        label={`Win-back campaigns (after ${config.winBackThresholdDays} days)`}
      />

      <CheckboxWithLock
        fieldName="enableQuietHours"
        checked={config.enableQuietHours}
        onChange={(e: any) => setConfig({ ...config, enableQuietHours: e.target.checked })}
        label="Enable quiet hours"
      />

      {config.enableQuietHours && (
        <div style={styles.row}>
          <FormField
            label="Start time"
            type="time"
            value={config.quietHoursStart}
            onChange={(v) => setConfig({ ...config, quietHoursStart: v })}
            error={fieldErrors.quietHoursStart}
            style={{ flex: 1 }}
          />
          <FormField
            label="End time"
            type="time"
            value={config.quietHoursEnd}
            onChange={(v) => setConfig({ ...config, quietHoursEnd: v })}
            error={fieldErrors.quietHoursEnd}
            style={{ flex: 1, marginLeft: '12px' }}
          />
        </div>
      )}

      <div style={{ ...styles.sectionTitle, marginTop: '20px' }}>Analytics</div>

      <CheckboxWithLock
        fieldName="enableVisitAnalytics"
        checked={config.enableVisitAnalytics}
        onChange={(e: any) => setConfig({ ...config, enableVisitAnalytics: e.target.checked })}
        label="Enable visit analytics"
      />
    </div>
  );
}

function FormField({ label, type = 'text', placeholder, value, onChange, options, error, style, fieldName, lockedFields, isAdminView, onLock, onUnlock, lockingField, lockReason, onLockReasonChange }: any) {
  const isLocked = lockedFields && fieldName && lockedFields[fieldName];
  const isLocking = lockingField === fieldName;
  
  return (
    <div style={{ ...styles.field, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
        {label && <label style={styles.label}>{label}</label>}
        {isAdminView && fieldName && (
          <button
            type="button"
            onClick={() => {
              if (isLocked) {
                onUnlock(fieldName);
              } else {
                onLock(fieldName);
              }
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0',
              display: 'flex',
              alignItems: 'center',
              color: isLocked ? '#ef4444' : '#6b7280',
            }}
            title={isLocked ? 'Desbloquear campo' : 'Bloquear campo'}
          >
            {isLocked ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5-1.71 0-3.23.86-4.13 2.17l1.46 1.46C9.94 3.7 10.92 3 12 3c1.66 0 3 1.34 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
              </svg>
            )}
          </button>
        )}
      </div>
      
      {isLocking && (
        <div style={{
          display: 'flex',
          gap: '6px',
          marginBottom: '8px',
          alignItems: 'stretch',
        }}>
          <input
            type="text"
            placeholder="Razón del bloqueo..."
            value={lockReason}
            onChange={(e) => onLockReasonChange(e.target.value)}
            style={{
              flex: 1,
              padding: '6px 8px',
              fontSize: '11px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              height: '28px',
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (lockReason.trim()) {
                onLock(fieldName, true);
              }
            }}
            style={{
              padding: '0 10px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: '#10b981',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              height: '28px',
              minWidth: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✓
          </button>
          <button
            type="button"
            onClick={() => onLock(null)}
            style={{
              padding: '0 10px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: '#ef4444',
              color: '#ffffff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              height: '28px',
              minWidth: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>
      )}
      
      {type === 'select' ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...styles.input, ...styles.selectInput }}
          disabled={isLocked}
        >
          <option value="">Select...</option>
          {options?.map((opt: string) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : type === 'time' ? (
        <input
          type="time"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...styles.input, ...styles.selectInput }}
          disabled={isLocked}
        />
      ) : (
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...styles.input, ...(error ? { borderColor: '#ef4444' } : {}), ...(isLocked ? { backgroundColor: '#f3f4f6', cursor: 'not-allowed' } : {}) }}
          disabled={isLocked}
        />
      )}
      {isLocked && !isAdminView && (
        <div style={{
          marginTop: '6px',
          padding: '8px 12px',
          backgroundColor: '#fee2e2',
          border: '1px solid #fca5a5',
          borderRadius: '6px',
          fontSize: '12px',
          color: '#991b1b',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#991b1b">
            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z"/>
          </svg>
          <span>{isLocked}</span>
        </div>
      )}
      {error && <div style={styles.fieldError}>{error}</div>}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
    width: '100%',
    maxWidth: '900px',
    maxHeight: '85vh',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '28px 32px',
    borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
    flexShrink: 0,
  },
  title: {
    fontSize: '24px',
    fontWeight: 600,
    color: '#0e1116',
    margin: '0 0 6px 0',
  },
  subtitle: {
    fontSize: '13px',
    color: '#5b6472',
    margin: 0,
  },
  checklistGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
    marginBottom: '16px',
  },
  checklistItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '14px 16px',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    gap: '12px',
  },
  checklistCheckbox: {
    width: '20px',
    height: '20px',
    cursor: 'pointer',
    flexShrink: 0,
    accentColor: '#0e1116',
  } as any,
  checklistLabel: {
    fontSize: '14px',
    color: '#0e1116',
    fontWeight: 500,
    cursor: 'pointer',
    userSelect: 'none',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    color: '#8a9099',
    cursor: 'pointer',
    padding: '4px 8px',
  },
  progressContainer: {
    padding: '12px 32px',
    borderBottom: '1px solid rgba(0, 0, 0, 0.04)',
    flexShrink: 0,
  },
  progressBar: {
    height: '3px',
    backgroundColor: '#e5e7eb',
    borderRadius: '2px',
    marginBottom: '8px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0e1116',
    transition: 'width 0.3s ease',
  },
  progressText: {
    fontSize: '11px',
    color: '#8a9099',
    fontWeight: 600,
  },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: '28px 32px',
    display: 'flex',
    flexDirection: 'column',
  },
  field: {
    marginBottom: '16px',
  },
  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    color: '#0e1116',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #d0d7de',
    borderRadius: '8px',
    fontFamily: 'inherit',
    transition: 'all 0.2s ease',
    boxSizing: 'border-box',
  },
  selectInput: {
    appearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%235b6472' d='M1 1l5 5 5-5'/%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 10px center',
    paddingRight: '32px',
  },
  fieldError: {
    fontSize: '11px',
    color: '#ef4444',
    marginTop: '4px',
  },
  errorBox: {
    padding: '12px',
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#991b1b',
    marginTop: '16px',
  },
  row: {
    display: 'flex',
    gap: '12px',
    marginBottom: '16px',
  },
  rangeSection: {
    marginTop: '16px',
    marginBottom: '16px',
  },
  rangeHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  slider: {
    width: '100%',
    height: '5px',
    borderRadius: '3px',
    background: '#d0d7de',
    outline: 'none',
    WebkitAppearance: 'none',
    marginBottom: '12px',
  } as any,
  presetButtons: {
    display: 'flex',
    gap: '8px',
  },
  presetBtn: {
    flex: 1,
    padding: '8px 12px',
    fontSize: '12px',
    border: '1px solid #d0d7de',
    borderRadius: '6px',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontWeight: 500,
  },
  presetBtnActive: {
    backgroundColor: '#0e1116',
    color: '#ffffff !important' as any,
    borderColor: '#0e1116',
  },
  sectionTitle: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#8a9099',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '12px',
    marginTop: '0',
  },
  chipGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '12px',
    marginBottom: '16px',
  },
  chip: {
    padding: '14px 18px',
    fontSize: '14px',
    border: '1px solid #d0d7de',
    borderRadius: '8px',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    textAlign: 'center',
    fontWeight: 500,
    color: '#0e1116',
    minHeight: '50px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: '1.4',
  },
  chipActive: {
    backgroundColor: '#0e1116',
    color: '#ffffff !important' as any,
    borderColor: '#0e1116',
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '13px',
    color: '#0e1116',
    marginBottom: '12px',
    cursor: 'pointer',
    gap: '8px',
  },
  actions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    padding: '20px 32px',
    borderTop: '1px solid rgba(0, 0, 0, 0.08)',
    flexShrink: 0,
  },
  btnPrimary: {
    padding: '14px 40px',
    fontSize: '15px',
    fontWeight: 600,
    backgroundColor: '#0e1116',
    color: '#ffffff !important' as any,
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    minWidth: '160px',
  },
  btnSecondary: {
    padding: '14px 40px',
    fontSize: '15px',
    fontWeight: 600,
    backgroundColor: '#f3f4f6',
    color: '#0e1116',
    border: '1px solid #d0d7de',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    minWidth: '160px',
  },
};
