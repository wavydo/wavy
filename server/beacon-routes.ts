import express from 'express';
import { db } from './storage.js';
import { beaconDevices, campaigns, insertBeaconDeviceSchema, establishments, users } from '../shared/schema.js';
import { eq } from 'drizzle-orm';

const router = express.Router();

// Helper function to get establishment for current session
async function getEstablishmentForSession(req: express.Request): Promise<any | null> {
  if (!req.session.userId) return null;

  if (req.session.userType === 'establishment') {
    const [est] = await db
      .select()
      .from(establishments)
      .where(eq(establishments.id, req.session.userId));
    return est || null;
  }
  
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, req.session.userId));
  
  if (user && user.userState === 'business') {
    const [est] = await db
      .select()
      .from(establishments)
      .where(eq(establishments.email, user.email));
    return est || null;
  }

  return null;
}

// Get all beacon devices for an establishment
router.get('/beacons', async (req, res) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) return res.status(401).json({ error: 'Unauthorized' });

    const devices = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.establishmentId, establishment.id));

    res.json({ devices });
  } catch (error: any) {
    console.error('Error fetching beacons:', error);
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
});

// Get single beacon device
router.get('/beacons/:id', async (req, res) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) return res.status(401).json({ error: 'Unauthorized' });

    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) return res.status(404).json({ error: 'Device not found' });
    if (device[0].establishmentId !== establishment.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ device: device[0] });
  } catch (error: any) {
    console.error('Error fetching beacon:', error);
    res.status(500).json({ error: 'Failed to fetch device' });
  }
});

// Create beacon device
router.post('/beacons', async (req, res) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) return res.status(401).json({ error: 'Unauthorized' });

    console.log('📡 Received beacon data:', JSON.stringify(req.body, null, 2));

    // Validate request body
    const validation = insertBeaconDeviceSchema.safeParse({
      ...req.body,
      establishmentId: establishment.id,
    });

    if (!validation.success) {
      console.error('❌ Validation failed:', JSON.stringify(validation.error.errors, null, 2));
      return res.status(400).json({ 
        success: false,
        error: 'Invalid parameters',
        details: validation.error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          received: err.received
        }))
      });
    }

    // Parse JSON fields if they're strings
    const data = validation.data as any;
    
    if (typeof data.targetedSegments === 'string') {
      data.targetedSegments = JSON.stringify(JSON.parse(data.targetedSegments));
    } else if (Array.isArray(data.targetedSegments)) {
      data.targetedSegments = JSON.stringify(data.targetedSegments);
    }

    if (data.businessHoursJson && typeof data.businessHoursJson === 'object') {
      data.businessHoursJson = JSON.stringify(data.businessHoursJson);
    }

    // Create device
    const result = await db
      .insert(beaconDevices)
      .values({
        ...data,
        establishmentId: establishment.id,
      } as any)
      .returning();

    res.status(201).json({ device: result[0] });
  } catch (error: any) {
    console.error('Error creating beacon:', error);
    res.status(500).json({ error: error.message || 'Failed to create device' });
  }
});

// Update beacon device
router.put('/beacons/:id', async (req, res) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) return res.status(401).json({ error: 'Unauthorized' });

    // Check ownership
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) return res.status(404).json({ error: 'Device not found' });
    if (device[0].establishmentId !== establishment.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Parse locked fields
    const lockedFields = device[0].lockedFields ? JSON.parse(device[0].lockedFields) : {};
    
    // Check if any submitted fields are locked
    const attemptedLockedFields = Object.keys(req.body).filter(field => 
      lockedFields.hasOwnProperty(field)
    );
    
    if (attemptedLockedFields.length > 0) {
      return res.status(403).json({ 
        error: 'Some fields are locked and cannot be modified',
        lockedFields: attemptedLockedFields.map(field => ({
          field,
          reason: lockedFields[field]
        }))
      });
    }

    // Parse JSON fields if they're strings
    const data = req.body;
    
    if (data.targetedSegments && typeof data.targetedSegments === 'object') {
      data.targetedSegments = JSON.stringify(data.targetedSegments);
    }

    if (data.businessHoursJson && typeof data.businessHoursJson === 'object') {
      data.businessHoursJson = JSON.stringify(data.businessHoursJson);
    }

    // Si el dispositivo está activo, guardar como actualización pendiente
    if (device[0].adminStatus === 'active') {
      const result = await db
        .update(beaconDevices)
        .set({
          hasPendingUpdate: true,
          pendingUpdateData: JSON.stringify(data),
          updateRequestedAt: new Date(),
          adminStatus: 'updating',
          updatedAt: new Date(),
        })
        .where(eq(beaconDevices.id, req.params.id as any))
        .returning();

      return res.json({ 
        device: result[0],
        message: 'Update submitted for admin approval'
      });
    }

    // Si está en pending, actualizar directamente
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
    res.status(500).json({ error: 'Failed to update device' });
  }
});

// Delete beacon device
router.delete('/beacons/:id', async (req, res) => {
  try {
    const establishment = await getEstablishmentForSession(req);
    if (!establishment) return res.status(401).json({ error: 'Unauthorized' });

    // Check ownership
    const device = await db
      .select()
      .from(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    if (!device.length) return res.status(404).json({ error: 'Device not found' });
    if (device[0].establishmentId !== establishment.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await db
      .delete(beaconDevices)
      .where(eq(beaconDevices.id, req.params.id as any));

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting beacon:', error);
    res.status(500).json({ error: 'Failed to delete device' });
  }
});

export default router;
