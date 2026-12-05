import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';

const sql = neon('postgresql://neondb_owner:npg_nN5F7HqPmaku@ep-raspy-breeze-aynamddw-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require');

async function approveJoe() {
  try {
    // 1. Get Joe's establishment request
    console.log('🔍 Looking for Joe\'s business request...');
    const requests = await sql`
      SELECT * FROM establishment_requests 
      WHERE email = 'testacc@wavy.do' 
      ORDER BY created_at DESC 
      LIMIT 1
    `;
    
    if (requests.length === 0) {
      console.log('❌ No business request found for testacc@wavy.do');
      return;
    }
    
    const request = requests[0];
    console.log('✅ Found request:', request.business_name);
    
    // 2. Check if establishment already exists
    const existingEst = await sql`
      SELECT * FROM establishments 
      WHERE email = 'testacc@wavy.do'
    `;
    
    if (existingEst.length > 0) {
      console.log('✅ Establishment account already exists!');
      
      // Just update user state
      await sql`
        UPDATE users 
        SET user_state = 'business', account_type = 'establishment', updated_at = NOW()
        WHERE email = 'testacc@wavy.do'
      `;
      
      console.log('✅ User state updated to business');
      return;
    }
    
    // 3. Create establishment account
    console.log('📝 Creating establishment account...');
    const password = 'wavy123'; // Initial password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const newEst = await sql`
      INSERT INTO establishments (
        business_name,
        owner_name,
        email,
        phone,
        address,
        city,
        category,
        description,
        password,
        approved,
        approved_at,
        created_at,
        updated_at
      ) VALUES (
        ${request.business_name},
        ${request.owner_name},
        ${request.email},
        ${request.phone || ''},
        ${request.address},
        ${request.city},
        ${request.category},
        ${request.description || ''},
        ${hashedPassword},
        true,
        NOW(),
        NOW(),
        NOW()
      )
      RETURNING *
    `;
    
    console.log('✅ Establishment created!');
    
    // 4. Update request status
    await sql`
      UPDATE establishment_requests
      SET status = 'approved', reviewed_at = NOW()
      WHERE id = ${request.id}
    `;
    
    console.log('✅ Request marked as approved');
    
    // 5. Update user state
    await sql`
      UPDATE users
      SET user_state = 'business', account_type = 'establishment', updated_at = NOW()
      WHERE email = 'testacc@wavy.do'
    `;
    
    console.log('✅ User state updated to business');
    console.log('');
    console.log('🎉 SUCCESS! Joe can now access the business dashboard');
    console.log('📧 Email: testacc@wavy.do');
    console.log('🔑 Password: wavy123 (initial password)');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

approveJoe();
