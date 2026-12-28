-- ============================================================================
-- Migración: transactions.date de TEXT ("03 nov 2026") a DATE
-- Ejecutar en el SQL Editor de Supabase sobre un proyecto ya creado.
-- Para un proyecto nuevo alcanza con supabase/schema.sql.
-- ============================================================================

ALTER TABLE public.transactions
ALTER COLUMN date TYPE DATE
USING (
  CASE
    WHEN date ~ '^\d{4}-\d{2}-\d{2}$' THEN date::date
    ELSE make_date(
      split_part(date, ' ', 3)::int,
      CASE lower(split_part(date, ' ', 2))
        WHEN 'ene' THEN 1
        WHEN 'feb' THEN 2
        WHEN 'mar' THEN 3
        WHEN 'abr' THEN 4
        WHEN 'may' THEN 5
        WHEN 'jun' THEN 6
        WHEN 'jul' THEN 7
        WHEN 'ago' THEN 8
        WHEN 'sep' THEN 9
        WHEN 'sept' THEN 9
        WHEN 'oct' THEN 10
        WHEN 'nov' THEN 11
        WHEN 'dic' THEN 12
      END,
      split_part(date, ' ', 1)::int
    )
  END
);
