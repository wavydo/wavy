import { neon } from '@neondatabase/serverless';

const sql = neon('postgresql://neondb_owner:npg_nN5F7HqPmaku@ep-raspy-breeze-aynamddw-pooler.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require');

async function checkJoe() {
  try {
    const users = await sql`SELECT id, email, user_state, account_type FROM users WHERE email = 'testacc@wavy.do'`;
    console.log('User:', JSON.stringify(users[0], null, 2));
    
    const ests = await sql`SELECT id, business_name, email FROM establishments WHERE email = 'testacc@wavy.do'`;
    console.log('\nEstablishment:', JSON.stringify(ests[0], null, 2));
  } catch (error) {
    console.error('Error:', error);
  }
}

checkJoe();
