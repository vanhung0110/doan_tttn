const axios = require('axios');

async function main() {
  try {
    const res = await axios.post('http://localhost:3001/api/v1/auth/login', {
      identifier: 'hung5@gmail.com',
      password: '123123',
      deviceId: 'test-device'
    });
    console.log('Login Response:', res.status, JSON.stringify(res.data, null, 2));
  } catch (error) {
    if (error.response) {
      console.log('Login Error Response:', error.response.status, JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Login Connection Error:', error.message);
    }
  }
}

main();
