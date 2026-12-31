-- ============================================================================
-- GrowFlow — Perbaiki CHECK Constraint `asset_journal_asset_name_check`
-- agar mendukung `Dana Darurat` dan seluruh nama instrumen kustom di tabel
-- `public.asset_journal`, serta memastikan Realtime aktif.
-- Jalankan file ini di Supabase Dashboard -> SQL Editor (idempotent / aman
-- dijalankan ulang).
-- ============================================================================

-- 1. Hapus constraint lama yang hanya membatasi 8 aset awal (tanpa Dana Darurat)
ALTER TABLE public.asset_journal
  DROP CONSTRAINT IF EXISTS asset_journal_asset_name_check;

-- 2. Pasang constraint baru yang fleksibel & aman (tidak kosong, maks 100 karakter)
--    sehingga mendukung Saham ID, US Stock, US ETF, BTC, Gold, USD Cash, RDPU,
--    Bonds, Dana Darurat, dan instrumen kustom pengguna.
ALTER TABLE public.asset_journal
  ADD CONSTRAINT asset_journal_asset_name_check
  CHECK (char_length(btrim(asset_name)) > 0 AND char_length(asset_name) <= 100);

-- 3. Pastikan tabel utama terdaftar pada publikasi Supabase Realtime (idempotent)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'asset_journal'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.asset_journal;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'user_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.user_settings;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'monthly_cashflows'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.monthly_cashflows;
    END IF;
  END IF;
END
$$;

-- 4. Segarkan schema cache PostgREST
NOTIFY pgrst, 'reload schema';
