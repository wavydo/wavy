import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useMutation } from '@tanstack/react-query';
import { trackOnboardingEvent } from '../lib/analytics';

type UserType = 'person' | 'business' | null;

interface BusinessData {
  businessName: string;
  category: string;
  hasPhone: boolean;
  phone?: string;
  hasEmail: boolean;
  businessEmail?: string;
  country: string;
  region: string;
  address: string;
  description: string;
}

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(0);
  const [userType, setUserType] = useState<UserType>(null);
  const [loading, setLoading] = useState(true);
  const [businessData, setBusinessData] = useState<BusinessData>({
    businessName: '',
    category: '',
    hasPhone: false,
    hasEmail: false,
    country: 'República Dominicana',
    region: '',
    address: '',
    description: '',
  });

  // Check user state on mount
  useEffect(() => {
    const checkUserState = async () => {
      try {
        // Track onboarding started
        trackOnboardingEvent('started');
        
        const response = await fetch('/api/dashboard/user-data', {
          credentials: 'include',
        });
        
        if (response.ok) {
          const data = await response.json();
          
          // If already in standby, redirect to pending page
          if (data.user.userState === 'standby') {
            setLocation('/application-pending');
            return;
          }
          
          // If already a business or person, redirect appropriately
          if (data.user.userState === 'business' && data.user.accountType === 'establishment') {
            setLocation('/dashboard/business');
            return;
          }
          
          if (data.user.userState === 'person') {
            setLocation('/dashboard/user');
            return;
          }
        }
      } catch (error) {
        console.error('Error checking user state:', error);
      } finally {
        setLoading(false);
      }
    };

    checkUserState();
  }, [setLocation]);

  // Track step views for business onboarding
  useEffect(() => {
    if (step > 0 && userType === 'business') {
      trackOnboardingEvent('step_viewed', step, 'business');
    }
  }, [step, userType]);

  const categories = [
    { 
      id: 'restaurant', 
      name: 'Restaurant', 
      icon: (
        <>
          <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/>
          <path d="M7 2v20"/>
          <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>
        </>
      )
    },
    { 
      id: 'cafe', 
      name: 'Café', 
      icon: (
        <>
          <path d="M18 8h1a4 4 0 0 1 0 8h-1"/>
          <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
          <line x1="6" y1="1" x2="6" y2="4"/>
          <line x1="10" y1="1" x2="10" y2="4"/>
          <line x1="14" y1="1" x2="14" y2="4"/>
        </>
      )
    },
    { 
      id: 'bar', 
      name: 'Bar', 
      icon: (
        <>
          <path d="M9 2l1 10H8L9 2z"/>
          <path d="M9 12v10"/>
          <path d="M15 2l1 10h-2l1-10z"/>
          <path d="M15 12v10"/>
          <circle cx="9" cy="20" r="2"/>
          <circle cx="15" cy="20" r="2"/>
        </>
      )
    },
    { 
      id: 'retail', 
      name: 'Retail', 
      icon: (
        <>
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </>
      )
    },
    { 
      id: 'grocery', 
      name: 'Grocery', 
      icon: (
        <>
          <circle cx="9" cy="21" r="1"/>
          <circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
        </>
      )
    },
    { 
      id: 'entertainment', 
      name: 'Entertainment', 
      icon: (
        <>
          <rect x="2" y="7" width="20" height="15" rx="2"/>
          <polyline points="17 2 12 7 7 2"/>
        </>
      )
    },
    { 
      id: 'services', 
      name: 'Services', 
      icon: (
        <>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
        </>
      )
    },
    { 
      id: 'other', 
      name: 'Other', 
      icon: (
        <>
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </>
      )
    },
  ];

  const dominicanRegions = [
    'Santo Domingo', 'Santiago', 'La Romana', 'Puerto Plata', 
    'San Pedro de Macorís', 'La Vega', 'San Cristóbal', 'Higüey',
    'San Francisco de Macorís', 'Moca', 'Baní', 'Bonao',
    'Mao', 'Azua', 'Barahona', 'Nagua', 'Otra'
  ];

  const updateUserTypeMutation = useMutation({
    mutationFn: async (type: 'person' | 'business') => {
      const res = await fetch('/api/auth/update-user-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userState: type }),
        credentials: 'include',
      });
      
      if (!res.ok) throw new Error('Failed to update user type');
      return res.json();
    },
    onSuccess: (_, type) => {
      if (type === 'person') {
        setLocation('/dashboard/user');
      }
    },
  });

  const submitBusinessMutation = useMutation({
    mutationFn: async (data: BusinessData) => {
      const res = await fetch('/api/auth/submit-business-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        credentials: 'include',
      });
      
      if (!res.ok) throw new Error('Failed to submit application');
      return res.json();
    },
    onSuccess: () => {
      // Redirect to application pending page
      setLocation('/application-pending');
    },
  });

  const handleSelectUserType = (type: UserType) => {
    setUserType(type);
    
    // Track type selection
    trackOnboardingEvent('type_selected', 0, type as 'person' | 'business');
    
    if (type === 'person') {
      updateUserTypeMutation.mutate('person');
    } else if (type === 'business') {
      setStep(1);
    }
  };

  const handleBusinessSubmit = () => {
    // Track completion
    trackOnboardingEvent('completed', 7, 'business', {
      businessName: businessData.businessName,
      category: businessData.category,
      city: businessData.region,
    });
    
    submitBusinessMutation.mutate(businessData);
  };

  const isStepComplete = () => {
    switch(step) {
      case 1: return businessData.businessName.trim().length > 0;
      case 2: return businessData.category.length > 0;
      case 3: return true;
      case 4: return true;
      case 5: return businessData.region.length > 0;
      case 6: return businessData.address.trim().length > 0;
      case 7: return businessData.description.trim().length > 10;
      default: return false;
    }
  };

  // Show loading while checking state
  if (loading) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 48,
            height: 48,
            border: '4px solid #f0f0f0',
            borderTopColor: '#16141f',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto'
          }} />
          <style>{`
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Initial selection
  if (step === 0) {
    return (
      <div style={styles.container}>
        {/* Logo Header */}
        <div style={styles.logoHeader}>
          <img 
            src="/roko.png" 
            alt="Wavy" 
            style={styles.logo}
          />
        </div>

        {/* Back button */}
        <button
          onClick={() => setLocation('/auth')}
          style={styles.backButton}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#16141f';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = 'rgba(22,20,31,0.5)';
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
          <span>Back</span>
        </button>

        <div style={styles.content}>
          <div style={styles.header}>
            <h1 style={styles.title}>Tell us about yourself</h1>
            <p style={styles.subtitle}>This helps us personalize your experience</p>
          </div>

          <div style={styles.optionsContainer}>
            <button
              onClick={() => handleSelectUserType('person')}
              style={styles.optionCard}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = 'rgba(22,20,31,0.15)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(0,0,0,0.1)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
              }}
            >
              <div style={styles.optionIconContainer}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16141f" strokeWidth="1.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                  <circle cx="12" cy="7" r="4"/>
                </svg>
              </div>
              <h3 style={styles.optionTitle}>I'm a person</h3>
              <p style={styles.optionDescription}>
                Use Wavy for personal shopping and payments
              </p>
            </button>

            <button
              onClick={() => handleSelectUserType('business')}
              style={styles.optionCard}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = 'rgba(22,20,31,0.15)';
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = 'rgba(0,0,0,0.1)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)';
              }}
            >
              <div style={styles.optionIconContainer}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16141f" strokeWidth="1.5">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                  <polyline points="9 22 9 12 15 12 15 22"/>
                </svg>
              </div>
              <h3 style={styles.optionTitle}>I have a business</h3>
              <p style={styles.optionDescription}>
                Accept payments and offer discounts to customers
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Business onboarding carousel
  return (
    <div style={styles.container}>
      {/* Logo Header */}
      <div style={styles.logoHeader}>
        <img 
          src="/roko.png" 
          alt="Wavy" 
          style={styles.logo}
        />
      </div>

      {/* Back button */}
      <button
        onClick={() => step > 1 ? setStep(step - 1) : setStep(0)}
        style={styles.backButton}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = '#16141f';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = 'rgba(22,20,31,0.5)';
        }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        <span>Back</span>
      </button>

      <div style={styles.carouselContainer}>
        {/* Progress */}
        <div style={styles.progressContainer}>
          <div style={styles.progressBar}>
            <div style={{ ...styles.progressFill, width: `${(step / 7) * 100}%` }} />
          </div>
          <span style={styles.progressText}>Step {step} of 7</span>
        </div>
        
        <div style={styles.questionCard}>
          {/* Question 1: Business Name */}
          {step === 1 && (
            <>
              <h2 style={styles.questionTitle}>What's your business name?</h2>
              <input
                type="text"
                value={businessData.businessName}
                onChange={(e) => setBusinessData({ ...businessData, businessName: e.target.value })}
                placeholder="e.g., Central Café"
                autoFocus
                className="auth-input"
                style={styles.input}
              />
            </>
          )}

          {/* Question 2: Category */}
          {step === 2 && (
            <>
              <h2 style={styles.questionTitle}>What type of business is it?</h2>
              <div style={styles.categoriesGrid}>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setBusinessData({ ...businessData, category: cat.id });
                      setTimeout(() => setStep(3), 200);
                    }}
                    style={{
                      ...styles.categoryButton,
                      ...(businessData.category === cat.id ? styles.categoryButtonActive : {})
                    }}
                    onMouseEnter={(e) => {
                      if (businessData.category !== cat.id) {
                        e.currentTarget.style.borderColor = 'rgba(22,20,31,0.15)';
                        e.currentTarget.style.background = '#fafafa';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (businessData.category !== cat.id) {
                        e.currentTarget.style.borderColor = 'rgba(0,0,0,0.1)';
                        e.currentTarget.style.background = 'white';
                      }
                    }}
                  >
                    <svg 
                      width="18" 
                      height="18" 
                      viewBox="0 0 24 24" 
                      fill="none" 
                      stroke="currentColor" 
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ marginRight: '0.5rem', flexShrink: 0 }}
                    >
                      {cat.icon}
                    </svg>
                    {cat.name}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Question 3: Phone */}
          {step === 3 && (
            <>
              <h2 style={styles.questionTitle}>Does your business have a phone number?</h2>
              <div style={styles.yesNoContainer}>
                <button
                  onClick={() => setBusinessData({ ...businessData, hasPhone: true })}
                  style={{
                    ...styles.yesNoButton,
                    ...(businessData.hasPhone ? styles.yesNoButtonActive : {})
                  }}
                >
                  Yes
                </button>
                <button
                  onClick={() => {
                    setBusinessData({ ...businessData, hasPhone: false, phone: '' });
                    setTimeout(() => setStep(4), 200);
                  }}
                  style={{
                    ...styles.yesNoButton,
                    ...(!businessData.hasPhone && businessData.phone === '' ? styles.yesNoButtonActive : {})
                  }}
                >
                  No
                </button>
              </div>
              {businessData.hasPhone && (
                <div style={{ position: 'relative', marginTop: '1.5rem' }}>
                  <input
                    type="tel"
                    value={businessData.phone || ''}
                    onChange={(e) => setBusinessData({ ...businessData, phone: e.target.value })}
                    placeholder="(809) 555-1234"
                    className="auth-input"
                    style={{ ...styles.input, paddingRight: businessData.phone && businessData.phone.length > 0 ? '115px' : '16px' }}
                  />
                  {businessData.phone && businessData.phone.length > 0 && (
                    <button
                      onClick={() => setStep(4)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        padding: '5px 20px',
                        background: '#16141f',
                        color: 'white',
                        border: 'none',
                        borderRadius: '20px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#2a2738';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#16141f';
                      }}
                    >
                      Continue
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* Question 4: Business Email */}
          {step === 4 && (
            <>
              <h2 style={styles.questionTitle}>Do you have a business email?</h2>
              <div style={styles.yesNoContainer}>
                <button
                  onClick={() => setBusinessData({ ...businessData, hasEmail: true })}
                  style={{
                    ...styles.yesNoButton,
                    ...(businessData.hasEmail ? styles.yesNoButtonActive : {})
                  }}
                >
                  Yes
                </button>
                <button
                  onClick={() => {
                    setBusinessData({ ...businessData, hasEmail: false, businessEmail: '' });
                    setTimeout(() => setStep(5), 200);
                  }}
                  style={{
                    ...styles.yesNoButton,
                    ...(!businessData.hasEmail && businessData.businessEmail === '' ? styles.yesNoButtonActive : {})
                  }}
                >
                  No
                </button>
              </div>
              {businessData.hasEmail && (
                <div style={{ position: 'relative', marginTop: '1.5rem' }}>
                  <input
                    type="email"
                    value={businessData.businessEmail || ''}
                    onChange={(e) => setBusinessData({ ...businessData, businessEmail: e.target.value })}
                    placeholder="contact@yourbusiness.com"
                    className="auth-input"
                    style={{ ...styles.input, paddingRight: businessData.businessEmail && businessData.businessEmail.length > 0 ? '115px' : '16px' }}
                  />
                  {businessData.businessEmail && businessData.businessEmail.length > 0 && (
                    <button
                      onClick={() => setStep(5)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        padding: '5px 20px',
                        background: '#16141f',
                        color: 'white',
                        border: 'none',
                        borderRadius: '20px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        whiteSpace: 'nowrap',
                        height: '32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#2a2738';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#16141f';
                      }}
                    >
                      Continue
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* Question 5: Region */}
          {step === 5 && (
            <>
              <h2 style={styles.questionTitle}>Which city is your business in?</h2>
              <div style={{ position: 'relative' }}>
                <select
                  value={businessData.region}
                  onChange={(e) => setBusinessData({ ...businessData, region: e.target.value })}
                  className="auth-input"
                  style={{
                    ...styles.select,
                    appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2316141f' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'right 16px center',
                    paddingRight: '48px',
                  }}
                >
                  <option value="" disabled>Select a city</option>
                  {dominicanRegions.map((region) => (
                    <option key={region} value={region}>{region}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Question 6: Address */}
          {step === 6 && (
            <>
              <h2 style={styles.questionTitle}>What's the address?</h2>
              <input
                type="text"
                value={businessData.address}
                onChange={(e) => setBusinessData({ ...businessData, address: e.target.value })}
                placeholder="Main Street #123"
                autoFocus
                className="auth-input"
                style={styles.input}
              />
            </>
          )}

          {/* Question 7: Description */}
          {step === 7 && (
            <>
              <h2 style={styles.questionTitle}>Tell us briefly about your business</h2>
              <textarea
                value={businessData.description}
                onChange={(e) => setBusinessData({ ...businessData, description: e.target.value })}
                placeholder="We offer authentic Dominican cuisine in a family atmosphere..."
                autoFocus
                className="auth-input"
                style={styles.textarea}
                rows={3}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', gap: '1rem' }}>
                <button
                  onClick={() => {
                    setBusinessData({ ...businessData, description: '' });
                    handleBusinessSubmit();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'rgba(22,20,31,0.5)',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                    padding: '4px 8px',
                    transition: 'color 0.2s',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#16141f';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'rgba(22,20,31,0.5)';
                  }}
                >
                  Skip for now
                </button>
                <p style={{ ...styles.hint, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {businessData.description.length}/200 characters
                </p>
              </div>
            </>
          )}

          {/* Navigation */}
          {isStepComplete() && ![2, 3, 4].includes(step) && (
            <button 
              onClick={() => step < 7 ? setStep(step + 1) : handleBusinessSubmit()}
              disabled={submitBusinessMutation.isPending}
              style={styles.continueButton}
              onMouseEnter={(e) => {
                if (!submitBusinessMutation.isPending) {
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(22,20,31,0.3)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {step === 7 
                ? (submitBusinessMutation.isPending ? 'Submitting...' : 'Submit Application')
                : 'Continue'
              }
            </button>
          )}
        </div>
      </div>

      <style>{`
        .auth-input {
          width: 100%;
          padding: 14px 16px;
          border: 1.5px solid rgba(0,0,0,0.1);
          border-radius: 12px;
          font-size: 15px;
          font-family: inherit;
          transition: all 0.2s;
          background: white;
          color: #16141f;
        }
        .auth-input::placeholder {
          color: rgba(22,20,31,0.4);
        }
        .auth-input:focus {
          outline: none;
          border-color: #5e79db;
          box-shadow: 0 0 0 3px rgba(94,121,219,0.1);
        }
        .auth-input option {
          padding: 12px 16px;
          background: white;
          color: #16141f;
          font-size: 15px;
        }
        .auth-input option:hover {
          background: #f8fafc;
        }
        .auth-input option:checked {
          background: #16141f;
          color: white;
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'white',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
    position: 'relative',
  } as React.CSSProperties,
  logoHeader: {
    position: 'absolute',
    top: '32px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 10,
  } as React.CSSProperties,
  logo: {
    width: '140px',
    height: 'auto',
    display: 'block',
  } as React.CSSProperties,
  backButton: {
    position: 'absolute',
    top: 32,
    left: 32,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: 0,
    background: 'none',
    border: 'none',
    fontSize: 13,
    fontWeight: 500,
    color: 'rgba(22,20,31,0.5)',
    cursor: 'pointer',
    transition: 'color 0.15s ease',
    zIndex: 10,
  } as React.CSSProperties,
  content: {
    maxWidth: '1100px',
    width: '100%',
    marginTop: '80px',
  } as React.CSSProperties,
  header: {
    textAlign: 'center',
    marginBottom: '4rem',
  } as React.CSSProperties,
  title: {
    fontSize: 42,
    fontWeight: 600,
    color: '#16141f',
    marginBottom: '0.75rem',
    letterSpacing: '-0.02em',
  } as React.CSSProperties,
  subtitle: {
    fontSize: 18,
    color: 'rgba(22,20,31,0.6)',
    fontWeight: 400,
  } as React.CSSProperties,
  optionsContainer: {
    display: 'flex',
    flexDirection: 'row',
    gap: '3rem',
    maxWidth: '900px',
    margin: '0 auto',
    justifyContent: 'center',
  } as React.CSSProperties,
  optionCard: {
    flex: '1',
    maxWidth: '400px',
    minHeight: '280px',
    padding: '3rem 2.5rem',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.1)',
    borderRadius: '20px',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    textAlign: 'center',
    boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  } as React.CSSProperties,
  optionIconContainer: {
    width: '72px',
    height: '72px',
    margin: '0 auto 1.5rem',
    background: '#f8fafc',
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  } as React.CSSProperties,
  optionTitle: {
    fontSize: 22,
    fontWeight: 600,
    color: '#16141f',
    marginBottom: '0.75rem',
  } as React.CSSProperties,
  optionDescription: {
    fontSize: 15,
    color: 'rgba(22,20,31,0.6)',
    lineHeight: '1.6',
  } as React.CSSProperties,
  carouselContainer: {
    maxWidth: '1200px',
    width: '100%',
    marginTop: '80px',
  } as React.CSSProperties,
  progressContainer: {
    marginBottom: '3rem',
  } as React.CSSProperties,
  progressBar: {
    height: '6px',
    background: 'rgba(0,0,0,0.06)',
    borderRadius: '10px',
    overflow: 'hidden',
    marginBottom: '0.75rem',
  } as React.CSSProperties,
  progressFill: {
    height: '100%',
    background: '#16141f',
    transition: 'width 0.4s ease',
    borderRadius: '10px',
  } as React.CSSProperties,
  progressText: {
    fontSize: 14,
    color: 'rgba(22,20,31,0.5)',
    fontWeight: 500,
  } as React.CSSProperties,
  questionCard: {
    padding: '3.5rem 4rem',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.08)',
    borderRadius: '24px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
    display: 'flex',
    flexDirection: 'column',
  } as React.CSSProperties,
  questionTitle: {
    fontSize: 28,
    fontWeight: 600,
    color: '#16141f',
    marginBottom: '2.5rem',
    letterSpacing: '-0.02em',
    textAlign: 'center',
  } as React.CSSProperties,
  input: {
    width: '100%',
    fontSize: 15,
  } as React.CSSProperties,
  textarea: {
    width: '100%',
    resize: 'vertical',
    minHeight: '90px',
    fontSize: 15,
    lineHeight: '1.6',
  } as React.CSSProperties,
  select: {
    width: '100%',
    cursor: 'pointer',
    fontSize: 15,
  } as React.CSSProperties,
  categoriesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    columnGap: '0.5rem',
    rowGap: '1rem',
    marginTop: '2rem',
  } as React.CSSProperties,
  categoryButton: {
    padding: '0.875rem 3.5rem',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.1)',
    borderRadius: '14px',
    cursor: 'pointer',
    transition: 'all 0.25s ease',
    fontSize: 14,
    fontWeight: 500,
    color: '#16141f',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  } as React.CSSProperties,
  categoryButtonActive: {
    background: '#16141f',
    color: 'white',
    borderColor: '#16141f',
    transform: 'translateY(-2px)',
    boxShadow: '0 4px 12px rgba(22,20,31,0.2)',
  } as React.CSSProperties,
  yesNoContainer: {
    display: 'flex',
    gap: '1.5rem',
    marginTop: '2rem',
    justifyContent: 'center',
    maxWidth: '600px',
    margin: '2rem auto 0',
  } as React.CSSProperties,
  yesNoButton: {
    flex: 1,
    padding: '0.875rem 4rem',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.1)',
    borderRadius: '16px',
    color: '#16141f',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.25s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
  } as React.CSSProperties,
  yesNoButtonActive: {
    background: '#16141f',
    color: 'white',
    borderColor: '#16141f',
    transform: 'translateY(-2px)',
    boxShadow: '0 4px 12px rgba(22,20,31,0.2)',
  } as React.CSSProperties,
  hint: {
    marginTop: '0.75rem',
    fontSize: 14,
    color: 'rgba(22,20,31,0.5)',
    textAlign: 'right',
    margin: 0,
  } as React.CSSProperties,
  continueButton: {
    width: '100%',
    padding: '16px',
    marginTop: '2.5rem',
    background: '#16141f',
    border: 'none',
    borderRadius: '14px',
    color: 'white',
    fontSize: 16,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  } as React.CSSProperties,
};
