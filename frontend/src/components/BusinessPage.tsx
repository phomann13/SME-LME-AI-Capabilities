import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Tabs,
  Tab,
  AppBar,
  Toolbar,
  IconButton,
  Button,
} from '@mui/material';
import BusinessCenterIcon from '@mui/icons-material/BusinessCenter';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CompanyProfilesTab from './business/CompanyProfilesTab';
import BusinessAnalysisTab from './business/BusinessAnalysisTab';
import BusinessInsightsTab from './business/BusinessInsightsTab';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`business-tabpanel-${index}`}
      aria-labelledby={`business-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ py: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

interface BusinessPageProps {
  onNavigateBack: () => void;
}

export default function BusinessPage({ onNavigateBack }: BusinessPageProps) {
  const [currentTab, setCurrentTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <AppBar position="static" color="secondary">
        <Toolbar>
          <IconButton 
            edge="start" 
            color="inherit" 
            onClick={onNavigateBack}
            sx={{ mr: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          <BusinessCenterIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Business Analysis Tool
          </Typography>
        </Toolbar>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          aria-label="business analysis tabs"
          sx={{ backgroundColor: 'secondary.light', color: 'white' }}
        >
          <Tab label="Company Profiles" />
          <Tab label="Impact Analysis" />
          <Tab label="AI Insights" />
        </Tabs>
      </AppBar>

      <Container maxWidth="lg" sx={{ flex: 1, py: 2 }}>
        <Paper sx={{ height: '100%', overflow: 'hidden' }}>
          <TabPanel value={currentTab} index={0}>
            <CompanyProfilesTab />
          </TabPanel>
          <TabPanel value={currentTab} index={1}>
            <BusinessAnalysisTab />
          </TabPanel>
          <TabPanel value={currentTab} index={2}>
            <BusinessInsightsTab />
          </TabPanel>
        </Paper>
      </Container>
    </Box>
  );
}
