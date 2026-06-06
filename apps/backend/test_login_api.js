const axios = require('axios');

async function test() {
  try {
    console.log('Sending login request for adhung1@gmail.com to local backend...');
    const res = await axios.post('http://localhost:3001/api/v1/auth/login', {
      identifier: 'adhung1@gmail.com',
      password: '123123'
    });
    console.log('Success response:', res.status, res.data);
  } catch (err) {
    console.error('Error status:', err.response?.status);
    console.error('Error data:', err.response?.data);
    console.error('Error message:', err.message);
  }
}

test();
