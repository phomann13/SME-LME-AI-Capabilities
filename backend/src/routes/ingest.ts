// using any here to avoid dependency on types until install
import { z } from 'zod';
import fetch from 'node-fetch';
import { embedAndStore } from '../services/embeddings.js';

// Function to split text into chunks that fit within token limits
function chunkText(text: string, maxTokens: number = 3000): string[] {
  // Very conservative estimation: 1 token ≈ 3 characters (safety margin for PDF content)
  // Using 3000 tokens to stay well under the 8192 limit with large buffer
  const maxChars = maxTokens * 3;
  
  if (text.length <= maxChars) {
    return [text];
  }
  
  const chunks: string[] = [];
  let currentIndex = 0;
  
  while (currentIndex < text.length) {
    const endIndex = Math.min(currentIndex + maxChars, text.length);
    
    // Try to break at a sentence boundary if possible
    let chunk = text.slice(currentIndex, endIndex);
    
    if (endIndex < text.length) {
      // Look for the last sentence ending within the chunk
      const lastSentenceEnd = Math.max(
        chunk.lastIndexOf('. '),
        chunk.lastIndexOf('\n'),
        chunk.lastIndexOf('! '),
        chunk.lastIndexOf('? ')
      );
      
      if (lastSentenceEnd > maxChars * 0.7) {
        // If we found a good break point (>70% into chunk), use it
        chunk = chunk.slice(0, lastSentenceEnd + 1);
        currentIndex += lastSentenceEnd + 1;
      } else {
        currentIndex = endIndex;
      }
    } else {
      currentIndex = endIndex;
    }
    
    chunks.push(chunk.trim());
  }
  
  return chunks.filter(chunk => chunk.length > 0);
}

const urlSchema = z.object({ url: z.string().url() });
const batchUrlSchema = z.object({ 
  urls: z.array(z.string().url()).min(1).max(10) // Limit to 10 URLs per batch
});

const textSchema = z.object({ text: z.string().min(1), metadata: z.record(z.any()).optional() });

async function fetchUrlText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  
  const contentType = res.headers.get('content-type') || '';
  let content = await res.text();
  
  // Handle PDF URLs differently (you might want to add PDF parsing library)
  if (contentType.includes('application/pdf') || url.toLowerCase().endsWith('.pdf')) {
    throw new Error('PDF content parsing not yet implemented. Please convert PDF to text first.');
  }
  
  // Handle other document types
  if (contentType.includes('plain/text') || 
      url.toLowerCase().match(/\.(txt|md)$/)) {
    return content.trim();
  }
  
  // Handle JSON content (for API responses)
  if (contentType.includes('application/json')) {
    try {
      const jsonData = JSON.parse(content);
      content = JSON.stringify(jsonData, null, 2);
      return content;
    } catch (e) {
      // If JSON parsing fails, return raw content
    }
  }
  
  // Default HTML content processing
  const textContent = content
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '') // Remove scripts
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')  // Remove styles
    .replace(/<noscript[^>]*>[\s\S]*?<\/noscript>/gi, '') // Remove noscript
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')      // Remove navigation
    .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '') // Remove headers
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '') // Remove footers
    .replace(/<aside[^>]*>[\s\S]*?<\/aside>/gi, '')  // Remove sidebars
    .replace(/<[^>]*>/g, ' ')                        // Remove HTML tags
    .replace(/&lt;/g, '<')                           // Decode entities
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')                           // Normalize whitespace
    .trim();
  
  return textContent;
}

// Function to extract title from HTML content
function extractTitleFromContent(html: string): string {
  // Try to extract title from HTML
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch) {
    return titleMatch[1].trim();
  }
  
  // Try to extract H1 tag content
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  if (h1Match) {
    return h1Match[1].trim();
  }
  
  // Default to first line of content if no title found
  const firstLine = html.split('\n')[0].trim().substring(0, 100);
  return firstLine || 'Untitled Document';
}

// Enhanced URL metadata extraction
function extractUrlMetadata(url: string, html: string): Record<string, any> {
  const urlObj = new URL(url);
  
  return {
    url: url,
    domain: urlObj.hostname,
    protocol: urlObj.protocol,
    pathname: urlObj.pathname,
    title: extractTitleFromContent(html),
    timestamp: new Date().toISOString(),
    contentLength: html.length
  };
}

export async function registerIngestRoutes(app: any): Promise<void> {
  
  // URL ingestion endpoint
  app.post('/ingest/url', async (req: any, reply: any) => {
    const parsed = urlSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid URL payload');
    }
    const { url } = parsed.data;
    
    try {
      // Fetch content from URL
      const textContent = await fetchUrlText(url);
      
      if (!textContent.trim()) {
        return reply.badRequest('No text content found at URL');
      }
      
      // Extract comprehensive metadata from URL
      const urlMetadata = {
        source: 'url',
        ...extractUrlMetadata(url, textContent)
      };
      
      // Chunk the text content
      const chunks = chunkText(textContent);
      const chunkIds: number[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        const chunkMetadata = {
          ...urlMetadata,
          chunkIndex: i,
          totalChunks: chunks.length,
          originalLength: textContent.length,
          chunkLength: chunks[i].length
        };
        
        const id = await embedAndStore(app.db, chunks[i], chunkMetadata);
        chunkIds.push(id);
      }
      
      return { 
        success: true,
        url: url,
        title: urlMetadata.title,
        domain: urlMetadata.domain,
        ids: chunkIds,
        chunksCreated: chunks.length,
        originalLength: textContent.length,
        metadata: urlMetadata
      };
      
    } catch (error: any) {
      app.log.error(`Error ingesting URL ${url}:`, error);
      return reply.badRequest(`Failed to ingest URL: ${error.message}`);
    }
  });

  // Batch URL ingestion endpoint
  app.post('/ingest/urls', async (req: any, reply: any) => {
    const parsed = batchUrlSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid batch URL payload');
    }
    const { urls } = parsed.data;
    
    const results = [];
    const errors = [];
    
    for (const url of urls) {
      try {
        const textContent = await fetchUrlText(url);
        
        if (!textContent.trim()) {
          errors.push({ url, error: 'No text content found' });
          continue;
        }
        
        const urlMetadata = extractUrlMetadata(url, textContent);
        const params = {
          source: 'url',
          ...urlMetadata
        };
        
        const chunks = chunkText(textContent);
        const chunkIds: number[] = [];
        
        for (let i = 0; i < chunks.length; i++) {
          const chunkMetadata = {
            ...params,
            chunkIndex: i,
            totalChunks: chunks.length,
            originalLength: textContent.length,
            chunkLength: chunks[i].length
          };
          
          const id = await embedAndStore(app.db, chunks[i], chunkMetadata);
          chunkIds.push(id);
        }
        
        results.push({
          success: true,
          url: url,
          title: urlMetadata.title,
          domain: urlMetadata.domain,
          ids: chunkIds,
          chunksCreated: chunks.length,
          originalLength: textContent.length
        });
        
      } catch (error: any) {
        errors.push({ 
          url, 
          error: error.message 
        });
        app.log.error(`Error ingesting URL ${url}:`, error);
      }
    }
    
    return {
      summary: {
        total: urls.length,
        successful: results.length,
        failed: errors.length
      },
      results,
      errors
    };
  });

  app.post('/ingest/text', async (req: any, reply: any) => {
    const parsed = textSchema.safeParse(req.body);
    if (!parsed.success) return reply.badRequest('Invalid payload');
    const { text, metadata } = parsed.data;
    
    // Chunk the text if it's too large for embedding
    const chunks = chunkText(text);
    const chunkIds: number[] = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const chunkMetadata = {
        ...(metadata || {}),
        chunkIndex: i,
        totalChunks: chunks.length,
        originalLength: text.length,
        chunkLength: chunks[i].length
      };
      
      const id = await embedAndStore(app.db, chunks[i], chunkMetadata);
      chunkIds.push(id);
    };
    
    return { 
      ids: chunkIds,
      chunksCreated: chunks.length,
      originalLength: text.length 
    };
  });
}

