import { Router, Request, Response } from 'express';
import { db } from './storage.js';
import { sql } from 'drizzle-orm';

const router = Router();

// Track onboarding event
router.post('/api/analytics/onboarding', async (req: Request, res: Response) => {
  try {
    const { event, step, userType, metadata } = req.body;
    const userId = req.session?.userId || null;
    
    // Insert analytics event
    await db.execute(sql`
      INSERT INTO onboarding_analytics 
      (user_id, event, step, user_type, metadata, created_at)
      VALUES (
        ${userId},
        ${event},
        ${step || null},
        ${userType || null},
        ${metadata ? JSON.stringify(metadata) : null},
        NOW()
      )
    `);
    
    res.json({ success: true });
  } catch (error: any) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get onboarding analytics (admin only)
router.get('/api/analytics/onboarding/stats', async (req: Request, res: Response) => {
  try {
    // Check if admin
    if (!req.session?.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    // Get funnel stats
    const stats = await db.execute(sql`
      SELECT 
        event,
        user_type,
        COUNT(*) as count,
        COUNT(DISTINCT user_id) as unique_users
      FROM onboarding_analytics
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY event, user_type
      ORDER BY event, user_type
    `);
    
    // Get completion rates
    const completionRates = await db.execute(sql`
      SELECT 
        user_type,
        COUNT(DISTINCT CASE WHEN event = 'started' THEN user_id END) as started,
        COUNT(DISTINCT CASE WHEN event = 'completed' THEN user_id END) as completed
      FROM onboarding_analytics
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY user_type
    `);
    
    // Get step drop-off
    const stepDropoff = await db.execute(sql`
      SELECT 
        step,
        user_type,
        COUNT(*) as count
      FROM onboarding_analytics
      WHERE event = 'step_viewed'
        AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY step, user_type
      ORDER BY step::integer, user_type
    `);
    
    res.json({
      stats: stats.rows,
      completionRates: completionRates.rows,
      stepDropoff: stepDropoff.rows,
    });
  } catch (error: any) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
