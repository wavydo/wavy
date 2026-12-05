import { db } from '../storage.js';
import { sql } from 'drizzle-orm';

export async function addAdminBeaconFields() {
  console.log('Adding admin management fields to beacon_devices table...');

  await db.execute(sql`
    ALTER TABLE beacon_devices
    ADD COLUMN IF NOT EXISTS admin_status TEXT NOT NULL DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS has_pending_update BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS pending_update_data TEXT,
    ADD COLUMN IF NOT EXISTS update_requested_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS update_approved_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS update_approved_by UUID REFERENCES admins(id),
    ADD COLUMN IF NOT EXISTS admin_notes TEXT,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS locked_fields TEXT DEFAULT '{}'
  `);

  console.log('✅ Admin beacon fields added successfully');
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  addAdminBeaconFields()
    .then(() => {
      console.log('Migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}
