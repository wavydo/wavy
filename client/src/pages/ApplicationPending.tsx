import { useLocation } from 'wouter';
import { useEffect, useState } from 'react';

export default function ApplicationPending() {
  const [, setLocation] = useLocation();
  const [userData, setUserData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch('/api/dashboard/user-data', {
          credentials: 'include',
        });
        
        if (response.ok) {
          const data = await response.json();
          setUserData(data.user);
          
          // If status changed to 'business', redirect to business dashboard
          if (data.user.userState === 'business' && data.user.accountType === 'establishment') {
            window.location.href = '/dashboard/business';
          }
          // If somehow went back to pending, send to onboarding
          else if (data.user.userState === 'pending') {
            window.location.href = '/onboarding';
          }
          // If it's a regular user (person), send to user dashboard
          else if (data.user.userState === 'person') {
            window.location.href = '/dashboard/user';
          }
        } else {
          window.location.href = '/auth';
        }
      } catch (error) {
        console.error('Error checking status:', error);
      } finally {
        // Show loading for at least 1.5 seconds
        setTimeout(() => setIsLoading(false), 1500);
      }
    };

    checkStatus();
    // Check every 30 seconds if status changed
    const interval = setInterval(checkStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div style={styles.container}>
      {/* Loading Screen */}
      {isLoading && (
        <div style={styles.loadingOverlay}>
          <img 
            src="/roko.png" 
            alt="Wavy" 
            style={styles.loadingLogo}
          />
        </div>
      )}

      {/* Main Content */}
      <div style={{ 
        ...styles.contentWrapper, 
        opacity: isLoading ? 0 : 1,
        transform: isLoading ? 'translateY(20px)' : 'translateY(0)',
      }}>
        <div style={styles.card}>
        <div style={styles.iconContainer}>
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v4"/>
            <path d="M12 16h.01"/>
          </svg>
        </div>

        <h1 style={styles.title}>Application Under Review</h1>
        
        <p style={styles.text}>
          Thank you for submitting your business application! Our team is currently reviewing your information.
        </p>
        
        <p style={styles.subtext}>
          This process typically takes 24-48 hours. You'll receive an email notification once your account has been approved.
        </p>

        <div style={styles.infoBox}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 16v-4"/>
            <path d="M12 8h.01"/>
          </svg>
          <div>
            <div style={styles.infoTitle}>What happens next?</div>
            <div style={styles.infoText}>
              Once approved, you'll be able to access your business dashboard, accept payments, and offer exclusive discounts to customers.
            </div>
          </div>
        </div>

        <div style={styles.buttonGroup}>
          <button 
            onClick={() => setLocation('/')}
            style={styles.secondaryButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#16141f';
              e.currentTarget.style.background = '#fafafa';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(0,0,0,0.1)';
              e.currentTarget.style.background = 'white';
            }}
          >
            Go to Home
          </button>
          
          <button 
            onClick={handleLogout}
            style={styles.logoutButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#dc2626';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = 'rgba(22,20,31,0.5)';
            }}
          >
            Sign out
          </button>
        </div>

        {userData && (
          <div style={styles.accountInfo}>
            <div style={styles.accountLabel}>Logged in as</div>
            <div style={styles.accountEmail}>{userData.email}</div>
          </div>
        )}
      </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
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
  loadingOverlay: {
    position: 'fixed',
    inset: 0,
    background: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  } as React.CSSProperties,
  loadingLogo: {
    width: '180px',
    height: 'auto',
    animation: 'pulse 2s ease-in-out infinite',
  } as React.CSSProperties,
  contentWrapper: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 0.6s ease, transform 0.6s ease',
  } as React.CSSProperties,
  card: {
    maxWidth: '560px',
    width: '100%',
    padding: '3rem 2.5rem',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.1)',
    borderRadius: '16px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
    textAlign: 'center',
  } as React.CSSProperties,
  iconContainer: {
    width: '96px',
    height: '96px',
    borderRadius: '50%',
    background: 'rgba(245,158,11,0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 1.5rem',
    animation: 'pulse 2s ease-in-out infinite',
  } as React.CSSProperties,
  title: {
    fontSize: 28,
    fontWeight: 600,
    color: '#16141f',
    marginBottom: '1rem',
    letterSpacing: '-0.01em',
  } as React.CSSProperties,
  text: {
    fontSize: 16,
    color: 'rgba(22,20,31,0.7)',
    lineHeight: '1.6',
    marginBottom: '0.75rem',
  } as React.CSSProperties,
  subtext: {
    fontSize: 15,
    color: 'rgba(22,20,31,0.5)',
    lineHeight: '1.5',
    marginBottom: '2rem',
  } as React.CSSProperties,
  infoBox: {
    display: 'flex',
    gap: '1rem',
    padding: '1.25rem',
    background: 'rgba(99,102,241,0.05)',
    border: '1.5px solid rgba(99,102,241,0.2)',
    borderRadius: '12px',
    textAlign: 'left',
    marginBottom: '2rem',
  } as React.CSSProperties,
  infoTitle: {
    fontSize: 14,
    fontWeight: 600,
    color: '#16141f',
    marginBottom: '0.25rem',
  } as React.CSSProperties,
  infoText: {
    fontSize: 14,
    color: 'rgba(22,20,31,0.6)',
    lineHeight: '1.5',
  } as React.CSSProperties,
  buttonGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '1.5rem',
  } as React.CSSProperties,
  secondaryButton: {
    width: '100%',
    padding: '14px',
    background: 'white',
    border: '1.5px solid rgba(0,0,0,0.1)',
    borderRadius: '12px',
    color: '#16141f',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  logoutButton: {
    width: '100%',
    padding: '12px',
    background: 'none',
    border: 'none',
    color: 'rgba(22,20,31,0.5)',
    fontSize: 14,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'color 0.2s',
  } as React.CSSProperties,
  accountInfo: {
    padding: '1rem',
    background: '#fafafa',
    borderRadius: '8px',
  } as React.CSSProperties,
  accountLabel: {
    fontSize: 12,
    color: 'rgba(22,20,31,0.5)',
    marginBottom: '0.25rem',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    fontWeight: 600,
  } as React.CSSProperties,
  accountEmail: {
    fontSize: 14,
    color: '#16141f',
    fontWeight: 500,
  } as React.CSSProperties,
};
