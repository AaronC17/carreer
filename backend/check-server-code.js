const fs = require('fs');
const path = require('path');

function checkServerCode() {
  try {
    const serverPath = path.join(__dirname, 'src', 'server-simple.js');
    const serverCode = fs.readFileSync(serverPath, 'utf8');
    
    console.log('🔍 Checking server code...');
    
    // Check if the updated authenticateToken function is present
    if (serverCode.includes('const authenticateToken = async (req, res, next) => {')) {
      console.log('✅ Server has updated authenticateToken function');
    } else {
      console.log('❌ Server does not have updated authenticateToken function');
    }
    
    // Check if the updated matches endpoint is present
    if (serverCode.includes('console.log(\'🔍 Getting existing matches for user:\', req.user.id);')) {
      console.log('✅ Server has updated matches endpoint');
    } else {
      console.log('❌ Server does not have updated matches endpoint');
    }
    
    // Check if the updated generate matches endpoint is present
    if (serverCode.includes('console.log(\'🔄 Force generating new AI-driven matches for user:\', req.user.id);')) {
      console.log('✅ Server has updated generate matches endpoint');
    } else {
      console.log('❌ Server does not have updated generate matches endpoint');
    }
    
  } catch (error) {
    console.error('❌ Error reading server code:', error.message);
  }
}

checkServerCode();
