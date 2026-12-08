-- ==========================================================
-- Business Listing Dashboard - MySQL Schema & Initialization
-- Database: honeybee_db
-- Table: listing_master
-- ==========================================================

CREATE DATABASE IF NOT EXISTS honeybee_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE honeybee_db;

CREATE TABLE IF NOT EXISTS listing_master (
    id INT NOT NULL AUTO_INCREMENT,
    business_name VARCHAR(255) NOT NULL,
    category VARCHAR(150) NOT NULL,
    city VARCHAR(150) NOT NULL,
    address TEXT NULL,
    phone VARCHAR(30) NULL,
    source VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_listing_dedup (business_name(150), city(100), source(100)),
    INDEX idx_listing_city (city),
    INDEX idx_listing_category (category),
    INDEX idx_listing_source (source),
    INDEX idx_listing_business_name (business_name(100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
