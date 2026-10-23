require('dotenv').config({ path: '../.env' });
const fs = require('fs');
const { Groq } = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

async function checkModels() {
  try {
    const models = await groq.models.list();
    const modelNames = models.data.map(m => m.id);
    fs.writeFileSync('groq_models.txt', JSON.stringify(modelNames, null, 2));
  } catch (error) {
    fs.writeFileSync('groq_models_error.txt', error.toString());
  }
}
checkModels();
