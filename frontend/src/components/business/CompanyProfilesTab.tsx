import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import BusinessIcon from '@mui/icons-material/Business';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InventoryIcon from '@mui/icons-material/Inventory';

interface Company {
  id: number;
  company_name: string;
  industry?: string;
  country_of_operation?: string;
  business_type: 'importer' | 'exporter' | 'both';
  annual_revenue?: number;
  created_at: string;
  updated_at: string;
}

interface NewCompany {
  companyName: string;
  industry?: string;
  countryOfOperation?: string;
  businessType: 'importer' | 'exporter' | 'both';
  annualRevenue?: number;
}

interface Product {
  id: number;
  company_id: number;
  product_name: string;
  hs_code?: string;
  category?: string;
  monthly_volume?: number;
  unit_price?: number;
  source_country?: string;
  destination_country?: string;
  import_or_export: 'import' | 'export';
  tariff_rate?: number;
  created_at: string;
  updated_at: string;
}

interface NewProduct {
  productName: string;
  hsCode?: string;
  category?: string;
  monthlyVolume?: number;
  unitPrice?: number;
  sourceCountry?: string;
  destinationCountry?: string;
  importOrExport: 'import' | 'export';
  tariffRate?: number;
}

export default function CompanyProfilesTab() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [formData, setFormData] = useState<NewCompany>({
    companyName: '',
    industry: '',
    countryOfOperation: '',
    businessType: 'both',
    annualRevenue: undefined,
  });

  // Product management state
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyProducts, setCompanyProducts] = useState<Product[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [openProductDialog, setOpenProductDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productFormData, setProductFormData] = useState<NewProduct>({
    productName: '',
    hsCode: '',
    category: '',
    monthlyVolume: undefined,
    unitPrice: undefined,
    sourceCountry: '',
    destinationCountry: '',
    importOrExport: 'import',
    tariffRate: undefined,
  });

  const backendUrl = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${backendUrl}/business/companies`);
      
      if (!(response instanceof Response)) {
        throw new Error('Invalid response');
      }

      const data = await response.json();
      setCompanies(data.companies || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch companies');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenDialog = (company?: Company) => {
    if (company) {
      setEditingCompany(company);
      setFormData({
        companyName: company.company_name,
        industry: company.industry || '',
        countryOfOperation: company.country_of_operation || '',
        businessType: company.business_type,
        annualRevenue: company.annual_revenue || undefined,
      });
    } else {
      setEditingCompany(null);
      setFormData({
        companyName: '',
        industry: '',
        countryOfOperation: '',
        businessType: 'both',
        annualRevenue: undefined,
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingCompany(null);
    setFormData({
      companyName: '',
      industry: '',
      countryOfOperation: '',
      businessType: 'both',
      annualRevenue: undefined,
    });
  };

  const handleSubmit = async () => {
    if (!formData.companyName.trim()) {
      setError('Company name is required');
      return;
    }

    try {
      setError(null);
      const url = editingCompany 
        ? `${backendUrl}/business/companies/${editingCompany.id}` 
        : `${backendUrl}/business/companies`;
      
      const method = editingCompany ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      await fetchCompanies();
      handleCloseDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save company');
    }
  };

  const handleDelete = async (companyId: number) => {
    // In a real app, you'd implement delete functionality
    console.log('Delete company:', companyId);
  };

  // Product management functions
  const fetchCompanyProducts = async (companyId: number) => {
    try {
      setIsLoadingProducts(true);
      const response = await fetch(`${backendUrl}/business/companies/${companyId}/products`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setCompanyProducts(data.products || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch products');
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleCompanySelect = (company: Company) => {
    setSelectedCompany(company);
    fetchCompanyProducts(company.id);
  };

  const handleOpenProductDialog = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProductFormData({
        productName: product.product_name,
        hsCode: product.hs_code || '',
        category: product.category || '',
        monthlyVolume: product.monthly_volume || undefined,
        unitPrice: product.unit_price || undefined,
        sourceCountry: product.source_country || '',
        destinationCountry: product.destination_country || '',
        importOrExport: product.import_or_export,
        tariffRate: product.tariff_rate || undefined,
      });
    } else {
      setEditingProduct(null);
      setProductFormData({
        productName: '',
        hsCode: '',
        category: '',
        monthlyVolume: undefined,
        unitPrice: undefined,
        sourceCountry: '',
        destinationCountry: '',
        importOrExport: 'import',
        tariffRate: undefined,
      });
    }
    setOpenProductDialog(true);
  };

  const handleCloseProductDialog = () => {
    setOpenProductDialog(false);
    setEditingProduct(null);
    setProductFormData({
      productName: '',
      hsCode: '',
      category: '',
      monthlyVolume: undefined,
      unitPrice: undefined,
      sourceCountry: '',
      destinationCountry: '',
      importOrExport: 'import',
      tariffRate: undefined,
    });
  };

  const handleProductSubmit = async () => {
    if (!selectedCompany || !productFormData.productName.trim()) {
      setError('Product name is required');
      return;
    }

    try {
      setError(null);
      
      if (editingProduct) {
        // Update product (you'd need to implement this endpoint)
        console.log('Update product:', editingProduct.id, productFormData);
      } else {
        // Create new product
        const response = await fetch(`${backendUrl}/business/companies/${selectedCompany.id}/products`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(productFormData),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
      }

      // Refresh products after adding/updating
      await fetchCompanyProducts(selectedCompany.id);
      handleCloseProductDialog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    try {
      setError(null);
      // Implement delete product endpoint
      console.log('Delete product:', productId);
      await fetchCompanyProducts(selectedCompany?.id || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    }
  };

  const handleLoadSampleData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(`${backendUrl}/business/sample-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      if (!response.ok) {
        throw new Error(`Failed to load sample data: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('Sample data loaded:', result);
      
      // Refresh the companies list
      await fetchCompanies();
      
      // Show success message
      setError('success: Sample data loaded successfully! Created 5 companies with electronics products from China.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sample data');
    } finally {
      setIsLoading(false);
    }
  };

  const formatRevenue = (revenue?: number) => {
    if (!revenue) return 'Not specified';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
    }).format(revenue);
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Company Profiles
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<BusinessIcon />}
            onClick={handleLoadSampleData}
            disabled={isLoading}
          >
            Load Sample Data
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Add Company
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity={error.startsWith('success:') ? 'success' : 'error'} sx={{ mb: 2 }}>
          {error.startsWith('success:') ? error.slice(8) : error}
        </Alert>
      )}

      {companies.length === 0 ? (
        <Card sx={{ textAlign: 'center', py: 4 }}>
          <BusinessIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No companies added yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Start by adding your first company profile to track business information
          </Typography>
          <Button variant="contained" onClick={() => handleOpenDialog()}>
            Add Company
          </Button>
        </Card>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Company Name</TableCell>
                <TableCell>Industry</TableCell>
                <TableCell>Country</TableCell>
                <TableCell>Business Type</TableCell>
                <TableCell>Annual Revenue</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {companies.map((company) => (
                <TableRow 
                  key={company.id} 
                  sx={{ 
                    cursor: 'pointer',
                    backgroundColor: selectedCompany?.id === company.id ? 'action.selected' : 'inherit',
                    '&:hover': { backgroundColor: 'action.hover' }
                  }}
                  onClick={() => handleCompanySelect(company)}
                >
                  <TableCell>
                    <Typography variant="subtitle1" fontWeight="medium">
                      {company.company_name}
                    </Typography>
                  </TableCell>
                  <TableCell>{company.industry || '-'}</TableCell>
                  <TableCell>{company.country_of_operation || '-'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={company.business_type.charAt(0).toUpperCase() + company.business_type.slice(1)} 
                      color="primary" 
                      size="small" 
                    />
                  </TableCell>
                  <TableCell>{formatRevenue(company.annual_revenue)}</TableCell>
                  <TableCell>
                    <IconButton color="primary" onClick={(e) => { e.stopPropagation(); handleOpenDialog(company); }}>
                      <EditIcon />
                    </IconButton>
                    <IconButton color="error" onClick={(e) => { e.stopPropagation(); handleDelete(company.id); }}>
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Product Management Section */}
      {selectedCompany && (
        <Box sx={{ mt: 4 }}>
          <Accordion defaultExpanded>
            <AccordionSummary 
              expandIcon={<ExpandMoreIcon />} 
              sx={{ backgroundColor: 'primary.light' }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <InventoryIcon color="inherit" />
                <Typography variant="h6">
                  Products for {selectedCompany.company_name}
                </Typography>
                <Chip 
                  label={`${companyProducts.length} products`} 
                  size="small" 
                  color="secondary" 
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  Manage product catalog and trade information
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenProductDialog()}
                  size="small"
                >
                  Add Product
                </Button>
              </Box>

              {isLoadingProducts ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                  <CircularProgress />
                </Box>
              ) : companyProducts.length === 0 ? (
                <Card sx={{ textAlign: 'center', py: 4 }}>
                  <InventoryIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No products added yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Add products to enable better business analysis and impact assessments
                  </Typography>
                  <Button variant="contained" onClick={() => handleOpenProductDialog()}>
                    Add First Product
                  </Button>
                </Card>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Product Name</TableCell>
                        <TableCell>HS Code</TableCell>
                        <TableCell>Category</TableCell>
                        <TableCell>Volume</TableCell>
                        <TableCell>Price</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell>Tariff</TableCell>
                        <TableCell>Countries</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {companyProducts.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell>
                            <Typography variant="subtitle2" fontWeight="medium">
                              {product.product_name}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontFamily="monospace">
                              {product.hs_code || '-'}
                            </Typography>
                          </TableCell>
                          <TableCell>{product.category || '-'}</TableCell>
                          <TableCell>
                            {product.monthly_volume ? `${product.monthly_volume}` : '-'}
                          </TableCell>
                          <TableCell>
                            {product.unit_price ? `$${product.unit_price}` : '-'}
                          </TableCell>
                          <TableCell>
                            <Chip 
                              label={product.import_or_export.charAt(0).toUpperCase() + product.import_or_export.slice(1)} 
                              size="small"
                              color={product.import_or_export === 'import' ? 'success' : 'info'}
                            />
                          </TableCell>
                          <TableCell>
                            {product.tariff_rate ? `${product.tariff_rate}%` : '-'}
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption">
                              {product.source_country || 'N/A'} → {product.destination_country || 'N/A'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <IconButton 
                              color="primary" 
                              size="small"
                              onClick={() => handleOpenProductDialog(product)}
                            >
                              <EditIcon />
                            </IconButton>
                            <IconButton 
                              color="error" 
                              size="small"
                              onClick={() => handleDeleteProduct(product.id)}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </AccordionDetails>
          </Accordion>
        </Box>
      )}

      {/* Add/Edit Company Dialog */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingCompany ? 'Edit Company' : 'Add New Company'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              autoFocus
              label="Company Name *"
              fullWidth
              value={formData.companyName}
              onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
              margin="normal"
            />
            <TextField
              label="Industry"
              fullWidth
              value={formData.industry}
              onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
              margin="normal"
            />
            <TextField
              label="Country of Operation" 
              fullWidth
              value={formData.countryOfOperation}
              onChange={(e) => setFormData({ ...formData, countryOfOperation: e.target.value })}
              margin="normal"
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Business Type *</InputLabel>
              <Select
                value={formData.businessType}
                onChange={(e) => setFormData({ ...formData, businessType: e.target.value as any })}
                label="Business Type"
              >
                <MenuItem value="importer">Importer</MenuItem>
                <MenuItem value="exporter">Exporter</MenuItem>
                <MenuItem value="both">Both Import/Export</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Annual Revenue (USD)"
              type="number"
              fullWidth
              value={formData.annualRevenue || ''}
              onChange={(e) => setFormData({ ...formData, annualRevenue: parseFloat(e.target.value) || undefined })}
              margin="normal"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editingCompany ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Add/Edit Product Dialog */}
      <Dialog 
        open={openProductDialog} 
        onClose={handleCloseProductDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingProduct ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  label="Product Name *"
                  fullWidth
                  value={productFormData.productName}
                  onChange={(e) => setProductFormData({ ...productFormData, productName: e.target.value })}
                  margin="normal"
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  label="HS Code"
                  fullWidth
                  value={productFormData.hsCode}
                  onChange={(e) => setProductFormData({ ...productFormData, hsCode: e.target.value })}
                  margin="normal"
                  placeholder="e.g., 8471.30.01"
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Category"
                  fullWidth
                  value={productFormData.category}
                  onChange={(e) => setProductFormData({ ...productFormData, category: e.target.value })}
                  margin="normal"
                  placeholder="e.g., Electronics, Textiles"
                />
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Monthly Volume"
                  type="number"
                  fullWidth
                  value={productFormData.monthlyVolume || ''}
                  onChange={(e) => setProductFormData({ ...productFormData, monthlyVolume: parseFloat(e.target.value) || undefined })}
                  margin="normal"
                />
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Unit Price (USD)"
                  type="number"
                  fullWidth
                  value={productFormData.unitPrice || ''}
                  onChange={(e) => setProductFormData({ ...productFormData, unitPrice: parseFloat(e.target.value) || undefined })}
                  margin="normal"
                />
              </Grid>
              
              <Grid item xs={12} sm={4}>
                <TextField
                  label="Tariff Rate (%)"
                  type="number"
                  fullWidth
                  value={productFormData.tariffRate || ''}
                  onChange={(e) => setProductFormData({ ...productFormData, tariffRate: parseFloat(e.target.value) || undefined })}
                  margin="normal"
                  inputProps={{ step: "0.1" }}
                />
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth margin="normal">
                  <InputLabel>Import or Export *</InputLabel>
                  <Select
                    value={productFormData.importOrExport}
                    onChange={(e) => setProductFormData({ ...productFormData, importOrExport: e.target.value as 'import' | 'export' })}
                    label="Import or Export"
                  >
                    <MenuItem value="import">Import</MenuItem>
                    <MenuItem value="export">Export</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} sm={6}>
                <TextField
                  label={productFormData.importOrExport === 'import' ? 'Source Country' : 'Destination Country'}
                  fullWidth
                  value={productFormData.importOrExport === 'import' ? productFormData.sourceCountry : productFormData.destinationCountry}
                  onChange={(e) => {
                    if (productFormData.importOrExport === 'import') {
                      setProductFormData({ ...productFormData, sourceCountry: e.target.value });
                    } else {
                      setProductFormData({ ...productFormData, destinationCountry: e.target.value });
                    }
                  }}
                  margin="normal"
                  placeholder={`Country of ${productFormData.importOrExport === 'import' ? 'origin' : 'destination'}`}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseProductDialog}>Cancel</Button>
          <Button onClick={handleProductSubmit} variant="contained">
            {editingProduct ? 'Update' : 'Add Product'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
