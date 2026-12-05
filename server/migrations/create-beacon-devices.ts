import { db } from '../storage.js';
import { sql } from 'drizzle-orm';

export async function createBeaconDevicesTable() {
  try {
    console.log('Creating beacon_devices table...');
    
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "beacon_devices" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "establishment_id" uuid NOT NULL REFERENCES "establishments"("id") ON DELETE CASCADE,
        
        "device_name" text NOT NULL,
        "device_model" text NOT NULL DEFAULT 'Minew MBM01',
        "serial_number" text NOT NULL,
        "mac_address" text,
        "beacon_uuid" text,
        "major_id" integer,
        "minor_id" integer,
        
        "establishment_type" text NOT NULL,
        "business_location" text NOT NULL,
        "business_location_id" uuid,
        "installation_area" text NOT NULL,
        "floor" text,
        "area_description" text,
        
        "is_mall_location" boolean NOT NULL DEFAULT false,
        "mall_name" text,
        "store_name" text,
        "store_unit" text,
        "is_common_area" boolean NOT NULL DEFAULT false,
        
        "detection_radius" integer NOT NULL DEFAULT 15,
        "detection_sensitivity" text NOT NULL DEFAULT 'balanced',
        "coverage_purpose" text NOT NULL DEFAULT 'entrance_detection',
        "coverage_description" text,
        
        "tx_power" integer,
        "advertising_interval" integer,
        "broadcast_mode" text,
        "battery_optimization" boolean NOT NULL DEFAULT true,
        "accelerometer_enabled" boolean NOT NULL DEFAULT false,
        
        "connection_status" text NOT NULL DEFAULT 'not_configured',
        "connection_method" text NOT NULL DEFAULT 'manual',
        "last_connected_at" timestamp,
        
        "targeted_segments" text NOT NULL DEFAULT '[]',
        
        "trigger_type" text NOT NULL DEFAULT 'entering',
        "minimum_dwell_time" integer NOT NULL DEFAULT 0,
        "repeat_interaction" text NOT NULL DEFAULT 'once_per_visit',
        "custom_repeat_interval" integer,
        
        "experience_type" text NOT NULL DEFAULT 'welcome_message',
        "linked_campaign_id" uuid,
        "custom_message" text,
        "cta_button_text" text,
        
        "enable_first_visit_welcome" boolean NOT NULL DEFAULT true,
        "enable_returning_customer_recognition" boolean NOT NULL DEFAULT true,
        "enable_win_back_campaigns" boolean NOT NULL DEFAULT false,
        "win_back_threshold_days" integer DEFAULT 14,
        
        "max_interactions_per_user_per_day" integer,
        "max_notifications_per_user_per_week" integer,
        
        "enable_quiet_hours" boolean NOT NULL DEFAULT false,
        "quiet_hours_start" text,
        "quiet_hours_end" text,
        
        "use_business_hours" boolean NOT NULL DEFAULT true,
        "business_hours_json" text,
        
        "campaign_priority" text NOT NULL DEFAULT 'normal',
        "conflict_resolution" text NOT NULL DEFAULT 'highest_priority',
        
        "enable_visit_analytics" boolean NOT NULL DEFAULT true,
        "enable_dwell_time_analytics" boolean NOT NULL DEFAULT true,
        "enable_returning_customer_analysis" boolean NOT NULL DEFAULT true,
        "enable_campaign_attribution" boolean NOT NULL DEFAULT true,
        "enable_zone_based_analytics" boolean NOT NULL DEFAULT false,
        "enable_aggregated_traffic_reports" boolean NOT NULL DEFAULT true,
        
        "respect_notification_preferences" boolean NOT NULL DEFAULT true,
        "require_explicit_consent" boolean NOT NULL DEFAULT true,
        
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamp NOT NULL DEFAULT NOW(),
        "updated_at" timestamp NOT NULL DEFAULT NOW()
      );
    `);

    console.log('✓ beacon_devices table created successfully');
  } catch (error: any) {
    if (error.message.includes('already exists')) {
      console.log('✓ beacon_devices table already exists');
    } else {
      console.error('Error creating beacon_devices table:', error);
      throw error;
    }
  }
}

createBeaconDevicesTable();
