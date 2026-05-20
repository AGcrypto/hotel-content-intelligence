export const QUEUE_NAMES = {
  INGESTION: 'hotel-ingestion',
  NORMALIZATION: 'hotel-normalization',
  MAPPING: 'hotel-mapping',
  ENRICHMENT: 'hotel-enrichment',
  MEDIA_PROCESSING: 'hotel-media-processing',
  SEARCH_INDEX: 'hotel-search-index',
  REPROCESSING: 'hotel-reprocessing',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

export const JOB_NAMES = {
  INGEST_PROVIDER_BATCH: 'ingest-provider-batch',
  INGEST_SUPPLIER_HOTEL: 'ingest-supplier-hotel',
  NORMALIZE_SUPPLIER_HOTEL: 'normalize-supplier-hotel',
  MATCH_SUPPLIER_HOTEL: 'match-supplier-hotel',
  ENRICH_MASTER_HOTEL: 'enrich-master-hotel',
  PROCESS_HOTEL_PHOTO: 'process-hotel-photo',
  INDEX_MASTER_HOTEL: 'index-master-hotel',
  REPROCESS_HOTEL: 'reprocess-hotel',
  CALCULATE_QUALITY_SCORE: 'calculate-quality-score',
  SEMANTIC_MATCH_BATCH: 'semantic-match-batch',
} as const;

export type JobName = (typeof JOB_NAMES)[keyof typeof JOB_NAMES];
