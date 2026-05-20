-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis" WITH VERSION "3.4.0";

-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- CreateEnum
CREATE TYPE "ContentProvider" AS ENUM ('SLETAT', 'EXPEDIA', 'HOTELBEDS', 'DOTW', 'RATEHAWK', 'WEBBEDS', 'JUNIPER', 'BOOKING', 'AGODA', 'GOOGLE_HOTELS', 'GOOGLE_PLACES', 'OPENSTREETMAP', 'WIKIDATA', 'OFFICIAL_WEBSITE', 'CUSTOM_XML', 'INTERNAL', 'AI_GENERATED');

-- CreateEnum
CREATE TYPE "IngestionStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'PARTIAL', 'SKIPPED');

-- CreateEnum
CREATE TYPE "MappingStatus" AS ENUM ('UNMAPPED', 'AUTO_MAPPED', 'PENDING_REVIEW', 'MANUALLY_APPROVED', 'REJECTED', 'SPLIT', 'MERGED');

-- CreateEnum
CREATE TYPE "MatchLevel" AS ENUM ('DETERMINISTIC', 'FUZZY', 'SEMANTIC', 'PHOTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "ContentLanguage" AS ENUM ('EN', 'RU', 'UZ', 'TJ', 'TR', 'AR');

-- CreateEnum
CREATE TYPE "PhotoCategory" AS ENUM ('EXTERIOR', 'LOBBY', 'ROOM', 'SUITE', 'BATHROOM', 'RESTAURANT', 'BAR', 'POOL', 'BEACH', 'SPA', 'GYM', 'KIDS', 'WATERPARK', 'AERIAL', 'VILLA', 'OVERWATER_VILLA', 'INFRASTRUCTURE', 'CONFERENCE', 'GOLF', 'MARINA', 'OTHER');

-- CreateEnum
CREATE TYPE "BeachType" AS ENUM ('PRIVATE', 'PUBLIC', 'SHARED');

-- CreateEnum
CREATE TYPE "BeachDistanceCategory" AS ENUM ('BEACHFRONT', 'FIRST_LINE', 'SHUTTLE_ACCESS', 'WALKING_DISTANCE', 'DRIVING_DISTANCE');

-- CreateEnum
CREATE TYPE "BeachSurface" AS ENUM ('SAND', 'WHITE_SAND', 'PEBBLE', 'CORAL', 'MIXED', 'ROCKY');

-- CreateEnum
CREATE TYPE "SeaEntranceType" AS ENUM ('SMOOTH', 'CORAL', 'PONTON', 'DEEP_WATER', 'GRADUAL');

-- CreateEnum
CREATE TYPE "ReviewAction" AS ENUM ('APPROVE', 'REJECT', 'MERGE', 'SPLIT', 'OVERRIDE_CANONICAL');

-- CreateEnum
CREATE TYPE "SyncType" AS ENUM ('FULL', 'INCREMENTAL', 'DELTA', 'REPROCESS');

-- CreateEnum
CREATE TYPE "HotelSegment" AS ENUM ('LUXURY', 'PREMIUM_RESORT', 'FAMILY_RESORT', 'ADULTS_ONLY', 'SPA_WELLNESS', 'DIVING', 'GOLF', 'BUSINESS', 'HONEYMOON');

-- CreateEnum
CREATE TYPE "DataConfidence" AS ENUM ('VERIFIED', 'HIGH', 'MEDIUM', 'LOW', 'AI_GENERATED', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('QUEUED', 'ACTIVE', 'COMPLETED', 'FAILED', 'DELAYED', 'CANCELLED');

-- CreateTable
CREATE TABLE "content_source_configs" (
    "id" UUID NOT NULL,
    "provider" "ContentProvider" NOT NULL,
    "source_priority" INTEGER NOT NULL,
    "source_reliability_score" DECIMAL(5,2) NOT NULL,
    "is_enrichment_source" BOOLEAN NOT NULL DEFAULT false,
    "is_ingestion_source" BOOLEAN NOT NULL DEFAULT true,
    "rate_limit_per_minute" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "content_source_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_raw_payloads" (
    "id" UUID NOT NULL,
    "provider" "ContentProvider" NOT NULL,
    "external_hotel_id" TEXT NOT NULL,
    "payload_version" INTEGER NOT NULL DEFAULT 1,
    "raw_json" JSONB NOT NULL,
    "checksum" VARCHAR(64) NOT NULL,
    "provider_metadata" JSONB,
    "ingested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "supplier_hotel_id" UUID,

    CONSTRAINT "supplier_raw_payloads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "provider_sync_checkpoints" (
    "id" UUID NOT NULL,
    "provider" "ContentProvider" NOT NULL,
    "sync_type" "SyncType" NOT NULL,
    "last_sync_at" TIMESTAMP(3),
    "last_sync_version" TEXT,
    "cursor" TEXT,
    "status" "IngestionStatus" NOT NULL DEFAULT 'PENDING',
    "hotels_processed" INTEGER NOT NULL DEFAULT 0,
    "hotels_created" INTEGER NOT NULL DEFAULT 0,
    "hotels_updated" INTEGER NOT NULL DEFAULT 0,
    "hotels_skipped" INTEGER NOT NULL DEFAULT 0,
    "hotels_failed" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "statistics" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_sync_checkpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_hotels" (
    "id" UUID NOT NULL,
    "canonical_name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "star_rating" INTEGER,
    "brand_name" TEXT,
    "chain_name" TEXT,
    "segment" "HotelSegment",
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_resort" BOOLEAN NOT NULL DEFAULT false,
    "is_adults_only" BOOLEAN NOT NULL DEFAULT false,
    "is_ultra_all_inclusive" BOOLEAN NOT NULL DEFAULT false,
    "is_beachfront" BOOLEAN NOT NULL DEFAULT false,
    "has_private_beach" BOOLEAN NOT NULL DEFAULT false,
    "has_waterpark" BOOLEAN NOT NULL DEFAULT false,
    "has_overwater_villas" BOOLEAN NOT NULL DEFAULT false,
    "tenant_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "master_hotels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "master_hotel_aliases" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "alias_name" TEXT NOT NULL,
    "normalized_alias" TEXT NOT NULL,
    "language" "ContentLanguage",
    "source" "ContentProvider",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "master_hotel_aliases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_hotels" (
    "id" UUID NOT NULL,
    "provider" "ContentProvider" NOT NULL,
    "external_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT,
    "star_rating" INTEGER,
    "country_code" VARCHAR(3),
    "city_name" TEXT,
    "address" TEXT,
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "geo_hash" VARCHAR(12),
    "ingestion_status" "IngestionStatus" NOT NULL DEFAULT 'PENDING',
    "mapping_status" "MappingStatus" NOT NULL DEFAULT 'UNMAPPED',
    "last_sync_at" TIMESTAMP(3),
    "sync_version" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "raw_data_checksum" VARCHAR(64),
    "provider_metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supplier_hotels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_hotel_geo" (
    "id" UUID NOT NULL,
    "supplier_hotel_id" UUID NOT NULL,
    "latitude" DECIMAL(10,7) NOT NULL,
    "longitude" DECIMAL(10,7) NOT NULL,
    "geo_hash" VARCHAR(12) NOT NULL,
    "country_code" VARCHAR(3) NOT NULL,
    "city_name" TEXT,
    "district" TEXT,
    "postal_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supplier_hotel_geo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_supplier_mappings" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "supplier_hotel_id" UUID NOT NULL,
    "confidence_score" DECIMAL(5,2) NOT NULL,
    "match_level" "MatchLevel" NOT NULL,
    "scoring_breakdown" JSONB NOT NULL,
    "mapping_status" "MappingStatus" NOT NULL DEFAULT 'AUTO_MAPPED',
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "mapped_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mapped_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by" TEXT,

    CONSTRAINT "hotel_supplier_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_mapping_reviews" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID,
    "supplier_hotel_id" UUID NOT NULL,
    "candidate_master_id" UUID,
    "confidence_score" DECIMAL(5,2) NOT NULL,
    "scoring_breakdown" JSONB NOT NULL,
    "match_level" "MatchLevel" NOT NULL,
    "action" "ReviewAction",
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewer_notes" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_mapping_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_geo_data" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "latitude" DECIMAL(10,7) NOT NULL,
    "longitude" DECIMAL(10,7) NOT NULL,
    "geo_hash" VARCHAR(12) NOT NULL,
    "country_code" VARCHAR(3) NOT NULL,
    "country_name" TEXT,
    "city_name" TEXT,
    "district" TEXT,
    "resort_district" TEXT,
    "postal_code" TEXT,
    "geo_precision" TEXT,
    "nearby_poi" JSONB,
    "source" "ContentProvider",
    "source_confidence" "DataConfidence" NOT NULL DEFAULT 'MEDIUM',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_geo_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resort_geo_enrichment" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "distance_to_sea_meters" INTEGER,
    "distance_to_airport_km" DECIMAL(8,2),
    "coastline_proximity" TEXT,
    "sunset_side" BOOLEAN,
    "sunrise_side" BOOLEAN,
    "island_classification" TEXT,
    "resort_zone" TEXT,
    "source" "ContentProvider",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resort_geo_enrichment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resort_beach_info" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "beach_type" "BeachType",
    "beach_distance_category" "BeachDistanceCategory",
    "beach_surface" "BeachSurface",
    "sea_entrance_type" "SeaEntranceType",
    "beach_amenities" JSONB,
    "family_beach_suitable" BOOLEAN,
    "snorkeling_suitable" BOOLEAN,
    "motion_suitable" BOOLEAN,
    "beach_quality_score" DECIMAL(5,2),
    "nearby_beaches" JSONB,
    "lagoon_info" JSONB,
    "reef_info" JSONB,
    "source" "ContentProvider",
    "source_confidence" "DataConfidence" NOT NULL DEFAULT 'MEDIUM',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resort_beach_info_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resort_infrastructure" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "has_waterpark" BOOLEAN NOT NULL DEFAULT false,
    "has_kids_club" BOOLEAN NOT NULL DEFAULT false,
    "has_family_infra" BOOLEAN NOT NULL DEFAULT false,
    "has_adults_only_zone" BOOLEAN NOT NULL DEFAULT false,
    "spa_details" JSONB,
    "sports_infra" JSONB,
    "has_tennis" BOOLEAN NOT NULL DEFAULT false,
    "has_golf" BOOLEAN NOT NULL DEFAULT false,
    "has_diving_center" BOOLEAN NOT NULL DEFAULT false,
    "has_marina_access" BOOLEAN NOT NULL DEFAULT false,
    "all_inclusive_details" JSONB,
    "ultra_ai_details" JSONB,
    "vip_services" JSONB,
    "has_private_villas" BOOLEAN NOT NULL DEFAULT false,
    "has_overwater_villas" BOOLEAN NOT NULL DEFAULT false,
    "conference_facilities" JSONB,
    "source" "ContentProvider",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resort_infrastructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_descriptions" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "language" "ContentLanguage" NOT NULL,
    "description_type" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_canonical" BOOLEAN NOT NULL DEFAULT false,
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "ai_confidence" DECIMAL(5,2),
    "source" "ContentProvider",
    "source_priority" INTEGER,
    "data_confidence" "DataConfidence" NOT NULL DEFAULT 'MEDIUM',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_descriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_amenities" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "amenity_code" TEXT NOT NULL,
    "amenity_name" TEXT NOT NULL,
    "category" TEXT,
    "is_canonical" BOOLEAN NOT NULL DEFAULT true,
    "source" "ContentProvider",
    "source_priority" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_amenities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_photos" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "category" "PhotoCategory" NOT NULL DEFAULT 'OTHER',
    "storage_key" TEXT NOT NULL,
    "cdn_url" TEXT,
    "thumbnail_url" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "aspect_ratio" DECIMAL(6,4),
    "format" VARCHAR(10),
    "file_size_bytes" INTEGER,
    "perceptual_hash" VARCHAR(64),
    "content_hash" VARCHAR(64),
    "quality_score" DECIMAL(5,2),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "is_duplicate" BOOLEAN NOT NULL DEFAULT false,
    "duplicate_of_id" UUID,
    "copyright_metadata" JSONB,
    "source" "ContentProvider",
    "source_priority" INTEGER,
    "source_reliability" DECIMAL(5,2),
    "room_id" UUID,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_room_types" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT,
    "max_occupancy" INTEGER,
    "bed_configuration" JSONB,
    "view_type" TEXT,
    "meal_plan" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_room_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_rooms" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "room_type_id" UUID,
    "external_room_id" TEXT,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT,
    "description" TEXT,
    "max_occupancy" INTEGER,
    "size_sqm" DECIMAL(8,2),
    "bed_configuration" JSONB,
    "view_type" TEXT,
    "amenities" JSONB,
    "source" "ContentProvider",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hotel_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_quality_scores" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "overall_score" DECIMAL(5,2) NOT NULL,
    "photo_score" DECIMAL(5,2),
    "description_score" DECIMAL(5,2),
    "geo_precision_score" DECIMAL(5,2),
    "amenities_score" DECIMAL(5,2),
    "room_completeness_score" DECIMAL(5,2),
    "mapping_confidence_score" DECIMAL(5,2),
    "beach_content_score" DECIMAL(5,2),
    "score_breakdown" JSONB,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_quality_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_content_sources" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "provider" "ContentProvider" NOT NULL,
    "field_name" TEXT NOT NULL,
    "field_value" TEXT,
    "source_priority" INTEGER NOT NULL,
    "reliability_score" DECIMAL(5,2) NOT NULL,
    "confidence" "DataConfidence" NOT NULL DEFAULT 'MEDIUM',
    "captured_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_canonical" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "hotel_content_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canonical_field_attributions" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "field_name" TEXT NOT NULL,
    "field_value" JSONB NOT NULL,
    "source" "ContentProvider" NOT NULL,
    "source_priority" INTEGER NOT NULL,
    "reliability_score" DECIMAL(5,2) NOT NULL,
    "confidence" "DataConfidence" NOT NULL DEFAULT 'MEDIUM',
    "version" INTEGER NOT NULL DEFAULT 1,
    "previous_value" JSONB,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canonical_field_attributions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_tags" (
    "id" UUID NOT NULL,
    "master_hotel_id" UUID NOT NULL,
    "tag_code" TEXT NOT NULL,
    "tag_name" TEXT NOT NULL,
    "source" "ContentProvider",
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "confidence" DECIMAL(5,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_brands" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "parent_chain_id" UUID,
    "aliases" JSONB,
    "segment" "HotelSegment",
    "is_luxury" BOOLEAN NOT NULL DEFAULT false,
    "is_resort_brand" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hotel_chains" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "normalized_name" TEXT NOT NULL,
    "aliases" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hotel_chains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingestion_job_logs" (
    "id" UUID NOT NULL,
    "job_id" TEXT NOT NULL,
    "queue_name" TEXT NOT NULL,
    "provider" "ContentProvider",
    "job_type" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "payload" JSONB,
    "result" JSONB,
    "error_message" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ingestion_job_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_metrics" (
    "id" UUID NOT NULL,
    "metric_name" TEXT NOT NULL,
    "metric_value" DECIMAL(18,4) NOT NULL,
    "dimensions" JSONB,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "content_source_configs_provider_key" ON "content_source_configs"("provider");

-- CreateIndex
CREATE INDEX "supplier_raw_payloads_provider_external_hotel_id_idx" ON "supplier_raw_payloads"("provider", "external_hotel_id");

-- CreateIndex
CREATE INDEX "supplier_raw_payloads_checksum_idx" ON "supplier_raw_payloads"("checksum");

-- CreateIndex
CREATE INDEX "supplier_raw_payloads_ingested_at_idx" ON "supplier_raw_payloads"("ingested_at");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_raw_payloads_provider_external_hotel_id_payload_ve_key" ON "supplier_raw_payloads"("provider", "external_hotel_id", "payload_version");

-- CreateIndex
CREATE INDEX "provider_sync_checkpoints_provider_sync_type_idx" ON "provider_sync_checkpoints"("provider", "sync_type");

-- CreateIndex
CREATE UNIQUE INDEX "master_hotels_slug_key" ON "master_hotels"("slug");

-- CreateIndex
CREATE INDEX "master_hotels_normalized_name_idx" ON "master_hotels"("normalized_name");

-- CreateIndex
CREATE INDEX "master_hotels_star_rating_idx" ON "master_hotels"("star_rating");

-- CreateIndex
CREATE INDEX "master_hotels_brand_name_idx" ON "master_hotels"("brand_name");

-- CreateIndex
CREATE INDEX "master_hotels_is_active_deleted_at_idx" ON "master_hotels"("is_active", "deleted_at");

-- CreateIndex
CREATE INDEX "master_hotels_tenant_id_idx" ON "master_hotels"("tenant_id");

-- CreateIndex
CREATE INDEX "master_hotel_aliases_normalized_alias_idx" ON "master_hotel_aliases"("normalized_alias");

-- CreateIndex
CREATE INDEX "master_hotel_aliases_master_hotel_id_idx" ON "master_hotel_aliases"("master_hotel_id");

-- CreateIndex
CREATE INDEX "supplier_hotels_normalized_name_idx" ON "supplier_hotels"("normalized_name");

-- CreateIndex
CREATE INDEX "supplier_hotels_country_code_city_name_idx" ON "supplier_hotels"("country_code", "city_name");

-- CreateIndex
CREATE INDEX "supplier_hotels_geo_hash_idx" ON "supplier_hotels"("geo_hash");

-- CreateIndex
CREATE INDEX "supplier_hotels_mapping_status_idx" ON "supplier_hotels"("mapping_status");

-- CreateIndex
CREATE INDEX "supplier_hotels_star_rating_idx" ON "supplier_hotels"("star_rating");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_hotels_provider_external_id_key" ON "supplier_hotels"("provider", "external_id");

-- CreateIndex
CREATE UNIQUE INDEX "supplier_hotel_geo_supplier_hotel_id_key" ON "supplier_hotel_geo"("supplier_hotel_id");

-- CreateIndex
CREATE INDEX "supplier_hotel_geo_geo_hash_idx" ON "supplier_hotel_geo"("geo_hash");

-- CreateIndex
CREATE INDEX "supplier_hotel_geo_country_code_city_name_idx" ON "supplier_hotel_geo"("country_code", "city_name");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_supplier_mappings_supplier_hotel_id_key" ON "hotel_supplier_mappings"("supplier_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_supplier_mappings_master_hotel_id_idx" ON "hotel_supplier_mappings"("master_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_supplier_mappings_confidence_score_idx" ON "hotel_supplier_mappings"("confidence_score");

-- CreateIndex
CREATE INDEX "hotel_supplier_mappings_mapping_status_idx" ON "hotel_supplier_mappings"("mapping_status");

-- CreateIndex
CREATE INDEX "hotel_mapping_reviews_status_idx" ON "hotel_mapping_reviews"("status");

-- CreateIndex
CREATE INDEX "hotel_mapping_reviews_supplier_hotel_id_idx" ON "hotel_mapping_reviews"("supplier_hotel_id");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_geo_data_master_hotel_id_key" ON "hotel_geo_data"("master_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_geo_data_geo_hash_idx" ON "hotel_geo_data"("geo_hash");

-- CreateIndex
CREATE INDEX "hotel_geo_data_country_code_city_name_idx" ON "hotel_geo_data"("country_code", "city_name");

-- CreateIndex
CREATE INDEX "hotel_geo_data_resort_district_idx" ON "hotel_geo_data"("resort_district");

-- CreateIndex
CREATE UNIQUE INDEX "resort_geo_enrichment_master_hotel_id_key" ON "resort_geo_enrichment"("master_hotel_id");

-- CreateIndex
CREATE UNIQUE INDEX "resort_beach_info_master_hotel_id_key" ON "resort_beach_info"("master_hotel_id");

-- CreateIndex
CREATE UNIQUE INDEX "resort_infrastructure_master_hotel_id_key" ON "resort_infrastructure"("master_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_descriptions_master_hotel_id_language_idx" ON "hotel_descriptions"("master_hotel_id", "language");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_descriptions_master_hotel_id_language_description_typ_key" ON "hotel_descriptions"("master_hotel_id", "language", "description_type", "is_canonical");

-- CreateIndex
CREATE INDEX "hotel_amenities_amenity_code_idx" ON "hotel_amenities"("amenity_code");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_amenities_master_hotel_id_amenity_code_key" ON "hotel_amenities"("master_hotel_id", "amenity_code");

-- CreateIndex
CREATE INDEX "hotel_photos_master_hotel_id_category_idx" ON "hotel_photos"("master_hotel_id", "category");

-- CreateIndex
CREATE INDEX "hotel_photos_perceptual_hash_idx" ON "hotel_photos"("perceptual_hash");

-- CreateIndex
CREATE INDEX "hotel_photos_content_hash_idx" ON "hotel_photos"("content_hash");

-- CreateIndex
CREATE INDEX "hotel_photos_is_primary_idx" ON "hotel_photos"("is_primary");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_room_types_master_hotel_id_code_key" ON "hotel_room_types"("master_hotel_id", "code");

-- CreateIndex
CREATE INDEX "hotel_rooms_master_hotel_id_idx" ON "hotel_rooms"("master_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_rooms_room_type_id_idx" ON "hotel_rooms"("room_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_quality_scores_master_hotel_id_key" ON "hotel_quality_scores"("master_hotel_id");

-- CreateIndex
CREATE INDEX "hotel_content_sources_master_hotel_id_field_name_idx" ON "hotel_content_sources"("master_hotel_id", "field_name");

-- CreateIndex
CREATE INDEX "hotel_content_sources_provider_idx" ON "hotel_content_sources"("provider");

-- CreateIndex
CREATE INDEX "canonical_field_attributions_field_name_idx" ON "canonical_field_attributions"("field_name");

-- CreateIndex
CREATE UNIQUE INDEX "canonical_field_attributions_master_hotel_id_field_name_key" ON "canonical_field_attributions"("master_hotel_id", "field_name");

-- CreateIndex
CREATE INDEX "hotel_tags_tag_code_idx" ON "hotel_tags"("tag_code");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_tags_master_hotel_id_tag_code_key" ON "hotel_tags"("master_hotel_id", "tag_code");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_brands_name_key" ON "hotel_brands"("name");

-- CreateIndex
CREATE INDEX "hotel_brands_normalized_name_idx" ON "hotel_brands"("normalized_name");

-- CreateIndex
CREATE UNIQUE INDEX "hotel_chains_name_key" ON "hotel_chains"("name");

-- CreateIndex
CREATE INDEX "ingestion_job_logs_job_id_idx" ON "ingestion_job_logs"("job_id");

-- CreateIndex
CREATE INDEX "ingestion_job_logs_queue_name_status_idx" ON "ingestion_job_logs"("queue_name", "status");

-- CreateIndex
CREATE INDEX "ingestion_job_logs_provider_idx" ON "ingestion_job_logs"("provider");

-- CreateIndex
CREATE INDEX "platform_metrics_metric_name_recorded_at_idx" ON "platform_metrics"("metric_name", "recorded_at");

-- AddForeignKey
ALTER TABLE "supplier_raw_payloads" ADD CONSTRAINT "supplier_raw_payloads_supplier_hotel_id_fkey" FOREIGN KEY ("supplier_hotel_id") REFERENCES "supplier_hotels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "master_hotel_aliases" ADD CONSTRAINT "master_hotel_aliases_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_hotel_geo" ADD CONSTRAINT "supplier_hotel_geo_supplier_hotel_id_fkey" FOREIGN KEY ("supplier_hotel_id") REFERENCES "supplier_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_supplier_mappings" ADD CONSTRAINT "hotel_supplier_mappings_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_supplier_mappings" ADD CONSTRAINT "hotel_supplier_mappings_supplier_hotel_id_fkey" FOREIGN KEY ("supplier_hotel_id") REFERENCES "supplier_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_mapping_reviews" ADD CONSTRAINT "hotel_mapping_reviews_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_geo_data" ADD CONSTRAINT "hotel_geo_data_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resort_geo_enrichment" ADD CONSTRAINT "resort_geo_enrichment_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resort_beach_info" ADD CONSTRAINT "resort_beach_info_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resort_infrastructure" ADD CONSTRAINT "resort_infrastructure_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_descriptions" ADD CONSTRAINT "hotel_descriptions_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_amenities" ADD CONSTRAINT "hotel_amenities_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_photos" ADD CONSTRAINT "hotel_photos_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_photos" ADD CONSTRAINT "hotel_photos_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "hotel_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_room_types" ADD CONSTRAINT "hotel_room_types_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_rooms" ADD CONSTRAINT "hotel_rooms_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_rooms" ADD CONSTRAINT "hotel_rooms_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "hotel_room_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_quality_scores" ADD CONSTRAINT "hotel_quality_scores_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_content_sources" ADD CONSTRAINT "hotel_content_sources_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canonical_field_attributions" ADD CONSTRAINT "canonical_field_attributions_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_tags" ADD CONSTRAINT "hotel_tags_master_hotel_id_fkey" FOREIGN KEY ("master_hotel_id") REFERENCES "master_hotels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hotel_brands" ADD CONSTRAINT "hotel_brands_parent_chain_id_fkey" FOREIGN KEY ("parent_chain_id") REFERENCES "hotel_chains"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- PostGIS geometry columns
ALTER TABLE supplier_hotel_geo ADD COLUMN IF NOT EXISTS location geography(POINT, 4326);
ALTER TABLE hotel_geo_data ADD COLUMN IF NOT EXISTS location geography(POINT, 4326);

CREATE INDEX IF NOT EXISTS idx_supplier_hotel_geo_location ON supplier_hotel_geo USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_hotel_geo_data_location ON hotel_geo_data USING GIST (location);

CREATE OR REPLACE FUNCTION sync_supplier_geo_location() RETURNS TRIGGER AS $$
BEGIN
  NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude::float, NEW.latitude::float), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_supplier_geo_location ON supplier_hotel_geo;
CREATE TRIGGER trg_supplier_geo_location BEFORE INSERT OR UPDATE ON supplier_hotel_geo
  FOR EACH ROW EXECUTE FUNCTION sync_supplier_geo_location();

CREATE OR REPLACE FUNCTION sync_hotel_geo_location() RETURNS TRIGGER AS $$
BEGIN
  NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude::float, NEW.latitude::float), 4326)::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_hotel_geo_location ON hotel_geo_data;
CREATE TRIGGER trg_hotel_geo_location BEFORE INSERT OR UPDATE ON hotel_geo_data
  FOR EACH ROW EXECUTE FUNCTION sync_hotel_geo_location();
