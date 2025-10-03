import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SecurityIcon from '@mui/icons-material/Security';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import WarningIcon from '@mui/icons-material/Warning';

interface Company {
  id: number;
  company_name: string;
}

interface BusinessInsights {
  insights: string[];
  recommendations: string[];
  riskFactors: string[];
  opportunities: string[];
  keyMetrics: Record<string, any>;
  detailedAnalysis: string;
}

export default function BusinessInsightsTab() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | ''>('');
  const [analysisType, setAnalysisType] = useState<'risk' | 'optimization' | 'growth' | 'compliance'>('risk');
  const [timeframe, setTimeframe] = useState<'short' | 'medium' | 'long'>('medium');
  const [focusedAreas, setFocusedAreas] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [insights, setInsights] = useState<BusinessInsights | null>(null);
  const [error, setError] = useState<string | null>(null);

  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  const predefinedAreas = [
    'Supply Chain',
    'Market Expansion',
    'Cost Optimization',
    'Regulatory Compliance',
    'Technology Integration',
    'Sustainability',
    'Customer Relations',
    'Financial Performance'
  ];

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const response = await fetch(`${backendUrl}/business/companies`);
      const data = await response.json();
      setCompanies(data.companies || []);
      if (data.companies && data.companies.length > 0) {
        setSelectedCompany(data.companies[0].id);
      }
    } catch (err) {
      setError('Failed to load companies');
    }
  };

  const generateInsights = async () => {
    if (!selectedCompany) {
      setError('Please select a company');
      return;
    }

    try {
      setIsGenerating(true);
      setError(null);
      
      const response = await fetch(`${backendUrl}/business/companies/${selectedCompany}/insights`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          analysisType,
          timeframe,
          focusedAreas: focusedAreas.length > 0 ? focusedAreas : undefined
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log(data);
      setInsights(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate insights');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAreaToggle = (area: string) => {
    setFocusedAreas(prev => 
      prev.includes(area) 
        ? prev.filter(a => a !== area)
        : [...prev, area]
    );
  };

  const selectedCompanyName = companies.find(c => c.id === selectedCompany)?.company_name || '';

  const getAnalysisTypeIcon = (type: string) => {
    switch (type) {
      case 'risk': return <SecurityIcon />;
      case 'optimization': return <AnalyticsIcon />;
      case 'growth': return <TrendingUpIcon />;
      case 'compliance': return <SecurityIcon />;
      default: return <AnalyticsIcon />;
    }
  };

  const getAnalysisTypeColor = (type: string) => {
    switch (type) {
      case 'risk': return 'error';
      case 'optimization': return 'success';
      case 'growth': return 'primary';
      case 'compliance': return 'warning';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        AI Business Insights
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Get AI-powered strategic insights tailored to your business profile and current market conditions.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Configuration Panel */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Analysis Configuration
              </Typography>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Select Company</InputLabel>
                <Select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value === '' ? '' : Number(e.target.value))}
                  label="Select Company"
                >
                  {companies.map((company) => (
                    <MenuItem key={company.id} value={company.id}>
                      {company.company_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Analysis Type</InputLabel>
                <Select
                  value={analysisType}
                  onChange={(e) => setAnalysisType(e.target.value as any)}
                  label="Analysis Type"
                >
                  <MenuItem value="risk">Risk Assessment</MenuItem>
                  <MenuItem value="optimization">Optimization</MenuItem>
                  <MenuItem value="growth">Growth Strategy</MenuItem>
                  <MenuItem value="compliance">Compliance</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Timeframe</InputLabel>
                <Select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as any)}
                  label="Timeframe"
                >
                  <MenuItem value="short">Short-term (3-6 months)</MenuItem>
                  <MenuItem value="medium">Medium-term (6-18 months)</MenuItem>
                  <MenuItem value="long">Long-term (1-3 years)</MenuItem>
                </Select>
              </FormControl>

              <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>
                Focus Areas (Optional)
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {predefinedAreas.map((area) => (
                  <Chip
                    key={area}
                    label={area}
                    onClick={() => handleAreaToggle(area)}
                    color={focusedAreas.includes(area) ? 'primary' : 'default'}
                    size="small"
                    variant={focusedAreas.includes(area) ? 'filled' : 'outlined'}
                  />
                ))}
              </Box>

              <Button
                variant="contained"
                onClick={generateInsights}
                disabled={isGenerating || !selectedCompany}
                fullWidth
                sx={{ mt: 2 }}
                startIcon={getAnalysisTypeIcon(analysisType)}
              >
                {isGenerating ? 'Generating...' : 'Generate Insights'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Results Panel */}
        <Grid item xs={12} md={8}>
          {isGenerating && (
            <Card sx={{ textAlign: 'center', py: 4 }}>
              <CircularProgress sx={{ mb: 2 }} />
              <Typography variant="body1">
                Generating AI-powered insights...
              </Typography>
            </Card>
          )}

          {insights && (
            <Box>
              <Card sx={{ mb: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Chip
                      icon={getAnalysisTypeIcon(analysisType)}
                      label={`${analysisType.charAt(0).toUpperCase() + analysisType.slice(1)} Analysis`}
                      color={getAnalysisTypeColor(analysisType)}
                      sx={{ mr: 2 }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {selectedCompanyName} • {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}-term
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Accordion defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6">Key Insights</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <List>
                    {insights.insights.map((insight, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          <AnalyticsIcon color="primary" />
                        </ListItemIcon>
                        <ListItemText primary={insight} />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <EmojiEventsIcon sx={{ mr: 1 }} />
                    <Typography variant="h6">Opportunities</Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <List>
                    {insights.opportunities.map((opportunity, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          <TrendingUpIcon color="success" />
                        </ListItemIcon>
                        <ListItemText primary={opportunity} />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <WarningIcon sx={{ mr: 1 }} />
                    <Typography variant="h6">Risk Factors</Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <List>
                    {insights.riskFactors.map((risk, index) => (
                      <ListItem key={index}>
                        <ListItemIcon>
                          <WarningIcon color="error" />
                        </ListItemIcon>
                        <ListItemText primary={risk} />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6">Recommendations</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <List>
                    {insights.recommendations.map((recommendation, index) => (
                      <ListItem key={index}>
                        <ListItemText 
                          primary={`${index + 1}. ${recommendation}`} 
                        />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>

              <Accordion>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6">Key Metrics to Track</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={1}>
                    {Object.entries(insights.keyMetrics).map(([key, value]) => (
                      <Grid item xs={12} sm={6} key={key}>
                        <Card variant="outlined" sx={{ p: 1 }}>
                          <Typography variant="subtitle2" color="primary">
                            {key}
                          </Typography>
                          <Typography variant="body2">
                            {value}
                          </Typography>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </AccordionDetails>
              </Accordion>

              <Card sx={{ mt: 2 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Detailed Analysis
                  </Typography>
                  <Typography variant="body1">
                    {insights.detailedAnalysis}
                  </Typography>
                </CardContent>
              </Card>
            </Box>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
