-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.sops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Umum', 'Keuangan', 'Perencanaan')),
  date DATE NOT NULL,
  description TEXT NOT NULL,
  file_name TEXT DEFAULT '',
  file_data_url TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Aktifkan Row Level Security (RLS)
ALTER TABLE public.sops ENABLE ROW LEVEL SECURITY;

-- Kebijakan akses publik untuk baca & tulis (karena login admin ditangani di aplikasi)
CREATE POLICY "Allow public read sops"
  ON public.sops FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert sops"
  ON public.sops FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update sops"
  ON public.sops FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete sops"
  ON public.sops FOR DELETE
  USING (true);
