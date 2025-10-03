import { Pool } from 'pg';
import { OpenAI } from 'openai';
import { getCompanyProfile, getProductsByCompany, getTradePatternsByCompany } from './business';
import { getRelevantContexts } from './retrieval';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

interface BusinessImpactAnalysis {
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

interface BusinessInsights {
  insights: string[];
  recommendations: string[];
  riskFactors: string[];
  opportunities: string[];
  keyMetrics: Record<string, any>;
  detailedAnalysis: string;
}

export async function analyzeBusinessImpact(
  pool: Pool,
  companyId: number,
  impactQuery: string,
  includeProducts: boolean = true,
  includeTradePatterns: boolean = true
): Promise<BusinessImpactAnalysis> {
  try {
    // Gather company data
    const company = await getCompanyProfile(pool, companyId);
    if (!company) {
      throw new Error('Company not found');
    }

    let products: any[] = [];
    let tradePatterns: any[] = [];

    if (includeProducts) {
      products = await getProductsByCompany(pool, companyId);
      console.log('Products:', products);
      console.log('Products count:', products.length);
      console.log('Products details:');
      products.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.product_name} (${product.hs_code}) - ${product.category} - Volume: ${product.monthly_volume}, Price: $${product.unit_price}`);
      });
    }

    if (includeTradePatterns) {
      tradePatterns = await getTradePatternsByCompany(pool, companyId);
      console.log('Trade patterns:', tradePatterns);
    }

    // Get relevant tariff/trade documents from the knowledge base
    const relevantContexts = await getRelevantContexts(pool, impactQuery, 5);
    console.log(`Found ${relevantContexts.length} relevant contexts from knowledge base`);

    // Build comprehensive context for AI analysis
    const contextData = buildAnalysisContext(company, products, tradePatterns, relevantContexts);
    console.log('Context data for AI analysis:', contextData);

    // Generate AI analysis
    console.log('Running AI analysis for query:', impactQuery);
    console.log('Company:', company.company_name, '($' + company.annual_revenue + ' revenue)');
    const aiAnalysis = await generateImpactAnalysis(impactQuery, contextData);
    console.log('AI Analysis result:', aiAnalysis);

    // Calculate quantitative impact
    const quantitativeImpact = calculateQuantitativeImpact(products, tradePatterns, aiAnalysis);
    console.log('Quantitative impact:', quantitativeImpact);
    return {
      affectedProducts: aiAnalysis.affectedProducts || [],
      estimatedCostImpact: quantitativeImpact.costImpact,
      riskScore: quantitativeImpact.riskScore,
      mitigationStrategies: aiAnalysis.mitigationStrategies || [],
      aiInsights: {
        summary: aiAnalysis.summary,
        recommendations: aiAnalysis.recommendations || [],
        warnings: aiAnalysis.warnings || [],
        opportunities: aiAnalysis.opportunities || [],
        detailedAnalysis: aiAnalysis.detailedAnalysis
      }
    };
  } catch (error) {
    console.error('Error analyzing business impact:', error);
    throw error;
  }
}

export async function generateBusinessInsights(
  pool: Pool,
  companyId: number,
  analysisType: 'risk' | 'optimization' | 'growth' | 'compliance',
  timeframe: 'short' | 'medium' | 'long' = 'medium',
  focusedAreas?: string[]
): Promise<BusinessInsights> {
  try {
    // Gather company data
    const company = await getCompanyProfile(pool, companyId);
    if (!company) {
      throw new Error('Company not found');
    }

    const products = await getProductsByCompany(pool, companyId);
    const tradePatterns = await getTradePatternsByCompany(pool, companyId);

    // Get relevant market intelligence from knowledge base
    const intelligenceQuery = buildIntelligenceQuery(analysisType, timeframe, focusedAreas);
    const relevantContexts = await getRelevantContexts(pool, intelligenceQuery, 8);

    // Build context for insights generation
    const contextData = buildInsightsContext(company, products, tradePatterns, relevantContexts);

    // Generate AI-powered insights
    console.log('Generating business insights for:', company.company_name, '- Analysis type:', analysisType);
    const insights = await generateAIInsights(analysisType, timeframe, contextData, focusedAreas);
    console.log('AI Business Insights result:', insights);

    return insights;
  } catch (error) {
    console.error('Error generating business insights:', error);
    throw error;
  }
}

function buildAnalysisContext(
  company: any,
  products: any[],
  tradePatterns: any[],
  relevantContexts: any[]
): string {
  const companySummary = `
Company: ${company.company_name}
Industry: ${company.industry || 'Not specified'}
Business Type: ${company.business_type}
Annual Revenue: ${company.annual_revenue ? '$' + company.annual_revenue.toLocaleString() : 'Not specified'}
  `;

  // Limit products to top 5 most relevant ones
  const productsSummary = products.slice(0, 5).map(p => `
- ${p.product_name} (${p.hs_code || 'No HS Code'}) - ${p.import_or_export} ${p.tariff_rate || 0}% tariff
  `).join('');

  // Limit trade patterns to top 3 most active
  const tradeSummary = tradePatterns.slice(0, 3).map(t => `
- ${t.partner_country}: $${t.trade_volume || 0} volume, ${t.risk_level} risk
  `).join('');

  // Limit market context to most relevant documents (top 3)
  const marketContext = relevantContexts.slice(0, 3).map(c => 
    `${c.content.substring(0, 200)}...`  // Truncate to 200 chars
  ).join('\n');

  return `${companySummary}
PRODUCTS: ${productsSummary}
TRADE PARTNERS: ${tradeSummary}
MARKET INTEL: ${marketContext}`;
}

function buildInsightsContext(
  company: any,
  products: any[],
  tradePatterns: any[],
  relevantContexts: any[]
): string {
  return buildAnalysisContext(company, products, tradePatterns, relevantContexts);
}

function buildIntelligenceQuery(
  analysisType: string,
  timeframe: string,
  focusedAreas?: string[]
): string {
  let query = `Recent ${timeframe}-term trends in international trade and tariff regulations`;
  
  switch (analysisType) {
    case 'risk':
      query += ' risk factors and compliance requirements';
      break;
    case 'optimization':
      query += ' cost optimization opportunities and supply chain improvements';
      break;
    case 'growth':
      query += ' market expansion opportunities and emerging markets';
      break;
    case 'compliance':
      query += ' regulatory changes and compliance requirements';
      break;
  }

  if (focusedAreas?.length) {
    query += ` specifically for: ${focusedAreas.join(', ')}`;
  }

  return query;
}

async function generateImpactAnalysis(
  impactQuery: string,
  contextData: string
): Promise<any> {
  const prompt = `
You are a business analyst specializing in international trade and tariff impacts on SMEs. 
Analyze the following business profile and respond to the impact query.

BUSINESS PROFILE:
${contextData}

IMPACT QUERY:
${impactQuery}

Please provide a comprehensive analysis including:

1. affectedProducts: List specific products likely to be impacted
2. summary: Brief 2-3 sentence summary of the likely impact
3. detailedAnalysis: Detailed analysis of the impact (2-3 paragraphs)
4. recommendations: 3-5 specific actionable recommendations
5. warnings: 2-3 key warnings about risks
6. opportunities: 2-3 potential opportunities arising from this change
7. mitigationStrategies: 3-5 specific strategies to mitigate negative impacts

Format your response as JSON with these exact camelCase keys.
`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 1000
  });

  try {
    const parsedResponse = JSON.parse(response.choices[0].message.content || '{}');
    
    // Handle case where AI returns uppercase keys (graceful fallback)
    return {
      affectedProducts: parsedResponse.AFFECTED_PRODUCTS || parsedResponse.affectedProducts || [],
      summary: parsedResponse.SUMMARY || parsedResponse.summary || 'No summary available',
      detailedAnalysis: parsedResponse.DETAILED_ANALYSIS || parsedResponse.detailedAnalysis || 'No detailed analysis available',
      recommendations: parsedResponse.RECOMMENDATIONS || parsedResponse.recommendations || [],
      warnings: parsedResponse.WARNINGS || parsedResponse.warnings || [],
      opportunities: parsedResponse.OPPORTUNITIES || parsedResponse.opportunities || [],
      mitigationStrategies: parsedResponse.MITIGATION_STRATEGIES || parsedResponse.mitigationStrategies || []
    };
  } catch (error) {
    console.error('Error parsing AI response:', error);
    return {
      summary: response.choices[0].message.content || 'Analysis generated',
      recommendations: [],
      warnings: [],
      opportunities: [],
      detailedAnalysis: response.choices[0].message.content || '',
      affectedProducts: [],
      mitigationStrategies: []
    };
  }
}

async function generateAIInsights(
  analysisType: string,
  timeframe: string,
  contextData: string,
  focusedAreas?: string[]
): Promise<BusinessInsights> {
  const areasText = focusedAreas?.length ? `Focus areas: ${focusedAreas.join(', ')}\n` : '';
  
  const prompt = `
You are a senior business strategist and trade intelligence expert. Provide ${analysisType} insights for this SME business.

BUSINESS PROFILE:
${contextData}

ANALYSIS TYPE: ${analysisType.toUpperCase()}
TIMEFRAME: ${timeframe.toUpperCase()}-TERM ANALYSIS
${areasText}

Please provide comprehensive insights including:

1. insights: 5-7 key insights about current business performance and trends
2. recommendations: 5-7 actionable recommendations for improvement
3. riskFactors: 3-5 current and emerging risk factors
4. opportunities: 4-6 business opportunities to explore
5. keyMetrics: Important metrics to track (suggest specific KPIs)
6. detailedAnalysis: Comprehensive analysis (2-3 paragraphs)

Focus on practical, actionable advice tailored to SME needs. Consider market conditions, regulatory environment, and competitive landscape.

Format as JSON with these exact camelCase keys.
`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 2500
  });


  try {
    const parsedResponse = JSON.parse(response.choices[0].message.content || '{}');
    
    // Handle case where AI returns uppercase keys (graceful fallback)
    return {
      insights: parsedResponse.INSIGHTS || parsedResponse.insights || ['Analysis generated successfully'],
      recommendations: parsedResponse.RECOMMENDATIONS || parsedResponse.recommendations || ['Review the detailed analysis below'],
      riskFactors: parsedResponse.RISK_FACTORS || parsedResponse.riskFactors || ['Monitor market changes'],
      opportunities: parsedResponse.OPPORTUNITIES || parsedResponse.opportunities || ['Explore emerging markets'],
      keyMetrics: parsedResponse.KEY_METRICS || parsedResponse.keyMetrics || { revenue: 'Track monthly revenue trends' },
      detailedAnalysis: parsedResponse.DETAILED_ANALYSIS || parsedResponse.detailedAnalysis || response.choices[0].message.content || 'Insights generated'
    };
  } catch (error) {
    console.error('Error parsing AI business insights response:', error);
    return {
      insights: ['Analysis generated successfully'],
      recommendations: ['Review the detailed analysis below'],
      riskFactors: ['Monitor market changes'],
      opportunities: ['Explore emerging markets'],
      keyMetrics: { revenue: 'Track monthly revenue trends' },
      detailedAnalysis: response.choices[0].message.content || 'Insights generated'
    };
  }
}

function calculateQuantitativeImpact(
  products: any[],
  tradePatterns: any[],
  aiAnalysis: any
): { costImpact: number; riskScore: number } {
  let totalCostImpact = 0;
  let riskFactors = 0;

  // Estimate cost impact based on product volumes and typical tariff changes
  products.forEach(product => {
    if (product.monthly_volume && product.unit_price && product.tariff_rate) {
      const monthlyValue = product.monthly_volume * product.unit_price;
      // Assume potential tariff increase of 5-15% based on typical changes
      const estimatedIncrease = product.tariff_rate * 0.1; // 10% of current rate
      totalCostImpact += monthlyValue * estimatedIncrease * 12; // Annual impact
      riskFactors++;
    }
  });

  // Calculate risk score based on multiple factors
  const volumeRisk = products.length > 10 ? 2 : products.length > 5 ? 1 : 0;
  const tariffRisk = tradePatterns.filter(t => t.current_tariff_rate > 10).length;
  const partnerRisk = tradePatterns.filter(t => t.risk_level === 'high').length;
  
  const totalRiskFactors = volumeRisk + tariffRisk + partnerRisk + riskFactors;
  const riskScore = Math.min(10, Math.max(1, Math.round(totalRiskFactors / 2)));

  return {
    costImpact: totalCostImpact,
    riskScore: riskScore
  };
}
