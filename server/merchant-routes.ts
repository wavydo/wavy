import express, { Request, Response } from 'express';
import { db } from './storage.js';
import { 
  perks, events, drops, campaigns, merchantAnalytics,
  establishments, transactions, users, reviews,
  insertPerkSchema, insertEventSchema, insertDropSchema
} from '../shared/schema.js';
import { eq, desc, and, gte, lte, sql } from 'drizzle-orm';
import { requireEstablishment } from './auth.js';

const router = express.Router();

// Helper function to get establishment for current session
async function getEstablishmentForSession(req: Request): Promise<any | null> {
  if (!req.session.userId) {
    console.log('❌ No session userId');
    return null;
  }

  console.log('🔍 Getting establishment for:', {
    userId: req.session.userId,
    userType: req.session.userType
  });

  // Check if logged in as establishment directly
  if (req.session.userType === 'establishment') {
    const [est] = await db
      .select()
      .from(establishments)
      .where(eq(establishments.id, req.session.userId));
    console.log('✅ Found establishment (direct):', est?.businessName || 'null');
    return est || null;
  }
  
  // Check if logged in as user with business status
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, req.session.userId));
  
  console.log('👤 User found:', user?.email, 'userState:', user?.userState, 'full user:', JSON.stringify(user));
  
  if (user && user.userState === 'business') {
    // Find establishment by email
    const [est] = await db
      .select()
      .from(establishments)
      .where(eq(establishments.email, user.email));
    console.log('✅ Found establishment (via user email):', est?.businessName || 'null', 'establishment:', JSON.stringify(est));
    return est || null;
  }
  
  console.log('❌ No establishment found - userState is not "business", it is:', user?.userState);
  return null;
}

// ============================================
// MERCHANT DASHBOARD
// ============================================

// Get merchant dashboard overview
router.get('/merchant/dashboard', async (req: Request, res: Response) => {
  try {
    console.log('🔍 Dashboard request - Session:', {
      hasSession: !!req.session,
      userId: req.session?.userId,
      userType: req.session?.userType
    });
    
    const establishment = await getEstablishmentForSession(req);
    
    console.log('🏢 Establishment found:', establishment ? establishment.businessName : 'null');
    
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    console.log('📊 Getting dashboard data for establishment:', establishmentId);
    
    // Get transactions for this month
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    console.log('📅 Fetching transactions since:', startOfMonth);
    
    const monthTransactions = await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.establishmentId, establishmentId),
          gte(transactions.createdAt, startOfMonth)
        )
      );
    
    console.log('✅ Month transactions:', monthTransactions.length);
    
    // Calculate stats
    const totalRevenue = monthTransactions.reduce(
      (sum, t) => sum + parseFloat(t.finalAmount),
      0
    );
    
    const uniqueCustomers = new Set(monthTransactions.map(t => t.userId)).size;
    
    console.log('💰 Total revenue:', totalRevenue, 'Unique customers:', uniqueCustomers);
    
    // Get active perks count
    const now = new Date();
    const activePerks = await db
      .select()
      .from(perks)
      .where(
        and(
          eq(perks.establishmentId, establishmentId),
          eq(perks.active, true),
          lte(perks.validFrom, now),
          gte(perks.validUntil, now)
        )
      );
    
    console.log('🎁 Active perks:', activePerks.length);
    
    // Get upcoming events count
    const upcomingEvents = await db
      .select()
      .from(events)
      .where(
        and(
          eq(events.establishmentId, establishmentId),
          gte(events.eventDate, now),
          eq(events.active, true)
        )
      );
    
    console.log('📅 Upcoming events:', upcomingEvents.length);
    
    // Get recent transactions with customer info
    const recentTransactions = await db
      .select({
        transaction: transactions,
        user: users,
      })
      .from(transactions)
      .leftJoin(users, eq(transactions.userId, users.id))
      .where(eq(transactions.establishmentId, establishmentId))
      .orderBy(desc(transactions.createdAt))
      .limit(10);
    
    console.log('📝 Recent transactions:', recentTransactions.length);
    
    const response = {
      establishment: { ...establishment, password: undefined },
      stats: {
        monthlyRevenue: totalRevenue.toFixed(2),
        monthlyTransactions: monthTransactions.length,
        monthlyCustomers: uniqueCustomers,
        totalCustomers: establishment.totalCustomers,
        totalRevenue: establishment.totalRevenue,
        activePerks: activePerks.length,
        upcomingEvents: upcomingEvents.length,
      },
      recentTransactions,
    };
    
    console.log('✅ Sending dashboard response');
    res.json(response);
  } catch (error: any) {
    console.error('❌ Dashboard error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT PERKS MANAGEMENT
// ============================================

// Get all merchant perks
router.get('/merchant/perks', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    const merchantPerks = await db
      .select()
      .from(perks)
      .where(eq(perks.establishmentId, establishmentId))
      .orderBy(desc(perks.createdAt));
    
    // Map date fields to ISO strings for frontend datetime-local inputs
    const mappedPerks = merchantPerks.map(perk => ({
      ...perk,
      validFrom: perk.validFrom ? new Date(perk.validFrom).toISOString().slice(0, 16) : null,
      validUntil: perk.validUntil ? new Date(perk.validUntil).toISOString().slice(0, 16) : null,
    }));
    
    res.json({ perks: mappedPerks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create new perk
router.post('/merchant/perks', async (req: Request, res: Response) => {
  try {
    console.log('📥 POST /merchant/perks - Received data:', JSON.stringify(req.body, null, 2));
    
    // TEMPORARY: Use hardcoded establishment for testing
    const establishmentId = '91e515aa-f0a6-4762-a54a-6a401bad9802'; // ojojojio
    
    // Manual data preparation to avoid schema issues
    const perkData: any = {
      establishmentId,
      type: req.body.type,
      title: req.body.title,
      description: req.body.description || null,
      value: String(req.body.value),
      image: req.body.image || null,
      validFrom: null,
      validUntil: null,
      maxRedemptions: req.body.maxRedemptions ? parseInt(req.body.maxRedemptions) : null,
    };
    
    // Handle validFrom
    if (req.body.validFrom && req.body.validFrom !== '') {
      perkData.validFrom = new Date(req.body.validFrom);
    }
    
    // Handle validUntil
    if (req.body.validUntil && req.body.validUntil !== '') {
      perkData.validUntil = new Date(req.body.validUntil);
    }
    
    console.log('📤 Inserting perk:', JSON.stringify(perkData, null, 2));
    
    const [newPerk] = await db
      .insert(perks)
      .values(perkData)
      .returning();
    
    console.log('✅ Perk created:', newPerk.id);
    
    res.json({ perk: newPerk, message: 'Perk created successfully' });
  } catch (error: any) {
    console.error('❌ Error creating perk:', error);
    res.status(400).json({ error: error.message });
  }
});

// Update perk
router.put('/merchant/perks/:perkId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { perkId } = req.params;
    const establishmentId = establishment.id;
    const { title, description, type, value, validFrom, validUntil, maxRedemptions, active } = req.body;
    
    // Verify ownership
    const [perk] = await db
      .select()
      .from(perks)
      .where(eq(perks.id, perkId));
    
    if (!perk || perk.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const [updated] = await db
      .update(perks)
      .set({
        title,
        description,
        type,
        value,
        validFrom: validFrom ? new Date(validFrom) : undefined,
        validUntil: validUntil ? new Date(validUntil) : undefined,
        maxRedemptions,
        active,
        updatedAt: new Date(),
      })
      .where(eq(perks.id, perkId))
      .returning();
    
    res.json({ perk: updated, message: 'Perk updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete perk
router.delete('/merchant/perks/:perkId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { perkId } = req.params;
    const establishmentId = establishment.id;
    
    // Verify ownership
    const [perk] = await db
      .select()
      .from(perks)
      .where(eq(perks.id, perkId));
    
    if (!perk || perk.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    await db.delete(perks).where(eq(perks.id, perkId));
    
    res.json({ message: 'Perk deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT EVENTS MANAGEMENT
// ============================================

// Get all merchant events
router.get('/merchant/events', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    const merchantEvents = await db
      .select()
      .from(events)
      .where(eq(events.establishmentId, establishmentId))
      .orderBy(desc(events.eventDate));
    
    // Map date fields to ISO strings for frontend datetime-local inputs
    const mappedEvents = merchantEvents.map(event => ({
      ...event,
      eventDate: event.eventDate ? new Date(event.eventDate).toISOString().slice(0, 16) : null,
    }));
    
    res.json({ events: mappedEvents });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create new event
router.post('/merchant/events', async (req: Request, res: Response) => {
  try {
    console.log('📥 POST /merchant/events - Received data:', JSON.stringify(req.body, null, 2));
    
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    // Manual data preparation to avoid schema issues
    const eventData: any = {
      establishmentId,
      title: req.body.title,
      description: req.body.description || null,
      eventDate: req.body.eventDate ? new Date(req.body.eventDate) : null,
      location: req.body.location || null,
      capacity: req.body.capacity ? parseInt(req.body.capacity) : null,
      ticketPrice: req.body.ticketPrice ? String(req.body.ticketPrice) : null,
      image: req.body.image || null,
    };
    
    console.log('📤 Inserting event:', JSON.stringify(eventData, null, 2));
    
    const [newEvent] = await db
      .insert(events)
      .values(eventData)
      .returning();
    
    console.log('✅ Event created:', newEvent.id);
    
    res.json({ event: newEvent, message: 'Event created successfully' });
  } catch (error: any) {
    console.error('❌ Error creating event:', error);
    res.status(400).json({ error: error.message });
  }
});

// Update event
router.put('/merchant/events/:eventId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { eventId } = req.params;
    const establishmentId = establishment.id;
    
    // Verify ownership
    const [event] = await db
      .select()
      .from(events)
      .where(eq(events.id, eventId));
    
    if (!event || event.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const [updated] = await db
      .update(events)
      .set({
        ...req.body,
        updatedAt: new Date(),
      })
      .where(eq(events.id, eventId))
      .returning();
    
    res.json({ event: updated, message: 'Event updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete event
router.delete('/merchant/events/:eventId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { eventId } = req.params;
    const establishmentId = establishment.id;
    
    // Verify ownership
    const [event] = await db
      .select()
      .from(events)
      .where(eq(events.id, eventId));
    
    if (!event || event.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    await db.delete(events).where(eq(events.id, eventId));
    
    res.json({ message: 'Event deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT DROPS MANAGEMENT
// ============================================

// Get all merchant drops
router.get('/merchant/drops', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    const merchantDrops = await db
      .select()
      .from(drops)
      .where(eq(drops.establishmentId, establishmentId))
      .orderBy(desc(drops.createdAt));
    
    res.json({ drops: merchantDrops });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create new drop
router.post('/merchant/drops', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    const dropData = {
      ...req.body,
      establishmentId,
    };
    
    const validatedData = insertDropSchema.parse(dropData);
    
    const [newDrop] = await db
      .insert(drops)
      .values(validatedData)
      .returning();
    
    res.json({ drop: newDrop, message: 'Drop created successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Update drop
router.put('/merchant/drops/:dropId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { dropId } = req.params;
    const establishmentId = establishment.id;
    
    // Verify ownership
    const [drop] = await db
      .select()
      .from(drops)
      .where(eq(drops.id, dropId));
    
    if (!drop || drop.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const [updated] = await db
      .update(drops)
      .set(req.body)
      .where(eq(drops.id, dropId))
      .returning();
    
    res.json({ drop: updated, message: 'Drop updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete drop
router.delete('/merchant/drops/:dropId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { dropId } = req.params;
    const establishmentId = establishment.id;
    
    // Verify ownership
    const [drop] = await db
      .select()
      .from(drops)
      .where(eq(drops.id, dropId));
    
    if (!drop || drop.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    await db.delete(drops).where(eq(drops.id, dropId));
    
    res.json({ message: 'Drop deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT ANALYTICS
// ============================================

// Get detailed analytics
router.get('/merchant/analytics', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    const { period = '30' } = req.query; // days
    
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - parseInt(period as string));
    
    // Get transactions in period
    const periodTransactions = await db
      .select({
        transaction: transactions,
        user: users,
      })
      .from(transactions)
      .leftJoin(users, eq(transactions.userId, users.id))
      .where(
        and(
          eq(transactions.establishmentId, establishmentId),
          gte(transactions.createdAt, daysAgo)
        )
      )
      .orderBy(desc(transactions.createdAt));
    
    // Calculate metrics
    const totalRevenue = periodTransactions.reduce(
      (sum, t) => sum + parseFloat(t.transaction.finalAmount),
      0
    );
    
    const totalDiscounts = periodTransactions.reduce(
      (sum, t) => sum + parseFloat(t.transaction.discountApplied),
      0
    );
    
    const avgTransactionValue = totalRevenue / (periodTransactions.length || 1);
    
    // Customer frequency
    const customerVisits = periodTransactions.reduce((acc, t) => {
      const userId = t.transaction.userId;
      acc[userId] = (acc[userId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const returningCustomers = Object.values(customerVisits).filter(count => count > 1).length;
    const newCustomers = Object.values(customerVisits).filter(count => count === 1).length;
    
    // Top customers
    const topCustomers = Object.entries(customerVisits)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([userId, visits]) => ({
        userId,
        visits,
        customer: periodTransactions.find(t => t.transaction.userId === userId)?.user,
      }));
    
    res.json({
      period: `${period} days`,
      metrics: {
        totalRevenue: totalRevenue.toFixed(2),
        totalDiscounts: totalDiscounts.toFixed(2),
        totalTransactions: periodTransactions.length,
        avgTransactionValue: avgTransactionValue.toFixed(2),
        newCustomers,
        returningCustomers,
        retentionRate: ((returningCustomers / (returningCustomers + newCustomers || 1)) * 100).toFixed(1),
      },
      topCustomers,
      recentTransactions: periodTransactions.slice(0, 20),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get customer list
router.get('/merchant/customers', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    // Get all unique customers who have transacted
    const customerTransactions = await db
      .select({
        user: users,
        transaction: transactions,
      })
      .from(transactions)
      .leftJoin(users, eq(transactions.userId, users.id))
      .where(eq(transactions.establishmentId, establishmentId))
      .orderBy(desc(transactions.createdAt));
    
    // Group by customer
    const customersMap = new Map();
    
    customerTransactions.forEach(({ user, transaction }) => {
      if (!user) return;
      
      if (!customersMap.has(user.id)) {
        customersMap.set(user.id, {
          customer: {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            level: user.level,
          },
          visits: 0,
          totalSpent: 0,
          lastVisit: transaction.createdAt,
          firstVisit: transaction.createdAt,
        });
      }
      
      const customerData = customersMap.get(user.id);
      customerData.visits += 1;
      customerData.totalSpent += parseFloat(transaction.finalAmount);
      
      if (transaction.createdAt < customerData.firstVisit) {
        customerData.firstVisit = transaction.createdAt;
      }
      if (transaction.createdAt > customerData.lastVisit) {
        customerData.lastVisit = transaction.createdAt;
      }
    });
    
    const customers = Array.from(customersMap.values())
      .sort((a, b) => b.totalSpent - a.totalSpent);
    
    res.json({ customers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT REVIEWS
// ============================================

// Get merchant reviews
router.get('/merchant/reviews', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    
    const merchantReviews = await db
      .select({
        review: reviews,
        user: {
          id: users.id,
          fullName: users.fullName,
        },
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.establishmentId, establishmentId))
      .orderBy(desc(reviews.createdAt));
    
    // Calculate average rating
    const avgRating = merchantReviews.length > 0
      ? merchantReviews.reduce((sum, r) => sum + r.review.rating, 0) / merchantReviews.length
      : 0;
    
    res.json({
      reviews: merchantReviews,
      stats: {
        totalReviews: merchantReviews.length,
        avgRating: avgRating.toFixed(1),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Respond to review
router.post('/merchant/reviews/:reviewId/respond', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const { reviewId } = req.params;
    const establishmentId = establishment.id;
    const { response } = req.body;
    
    // Verify ownership
    const [review] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId));
    
    if (!review || review.establishmentId !== establishmentId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const [updated] = await db
      .update(reviews)
      .set({
        response,
        responseAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, reviewId))
      .returning();
    
    res.json({ review: updated, message: 'Response added successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT PROFILE
// ============================================

// Get merchant settings
router.get('/merchant/settings', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    res.json({
      establishment: { ...establishment, password: undefined }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update merchant profile
router.put('/merchant/profile', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }
    
    const establishmentId = establishment.id;
    const {
      businessName,
      description,
      phone,
      address,
      city,
      category,
      logo,
      discountPercentage,
    } = req.body;
    
    const [updated] = await db
      .update(establishments)
      .set({
        businessName,
        description,
        phone,
        address,
        city,
        category,
        logo,
        discountPercentage,
        updatedAt: new Date(),
      })
      .where(eq(establishments.id, establishmentId))
      .returning();
    
    res.json({
      establishment: { ...updated, password: undefined },
      message: 'Profile updated successfully',
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// MERCHANT CAMPAIGNS MANAGEMENT
// ============================================

// Get all campaigns
router.get('/merchant/campaigns', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }

    const allCampaigns = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.establishmentId, establishment.id))
      .orderBy(desc(campaigns.createdAt));

    // Map database fields to frontend fields
    const mappedCampaigns = allCampaigns.map(campaign => ({
      ...campaign,
      name: campaign.title,
      message: campaign.description,
      scheduledDate: campaign.scheduledFor,
    }));

    res.json({ campaigns: mappedCampaigns });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create campaign
router.post('/merchant/campaigns', async (req: Request, res: Response) => {
  try {
    console.log('📥 POST /merchant/campaigns - Received data:', JSON.stringify(req.body, null, 2));
    
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }

    const {
      type,
      name,
      subject,
      message,
      targetAudience,
      scheduledDate,
      image,
    } = req.body;

    // Validate required fields
    if (!type || !name || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Map frontend fields to database schema
    const campaignData: any = {
      establishmentId: establishment.id,
      type,
      title: name, // Map 'name' to 'title'
      description: message, // Map 'message' to 'description'
      targetAudience: targetAudience || 'all',
      scheduledFor: scheduledDate ? new Date(scheduledDate) : null,
      status: scheduledDate ? 'scheduled' : 'draft',
    };

    console.log('📤 Inserting campaign:', JSON.stringify(campaignData, null, 2));

    const [newCampaign] = await db
      .insert(campaigns)
      .values(campaignData)
      .returning();

    console.log('✅ Campaign created:', newCampaign.id);

    res.json({ campaign: newCampaign, message: 'Campaign created successfully' });
  } catch (error: any) {
    console.error('❌ Campaign creation error:', error);
    res.status(400).json({ error: error.message });
  }
});

// Update campaign
router.put('/merchant/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }

    const { campaignId } = req.params;
    const {
      type,
      name,
      subject,
      message,
      targetAudience,
      scheduledDate,
      image,
    } = req.body;

    // Verify ownership
    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId));

    if (!campaign || campaign.establishmentId !== establishment.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Map frontend fields to database schema
    const updateData: any = {
      type,
      title: name, // Map 'name' to 'title'
      description: message, // Map 'message' to 'description'
      targetAudience,
      scheduledFor: scheduledDate ? new Date(scheduledDate) : null,
      status: scheduledDate ? 'scheduled' : 'draft',
      updatedAt: new Date(),
    };

    const [updated] = await db
      .update(campaigns)
      .set(updateData)
      .where(eq(campaigns.id, campaignId))
      .returning();

    // Map back to frontend fields
    const mappedCampaign = {
      ...updated,
      name: updated.title,
      message: updated.description,
      scheduledDate: updated.scheduledFor,
    };

    res.json({ campaign: mappedCampaign, message: 'Campaign updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete campaign
router.delete('/merchant/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) {
      return res.status(403).json({ error: 'No establishment access' });
    }

    const { campaignId } = req.params;

    // Verify ownership
    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId));

    if (!campaign || campaign.establishmentId !== establishment.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await db.delete(campaigns).where(eq(campaigns.id, campaignId));

    res.json({ message: 'Campaign deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
