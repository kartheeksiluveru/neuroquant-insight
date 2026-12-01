CREATE TABLE IF NOT EXISTS public.stock_cycle_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  price_source TEXT NOT NULL DEFAULT 'yahoo',
  coverage_complete BOOLEAN NOT NULL DEFAULT false,
  plugins_online INTEGER NOT NULL DEFAULT 0,
  plugins_total INTEGER NOT NULL DEFAULT 0,
  stocks_scanned INTEGER NOT NULL DEFAULT 100,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_cycle_snapshots_cycle_at
  ON public.stock_cycle_snapshots (cycle_at DESC);

GRANT SELECT ON public.stock_cycle_snapshots TO anon, authenticated;
GRANT ALL ON public.stock_cycle_snapshots TO service_role;

ALTER TABLE public.stock_cycle_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read stock cycle snapshots"
  ON public.stock_cycle_snapshots
  FOR SELECT
  TO anon, authenticated
  USING (true);
