-- =====================================================================
--  Migration 06 : tables user_formations et user_experiences pour
--  l'annuaire, le profil membre et le formulaire Mon compte.
--  Exécutable en phpMyAdmin sur une base existante.
-- =====================================================================
SET NAMES utf8mb4;
USE alumni;

CREATE TABLE IF NOT EXISTS user_formations (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id        INT UNSIGNED NOT NULL,
    intitule       VARCHAR(180) NOT NULL,
    etablissement  VARCHAR(180) NOT NULL,
    annee_debut    INT          NOT NULL,
    annee_fin      INT          NULL,
    PRIMARY KEY (id),
    KEY idx_user_formations_user (user_id),
    CONSTRAINT fk_user_formations_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT ck_user_formations_annees CHECK (annee_fin IS NULL OR annee_fin >= annee_debut)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_experiences (
    id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id            INT UNSIGNED NOT NULL,
    poste              VARCHAR(180) NOT NULL,
    entreprise         VARCHAR(180) NOT NULL,
    annee_debut        INT          NOT NULL,
    annee_fin          INT          NULL,
    retour_experience  TEXT         NULL,
    PRIMARY KEY (id),
    KEY idx_user_experiences_user (user_id),
    CONSTRAINT fk_user_experiences_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
    CONSTRAINT ck_user_experiences_annees CHECK (annee_fin IS NULL OR annee_fin >= annee_debut)
) ENGINE=InnoDB;

-- Formations réalistes (users 101..117 ; 118, 119, 120 volontairement vides pour tester le bandeau de rappel)
INSERT IGNORE INTO user_formations (id, user_id, intitule, etablissement, annee_debut, annee_fin) VALUES
 (101, 101, 'Master 2 MIAGE - IKSEM',                   'Université Paris 1 Panthéon-Sorbonne', 2016, 2018),
 (102, 102, 'Master 2 MIAGE - Systèmes d''Information',   'Université Paris 1 Panthéon-Sorbonne', 2014, 2016),
 (103, 103, 'Master 2 MIAGE - IKSEM',                   'Université Paris 1 Panthéon-Sorbonne', 2017, 2019),
 (104, 103, 'Licence 3 MIASHS parcours MIAGE',          'Université Paris 1 Panthéon-Sorbonne', 2016, 2017),
 (105, 104, 'Master 2 MIAGE - S2I',                     'Université Paris 1 Panthéon-Sorbonne', 2016, 2018),
 (106, 105, 'Master 2 MIAGE - IBI',                     'Université Paris 1 Panthéon-Sorbonne', 2019, 2021),
 (107, 106, 'Master 2 MIAGE - SBI',                     'Université Paris 1 Panthéon-Sorbonne', 2020, 2022),
 (108, 107, 'Master 2 MIAGE - IBI',                     'Université Paris 1 Panthéon-Sorbonne', 2026, 2027),
 (109, 107, 'Master 1 MIAGE',                           'Université Paris 1 Panthéon-Sorbonne', 2025, 2026),
 (110, 108, 'Master 2 MIAGE - IBI',                     'Université Paris 1 Panthéon-Sorbonne', 2025, 2027),
 (111, 109, 'Master 1 MIAGE',                           'Université Paris 1 Panthéon-Sorbonne', 2026, NULL),
 (112, 110, 'Master 1 MIAGE - SBI',                     'Université Paris 1 Panthéon-Sorbonne', 2026, NULL),
 (113, 111, 'Licence 3 MIASHS parcours MIAGE',          'Université Paris Nanterre',            2024, 2026),
 (114, 112, 'Master 2 MIAGE - IBI',                     'Université Paris Dauphine-PSL',        2025, 2027),
 (115, 113, 'Master 2 MIAGE - Ingénierie Logicielle',   'Université Paris 1 Panthéon-Sorbonne', 2024, 2026),
 (116, 114, 'Master 1 MIAGE',                           'Université Paris Cité',                2026, NULL),
 (117, 115, 'Master 2 MIAGE - Data & Cloud',            'Université Paris-Saclay',              2025, 2027),
 (118, 116, 'Master 2 MIAGE - S2I',                     'Université Paris 1 Panthéon-Sorbonne', 2024, 2026),
 (119, 117, 'Licence 3 MIASHS parcours MIAGE',          'Université Paris 1 Panthéon-Sorbonne', 2025, 2026);

-- Expériences réalistes avec retours d'expérience
INSERT IGNORE INTO user_experiences (id, user_id, poste, entreprise, annee_debut, annee_fin, retour_experience) VALUES
 (101, 101, 'Responsable Architecture SI',       'BNP Paribas',         2020, NULL, 'Pilotage de la modernisation cloud et accompagnement des alternants MIAGE chaque année.'),
 (102, 102, 'Staff Software Engineer',           'Doctolib',            2021, NULL, 'Équipe plateforme Java / microservices. Très bonne culture engineering et revues de code formatrices.'),
 (103, 103, 'Manager Conseil Architecture SI',   'Wavestone',           2021, NULL, 'Missions variées auprès de grands comptes bancaires et énergie, forte montée en compétence sur la gouvernance IT.'),
 (104, 103, 'Consultante SI Junior',             'Capgemini',           2019, 2021, 'Première expérience post-diplôme idéale pour découvrir le cycle en V et l''agilité à l''échelle.'),
 (105, 104, 'Tech Lead Java / Kubernetes',       'Société Générale',    2020, NULL, 'Conception d''APIs critiques temps réel. Nous recrutons régulièrement des M1/M2 MIAGE en alternance !'),
 (106, 105, 'Product Owner Data & IA',           'Capgemini',           2021, NULL, 'Interface passionnante entre les équipes métiers et les data engineers sur des produits analytiques.'),
 (107, 106, 'Consultant SAP & Analytics',        'Accenture',           2022, NULL, 'Rythme soutenu mais formation continue très solide et esprit d''équipe alumni présent.'),
 (108, 107, 'Développeur Fullstack Alternant',   'Amundi',              2025, NULL, 'Stack Spring Boot + Angular moderne, tuteur très disponible et vraie autonomie sur les livrables.'),
 (109, 108, 'Data Scientist Alternante',         'Société Générale',    2025, NULL, 'Projets concrets en NLP et RAG avec accès GPU. Entretien technique axé Python, SQL et cas métier.'),
 (110, 109, 'Développeur Backend Java Stagiaire','Sopra Steria',        2026, 2026, 'Stage de 6 mois formateur sur Spring Batch, PostgreSQL et CI/CD GitLab.'),
 (111, 110, 'Business Analyst Alternante',       'Crédit Agricole CIB', 2026, NULL, 'Rédaction de spécifications fonctionnelles et ateliers métiers en finance de marché.'),
 (112, 112, 'Product Manager Junior Alternante', 'Valiuz',              2025, NULL, 'Découverte du retail media et pilotage KPI avec des équipes data très accessibles.'),
 (113, 113, 'Consultant Technique Java',         'Sopra Steria',        2024, NULL, 'Développement d''APIs REST et intégration continue, super ambiance dans les équipes.'),
 (114, 115, 'Cloud & DevOps Alternant',          'Orange',              2025, NULL, 'Automatisation Terraform, Docker et pipelines GitHub Actions en environnement de production.'),
 (115, 116, 'Consultante Cybersécurité & GRC',   'Wavestone',           2024, NULL, 'Audits de conformité DORA/ISO 27001, idéal pour combiner vision technique et organisationnelle.');
