import { db } from './server/storage.js';
import { establishments } from './shared/schema.js';
import { eq } from 'drizzle-orm';

(async () => {
  const ests = await db.select().from(establishments).where(eq(establishments.email, 'testacc@wavy.do'));
  console.log('Establishments for testacc@wavy.do:', JSON.stringify(ests, null, 2));
  process.exit(0);
})();
