import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Alert,
  AppBar,
  Toolbar,
  IconButton,
  Button,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ChatIcon from '@mui/icons-material/Chat';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import IngestionPage from './components/IngestionPage';
import BusinessPage from './components/BusinessPage';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface QAResponse {
  answer: string;
  contexts: Array<{
    id: number;
    content: string;
    metadata: Record<string, unknown>;
    score: number;
  }>;
}

type PageType = 'chat' | 'ingestion' | 'business';

// Simple markdown renderer for displaying formatted text
const renderMarkdown = (text: string) => {
  const parts = [];
  let currentIndex = 0;
  
  // Simple markdown patterns
  const patterns = [
    { regex: /^# (.+)$/gm, component: 'h1' },
    { regex: /^## (.+)$/gm, component: 'h2' },
    { regex: /^### (.+)$/gm, component: 'h3' },
    { regex: /\*\*(.*?)\*\*/g, component: 'strong' },
    { regex: /\*(.*?)\*/g, component: 'em' },
    { regex: /`([^`]+)`/g, component: 'code' },
    { regex: /^- (.+)$/gm, component: 'li' },
    { regex: /^\d+\. (.+)$/gm, component: 'ol' }
  ];
  
  let processedText = text;
  
  // Convert headings
  processedText = processedText.replace(/^### (.+$)/gm, '<h3 style="font-size: 1.1em; font-weight: bold; margin: 12px 0 8px 0;">$1</h3>');
  processedText = processedText.replace(/^## (.+$)/gm, '<h2 style="font-size: 1.3em; font-weight: bold; margin: 16px 0 10px 0;">$1</h2>');
  processedText = processedText.replace(/^# (.+$)/gm, '<h1 style="font-size: 1.5em; font-weight: bold; margin: 20px 0 12px 0;">$1</h1>');
  
  // Convert lists
  processedText = processedText.replace(/^- (.+$)/gm, '<li style="margin: 4px 0 4px 20px; list-style-type: disc;">$1</li>');
  processedText = processedText.replace(/^\d+\. (.+$)/gm, '<li style="margin: 4px 0 4px 20px; list-style-type: decimal;">$1</li>');
  
  // Convert formatting
  processedText = processedText.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight: bold;">$1</strong>');
  processedText = processedText.replace(/\*(.*?)\*/g, '<em style="font-style: italic;">$1</em>');
  processedText = processedText.replace(/`([^`]+)`/g, '<code style="background: #f5f5f5; padding: 2px 4px; border-radius: 3px; font-family: monospace; font-size: 0.9em;">$1</code>');
  
  // Replace line breaks
  processedText = processedText.replace(/\n/g, '<br/>');
  
  return <span dangerouslySetInnerHTML={{ __html: processedText }} />;
};

function ChatPage({ setCurrentPage }: { setCurrentPage: (page: PageType) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);
    setError(null);

    try {
      // Use localhost when in browser, backend service name when in container
      const backendUrl = process.env.REACT_APP_BACKEND_URL 
      const response = await fetch(`${backendUrl}/qa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: inputText }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: QAResponse = await response.json();
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.answer,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <ChatIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Trade Intelligence Assistant
          </Typography>
          <Button 
            color="inherit" 
            onClick={() => setCurrentPage('business')}
            startIcon={<BusinessCenterIcon />}
            sx={{ mr: 1 }}
          >
            Business Analysis
          </Button>
          <Button 
            color="inherit" 
            onClick={() => setCurrentPage('ingestion')}
            startIcon={<CloudUploadIcon />}
          >
            Add Data
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ flex: 1, display: 'flex', flexDirection: 'column', py: 2 }}>
        <Paper
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            p: 2,
            minHeight: 0,
          }}
        >
          <Typography variant="h5" gutterBottom color="primary">
            Trade & Tariff Intelligence
          </Typography>
          
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Ask questions about tariffs, HS codes, trade regulations, and international compliance.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ flex: 1, overflow: 'auto', mb: 2 }}>
            <List>
              {messages.map((message) => (
                <ListItem key={message.id}>
                  <ListItemText
                    primary={
                      message.isUser ? (
                        message.text
                      ) : (
                        renderMarkdown(message.text)
                      )
                    }
                    secondary={message.timestamp.toLocaleTimeString()}
                    sx={{
                      bgcolor: message.isUser ? 'primary.light' : 'grey.100',
                      p: 1,
                      borderRadius: 1,
                      color: message.isUser ? 'primary.contrastText' : 'text.primary',
                      '& .MuiListItemText-primary': {
                        wordWrap: 'break-word',
                        whiteSpace: 'pre-wrap'
                      }
                    }}
                  />
                </ListItem>
              ))}
              {isLoading && (
                <ListItem>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CircularProgress size={20} />
                    <Typography variant="body2" color="text.secondary">
                      Processing your question...
                    </Typography>
                  </Box>
                </ListItem>
              )}
            </List>
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              placeholder="Ask about tariffs, HS codes, regulations..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              multiline
              maxRows={3}
            />
            <IconButton
              color="primary"
              onClick={sendMessage}
              disabled={isLoading || !inputText.trim()}
            >
              <SendIcon />
            </IconButton>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('chat');

  if (currentPage === 'ingestion') {
    return <IngestionPage onNavigateBack={() => setCurrentPage('chat')} />;
  }

  if (currentPage === 'business') {
    return <BusinessPage onNavigateBack={() => setCurrentPage('chat')} />;
  }

  return <ChatPage setCurrentPage={setCurrentPage} />;
}
