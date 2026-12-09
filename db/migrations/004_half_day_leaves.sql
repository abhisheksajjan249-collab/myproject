-- Migration 004 — Half-day leaves (additive, idempotent)
-- Adds a day_portion to leaves: 'full' | 'first_half' | 'second_half'.
-- Apply with: neon sql -f db/migrations/004_half_day_leaves.sql
alter table leaves add column if not exists day_portion text default 'full';
