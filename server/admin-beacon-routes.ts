import express from 'express';
import { db } from './storage.js';
import { beaconDevices, establishments, admins } from '../shared/schema.js';
import { eq, like, or, and, desc, sql } from 'drizzle-orm';

const router = express.Router();

// Middleware to check admin auth
async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  console.log('🔍 Admin Beacon Routes - Auth check:', {
    path: req.path,
    hasSession: !!req.session,
    userId: req.session?.userId,
    userType: req.session?.userType,
  });
  
  if (!req.session.userId || req.session.userType !== 'admin') {
    console.log('❌ Admin Beacon Routes - Access denied');
    return res.status(401).json({ error: 'Admin access required' });
  }
  
  console.log('✅ Admin Beacon Routes - Access granted');
  next();
}

router.use(requireAdmin);

// Get statistics (must be before /:id route)
router.get('/stats', async (req, res) => {
  try {
    console.log('📊 Fetching beacon statistics...');
    const allDevices = await db.select().from(beaconDevices);
    console.log(`📊 Found ${allDevices.length} devices`);
    
    const stats = {
      total: allDevices.length,
      pending: allDevices.filter(d => d.adminStatus === 'pending').length,
      active: allDevices.filter(d => d.adminStatus === 'active').length,
      updating: allDevices.filter(d => d.adminStatus === 'updating').length,
      rejected: allDevices.filter(d => d.adminStatus === 'rejected').length,
      hasPendingUpdate: allDevices.filter(d => d.hasPendingUpdate === true).length,
    };

    console.log('📊 Stats calculated:', stats);
    res.json({ stats });
  } catch (error: any) {
    console.error('❌ Error fetching stats:', error);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ error: 'Failed to fetch stats', details: error.message });
  }
});

// Get all beacons with filters
router.get('/', async (req, res) => {
  console.log('📡 GET /api/admin/beacons - Request received');
  try {
    const { 
      search, 
      status, 
      establishmentId,
      deviceModel,
      hasPendingUpdate 
    } = req.query;

    let query = db
      .select({
        device: beaconDevices,
        establishment: establishments,
      })
      .from(beaconDevices)
      .leftJoin(establishments, eq(beaconDevices.establishmentId, establishments.id))
      .$dynamic();

    // Apply filters
    const conditions = [];
    
    if (search) {
      conditions.push(
        or(
          like(beaconDevices.deviceName, `%${search}%`),
          like(beaconDevices.serialNumber, `%${search}%`),
          like(establishments.businessName, `%${search}%`)
        )
      );
    }
    
    if (status) {
      conditions.push(eq(beaconDevices.adminStatus, status as string));
    }
    
    if (establishmentId) {
      conditions.push(eq(beaconDevices.establishmentId, establishmentId as string));
    }
    
    if (deviceModel) {
      conditions.push(eq(beaconDevices.deviceModel, deviceModel as string));
    }
    
    if (hasPendingUpdate === 'true') {
      conditions.push(eq(beaconDevices.hasPendingUpdate, true));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const results = await query.orderBy(desc(beaconDevices.createdAt));

    res.json({ beacons: results });
  } catch (error: any) {
    console.error('Error fetching admin beacons:', error);
    res.status(500).json({ error: 'Failed to fetch beacons' });
  }
});

// Get single beacon with full details
router.get('/:id', async (req, res) => {
  try {
    const result = await db
      .select({
        device: beaconDevices,
        establishment: establishments,
      })
      .from(beaconDevices)
      .leftJoin(establishments, eq(beaconDevices.establishmentId, establishments.id))
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!result.length) {
      return res.status(404).json({ error: 'Device not found' });
    }

    res.json({ beacon: result[0] });
  } catch (error: any) {
    console.error('Error fetching beacon:', error);
    res.status(500).json({ error: 'Failed to fetch beacon' });
  }
});

// Update beacon (admin full access)
router.put('/:id', async (req, res) => {
  try {
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const data = req.body;
    
    // Parse JSON fields
    if (data.targetedSegments && typeof data.targetedSegments === 'object') {
      data.targetedSegments = JSON.stringify(data.targetedSegments);
    }
    
    if (data.lockedFields && typeof data.lockedFields === 'object') {
      data.lockedFields = JSON.stringify(data.lockedFields);
    }

    const result = await db
      .update(beaconDevices)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(beaconDevices.id, req.params.id as any))
      .returning();

    res.json({ device: result[0] });
  } catch (error: any) {
    console.error('Error updating beacon:', error);
    res.status(500).json({ error: 'Failed to update beacon' });
  }
});

// Approve pending update
router.post('/:id/approve-update', async (req, res) => {
  try {
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (!device[0].hasPendingUpdate || !device[0].pendingUpdateData) {
      return res.status(400).json({ error: 'No pending update to approve' });
    }

    const pendingData = JSON.parse(device[0].pendingUpdateData);
    
    const result = await db
      .update(beaconDevices)
      .set({
        ...pendingData,
        hasPendingUpdate: false,
        pendingUpdateData: null,
        adminStatus: 'active',
        updateApprovedAt: new Date(),
        updateApprovedBy: req.session.userId,
        updatedAt: new Date(),
      })
      .where(eq(beaconDevices.id, req.params.id as any))
      .returning();

    res.json({ device: result[0], message: 'Update approved successfully' });
  } catch (error: any) {
    console.error('Error approving update:', error);
    res.status(500).json({ error: 'Failed to approve update' });
  }
});

// Reject pending update
router.post('/:id/reject-update', async (req, res) => {
  try {
    const { reason } = req.body;
    
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const result = await db
      .update(beaconDevices)
      .set({
        hasPendingUpdate: false,
        pendingUpdateData: null,
        adminStatus: 'active', // Volver a active
        rejectionReason: reason || 'Update rejected by admin',
        updatedAt: new Date(),
      })
      .where(eq(beaconDevices.id, req.params.id as any))
      .returning();

    res.json({ device: result[0], message: 'Update rejected' });
  } catch (error: any) {
    console.error('Error rejecting update:', error);
    res.status(500).json({ error: 'Failed to reject update' });
  }
});

// Update status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status, reason } = req.body;
    
    if (!['pending', 'active', 'rejected', 'updating'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updateData: any = {
      adminStatus: status,
      updatedAt: new Date(),
    };
    
    if (status === 'rejected' && reason) {
      updateData.rejectionReason = reason;
    }
    
    if (status === 'active') {
      updateData.rejectionReason = null;
      updateData.hasPendingUpdate = false;
      updateData.pendingUpdateData = null;
    }

    const result = await db
      .update(beaconDevices)
      .set(updateData)
      .where(eq(beaconDevices.id, req.params.id as any))
      .returning();

    res.json({ device: result[0] });
  } catch (error: any) {
    console.error('Error updating status:', error);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// Lock/unlock field
router.patch('/:id/lock-field', async (req, res) => {
  try {
    const { field, reason, unlock } = req.body;
    
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const lockedFields = device[0].lockedFields ? JSON.parse(device[0].lockedFields) : {};
    
    if (unlock) {
      delete lockedFields[field];
    } else {
      if (!reason) {
        return res.status(400).json({ error: 'Reason required to lock field' });
      }
      lockedFields[field] = reason;
    }

    const result = await db
      .update(beaconDevices)
      .set({
        lockedFields: JSON.stringify(lockedFields),
        updatedAt: new Date(),
      })
      .where(eq(beaconDevices.id, req.params.id as any))
      .returning();

    res.json({ device: result[0] });
  } catch (error: any) {
    console.error('Error locking/unlocking field:', error);
    res.status(500).json({ error: 'Failed to update field lock' });
  }
});

// Delete beacon
router.delete('/:id', async (req, res) => {
  try {
    await db
      .delete(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting beacon:', error);
    res.status(500).json({ error: 'Failed to delete beacon' });
  }
});

export default router;
