const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const DATA_DIR = path.join(__dirname, '../data');
const VECTOR_STORE_PATH = path.join(DATA_DIR, 'vector_store.json');

// Simple text chunker
function chunkText(text, chunkSize = 1000, overlap = 200) {
  const chunks = [];
  let i = 0;
  while (i < text.length) {
    let end = i + chunkSize;
    if (end > text.length) end = text.length;
    chunks.push(text.slice(i, end));
    i += chunkSize - overlap;
  }
  return chunks;
}

async function buildVectorStore() {
  const { pipeline } = await import('@xenova/transformers');
  
  // Use a small, incredibly fast model for sentence embeddings
  const extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');

  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.pdf'));
  let allChunks = [];

  for (const file of files) {
    console.log(`Processing ${file}...`);
    const filePath = path.join(DATA_DIR, file);
    const dataBuffer = fs.readFileSync(filePath);
    
    let pdfData;
    try {
      pdfData = await pdfParse(dataBuffer);
    } catch (err) {
      console.error(`Failed to parse ${file}:`, err);
      continue;
    }
    
    const cleanText = pdfData.text.replace(/\s+/g, ' ').trim();
    const chunks = chunkText(cleanText, 1000, 200);
    console.log(`- Created ${chunks.length} chunks.`);

    for (let i = 0; i < chunks.length; i++) {
      process.stdout.write(`- Embedding chunk ${i+1}/${chunks.length}...\r`);
      
      const output = await extractor(chunks[i], { pooling: 'mean', normalize: true });
      const vector = Array.from(output.data);
      
      allChunks.push({
        id: `${file}_${i}`,
        source: file,
        text: chunks[i],
        embedding: vector
      });
    }
    console.log(`\n- Completed ${file}.`);
  }

  console.log(`Saving ${allChunks.length} embedded chunks to ${VECTOR_STORE_PATH}...`);
  fs.writeFileSync(VECTOR_STORE_PATH, JSON.stringify(allChunks, null, 2));
  console.log("Vector store built successfully!");
}

buildVectorStore().catch(console.error);
