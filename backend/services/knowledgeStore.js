const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');

class KnowledgeStore {
  constructor() {
    this.knowledgeIndex = [];
    this.load();
  }

  load() {
    try {
      const dbPath = path.join(__dirname, '../data/vector_store.json');
      if (fs.existsSync(dbPath)) {
        const rawData = fs.readFileSync(dbPath, 'utf8');
        this.knowledgeIndex = JSON.parse(rawData);
        console.log(`[KnowledgeStore] Successfully loaded ${this.knowledgeIndex.length} semantic chunks.`);
      } else {
        console.warn(`[KnowledgeStore] data/vector_store.json not found — indexing PDFs from backend/data/ directly.`);
        this.loadFromPdfs().catch(err =>
          console.error('[KnowledgeStore] PDF fallback indexing failed:', err.message)
        );
      }
    } catch (error) {
      console.error("[KnowledgeStore] Error loading vector store:", error);
    }
  }

  async loadFromPdfs() {
    const dataDir = path.join(__dirname, '../data');
    if (!fs.existsSync(dataDir)) return;

    const pdfFiles = fs.readdirSync(dataDir).filter(f => f.toLowerCase().endsWith('.pdf'));
    const chunks = [];

    for (const file of pdfFiles) {
      try {
        const buffer = fs.readFileSync(path.join(dataDir, file));
        const parsed = await pdfParse(buffer);
        const cleanText = (parsed.text || '').replace(/\s+/g, ' ').trim();
        const category = file.toLowerCase().includes('lab') ? 'blood_biomarkers' : 'prescription_qa';

        const chunkSize = 1000;
        const overlap = 150;
        for (let i = 0; i < cleanText.length; i += chunkSize - overlap) {
          const slice = cleanText.slice(i, i + chunkSize).trim();
          if (slice.length > 40) {
            chunks.push({
              id: `${file}_${i}`,
              source: file,
              category,
              text: slice
            });
          }
        }
      } catch (err) {
        console.warn(`[KnowledgeStore] Could not parse ${file}:`, err.message);
      }
    }

    this.knowledgeIndex = chunks;
    console.log(`[KnowledgeStore] Indexed ${chunks.length} chunks directly from ${pdfFiles.length} PDFs.`);
  }

  // Common BM25-lite scoring mechanism
  search(query, category, topK = 3) {
    if (!query) return [];
    
    // Filter by specific manual logic (e.g. prescription_qa or blood_biomarkers)
    const filteredBase = category ? this.knowledgeIndex.filter(k => k.category === category) : this.knowledgeIndex;

    const stopWords = new Set(['what', 'is', 'the', 'a', 'an', 'and', 'or', 'but', 'how', 'to', 'for', 'of', 'in', 'on', 'with', 'are', 'can']);
    const queryTokens = query.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(t => t.length > 2 && !stopWords.has(t));

    if (queryTokens.length === 0) return [];

    const scoredChunks = filteredBase.map(chunk => {
      let score = 0;
      const chunkText = chunk.text.toLowerCase();
      
      queryTokens.forEach(token => {
        // Full word match
        const regex = new RegExp(`\\b${token}\\b`, 'gi');
        const matches = chunkText.match(regex);
        if (matches) {
          score += matches.length * 2; // Exact word match is heavily weighted
        }
        // Partial string inclusion
        if (chunkText.includes(token)) {
          score += 0.5;
        }
      });

      return { ...chunk, score };
    });

    return scoredChunks
      .filter(c => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }
}

// Export singleton instance
module.exports = new KnowledgeStore();
