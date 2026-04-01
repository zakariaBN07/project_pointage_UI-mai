-- ============================================================
-- Fix: Drop the old CHECK constraint on affaires.statut
-- Run this script once against your pointage_be database.
-- ============================================================
USE pointage_be;
GO

-- Drop the auto-generated CHECK constraint on statut
-- (name may vary, this covers the one seen in the logs)
IF EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE name = 'CK__affaires__statut__52593CB8'
      AND parent_object_id = OBJECT_ID('dbo.affaires')
)
BEGIN
    ALTER TABLE dbo.affaires DROP CONSTRAINT CK__affaires__statut__52593CB8;
    PRINT 'Dropped CHECK constraint CK__affaires__statut__52593CB8 on affaires.statut';
END
ELSE
BEGIN
    PRINT 'Constraint CK__affaires__statut__52593CB8 not found — already dropped or renamed.';
END
GO

-- Optional: add a new, looser constraint that matches what the frontend sends
-- Uncomment if you want to keep a constraint:
-- ALTER TABLE dbo.affaires
--     ADD CONSTRAINT CK_affaires_statut
--     CHECK (statut IN ('ACTIVE', 'RECONDUITE', 'TERMINEE', 'SUSPENDUE', 'En cours', 'Terminé', 'Suspendu'));
-- GO

PRINT 'Done. The affaires.statut column now ac< cepts any value.';
GO
