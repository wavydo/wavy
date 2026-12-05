import 'dotenv/config';
import { pool } from './storage.js';

async function setupSessionTable() {
  try {
    console.log('Creating session table in Neon...');
    
    const client = await pool.connect();
    
    try {
      // Create the session table with the exact schema connect-pg-simple expects
      await client.query(`
        CREATE TABLE IF NOT EXISTS "session" (
          "sid" varchar NOT NULL COLLATE "default",
          "sess" json NOT NULL,
          "expire" timestamp(6) NOT NULL
        )
        WITH (OIDS=FALSE);
        
        ALTER TABLE "session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE;
        
        CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
      `);
      
      console.log('✓ Session table created successfully');
      
      // Verify the table exists
      const result = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_name = 'session'
      `);
      
      if (result.rows.length > 0) {
        console.log('✓ Session table verified in database');
      } else {
        console.error('✗ Session table not found after creation');
        process.exit(1);
      }
      
    } finally {
      client.release();
    }
    
    console.log('Setup complete!');
    process.exit(0);
  } catch (error) {
    console.error('Error setting up session table:', error);
    process.exit(1);
  }
}

setupSessionTable();
