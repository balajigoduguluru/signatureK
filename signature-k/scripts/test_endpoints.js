const url = 'http://localhost:3000/api';

async function runTests() {
  console.log('--- STARTING BACKEND TESTS ---\\n');

  try {
    // 1. Test Pricing API (Public)
    console.log('[1/3] Testing public Pricing API...');
    const pricingRes = await fetch(`${url}/pricing`);
    const pricingData = await pricingRes.json();
    if (pricingData.success) {
      console.log('✅ Pricing API: SUCCESS');
      console.log(`   Found ${pricingData.data.length} active pricing tiers.`);
    } else {
      console.log('❌ Pricing API: FAILED', pricingData);
    }

    // 2. Test Registration
    console.log('\\n[2/3] Testing User Registration...');
    const email = `testuser_${Date.now()}@gmail.com`;
    const password = 'TestPassword123!';
    const regRes = await fetch(`${url}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name: 'Test User' })
    });
    const regData = await regRes.json();
    
    if (regData.success) {
      console.log('✅ Registration API: SUCCESS');
      console.log(`   Created user: ${regData.data.user.email}`);
    } else {
      console.log('❌ Registration API: FAILED', regData);
      return; // Stop if registration fails
    }

    // 3. Test Login
    console.log('\\n[3/3] Testing User Login...');
    const loginRes = await fetch(`${url}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const loginData = await loginRes.json();

    if (loginData.success) {
      console.log('✅ Login API: SUCCESS');
      console.log('   Received access token!');
    } else {
      console.log('❌ Login API: FAILED', loginData);
    }

    console.log('\\n--- TESTS COMPLETED SUCCESSFULLY ---');
  } catch (error) {
    console.error('\\n❌ Network error while testing:', error);
  }
}

runTests();
