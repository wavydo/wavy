import { db } from '../storage.js';
import { sql } from 'drizzle-orm';

export async function addOnboardingAnalytics() {
  try {
    console.log('Creating onboarding_analytics table...');
    
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS onboarding_analytics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        event VARCHAR(50) NOT NULL,
        step INTEGER,
        user_type VARCHAR(20),
        metadata JSONB,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
      
      CREATE INDEX IF NOT EXISTS idx_onboarding_analytics_event ON onboarding_analytics(event);
      CREATE INDEX IF NOT EXISTS idx_onboarding_analytics_user_id ON onboarding_analytics(user_id);
      CREATE INDEX IF NOT EXISTS idx_onboarding_analytics_created_at ON onboarding_analytics(created_at);
    `);
    
    console.log('✅ Onboarding analytics table created successfully');
  } catch (error) {
    console.error('❌ Error creating onboarding analytics table:', error);
    throw error;
  }
}
