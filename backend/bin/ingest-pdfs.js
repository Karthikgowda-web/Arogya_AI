const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

const DATA_DIR = path.join(__dirname, '../data');
const VECTOR_STORE_PATH = path.join(DATA_DIR, 'vector_store.json');

// Configuration map for PDFs
const pdfConfig = {
  'lab_ranges.pdf': {
    source: 'acp_lab_ranges',
    category: 'blood_biomarkers'
  },
  'coding_guidelines.pdf': {
    source: 'icd10_guidelines',
    category: 'prescription_qa'
  }
};

// Custom chunker function
function chunkText(text, chunkSize = 600, overlap = 100) {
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

async function ingestPdfs() {
  let knowledgeBase = [];

  for (const [filename, metadata] of Object.entries(pdfConfig)) {
    const filePath = path.join(DATA_DIR, filename);
    
    if (!fs.existsSync(filePath)) {
      console.warn(`[Warning] File not found: ${filePath}`);
      continue;
    }
    
    console.log(`Processing ${filename}...`);
    const dataBuffer = fs.readFileSync(filePath);
    
    let pdfData;
    try {
      pdfData = await pdfParse(dataBuffer);
    } catch (err) {
      console.error(`Failed to parse ${filename}:`, err);
      continue;
    }
    
    const cleanText = pdfData.text.replace(/\s+/g, ' ').trim();
    const chunks = chunkText(cleanText, 600, 100);
    console.log(`- Extracted ${chunks.length} chunks from ${filename}`);

    chunks.forEach((chunkText, index) => {
      knowledgeBase.push({
        id: `${metadata.source}_${index}`,
        text: chunkText,
        source: metadata.source,
        category: metadata.category
      });
    });
  }

  fs.writeFileSync(VECTOR_STORE_PATH, JSON.stringify(knowledgeBase, null, 2));
  console.log(`Successfully saved ${knowledgeBase.length} semantic chunks to data/vector_store.json.`);
}

ingestPdfs().catch(console.error);
