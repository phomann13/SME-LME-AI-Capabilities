import { Pool } from 'pg';

// Database schema for business information - using CHECK constraints instead of ENUMs for compatibility
const BUSINESS_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS company_profiles (
  id SERIAL PRIMARY KEY,
  company_name VARCHAR(255) NOT NULL,
  industry VARCHAR(255),
  country_of_operation VARCHAR(100),
  business_type VARCHAR(50) NOT NULL CHECK (business_type IN ('importer', 'exporter', 'both')),
  annual_revenue DECIMAL(15,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_catalog (
  id SERIAL PRIMARY KEY,
  company_id INTEGER REFERENCES company_profiles(id) ON DELETE CASCADE,
  product_name VARCHAR(255) NOT NULL,
  hs_code VARCHAR(20),
  category VARCHAR(255),
  monthly_volume INTEGER,
  unit_price DECIMAL(10,2),
  source_country VARCHAR(100),
  destination_country VARCHAR(100),
  import_or_export VARCHAR(20) NOT NULL CHECK (import_or_export IN ('import', 'export')),
  tariff_rate DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trade_patterns (
  id SERIAL PRIMARY KEY,
  company_id INTEGER REFERENCES company_profiles(id) ON DELETE CASCADE,
  partner_country VARCHAR(100) NOT NULL,
  trade_volume DECIMAL(15,2),
  dominant_products TEXT[],
  current_tariff_rate DECIMAL(5,2),
  seasonal_patterns JSONB,
  risk_level VARCHAR(20) DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS impact_assessments (
  id SERIAL PRIMARY KEY,
  company_id INTEGER REFERENCES company_profiles(id) ON DELETE CASCADE,
  assessment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  tariff_change_description TEXT NOT NULL,
  affected_products TEXT[],
  estimated_cost_impact DECIMAL(15,2),
  risk_score INTEGER CHECK (risk_score >= 1 AND risk_score <= 10),
  mitigation_strategies TEXT[],
  approval_status VARCHAR(20) DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ai_analysis JSONB
);
`;

export async function ensureBusinessSchema(pool: Pool): Promise<void> {
  await pool.query(BUSINESS_SCHEMA_SQL);
}

// Business data types using zod for validation
import { z } from 'zod';

export const CompanyProfileSchema = z.object({
  companyName: z.string().min(1).max(255),
  industry: z.string().optional(),
  countryOfOperation: z.string().optional(),
  businessType: z.enum(['importer', 'exporter', 'both']),
  annualRevenue: z.number().optional(),
});

export const ProductCatalogSchema = z.object({
  productName: z.string().min(1).max(255),
  hsCode: z.string().optional(),
  category: z.string().optional(),
  monthlyVolume: z.number().optional(),
  unitPrice: z.number().optional(),
  sourceCountry: z.string().optional(),
  destinationCountry: z.string().optional(),
  importOrExport: z.enum(['import', 'export']),
  tariffRate: z.number().optional(),
});

export const TradePatternSchema = z.object({
  partnerCountry: z.string().min(1).max(100),
  tradeVolume: z.number().optional(),
  dominantProducts: z.array(z.string()).optional(),
  currentTariffRate: z.number().optional(),
  seasonalPatterns: z.record(z.any()).optional(),
  riskLevel: z.enum(['low', 'medium', 'high']).default('medium'),
});

// Database operations for business data
export async function createCompanyProfile(
  pool: Pool, 
  data: z.infer<typeof CompanyProfileSchema>
): Promise<number> {
  await ensureBusinessSchema(pool);
  const result = await pool.query(`
    INSERT INTO company_profiles (company_name, industry, country_of_operation, business_type, annual_revenue)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id
  `, [data.companyName, data.industry, data.countryOfOperation, data.businessType, data.annualRevenue]);
  return result.rows[0].id;
}

export async function updateCompanyProfile(
  pool: Pool, 
  id: number, 
  data: Partial<z.infer<typeof CompanyProfileSchema>>
): Promise<void> {
  const fields = ['company_name', 'industry', 'country_of_operation', 'business_type', 'annual_revenue', 'updated_at'];
  const values = [data.companyName, data.industry, data.countryOfOperation, data.businessType, data.annualRevenue, new Date()];
  const setClause = fields.map((field, index) => `${field} = $${index + 1}`).join(', ');
  
  await pool.query(`
    UPDATE company_profiles 
    SET ${setClause}
    WHERE id = $${fields.length + 1}
  `, [...values, id]);
}

export async function getCompanyProfile(pool: Pool, id: number): Promise<any> {
  const result = await pool.query('SELECT * FROM company_profiles WHERE id = $1', [id]);
  return result.rows[0];
}

export async function getAllCompanyProfiles(pool: Pool): Promise<any[]> {
  const result = await pool.query('SELECT * FROM company_profiles ORDER BY updated_at DESC');
  return result.rows;
}

export async function addProductToCatalog(
  pool: Pool, 
  companyId: number, 
  data: z.infer<typeof ProductCatalogSchema>
): Promise<number> {
  await ensureBusinessSchema(pool);
  const result = await pool.query(`
    INSERT INTO product_catalog (
      company_id, product_name, hs_code, category, monthly_volume, unit_price,
      source_country, destination_country, import_or_export, tariff_rate
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING id
  `, [
    companyId, data.productName, data.hsCode, data.category, data.monthlyVolume,
    data.unitPrice, data.sourceCountry, data.destinationCountry, data.importOrExport, data.tariffRate
  ]);
  return result.rows[0].id;
}

export async function getProductsByCompany(pool: Pool, companyId: number): Promise<any[]> {
  const result = await pool.query('SELECT * FROM product_catalog WHERE company_id = $1 ORDER BY product_name', [companyId]);
  return result.rows;
}

export async function addTradePattern(
  pool: Pool, 
  companyId: number, 
  data: z.infer<typeof TradePatternSchema>
): Promise<number> {
  await ensureBusinessSchema(pool);
  const result = await pool.query(`
    INSERT INTO trade_patterns (company_id, partner_country, trade_volume, dominant_products, current_tariff_rate, seasonal_patterns, risk_level)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id
  `, [
    companyId, data.partnerCountry, data.tradeVolume, data.dominantProducts,
    data.currentTariffRate, data.seasonalPatterns, data.riskLevel
  ]);
  return result.rows[0].id;
}

export async function getTradePatternsByCompany(pool: Pool, companyId: number): Promise<any[]> {
  const result = await pool.query('SELECT * FROM trade_patterns WHERE company_id = $1 ORDER BY partner_country', [companyId]);
  return result.rows;
}

export async function createImpactAssessment(
  pool: Pool,
  companyId: number,
  data: {
    tariffChangeDescription: string;
    affectedProducts: string[];
    estimatedCostImpact: number;
    riskScore: number;
    mitigationStrategies: string[];
    aiAnalysis: Record<string, any>;
  }
): Promise<number> {
  await ensureBusinessSchema(pool);
  const result = await pool.query(`
    INSERT INTO impact_assessments (
      company_id, tariff_change_description, affected_products, estimated_cost_impact,
      risk_score, mitigation_strategies, ai_analysis
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id
  `, [
    companyId, data.tariffChangeDescription, data.affectedProducts, data.estimatedCostImpact,
    data.risk_score, data.mitigationStrategies, data.aiAnalysis
  ]);
  return result.rows[0].id;
}

export async function getImpactAssessmentsByCompany(pool: Pool, companyId: number): Promise<any[]> {
  const result = await pool.query('SELECT * FROM impact_assessments WHERE company_id = $1 ORDER BY assessment_date DESC', [companyId]);
  return result.rows;
}