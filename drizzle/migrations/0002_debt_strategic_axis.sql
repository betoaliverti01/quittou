ALTER TABLE public.debts ADD COLUMN IF NOT EXISTS strategic_axis text NOT NULL DEFAULT 'Necessidades';
UPDATE public.debts d SET strategic_axis = CASE c.strategic_group WHEN 'Futuro' THEN 'Investimento' WHEN 'Investimento' THEN 'Investimento' WHEN 'Desejos' THEN 'Desejos' ELSE 'Necessidades' END
FROM public.categories c WHERE c.id = d.category_id;
ALTER TABLE public.debts ADD CONSTRAINT debts_strategic_axis_check CHECK (strategic_axis IN ('Necessidades','Desejos','Investimento'));
COMMENT ON COLUMN public.debts.strategic_axis IS 'Source of truth for the 50/30/20 axis of this debt; category strategic_group is only the suggestion for new debts.';
COMMENT ON COLUMN public.categories.strategic_group IS 'Suggested strategic axis for new debts in this category.';