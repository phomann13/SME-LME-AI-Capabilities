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
  TextField,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Divider,
  Grid,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WarningIcon from '@mui/icons-material/Warning';
import PsychologyIcon from '@mui/icons-material/Psychology';

interface Company {
  id: number;
  company_name: string;
}

interface ImpactAnalysis {
  affectedProducts: string[];
  estimatedCostImpact: number;
  riskScore: number;
  mitigationStrategies: string[];
  aiInsights: {
    summary: string;
    recommendations: string[];
    warnings: string[];
    opportunities: string[];
    detailedAnalysis: string;
  };
}

export default function BusinessAnalysisTab() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<number | ''>('');
  const [impactQuery, setImpactQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<ImpactAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openDetails, setOpenDetails] = useState(false);

  const backendUrl = process.env.REACT_APP_BACKEND_URL;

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

  const runImpactAnalysis = async () => {
    if (!selectedCompany || !impactQuery.trim()) {
      setError('Please select a company and enter your query');
      return;
    }

    try {
      setIsAnalyzing(true);
      setError(null);
      
      const response = await fetch(`${backendUrl}/business/companies/${selectedCompany}/analyze-impact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: impactQuery,
          includeProducts: true,
          includeTradePatterns: true
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log(data);
      setAnalysis(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getRiskColor = (score: number) => {
    if (score <= 3) return 'success';
    if (score <= 6) return 'warning';
    return 'error';
  };

  const exampleQueries = [
    "What would be the impact of a 10% tariff increase on electronics imports from China?",
    "How will Brexit regulations affect our automotive parts exports to the UK?",
    "Analyze the impact of new environmental regulations on our chemical exports",
  ];

  const selectedCompanyName = companies.find(c => c.id === selectedCompany)?.company_name || '';

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Business Impact Analysis
      </Typography>
      
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Analyze potential impacts of tariff changes and regulatory updates on your business operations.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Analysis Configuration
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <FormControl sx={{ minWidth: 200 }}>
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
          </Box>

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Impact Query"
            placeholder="Describe the tariff change or regulatory impact you want to analyze..."
            value={impactQuery}
            onChange={(e) => setImpactQuery(e.target.value)}
            sx={{ mb: 2 }}
          />

          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Example queries:
          </Typography>
          <Box sx={{ mb: 2 }}>
            {exampleQueries.map((query, index) => (
              <Chip
                key={index}
                label={query}
                onClick={() => setImpactQuery(query)}
                sx={{ mr: 1, mb: 1 }}
                size="small"
                variant="outlined"
              />
            ))}
          </Box>

          <Button
            variant="contained"
            onClick={runImpactAnalysis}
            disabled={isAnalyzing || !impactQuery.trim()}
            startIcon={<AssessmentIcon />}
            size="large"
          >
            {isAnalyzing ? 'Analyzing...' : 'Analyze Impact'}
          </Button>
        </CardContent>
      </Card>

      {isAnalyzing && (
        <Card sx={{ textAlign: 'center', py: 4 }}>
          <CircularProgress sx={{ mb: 2 }} />
          <Typography variant="body1">
            Running AI-powered impact analysis...
          </Typography>
        </Card>
      )}

      {analysis && (
        <Card>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Impact Analysis Results
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Company: {selectedCompanyName}
              </Typography>
            </Box>

            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color={getRiskColor(analysis.riskScore)}>
                    {analysis.riskScore}/10
                  </Typography>
                  <Typography variant="body2">Risk Score</Typography>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="primary">
                    {formatCurrency(analysis.estimatedCostImpact)}
                  </Typography>
                  <Typography variant="body2">Est. Annual Impact</Typography>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h4" color="secondary">
                    {analysis.affectedProducts.length}
                  </Typography>
                  <Typography variant="body2">Affected Products</Typography>
                </Card>
              </Grid>
            </Grid>

            <Divider sx={{ my: 2 }} />

            <Typography variant="h6" gutterBottom>
              Summary
            </Typography>
            <Typography variant="body1" sx={{ mb: 3 }}>
              {analysis.aiInsights.summary}
            </Typography>

            <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" color="success.main" gutterBottom>
                  <TrendingUpIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                  Opportunities
                </Typography>
                {analysis.aiInsights.opportunities.map((opp, index) => (
                  <Typography key={index} variant="body2" sx={{ ml: 2, mb: 1 }}>
                    • {opp}
                  </Typography>
                ))}
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" color="warning.main" gutterBottom>
                  <WarningIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                  Warnings
                </Typography>
                {analysis.aiInsights.warnings.map((warning, index) => (
                  <Typography key={index} variant="body2" sx={{ ml: 2, mb: 1 }}>
                    • {warning}
                  </Typography>
                ))}
              </Box>
            </Stack>

            <Button
              variant="outlined"
              onClick={() => setOpenDetails(true)}
              startIcon={<PsychologyIcon />}
            >
              View Detailed Analysis
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Detailed Analysis Dialog */}
      <Dialog open={openDetails} onClose={() => setOpenDetails(false)} maxWidth="md" fullWidth>
        <DialogTitle>Detailed AI Analysis</DialogTitle>
        <DialogContent>
          {analysis && (
            <Box>
              <Typography variant="h6" gutterBottom>Detailed Analysis</Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>{analysis.aiInsights.detailedAnalysis}</Typography>
              
              <Typography variant="h6" gutterBottom>Recommendations</Typography>
              {analysis.aiInsights.recommendations.map((rec, index) => (
                <Typography key={index} variant="body2" sx={{ ml: 2, mb: 1 }}>
                  {index + 1}. {rec}
                </Typography>
              ))}
              
              <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>Mitigation Strategies</Typography>
              {analysis.mitigationStrategies.map((strategy, index) => (
                <Typography key={index} variant="body2" sx={{ ml: 2, mb: 1 }}>
                  {index + 1}. {strategy}
                </Typography>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetails(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
