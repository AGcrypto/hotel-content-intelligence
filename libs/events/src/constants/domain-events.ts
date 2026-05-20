export const DOMAIN_EVENTS = {
  SUPPLIER_HOTEL_INGESTED: 'supplier.hotel.ingested',
  SUPPLIER_HOTEL_NORMALIZED: 'supplier.hotel.normalized',
  MASTER_HOTEL_CREATED: 'master.hotel.created',
  HOTEL_MAPPED: 'hotel.mapped',
  HOTEL_MAPPING_REVIEW_REQUIRED: 'hotel.mapping.review_required',
  HOTEL_ENRICHED: 'hotel.enriched',
  HOTEL_PHOTO_PROCESSED: 'hotel.photo.processed',
  HOTEL_INDEXED: 'hotel.indexed',
  HOTEL_REPROCESS_REQUESTED: 'hotel.reprocess.requested',
} as const;

export type DomainEventType = (typeof DOMAIN_EVENTS)[keyof typeof DOMAIN_EVENTS];

export interface DomainEvent<T = unknown> {
  type: DomainEventType;
  aggregateId: string;
  payload: T;
  timestamp: Date;
  correlationId?: string;
}
