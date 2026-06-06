import Groq from 'groq-sdk';
import 'dotenv/config';

const apiKey = process.env.GROQ_API_KEY || 'your_api_key_here';
const groq = new Groq({ apiKey });

async function testModel() {
  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: 'Say hi' }],
      model: 'llama-3.1-8b-instant',
    });
    console.log(`✅ Groq Llama 3 worked! Response:`, completion.choices[0]?.message?.content);
    return true;
  } catch (e) {
    console.error(`❌ Groq Llama 3 failed:`, e.message);
    return false;
  }
}

testModel();
