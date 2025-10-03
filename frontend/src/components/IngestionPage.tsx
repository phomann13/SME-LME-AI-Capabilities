import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Alert,
  AppBar,
  Toolbar,
  IconButton,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LinkIcon from '@mui/icons-material/Link';
import UploadIcon from '@mui/icons-material/Upload';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

interface IngestionPageProps {
  onNavigateBack: () => void;
}

interface UploadResult {
  id: number | number[];
  success: boolean;
  message?: string;
  chunksCreated?: number;
}

export default function IngestionPage({ onNavigateBack }: IngestionPageProps) {
  const [urlInput, setUrlInput] = useState('');
  const [manualText, setManualText] = useState('');
  const [manualMetadata, setManualMetadata] = useState('');
  const [isLoading, setIsLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([]);

  const handleUrlSubmission = async () => {
    if (!urlInput.trim()) return;

    setIsLoading('url');
    setError(null);
    setSuccess(null);

    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL

      const response = await fetch(`${backendUrl}/ingest/url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: urlInput }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setSuccess(`Successfully ingested webpage content! Document ID: ${result.id}`);
      setUploadResults(prev => [...prev, { id: result.id, success: true }]);
      setUrlInput('');
    } catch (err) {
      setError(`Failed to scrape webpage: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsLoading(null);
    }
  };

  const handleManualTextSubmission = async () => {
    
    if (!manualText.trim()) {
      return;
    }

    setIsLoading('manual');
    setError(null);
    setSuccess(null);

    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL 
      let metadata = {};
      try {
        metadata = manualMetadata.trim() ? JSON.parse(manualMetadata) : {};
      } catch (parseError) {
        setError(`Invalid JSON in metadata field: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`);
        setIsLoading(null);
        return;
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout
      
      const response = await fetch(`${backendUrl}/ingest/text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: manualText, metadata }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.ids && result.chunksCreated) {
        // Multiple chunks created
        const chunkText = result.chunksCreated > 1 ? ` (${result.chunksCreated} chunks)` : '';
        setSuccess(`Successfully ingested manual text!${chunkText} Document IDs: ${result.ids.join(', ')}`);
        setUploadResults(prev => [...prev, { 
          id: result.ids, 
          success: true, 
          chunksCreated: result.chunksCreated 
        }]);
      } else {
        // Single document
        setSuccess(`Successfully ingested manual text! Document ID: ${result.id}`);
        setUploadResults(prev => [...prev, { id: result.id, success: true }]);
      }
      
      setManualText('');
      setManualMetadata('');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError(`Request timed out after 60 seconds. The backend may be overloaded or processing a very large document.`);
      } else {
        setError(`Failed to ingest text: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    } finally {
      setIsLoading(null);
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const typedArray = new Uint8Array(arrayBuffer);
          
          const processPDF = async () => {
            try {
              const pdfjsLib = (window as any).pdfjsLib;
              const pdf = await pdfjsLib.getDocument({ data: typedArray }).promise;
              let fullText = '';
              
              for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map((item: any) => item.str).join(' ');
                fullText += pageText + '\n';
              }
              
              resolve(fullText);
            } catch (error) {
              reject(new Error(`Failed to parse PDF: ${error instanceof Error ? error.message : 'Unknown error'}`));
            }
          };
          
          // Load PDF.js dynamically from CDN if not already loaded
          if (!(window as any).pdfjsLib) {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            script.onload = () => {
              (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
              processPDF();
            };
            script.onerror = () => reject(new Error('Failed to load PDF.js'));
            document.head.appendChild(script);
          } else {
            processPDF();
          }
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading('file');
    setError(null);
    setSuccess(null);

    try {
      const backendUrl =  process.env.REACT_APP_BACKEND_URL 

      let text: string;
      
      if (file.type === 'application/pdf') {
        console.log(`Processing PDF file: ${file.name}`);
        text = await extractTextFromPDF(file);
        console.log(`Extracted ${text.length} characters from PDF`);
      } else {
        text = await file.text();
        console.log(`Extracted ${text.length} characters from ${file.type || 'text'} file`);
      }

      const metadata = {
        filename: file.name,
        fileType: file.type,
        uploadDate: new Date().toISOString(),
        size: file.size,
        textLength: text.length,
        processedAt: new Date().toISOString(),
        source: 'file_upload'
      };
      console.log(text);
      console.log(backendUrl)
      const response = await fetch(`${backendUrl}/ingest/text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, metadata }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.ids && result.chunksCreated) {
        // Multiple chunks created
        const chunkText = result.chunksCreated > 1 ? ` (${result.chunksCreated} chunks)` : '';
        setSuccess(`Successfully uploaded and ingested file!${chunkText} Document IDs: ${result.ids.join(', ')}`);
        setUploadResults(prev => [...prev, { 
          id: result.ids, 
          success: true, 
          chunksCreated: result.chunksCreated 
        }]);
      } else {
        // Single document
        setSuccess(`Successfully uploaded and ingested file! Document ID: ${result.id}`);
        setUploadResults(prev => [...prev, { id: result.id, success: true }]);
      }
    } catch (err) {
      setError(`Failed to upload file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <IconButton color="inherit" onClick={onNavigateBack} sx={{ mr: 2 }}>
            <ArrowBackIcon />
          </IconButton>
          <CloudUploadIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Data Ingestion
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ py: 3, flex: 1 }}>
        <Typography variant="h4" gutterBottom color="primary">
          Add Trade Intelligence Data
        </Typography>
        
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Upload trade documents, scrape web pages, or manually add tariffs and regulations data.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {success}
          </Alert>
        )}

        {uploadResults.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>Recently Added Documents</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {uploadResults.slice(-5).map((result, index) => {
                const label = Array.isArray(result.id) 
                  ? `Docs #${result.id.join(', #')}` 
                  : `Doc #${result.id}`;
                return (
                  <Chip
                    key={`${JSON.stringify(result.id)}-${index}`}
                    label={label}
                    color={result.success ? 'success' : 'error'}
                    variant="outlined"
                  />
                );
              })}
            </Box>
          </Box>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Web URL Scraping */}
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <LinkIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Scrape Web Page</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Enter a URL to scrape trade-related content from websites like customs authorities, trade portals, or regulation pages.
              </Typography>
              <TextField
                fullWidth
                placeholder="https://example.com/trade-regulation-page"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                disabled={isLoading === 'url'}
                label="Website URL"
                sx={{ mb: 2 }}
              />
            </CardContent>
            <CardActions>
              <Button
                variant="contained"
                onClick={handleUrlSubmission}
                disabled={isLoading === 'url' || !urlInput.trim()}
                startIcon={isLoading === 'url' ? <CircularProgress size={20} /> : <CloudUploadIcon />}
              >
                {isLoading === 'url' ? 'Scraping...' : 'Scrape & Ingest'}
              </Button>
            </CardActions>
          </Card>

          {/* Manual Text Input */}
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <UploadIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Manual Text Entry</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Paste trade documents, regulations, or any text content directly. Include optional metadata as JSON.
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder="Tariff for HS 8517 increased to 15% effective 2025-02-01..."
                value={manualText}
                onChange={(e) => {
                  setManualText(e.target.value);
                }}
                disabled={isLoading === 'manual'}
                label="Document Content"
                sx={{ mb: 2 }}
                helperText={`Characters: ${manualText.length}`}
              />
              <TextField
                fullWidth
                multiline
                rows={3}
                placeholder='{"source": "Custom Regulation", "hs_code": "8517", "effective_date": "2025-02-01"}'
                value={manualMetadata}
                onChange={(e) => setManualMetadata(e.target.value)}
                disabled={isLoading === 'manual'}
                label="Metadata (JSON, optional)"
                helperText="Optional: Structured metadata as JSON. Leave empty if not needed."
              />
            </CardContent>
            <CardActions>
              <Button
                variant="contained"
                onClick={() => {
                  handleManualTextSubmission();
                }}
                disabled={isLoading === 'manual' || !manualText.trim()}
                startIcon={isLoading === 'manual' ? <CircularProgress size={20} /> : <CloudUploadIcon />}
              >
                {isLoading === 'manual' ? 'Processing...' : 'Ingest Text'}
              </Button>
            </CardActions>
          </Card>

          {/* File Upload */}
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <CloudUploadIcon sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">Upload Document</Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Upload PDF documents or TXT files containing trade regulations and tariff information. PDF files will be parsed to extract text content.
              </Typography>
              <input
                accept=".pdf,.txt"
                style={{ display: 'none' }}
                id="file-upload"
                type="file"
                onChange={handleFileUpload}
                disabled={isLoading === 'file'}
              />
              <label htmlFor="file-upload">
                <Button
                  variant="outlined"
                  component="span"
                  disabled={isLoading === 'file'}
                  startIcon={isLoading === 'file' ? <CircularProgress size={20} /> : <UploadIcon />}
                >
                  {isLoading === 'file' ? 'Processing File...' : 'Choose File'}
                </Button>
              </label>
            </CardContent>
          </Card>
        </Box>
      </Container>
    </Box>
  );
}
