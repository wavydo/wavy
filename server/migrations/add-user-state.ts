import { db } from '../storage.js';
import { sql } from 'drizzle-orm';

/**
 * Add userState and accountType fields to users table
 */
export async function addUserStateFields() {
  try {
    console.log('Adding userState and accountType fields to users table...');
    
    // Add accountType field (default 'user')
    await db.execute(sql`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS account_type TEXT DEFAULT 'user' NOT NULL
    `);
    
    // Add userState field (default 'pending')
    await db.execute(sql`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS user_state TEXT DEFAULT 'pending' NOT NULL
    `);
    
    // Update existing users to 'active' state
    await db.execute(sql`
      UPDATE users 
      SET user_state = 'active' 
      WHERE user_state = 'pending' AND created_at < NOW()
    `);
    
    console.log('✅ User state fields added successfully');
    return true;
  } catch (error: any) {
    if (error.message.includes('already exists') || error.message.includes('duplicate column')) {
      console.log('✅ User state fields already exist');
      return true;
    }
    console.error('❌ Error adding user state fields:', error);
    throw error;
  }
}
