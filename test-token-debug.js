const axios = require('axios');

async function testToken() {
  try {
    console.log('🔍 Testing token authentication...');
    
    // Test login first
    console.log('📝 Attempting login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'contrerasaaron447jajaja@gmail.com',
      password: 'password123'
    });
    
    console.log('✅ Login successful');
    console.log('🎫 Token received:', loginResponse.data.token ? '***' : 'undefined');
    console.log('👤 User data:', loginResponse.data.user);
    
    const token = loginResponse.data.token;
    
    // Test /auth/me endpoint
    console.log('\n🔍 Testing /auth/me endpoint...');
    const meResponse = await axios.get('http://localhost:5000/api/auth/me', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ /auth/me successful');
    console.log('👤 User data from /auth/me:', meResponse.data.user);
    
    // Test dashboard stats
    console.log('\n🔍 Testing dashboard stats...');
    const statsResponse = await axios.get('http://localhost:5000/api/dashboard/stats', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    console.log('✅ Dashboard stats successful');
    console.log('📊 Stats:', statsResponse.data.stats);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
    console.error('❌ Status:', error.response?.status);
  }
}

testToken();
