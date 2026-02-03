-- Add is_hidden column to heirs table
-- Hidden heirs won't appear in the family tree but will still receive annual access
ALTER TABLE public.heirs 
ADD COLUMN is_hidden boolean DEFAULT false;

-- Add comment for clarity
COMMENT ON COLUMN public.heirs.is_hidden IS 'If true, heir is hidden from family tree visualization (e.g., friends, clubs). Only family members appear in the tree.';