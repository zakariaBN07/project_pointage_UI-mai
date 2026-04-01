-- =============================================================================
-- SQL SERVER SYNC SOURCE TABLES
-- =============================================================================
-- These are the SOURCE tables that your existing system already has, OR
-- that you create to store data pulled from an external system (SAP, HR, etc.)
--
-- The Spring Boot app reads FROM these tables and syncs INTO its own tables:
--   gestionnaires_source  →  gestionnaires
--   employees_source      →  employees
--
-- NOTE: You can also replace these tables with SQL VIEWS that read from
--       any other system (SAP, ERP, HRMS, etc.) on the same SQL Server.
-- =============================================================================

USE pointage_be;
GO

-- ─── SOURCE TABLE: Gestionnaires (chargés d'affaires + ingénieurs) ────────────
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'gestionnaires_source')
BEGIN
    CREATE TABLE gestionnaires_source (
        id      INT IDENTITY(1,1) PRIMARY KEY,
        nom     NVARCHAR(200) NOT NULL,
        email   NVARCHAR(200),
        role    NVARCHAR(50)  NOT NULL DEFAULT 'chargeDAffaire',  -- 'chargeDAffaire' | 'ingenieur'
        siege   NVARCHAR(100) DEFAULT ''
    );
    PRINT 'Created gestionnaires_source table';
END
GO

-- ─── SOURCE TABLE: Employees ─────────────────────────────────────────────────
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'employees_source')
BEGIN
    CREATE TABLE employees_source (
        id             INT IDENTITY(1,1) PRIMARY KEY,
        nom            NVARCHAR(200),
        prenom         NVARCHAR(200),
        email          NVARCHAR(200) NOT NULL UNIQUE,
        post           NVARCHAR(200),
        departement    NVARCHAR(200),
        affaire_numero NVARCHAR(100),
        client         NVARCHAR(200),
        site           NVARCHAR(200)
    );
    PRINT 'Created employees_source table';
END
GO

-- =============================================================================
-- EXAMPLE: Populate with existing data from another table
-- =============================================================================
-- If you have an existing HR/ERP table, use INSERT...SELECT to populate:
--
-- INSERT INTO gestionnaires_source (nom, email, role, siege)
-- SELECT
--     NomComplet,
24: --     Adresse_Email,
--     CASE Fonction WHEN 'Chef de chantier' THEN 'chargeDAffaire' ELSE 'ingenieur' END,
--     Ville
-- FROM dbo.Employes_RH
-- WHERE Actif = 1;
--
-- INSERT INTO employees_source (nom, prenom, email, post, departement, affaire_numero, client, site)
-- SELECT
--     Nom, Prenom, Email, Poste, Departement, NumeroAffaire, NomClient, Site
-- FROM dbo.Personnel_RH
-- WHERE Actif = 1;

-- =============================================================================
-- EXAMPLE DATA (uncomment to test with sample data):
-- =============================================================================
/*
INSERT INTO gestionnaires_source (nom, email, role, siege) VALUES
('Ahmed Benali',    'ahmed.benali@company.ma',   'chargeDAffaire',  'Casablanca'),
('Fatima Zahra',    'fatima.zahra@company.ma',   'ingenieur',  ''),
('Karim Tazi',      'karim.tazi@company.ma',     'chargeDAffaire',  'Rabat');

INSERT INTO employees_source (nom, prenom, email, post, departement, affaire_numero, client, site) VALUES
('Dupont',   'Jean',   'jean.dupont@company.ma',   'Technicien',   'Travaux',   'AFF-001', 'Client SA', 'Casablanca'),
('Martin',   'Paul',   'paul.martin@company.ma',   'Ingénieur',    'Études',    'AFF-001', 'Client SA', 'Casablanca');
*/

-- =============================================================================
-- ALTERNATIVE: CREATE VIEWS that wrap your REAL source tables
-- (Best approach if you already have data in other tables)
-- =============================================================================
/*
-- Example: wrap an existing ERP table as a source view
CREATE OR ALTER VIEW gestionnaires_source AS
SELECT
    nom         = NomComplet,
    email       = EmailProfessionnel,
    role        = CASE TypePoste WHEN 'Chef' THEN 'chargeDAffaire' ELSE 'ingenieur' END,
    siege       = LieuTravail
FROM dbo.vos_employes_rh
WHERE Statut = 'Actif';
GO
*/
