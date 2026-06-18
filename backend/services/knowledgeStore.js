const fs = require('fs');
const path = require('path');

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
        console.warn(`[KnowledgeStore] Warning: data/vector_store.json not found.`);
      }
    } catch (error) {
      console.error("[KnowledgeStore] Error loading vector store:", error);
    }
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
