# AI-Powered Tariff & Trade Intelligence Application (TIA)
*Design Document*  

---

## 1. Objective
To build an AI system that:  
1. Scrapes, ingests, and processes international trade/tariff information.  
2. Structures and stores updates for retrieval.  
3. Provides an AI assistant (Q&A) that interprets complex regulations.  
4. Detects significant changes and triggers business alerts.  
5. Assesses impact on SME-specific import/export operations.  

---

## 2. High-Level Architecture

```mermaid
flowchart TD
    A[Websites & PDFs] --> B[Scraping Layer]
    B --> C[Preprocessing: OCR, NLP, NER]
    C --> D[Storage Layer]
    D -->|Structured| E[PostgreSQL]
    D -->|Unstructured| F[Vector DB]
    D -->|Raw docs| G[S3 / Blob Storage]

    F --> H[RAG Retrieval]
    E --> H
    H --> I[LLM Q&A Layer]

    D --> J[Change Detection Engine]
    J --> K[Alerting System]
    K --> L[Email/Slack/Dashboard]

    J --> M[Business Impact Analysis]
    M --> N[SME Dashboards]

    subgraph Scheduler
      O[Airflow/Prefect/Cron] --> B
      O --> C
      O --> J
    end
```


---

## 3. Data Acquisition Pipeline
- **Sources**:  
  - WTO, USTR, EU Commission, Customs websites, trade law portals.  
  - PDF documents, HTML bulletins, APIs (if available).  

- **Scraping Tools**:  
  - Scrapy → robust crawling, structured output.  
  - Playwright/Selenium → handle dynamic pages (JavaScript).  
  - Rate limiting & retries → respect site policies.  

- **Document Handling**:  
  - PDFplumber/ pypdf / PyMuPDF for text extraction.  
  - Tesseract OCR for scanned PDFs.  
  - Metadata extraction (date, country, HS code, regulation type).  

- **Pipeline Framework**:  
  - Airflow/Prefect → orchestrate scraping & extraction jobs.  
  - Cron jobs → for lightweight deployments.  

---

## 4. Data Preprocessing
- Text normalization: remove boilerplate, convert to UTF-8, lowercasing where applicable.  
- Language detection/translation: handle EU/Asia docs (DeepL API or MarianMT).  
- Chunking: split documents into 512–1000 token chunks for embeddings.  
- Named Entity Recognition (NER): identify HS codes, tariff % values, effective dates.  

---

## 5. Storage Layer
- **Relational DB (PostgreSQL)**  
  - Store structured tariff data (HS code, old vs new % rate, effective date).  
  - Track historical versions of regulations.  

- **Vector Database**  
  - FAISS / Weaviate / Pinecone for semantic search over unstructured docs.  
  - Index embeddings for retrieval in RAG pipeline.  

- **Data Lake (Optional, for scalability)**  
  - Store raw PDFs/docs in S3/Blob storage.  

---

## 6. Knowledge Layer (AI Expert System)
- **Approach**: Retrieval-Augmented Generation (RAG).  
  - Query → retrieve relevant doc chunks → LLM synthesizes an answer.  

- **Models**:  
  - OpenAI GPT-4/5 or Anthropic Claude for reasoning.  
  - Fallback: Llama 3.1 70B fine-tuned with legal/trade corpus (for self-hosting).  

- **Frameworks**:  
  - LangChain or LlamaIndex for RAG pipelines.  
  - Embeddings via OpenAI, Cohere, or Hugging Face `sentence-transformers`.  

- **Context Handling**:  
  - Implement query rewriting to ensure business-relevant phrasing.  
  - Summarization of long regulations.  

---

## 7. Change Detection & Alerting
- **Version comparison**:  
  - Compare new vs old regulation text → use diffs or embedding similarity.  
  - Detect numerical % differences (regex + NER).  

- **Thresholds**:  
  - Example: Tariff increases >5% OR introduction of quotas → high-impact.  
  - Classify severity: minor, moderate, major.  

- **Alerting Channels**:  
  - Email (SendGrid, SES).  
  - Slack / Teams integration.  
  - Web dashboard with alert feed.  

- **Scheduler**:  
  - Airflow DAGs → daily ingestion + comparison tasks.  
  - Celery workers for async processing of alerts.  

---

## 8. Business Impact Analysis
- **Mapping**:  
  - Link tariffs to SME’s product portfolio (via HS codes).  
- **Impact Score**:  
  - Formula = (Change in tariff %) × (Import/Export volume).  
  - Output: Estimated additional cost per year.  
- **Visualization**:  
  - Dashboards (Streamlit, Dash, or React + D3.js).  

---

## 9. Hosting & Deployment
- **Cloud Platform**:  
  - AWS/GCP/Azure for scalability.  
  - S3/Blob → store raw documents.  
  - RDS (Postgres) for structured data.  
  - EKS/GKE for container orchestration.  

- **Compute Considerations**:  
  - Scraping & preprocessing: run on scheduled batch jobs (low compute).  
  - LLM inference:  
    - SaaS (OpenAI/Anthropic) → low ops overhead.  
    - Self-hosted (Llama) → requires GPUs.  

- **CI/CD**:  
  - GitHub Actions / GitLab CI → test scrapers, deploy pipelines.  
  - Docker containers for portability.  

- **Monitoring**:  
  - Prometheus + Grafana → system health.  
  - Alerts on failed scrapes or model API errors.  

---

## 10. Technical Decisions & Considerations
1. **RAG vs Fine-tuning**  
   - RAG chosen due to frequent regulation updates → avoids stale fine-tuned models.  

2. **Scalability**  
   - Modular: scraping → preprocessing → storage → AI retrieval → alerts.  
   - Each component deployable independently (microservices).  

3. **Data Reliability**  
   - Backups of DB + document store.  
   - Version control of scraped docs.  

4. **Legal/Ethical**  
   - Must respect website ToS when scraping.  
   - Provide disclaimers: AI assistant is advisory, not legal counsel.  

---

## 11. Future Enhancements
- Integrate customs duty calculators directly.  
- Predictive modeling: estimate future tariff risks based on policy trends.  
- Multilingual support for non-English trade docs.  
- SME-specific dashboards with tailored recommendations.  
