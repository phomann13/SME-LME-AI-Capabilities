import { z } from 'zod';
import { 
  CompanyProfileSchema, 
  ProductCatalogSchema, 
  TradePatternSchema,
  createCompanyProfile,
  updateCompanyProfile,
  getCompanyProfile,
  getAllCompanyProfiles,
  addProductToCatalog,
  getProductsByCompany,
  addTradePattern,
  getTradePatternsByCompany,
  createImpactAssessment,
  getImpactAssessmentsByCompany
} from '../services/business';
import { analyzeBusinessImpact, generateBusinessInsights } from '../services/businessAnalysis';

export async function registerBusinessRoutes(app: any): Promise<void> {

  // Initialize sample data endpoint
  app.post('/business/sample-data', async (req: any, reply: any) => {
    try {
      // First, check if companies already exist
      const companies = await app.db.query('SELECT id, company_name FROM company_profiles WHERE company_name IN ($1, $2, $3, $4, $5)', [
        'TechVision Electronics', 'ElectroGlobal Supply', 'InnovateTech Solutions', 'DigitalEdge Systems', 'CircuitConnect Inc'
      ]);

      let companiesCreated = 0;
      
      // Only insert companies that don't exist
      if (companies.rows.length < 5) {
        const companyNames = companies.rows.map(row => row.company_name);
        const companiesToInsert = [];
        
        if (!companyNames.includes('TechVision Electronics')) {
          companiesToInsert.push("('TechVision Electronics', 'Electronics Manufacturing', 'United States', 'both', 50000000)");
        }
        if (!companyNames.includes('ElectroGlobal Supply')) {
          companiesToInsert.push("('ElectroGlobal Supply', 'Electronics Distribution', 'United States', 'importer', 25000000)");
        }
        if (!companyNames.includes('InnovateTech Solutions')) {
          companiesToInsert.push("('InnovateTech Solutions', 'Consumer Electronics', 'United States', 'importer', 35000000)");
        }
        if (!companyNames.includes('DigitalEdge Systems')) {
          companiesToInsert.push("('DigitalEdge Systems', 'Computer Hardware', 'United States', 'both', 75000000)");
        }
        if (!companyNames.includes('CircuitConnect Inc')) {
          companiesToInsert.push("('CircuitConnect Inc', 'Electronic Components', 'United States', 'importer', 18000000)");
        }
        
        if (companiesToInsert.length > 0) {
          await app.db.query(`
            INSERT INTO company_profiles (company_name, industry, country_of_operation, business_type, annual_revenue)
            VALUES ${companiesToInsert.join(', ')}
            RETURNING id
          `);
          companiesCreated = companiesToInsert.length;
        }
        
        // Re-query to get all companies with their IDs
        const updatedCompanies = await app.db.query('SELECT id, company_name FROM company_profiles WHERE company_name IN ($1, $2, $3, $4, $5)', [
          'TechVision Electronics', 'ElectroGlobal Supply', 'InnovateTech Solutions', 'DigitalEdge Systems', 'CircuitConnect Inc'
        ]);
        
        companies.rows = updatedCompanies.rows;
      }

      if (companies.rows.length > 0) {
        // Check if products already exist for these companies
        const existingProducts = await app.db.query(`
          SELECT COUNT(*) as count FROM product_catalog WHERE company_id IN (${companies.rows.map(row => row.id).join(', ')})
        `);
        
        const productsExist = parseInt(existingProducts.rows[0].count) > 0;
        
        if (!productsExist) {
          const sampleProducts = `
            INSERT INTO product_catalog (company_id, product_name, hs_code, category, monthly_volume, unit_price, source_country, destination_country, import_or_export, tariff_rate)
            VALUES
            (${companies.rows[0].id}, 'Microcontrollers (ARM-based)', '8542.31.40', 'Electronic Components', 50000, 2.50, 'China', 'United States', 'import', 0.0),
            (${companies.rows[0].id}, 'Memory Chips (DDR4)', '8542.32.00', 'Semiconductors', 250000, 8.75, 'China', 'United States', 'import', 0.0),
            (${companies.rows[0].id}, 'Bluetooth Modules', '8517.62.00', 'Wireless Components', 75000, 3.25, 'China', 'United States', 'import', 0.0),
            
            (${companies.rows[1].id}, 'Printed Circuit Boards', '8534.00.00', 'PCB Components', 100000, 15.00, 'China', 'United States', 'import', 2.5),
            (${companies.rows[1].id}, 'LED Displays', '8531.10.00', 'Display Components', 45000, 12.80, 'China', 'United States', 'import', 2.5),
            (${companies.rows[1].id}, 'Power Adapters', '8517.70.40', 'Power Electronics', 120000, 8.50, 'China', 'United States', 'import', 2.5),
            
            (${companies.rows[2].id}, 'Smartphone Components', '8517.12.00', 'Mobile Electronics', 80000, 85.00, 'China', 'United States', 'import', 15.0),
            (${companies.rows[2].id}, 'Tablet Displays', '8473.30.00', 'Display Technology', 30000, 35.00, 'China', 'United States', 'import', 15.0),
            (${companies.rows[2].id}, 'Wireless Earbuds', '8518.30.00', 'Audio Electronics', 150000, 18.75, 'China', 'United States', 'import', 15.0),
            
            (${companies.rows[3].id}, 'Central Processing Units', '8542.31.20', 'Computer Processors', 25000, 350.00, 'China', 'United States', 'import', 6.5),
            (${companies.rows[3].id}, 'Graphics Cards', '8543.70.96', 'Computer Graphics', 12000, 425.00, 'China', 'United States', 'import', 6.5),
            (${companies.rows[3].id}, 'Laptop Motherboards', '8473.30.00', 'Computer Motherboards', 45000, 125.00, 'China', 'United States', 'import', 6.5),
            
            (${companies.rows[4].id}, 'Capacitors & Resistors', '8532.21.00', 'Passive Components', 500000, 0.15, 'China', 'United States', 'import', 1.5),
            (${companies.rows[4].id}, 'Connectors (USB, HDMI)', '8536.69.40', 'Connector Technology', 200000, 2.85, 'China', 'United States', 'import', 1.5),
            (${companies.rows[4].id}, 'Cables & Wiring', '8544.42.20', 'Connection Cables', 300000, 1.25, 'China', 'United States', 'import', 1.5),
            
            (${companies.rows[0].id}, 'Electric Vehicle Batteries', '8507.60.40', 'Lithium Batteries', 15000, 125.00, 'China', 'United States', 'import', 7.5),
            (${companies.rows[0].id}, 'Drones (Commercial)', '8802.60.00', 'Unmanned Aircraft', 5000, 450.00, 'China', 'United States', 'import', 7.5),
            (${companies.rows[1].id}, 'Solar Panels', '8541.40.60', 'Photovoltaic Modules', 25000, 285.00, 'China', 'United States', 'import', 8.5),
            (${companies.rows[2].id}, 'Security Cameras', '8525.89.20', 'Surveillance Equipment', 18000, 75.00, 'China', 'United States', 'import', 10.0),
            (${companies.rows[3].id}, 'Network Equipment', '8517.62.15', 'Routers & Switches', 15000, 185.00, 'China', 'United States', 'import', 5.0),
            (${companies.rows[4].id}, 'Electric Motors', '8501.10.40', 'Industrial Motors', 8000, 95.00, 'China', 'United States', 'import', 3.0),
            
            (${companies.rows[0].id}, 'Electric Vehicle Chargers', '8504.40.95', 'EV Charging Equipment', 3000, 1250.00, 'China', 'United States', 'import', 8.0),
            (${companies.rows[1].id}, 'Smart Home Devices', '8543.70.96', 'IoT Electronics', 35000, 45.00, 'China', 'United States', 'import', 12.0),
            (${companies.rows[2].id}, 'Virtual Reality Headsets', '8543.70.96', 'VR/AR Equipment', 6000, 475.00, 'China', 'United States', 'import', 12.0),
            (${companies.rows[3].id}, 'Server Components', '8471.30.01', 'Data Center Hardware', 8000, 850.00, 'China', 'United States', 'import', 6.0),
            (${companies.rows[4].id}, 'Automotive Electronics', '9033.33.80', 'Vehicle Electronics', 12000, 125.00, 'China', 'United States', 'import', 10.5),
            
            -- Additional China electronics products
            (${companies.rows[0].id}, 'Lithium Polymer Batteries', '8507.60.00', 'Rechargeable Batteries', 75000, 12.50, 'China', 'United States', 'import', 7.5),
            (${companies.rows[1].id}, 'OLED Displays', '8531.20.00', 'Advanced Display Technology', 40000, 85.00, 'China', 'United States', 'import', 8.0),
            (${companies.rows[2].id}, '5G Wireless Modules', '8517.62.15', 'Communication Modules', 65000, 45.00, 'China', 'United States', 'import', 10.0),
            (${companies.rows[3].id}, 'AI Processing Chips', '8542.31.20', 'Artificial Intelligence Hardware', 18000, 250.00, 'China', 'United States', 'import', 6.5),
            (${companies.rows[4].id}, 'Internet of Things Sensors', '9033.33.80', 'IoT Connectivity', 55000, 18.75, 'China', 'United States', 'import', 12.0),
            
            -- Consumer electronics with high China dependency
            (${companies.rows[0].id}, 'Gaming Console Components', '8543.70.96', 'Gaming Hardware', 20000, 120.00, 'China', 'United States', 'import', 8.5),
            (${companies.rows[1].id}, 'Fitness Trackers', '8517.62.00', 'Wearable Technology', 85000, 28.50, 'China', 'United States', 'import', 12.0),
            (${companies.rows[2].id}, 'Smart Watches', '9102.91.90', 'Smart Wearables', 45000, 95.00, 'China', 'United States', 'import', 15.0),
            (${companies.rows[3].id}, 'Augmented Reality Glasses', '9004.10.00', 'AR/VR Equipment', 8000, 675.00, 'China', 'United States', 'import', 12.5),
            (${companies.rows[4].id}, 'Smart Speaker Components', '8518.30.00', 'Audio Smart Devices', 125000, 35.00, 'China', 'United States', 'import', 10.0);
        `;

          await app.db.query(sampleProducts);

          // Add trade pattern data
          const existingPatterns = await app.db.query(`
            SELECT COUNT(*) as count FROM trade_patterns WHERE company_id IN (${companies.rows.map(row => row.id).join(', ')})
          `);
          
          const patternsExist = parseInt(existingPatterns.rows[0].count) > 0;
          
          if (!patternsExist) {
            await app.db.query(`
              INSERT INTO trade_patterns (company_id, partner_country, trade_volume, dominant_products, current_tariff_rate, seasonal_patterns, risk_level)
              VALUES
                (${companies.rows[0].id}, 'China', 45000000, ARRAY['Microcontrollers', 'Memory Chips', 'Lithium Batteries'], 6.25, '{"Q1": "high", "Q2": "medium", "Q3": "low", "Q4": "high"}', 'high'),
                (${companies.rows[1].id}, 'China', 22500000, ARRAY['PCB Components', 'LED Displays', 'Smart Home Devices'], 7.5, '{"Q1": "high", "Q2": "medium", "Q3": "high", "Q4": "medium"}', 'high'),
                (${companies.rows[2].id}, 'China', 32000000, ARRAY['Smartphone Components', 'Consumer Electronics', 'Wearable Technology'], 12.5, '{"Q1": "low", "Q2": "high", "Q3": "high", "Q4": "high"}', 'high'),
                (${companies.rows[3].id}, 'China', 58000000, ARRAY['Computer Hardware', 'Data Center Equipment', 'AI Processing Chips'], 9.0, '{"Q1": "medium", "Q2": "medium", "Q3": "medium", "Q4": "high"}', 'high'),
                (${companies.rows[4].id}, 'China', 16500000, ARRAY['Electronic Components', 'Connector Technology', 'IoT Electronics'], 8.5, '{"Q1": "high", "Q2": "high", "Q3": "medium", "Q4": "medium"}', 'high')
            `);
          }
        }
      }

      return { message: 'Sample data initialized successfully', companiesCreated };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to initialize sample data');
    }
  });
  
  // Company Profile Routes
  app.post('/business/companies', async (req: any, reply: any) => {
    const parsed = CompanyProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid company profile data');
    }
    
    try {
      const companyId = await createCompanyProfile(app.db, parsed.data);
      return { id: companyId, message: 'Company profile created successfully' };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to create company profile');
    }
  });

  app.put('/business/companies/:id', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    const parsed = CompanyProfileSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid company profile data');
    }

    try {
      await updateCompanyProfile(app.db, companyId, parsed.data);
      return { message: 'Company profile updated successfully' };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to update company profile');
    }
  });

  app.get('/business/companies/:id', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    try {
      const company = await getCompanyProfile(app.db, companyId);
      if (!company) {
        return reply.notFound('Company not found');
      }
      return company;
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to fetch company profile');
    }
  });

  app.get('/business/companies', async (req: any, reply: any) => {
    try {
      const companies = await getAllCompanyProfiles(app.db);
      return { companies };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to fetch companies');
    }
  });

  // Product Catalog Routes
  app.post('/business/companies/:id/products', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    const parsed = ProductCatalogSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid product data');
    }

    try {
      const productId = await addProductToCatalog(app.db, companyId, parsed.data);
      return { id: productId, message: 'Product added successfully' };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to add product');
    }
  });

  app.get('/business/companies/:id/products', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    try {
      const products = await getProductsByCompany(app.db, companyId);
      return { products };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to fetch products');
    }
  });

  // Trade Patterns Routes
  app.post('/business/companies/:id/trade-patterns', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    const parsed = TradePatternSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid trade pattern data');
    }

    try {
      const patternId = await addTradePattern(app.db, companyId, parsed.data);
      return { id: patternId, message: 'Trade pattern added successfully' };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to add trade pattern');
    }
  });

  app.get('/business/companies/:id/trade-patterns', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    try {
      const patterns = await getTradePatternsByCompany(app.db, companyId);
      return { patterns };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to fetch trade patterns');
    }
  });

  // Impact Assessment Routes
  app.get('/business/companies/:id/impacts', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    try {
      const impacts = await getImpactAssessmentsByCompany(app.db, companyId);
      return { impacts };
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to fetch impact assessments');
    }
  });

  // Business Impact Analysis Route
  app.post('/business/companies/:id/analyze-impact', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    const querySchema = z.object({
      query: z.string().min(1),
      includeProducts: z.boolean().optional().default(true),
      includeTradePatterns: z.boolean().optional().default(true)
    });

    const parsed = querySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid query parameters');
    }

    try {
      const analysis = await analyzeBusinessImpact(
        app.db, 
        companyId, 
        parsed.data.query,
        parsed.data.includeProducts,
        parsed.data.includeTradePatterns
      );
      
      // Store the analysis as an impact assessment
      await createImpactAssessment(app.db, companyId, {
        tariffChangeDescription: parsed.data.query,
        affectedProducts: analysis.affectedProducts || [],
        estimatedCostImpact: analysis.estimatedCostImpact || 0,
        riskScore: analysis.riskScore || 5,
        mitigationStrategies: analysis.mitigationStrategies || [],
        aiAnalysis: analysis.aiInsights
      });

      return analysis;
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to analyze business impact');
    }
  });

  // AI Insights Route for General Business Analysis
  app.post('/business/companies/:id/insights', async (req: any, reply: any) => {
    const companyId = parseInt(req.params.id);
    if (isNaN(companyId)) {
      return reply.badRequest('Invalid company ID');
    }

    const querySchema = z.object({
      analysisType: z.enum(['risk', 'optimization', 'growth', 'compliance']),
      timeframe: z.enum(['short', 'medium', 'long']).optional().default('medium'),
      focusedAreas: z.array(z.string()).optional()
    });

    const parsed = querySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.badRequest('Invalid insights parameters');
    }

    try {
      const insights = await generateBusinessInsights(
        app.db,
        companyId,
        parsed.data.analysisType,
        parsed.data.timeframe,
        parsed.data.focusedAreas
      );
      
      return insights;
    } catch (error: any) {
      app.log.error(error);
      return reply.internalServerError('Failed to generate business insights');
    }
  });
}
