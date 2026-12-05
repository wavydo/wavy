// Test to see what's in the session
const fetch = require('node-fetch');

async function testSession() {
  try {
    // Test the perks endpoint
    const response = await fetch('http://localhost:3001/api/merchant/perks', {
      credentials: 'include',
      headers: {
        'Cookie': '' // Session should be in browser cookies
      }
    });
    
    console.log('Status:', response.status);
    console.log('Response:', await response.text());
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testSession();
