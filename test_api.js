
import fetch from 'node-fetch';

async function test() {
  try {
    const res = await fetch('http://localhost:8081/api/projects');
    console.log('Status:', res.status);
    if (res.ok) {
      const data = await res.json();
      console.log('Projects count:', data.length);
      console.log('Sample project:', JSON.stringify(data[0], null, 2));
    } else {
      console.log('Error:', await res.text());
    }
  } catch (err) {
    console.error('Fetch failed:', err.message);
  }
}

test();
