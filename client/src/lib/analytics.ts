export const trackOnboardingEvent = async (
  event: 'started' | 'step_viewed' | 'type_selected' | 'completed' | 'abandoned',
  step?: number,
  userType?: 'person' | 'business',
  metadata?: Record<string, any>
) => {
  try {
    await fetch('/api/analytics/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, step, userType, metadata }),
      credentials: 'include',
    });
  } catch (error) {
    console.error('Analytics tracking error:', error);
  }
};
