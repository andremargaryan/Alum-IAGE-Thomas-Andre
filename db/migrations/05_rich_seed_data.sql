-- =====================================================================
--  PROJET ALUM-IAGE — Jeu de données riche pour démonstration (05)
--  Mot de passe commun de tous les comptes ci-dessous : "Password"
--  Hash BCrypt vérifié avec Spring Security BCryptPasswordEncoder.
--
--  IDENTIFIANTS DE TEST (mot de passe : Password) :
--  ---------------------------------------------------------------------
--  ADMIN :
--    - admin1@alum-iage.fr          (Camille Moreau)
--    - admin2@alum-iage.fr          (Alexandre Laurent)
--  ORGANISATEUR :
--    - chloe.dubois@alum-iage.fr    (Chloé Dubois — BDE / Alumni)
--    - lucas.morel@alum-iage.fr     (Lucas Morel — La Défense)
--    - emma.lefebvre@alum-iage.fr   (Emma Lefebvre — Paris)
--    - nathan.simon@alum-iage.fr    (Nathan Simon — Sport / Montrouge)
--  ÉTUDIANT (demande Organisateur PENDING avec message) :
--    - thomas.andre@alum-iage.fr    (Thomas André)
--    - clara.mercier@alum-iage.fr   (Clara Mercier)
--    - mehdi.benali@alum-iage.fr    (Mehdi Benali)
--    - juliette.garnier@alum-iage.fr (Juliette Garnier)
--  ÉTUDIANT (demande Organisateur REJECTED — peut refaire une demande) :
--    - maxime.faure@alum-iage.fr    (Maxime Faure)
--  ÉTUDIANTS (profil standard) :
--    - manon.girard@alum-iage.fr, antoine.robert@alum-iage.fr,
--      lina.khelifi@alum-iage.fr, hugo.lemaire@alum-iage.fr,
--      sophie.chevalier@alum-iage.fr, enzo.martinez@alum-iage.fr,
--      oceane.blanc@alum-iage.fr, gabriel.roussel@alum-iage.fr,
--      zoe.perrin@alum-iage.fr
-- =====================================================================
SET NAMES utf8mb4;
USE alumni;

-- ---------------------------------------------------------------------
-- 1. GARANTIE DES CATÉGORIES (5 ÉVÉNEMENTS + 3 FORUM)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO categorie (libelle, type_post) VALUES
 ('Conférence', 'EVENEMENT'),
 ('Afterwork',  'EVENEMENT'),
 ('Atelier',    'EVENEMENT'),
 ('Forum',      'EVENEMENT'),
 ('Sport',      'EVENEMENT'),
 ('Emploi',     'FORUM'),
 ('Entraide',   'FORUM'),
 ('Discussion', 'FORUM');

SET @cat_conf       = (SELECT categorie_id FROM categorie WHERE libelle = 'Conférence' AND type_post = 'EVENEMENT' LIMIT 1);
SET @cat_afterwork  = (SELECT categorie_id FROM categorie WHERE libelle = 'Afterwork'  AND type_post = 'EVENEMENT' LIMIT 1);
SET @cat_atelier    = (SELECT categorie_id FROM categorie WHERE libelle = 'Atelier'    AND type_post = 'EVENEMENT' LIMIT 1);
SET @cat_forum      = (SELECT categorie_id FROM categorie WHERE libelle = 'Forum'      AND type_post = 'EVENEMENT' LIMIT 1);
SET @cat_sport      = (SELECT categorie_id FROM categorie WHERE libelle = 'Sport'      AND type_post = 'EVENEMENT' LIMIT 1);

SET @cat_emploi     = (SELECT categorie_id FROM categorie WHERE libelle = 'Emploi'     AND type_post = 'FORUM'     LIMIT 1);
SET @cat_entraide   = (SELECT categorie_id FROM categorie WHERE libelle = 'Entraide'   AND type_post = 'FORUM'     LIMIT 1);
SET @cat_discussion = (SELECT categorie_id FROM categorie WHERE libelle = 'Discussion' AND type_post = 'FORUM'     LIMIT 1);

-- ---------------------------------------------------------------------
-- 2. 20 UTILISATEURS RÉALISTES (2 ADMIN, 4 ORGANISATEUR, 14 ETUDIANT)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO users (
    user_id, prenom, nom, date_naissance, email, mot_de_passe,
    role, demande_organisateur, message_demande_organisateur,
    statut, notifications_actives, ville, deleted_at
) VALUES
 -- 2 Administrateurs
 (101, 'Camille',   'Moreau',    '1994-03-18', 'admin1@alum-iage.fr',           '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ADMIN',        'NONE',     NULL, 'ACTIF', TRUE, 'Paris',            NULL),
 (102, 'Alexandre', 'Laurent',   '1992-11-09', 'admin2@alum-iage.fr',           '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ADMIN',        'NONE',     NULL, 'ACTIF', TRUE, 'Paris',            NULL),

 -- 4 Organisateurs
 (103, 'Chloé',     'Dubois',    '1997-06-22', 'chloe.dubois@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ORGANISATEUR', 'APPROVED', 'Présidente de l''association des alumni MIAGE Paris 1.', 'ACTIF', TRUE, 'Paris',            NULL),
 (104, 'Lucas',     'Morel',     '1996-02-14', 'lucas.morel@alum-iage.fr',      '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ORGANISATEUR', 'APPROVED', 'Tech Lead Java/Cloud, j''organise des meetups à La Défense.', 'ACTIF', TRUE, 'La Défense',       NULL),
 (105, 'Emma',      'Lefebvre',  '1999-09-05', 'emma.lefebvre@alum-iage.fr',    '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ORGANISATEUR', 'APPROVED', 'Responsable ateliers techniques et relations entreprises BDE.', 'ACTIF', TRUE, 'Paris',            NULL),
 (106, 'Nathan',    'Simon',     '2000-01-27', 'nathan.simon@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ORGANISATEUR', 'APPROVED', 'Référent sport et cohésion inter-promos MIAGE.', 'ACTIF', TRUE, 'Montrouge',        NULL),

 -- 4 Étudiants avec demande PENDING + messages de motivation
 (107, 'Thomas',    'André',     '2002-05-11', 'thomas.andre@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'PENDING',  'Responsable pôle tech du BDE MIAGE, je souhaite organiser des ateliers Spring Boot / Angular et des sessions de code review pour les M1/M2.', 'ACTIF', TRUE, 'Paris',            NULL),
 (108, 'Clara',     'Mercier',   '2001-12-03', 'clara.mercier@alum-iage.fr',    '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'PENDING',  'Alternante Data & IA chez Société Générale (M2 IBI), j''aimerais animer une conférence retour d''expérience avec notre équipe Data.', 'ACTIF', TRUE, 'Paris',            NULL),
 (109, 'Mehdi',     'Benali',    '2002-08-19', 'mehdi.benali@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'PENDING',  'Co-organisateur du tournoi inter-MIAGE de futsal, je voudrais pouvoir publier les rencontres sportives de l''année.', 'ACTIF', TRUE, 'Montrouge',        NULL),
 (110, 'Juliette',  'Garnier',   '2003-04-08', 'juliette.garnier@alum-iage.fr', '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'PENDING',  'Déléguée de promotion M1, je souhaite organiser des afterworks mensuels entre étudiants et anciens diplômés.', 'ACTIF', TRUE, 'Nanterre',         NULL),

 -- 1 Étudiant avec demande REJECTED (pour tester une nouvelle soumission)
 (111, 'Maxime',    'Faure',     '2002-10-30', 'maxime.faure@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'REJECTED', 'Je veux organiser des événements.', 'ACTIF', TRUE, 'Boulogne',         NULL),

 -- 9 Étudiants standard
 (112, 'Manon',     'Girard',    '2002-07-15', 'manon.girard@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Paris',            NULL),
 (113, 'Antoine',   'Robert',    '2001-03-25', 'antoine.robert@alum-iage.fr',   '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Vincennes',        NULL),
 (114, 'Lina',      'Khelifi',   '2003-01-12', 'lina.khelifi@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Saint-Denis',      NULL),
 (115, 'Hugo',      'Lemaire',   '2002-09-21', 'hugo.lemaire@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Clichy',           NULL),
 (116, 'Sophie',    'Chevalier', '2001-11-17', 'sophie.chevalier@alum-iage.fr', '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Paris',            NULL),
 (117, 'Enzo',      'Martinez',  '2003-06-04', 'enzo.martinez@alum-iage.fr',    '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Issy-les-Moulineaux', NULL),
 (118, 'Océane',    'Blanc',     '2002-02-28', 'oceane.blanc@alum-iage.fr',     '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Levallois',        NULL),
 (119, 'Gabriel',   'Roussel',   '2001-08-09', 'gabriel.roussel@alum-iage.fr',  '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Montreuil',        NULL),
 (120, 'Zoé',       'Perrin',    '2003-05-19', 'zoe.perrin@alum-iage.fr',       '$2a$10$bd/w5VIw/avGJU5lZk6rXeFWAP7NXlCu3SRYaG7gQbDpuyL.cyNjS', 'ETUDIANT',     'NONE',     NULL, 'ACTIF', TRUE, 'Paris',            NULL);

-- Cursus & expériences pour enrichir les profils
INSERT IGNORE INTO formation (formation_id, user_id, etablissement_id, parcours_id, annee_debut, annee_fin, commentaire) VALUES
 (101, 103, 1, 4,    2017, 2019, 'Major de promotion IKSEM'),
 (102, 104, 1, 3,    2016, 2018, NULL),
 (103, 105, 1, 1,    2019, 2021, 'Alternance conseil SI'),
 (104, 106, 1, 2,    2020, 2022, NULL),
 (105, 107, 1, 1,    2025, 2027, 'Alternance développement Fullstack'),
 (106, 108, 1, 1,    2025, 2027, 'Alternance Data & IA'),
 (107, 110, 1, 2,    2026, 2028, 'M1 MIAGE Paris 1'),
 (108, 112, 2, NULL, 2025, 2027, NULL);

INSERT IGNORE INTO experience (experience_id, user_id, entreprise, poste, annee_debut, annee_fin, commentaire) VALUES
 (101, 103, 'Wavestone',        'Manager Architecture SI',     2021, NULL, 'Transformation cloud et gouvernance IT.'),
 (102, 104, 'Société Générale', 'Tech Lead Java / Kubernetes', 2020, NULL, 'Plateformes financières temps réel.'),
 (103, 105, 'Capgemini',        'Product Owner Data',          2021, NULL, NULL),
 (104, 107, 'Amundi',           'Développeur Java / Angular',  2025, NULL, 'Alternance M1/M2.'),
 (105, 108, 'Société Générale', 'Data Scientist junior',       2025, NULL, 'Modèles NLP et RAG.'),
 (106, 113, 'Sopra Steria',     'Consultant Technique Java',   2025, NULL, 'Alternance Spring Boot.');

-- ---------------------------------------------------------------------
-- 3. 12 ÉVÉNEMENTS VARIÉS SUR LES 5 CATÉGORIES (DONT 3 CAS WAITLIST)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO post (post_id, user_id, type_post, categorie_id, titre, description, statut) VALUES
 (101, 103, 'EVENEMENT', @cat_conf,
  'IA Générative & Architectures Cloud en Production',
  'Retour d''expérience complet de 3 diplômés MIAGE sur le déploiement d''agents IA en entreprise : observabilité, maîtrise des coûts LLM, sécurité des données et architectures RAG hybrides. Suivi d''un temps d''échange.',
  'PUBLIE'),

 (102, 104, 'EVENEMENT', @cat_afterwork,
  'Afterwork de Noël Alum-IAGE & Diplômés',
  'Retrouvons-nous autour d''un verre dans le 13e pour célébrer la fin d''année entre M1, M2 et alumni ! Capacité volontairement limitée sur ce créneau privatisé (liste d''attente active).',
  'PUBLIE'),

 (103, 105, 'EVENEMENT', @cat_atelier,
  'Atelier Spring Boot 4 & Angular Signals : de 0 à la prod',
  'Session pratique en petit groupe (PC requis) : construction d''une API REST sécurisée par JWT, validation Hibernate et interface réactive Angular Signals. Places très limitées pour un suivi individuel.',
  'PUBLIE'),

 (104, 101, 'EVENEMENT', @cat_forum,
  'Forum Entreprises & Alternances MIAGE 2027',
  'Rencontrez plus de 25 entreprises partenaires (Capgemini, Sopra Steria, Société Générale, BNP Paribas, Wavestone, Doctolib, Valiuz) qui recrutent nos M1 et M2 en alternance et CDI. Apportez votre CV !',
  'PUBLIE'),

 (105, 106, 'EVENEMENT', @cat_sport,
  'Tournoi Futsal Inter-Promos MIAGE',
  'Grand tournoi amical opposant les équipes M1, M2 et Alumni ! Vestiaires sur place, boissons offertes par le BDE. Places limitées pour la phase de poules.',
  'PUBLIE'),

 (106, 104, 'EVENEMENT', @cat_conf,
  'Cybersécurité & Conformité DORA dans la Finance',
  'Comment les banques et assurances adaptent leurs systèmes d''information aux nouvelles exigences européennes de résilience opérationnelle numérique (DORA). Conférence animée par Lucas Morel et deux RSSI alumni.',
  'PUBLIE'),

 (107, 103, 'EVENEMENT', @cat_afterwork,
  'Meetup Alumni Conseil & Product Management',
  'Soirée informelle dédiée aux métiers du Product Management, Business Analysis et Conseil en SI. Venez poser toutes vos questions sur l''évolution de carrière post-MIAGE.',
  'PUBLIE'),

 (108, 102, 'EVENEMENT', @cat_atelier,
  'Code Review & Préparation aux Entretiens Techniques',
  'Atelier interactif animé par Alexandre Laurent : algorithmique pragmatique, SQL avancé, conception orientée objet et mise en situation d''entretien technique.',
  'PUBLIE'),

 (109, 105, 'EVENEMENT', @cat_forum,
  'Speed-Recruiting M1/M2 : Capgemini, Sopra & Valiuz',
  'Entretiens express de 15 minutes avec des managers techniques et recruteurs alumni pour décrocher votre alternance ou stage de fin d''études.',
  'PUBLIE'),

 (110, 106, 'EVENEMENT', @cat_sport,
  'Session Running & Cohésion Jardin du Luxembourg',
  'Footing convivial accessible à tous les niveaux (deux allures : 5 km et 8 km), suivi d''un petit-déjeuner vitaminé. Inscription libre sans limite de places.',
  'PUBLIE'),

 (111, 103, 'EVENEMENT', @cat_conf,
  'Data Mesh & Gouvernance de la Donnée à grande échelle',
  'Conférence technique et organisationnelle sur la transition d''un Data Lake centralisé vers une architecture Data Mesh orientée produits.',
  'PUBLIE'),

 (112, 104, 'EVENEMENT', @cat_atelier,
  'Découverte Docker, CI/CD & Déploiement Cloud',
  'Apprenez à conteneuriser une stack Angular + Spring Boot + MySQL avec Docker Compose et automatiser vos tests via GitHub Actions.',
  'PUBLIE');

INSERT IGNORE INTO post_evenement (post_id, date_evenement, lieu, adresse, capacite_max) VALUES
 (101, '2026-12-10 18:30:00', 'Centre PMF, Amphi N',                   '90 rue de Tolbiac, 75013 Paris',            80),
 (102, '2026-12-17 19:30:00', 'Bar Le Tolbiac',                      '12 rue de Tolbiac, 75013 Paris',             3),
 (103, '2027-01-14 18:00:00', 'Centre Pierre Mendès France, Salle C204', '90 rue de Tolbiac, 75013 Paris',           2),
 (104, '2027-01-21 14:00:00', 'Centre Panthéon, Galerie Soufflot',     '12 place du Panthéon, 75005 Paris',        120),
 (105, '2027-01-28 20:00:00', 'Gymnase Château des Rentiers',          '184 rue du Château des Rentiers, 75013 Paris', 3),
 (106, '2027-02-04 18:30:00', 'Tour Société Générale, La Défense',     '17 cours Valmy, 92800 Puteaux',             45),
 (107, '2027-02-11 19:00:00', 'Café Le Sorbonne',                      '4 place de la Sorbonne, 75005 Paris',       30),
 (108, '2027-02-18 17:30:00', 'Campus Port-Royal, Salle 12',           '12 place du Panthéon, 75005 Paris',         18),
 (109, '2027-02-25 14:00:00', 'Espace Grande Arche, La Défense',       '1 parvis de la Défense, 92044 Puteaux',     60),
 (110, '2027-03-07 10:00:00', 'Jardin du Luxembourg, Entrée RER B',    'Boulevard Saint-Michel, 75006 Paris',     NULL),
 (111, '2027-03-11 18:30:00', 'Campus Orange Innovation, Montrouge',   '44 avenue de la République, 92130 Montrouge', 50),
 (112, '2027-03-18 18:00:00', 'Centre PMF, Labo Info 3',               '90 rue de Tolbiac, 75013 Paris',            25);

-- Inscriptions réalistes + 3 files d'attente FIFO pré-remplies (102, 103, 105)
INSERT IGNORE INTO evenement_inscription (post_id, user_id, statut, date_inscription) VALUES
 -- Événement 102 (capacité 3) : COMPLET + 3 en liste d'attente FIFO
 (102, 107, 'INSCRIT',    '2026-11-20 09:00:00.000'),
 (102, 108, 'INSCRIT',    '2026-11-20 09:15:00.000'),
 (102, 112, 'INSCRIT',    '2026-11-20 09:30:00.000'),
 (102, 113, 'EN_ATTENTE', '2026-11-20 10:00:00.000'), -- 1er en attente
 (102, 114, 'EN_ATTENTE', '2026-11-20 10:15:00.000'), -- 2e en attente
 (102, 115, 'EN_ATTENTE', '2026-11-20 10:30:00.000'), -- 3e en attente

 -- Événement 103 (capacité 2) : COMPLET + 2 en liste d'attente FIFO
 (103, 112, 'INSCRIT',    '2026-11-21 14:00:00.000'),
 (103, 116, 'INSCRIT',    '2026-11-21 14:10:00.000'),
 (103, 107, 'EN_ATTENTE', '2026-11-21 14:25:00.000'), -- 1er en attente
 (103, 117, 'EN_ATTENTE', '2026-11-21 14:40:00.000'), -- 2e en attente

 -- Événement 105 (capacité 3) : COMPLET + 2 en liste d'attente FIFO
 (105, 109, 'INSCRIT',    '2026-11-22 11:00:00.000'),
 (105, 113, 'INSCRIT',    '2026-11-22 11:05:00.000'),
 (105, 118, 'INSCRIT',    '2026-11-22 11:12:00.000'),
 (105, 119, 'EN_ATTENTE', '2026-11-22 11:30:00.000'), -- 1er en attente
 (105, 120, 'EN_ATTENTE', '2026-11-22 11:45:00.000'), -- 2e en attente

 -- Inscriptions sur les autres événements
 (101, 101, 'INSCRIT', '2026-11-23 08:30:00.000'),
 (101, 107, 'INSCRIT', '2026-11-23 09:00:00.000'),
 (101, 108, 'INSCRIT', '2026-11-23 09:15:00.000'),
 (101, 112, 'INSCRIT', '2026-11-23 09:20:00.000'),
 (101, 113, 'INSCRIT', '2026-11-23 09:40:00.000'),
 (101, 116, 'INSCRIT', '2026-11-23 10:00:00.000'),

 (104, 103, 'INSCRIT', '2026-11-24 10:00:00.000'),
 (104, 107, 'INSCRIT', '2026-11-24 10:15:00.000'),
 (104, 110, 'INSCRIT', '2026-11-24 10:30:00.000'),
 (104, 114, 'INSCRIT', '2026-11-24 11:00:00.000'),
 (104, 117, 'INSCRIT', '2026-11-24 11:20:00.000'),
 (104, 120, 'INSCRIT', '2026-11-24 11:45:00.000'),

 (106, 101, 'INSCRIT', '2026-11-25 12:00:00.000'),
 (106, 108, 'INSCRIT', '2026-11-25 12:10:00.000'),
 (106, 116, 'INSCRIT', '2026-11-25 12:25:00.000'),

 (107, 105, 'INSCRIT', '2026-11-25 15:00:00.000'),
 (107, 110, 'INSCRIT', '2026-11-25 15:10:00.000'),
 (107, 118, 'INSCRIT', '2026-11-25 15:30:00.000'),

 (108, 107, 'INSCRIT', '2026-11-26 16:00:00.000'),
 (108, 113, 'INSCRIT', '2026-11-26 16:15:00.000'),
 (108, 115, 'INSCRIT', '2026-11-26 16:30:00.000'),

 (109, 110, 'INSCRIT', '2026-11-27 09:00:00.000'),
 (109, 114, 'INSCRIT', '2026-11-27 09:30:00.000'),
 (109, 119, 'INSCRIT', '2026-11-27 10:00:00.000'),

 (110, 101, 'INSCRIT', '2026-11-28 08:00:00.000'),
 (110, 103, 'INSCRIT', '2026-11-28 08:15:00.000'),
 (110, 109, 'INSCRIT', '2026-11-28 08:30:00.000'),
 (110, 120, 'INSCRIT', '2026-11-28 09:00:00.000'),

 (111, 108, 'INSCRIT', '2026-11-28 14:00:00.000'),
 (111, 116, 'INSCRIT', '2026-11-28 14:30:00.000'),

 (112, 107, 'INSCRIT', '2026-11-29 11:00:00.000'),
 (112, 113, 'INSCRIT', '2026-11-29 11:15:00.000'),
 (112, 119, 'INSCRIT', '2026-11-29 11:30:00.000');

-- ---------------------------------------------------------------------
-- 4. FORUM MIAGE RICHE : 9 SUJETS, 26 COMMENTAIRES ET 36 LIKES
-- ---------------------------------------------------------------------
INSERT IGNORE INTO post (post_id, user_id, type_post, categorie_id, titre, description, statut) VALUES
 (201, 108, 'FORUM', @cat_emploi,
  'Alternance M2 Data / IA chez Société Générale : mon retour d''expérience',
  'Je suis en alternance depuis septembre sur des sujets NLP & RAG en finance de marché. Si vous préparez vos candidatures pour la rentrée prochaine, je partage les compétences les plus attendues en entretien.',
  'PUBLIE'),

 (202, 107, 'FORUM', @cat_entraide,
  'Architecture Spring Boot + Angular : comment gérer proprement les JWT ?',
  'On travaille sur un projet Spring Boot 4 + Angular 21 : vaut-il mieux stocker le token dans localStorage ou cookie HttpOnly, et comment rafraîchir les rôles utilisateur à chaud côté front ?',
  'PUBLIE'),

 (203, 103, 'FORUM', @cat_discussion,
  'Retours sur les entretiens techniques en cabinet de conseil (Wavestone, Capgemini, Accenture)',
  'En tant qu''alumni et manager, je vois passer beaucoup de CV MIAGE. Voici ce qui fait vraiment la différence lors des études de cas architecture et des entretiens techniques.',
  'PUBLIE'),

 (204, 110, 'FORUM', @cat_entraide,
  'Conseils pour rédiger le mémoire de M1/M2 MIAGE sans stress',
  'Comment trouver une bonne problématique entre votre mission d''alternance et les attentes académiques de Paris 1 ? Partageons nos astuces de planification et de bibliographie !',
  'PUBLIE'),

 (205, 112, 'FORUM', @cat_discussion,
  'Bons plans logement étudiant & mobilité autour de Tolbiac / Montrouge',
  'Pour les nouveaux M1 arrivant à Paris : quels quartiers privilégier (Ligne 7, Ligne 14, Montrouge, Ivry) et quelles résidences CROUS ou privées recommandez-vous ?',
  'PUBLIE'),

 (206, 104, 'FORUM', @cat_emploi,
  '[Offre] 3 postes d''alternants Fullstack Java / Angular à La Défense',
  'Mon équipe recrute 3 étudiants MIAGE (M1 ou M2) dès septembre : stack Java 17+, Spring Boot, Angular, PostgreSQL/MySQL et Kubernetes. Envoyez vos questions en commentaire !',
  'PUBLIE'),

 (207, 113, 'FORUM', @cat_entraide,
  'Préparation partiels Bases de Données Avancées & Optimisation SQL',
  'Quelqu''un aurait-il des fiches ou exercices corrigés sur les plans d''exécution EXPLAIN, les index composites InnoDB et le verrouillage pessimiste ?',
  'PUBLIE'),

 (208, 105, 'FORUM', @cat_discussion,
  'L''IA générative en M2 : quels projets perso valorisent vraiment un CV ?',
  'Entre les simples wrappers d''API et les vrais projets avec évaluation, RAG ou agents structurés, quels projets ont le plus retenu l''attention des recruteurs cette année ?',
  'PUBLIE'),

 (209, 101, 'FORUM', @cat_discussion,
  'Bienvenue sur le réseau Alum-IAGE : comment proposer un événement ou devenir Organisateur',
  'Chers étudiants et diplômés, vous pouvez désormais demander le statut Organisateur directement depuis votre page Mon compte afin de proposer vos propres conférences, ateliers et afterworks !',
  'PUBLIE');

INSERT IGNORE INTO post_forum (post_id) VALUES
 (201), (202), (203), (204), (205), (206), (207), (208), (209);

-- 26 commentaires pertinents (forum + événements)
INSERT IGNORE INTO commentaire (commentaire_id, user_id, post_id, texte) VALUES
 (101, 112, 201, 'Merci Clara pour ce retour ! Est-ce que Python + SQL suffisent au premier entretien ou ils posent aussi des questions sur MLOps ?'),
 (102, 108, 201, 'Python + SQL solides sont essentiels, et avoir une première expérience Docker ou évaluation de LLM est un vrai plus.'),
 (103, 116, 201, 'Super intéressant, est-ce que ton équipe prend aussi des M1 pour 2 ans d''alternance ?'),

 (104, 104, 202, 'Côté back, il faut surtout relire le rôle en base pour les opérations sensibles plutôt que de se fier aveuglément au claim du JWT.'),
 (105, 113, 202, 'Et côté Angular, un HttpInterceptorFn + appel à /users/me au démarrage permet de synchroniser le rôle à chaud !'),
 (106, 107, 202, 'Top, merci pour vos retours, c''est exactement ce qu''on a mis en place !'),

 (107, 115, 203, 'Merci Chloé ! Est-ce que les cabinets attendent plutôt du code ou de la modélisation UML / architecture SI ?'),
 (108, 103, 203, 'Principalement de la clarté sur les choix d''architecture (API, base, sécurité, scalabilité) et la capacité à vulgariser pour le métier.'),
 (109, 118, 203, 'Très utile avant mon entretien chez Wavestone la semaine prochaine !'),

 (110, 105, 204, 'Astuce n°1 : valider la problématique avec votre tuteur entreprise ET votre directeur de mémoire dès janvier.'),
 (111, 101, 204, 'N''hésitez pas à structurer votre revue de littérature au fil de l''eau plutôt qu''en mai !'),
 (112, 114, 204, 'Merci pour ces conseils, je commence mon plan détaillé dès cette semaine.'),

 (113, 117, 205, 'La ligne 14 jusqu''à Olympiades rend Tolbiac super accessible même depuis Saint-Ouen ou Châtelet.'),
 (114, 120, 205, 'Le quartier Maison Blanche / Place d''Italie est top et reste plus abordable que le 5e.'),
 (115, 119, 205, 'Pensez aussi à Montrouge (ligne 4), à 15 minutes en bus/métro de PMF.'),

 (116, 107, 206, 'Bonjour Lucas ! L''offre est-elle ouverte aux étudiants qui passent en M2 IBI à la rentrée ?'),
 (117, 104, 206, 'Oui tout à fait, M1 comme M2 ! On pourra en discuter aussi au prochain afterwork.'),
 (118, 113, 206, 'Je suis très intéressé, j''ai déjà 1 an d''alternance sur Spring Boot.'),

 (119, 102, 207, 'Regarde l''ordre des colonnes dans les index composites MySQL (règle du préfixe le plus à gauche) et les verrous SELECT ... FOR UPDATE.'),
 (120, 115, 207, 'J''ai un PDF de TD corrigés sur les plans d''exécution InnoDB si tu veux, je te l''envoie !'),
 (121, 113, 207, 'Avec plaisir Hugo, merci beaucoup !'),

 (122, 108, 208, 'Un projet avec un vrai jeu de tests d''évaluation (précision, latence, coûts) impressionne toujours plus qu''un simple chatbot.'),
 (123, 104, 208, 'Complètement d''accord : montrer qu''on maîtrise la qualité et l''intégration SI fait la différence.'),

 (124, 103, 209, 'Super initiative pour dynamiser les événements étudiants et alumni !'),
 (125, 108, 101, 'Hâte d''assister à cette conférence sur les architectures RAG en production !'),
 (126, 112, 102, 'On se retrouve jeudi au Tolbiac !');

-- 36 likes répartis sur les sujets du forum
INSERT IGNORE INTO post_like (user_id, post_id) VALUES
 (101, 201), (103, 201), (107, 201), (112, 201), (116, 201), (120, 201),
 (104, 202), (113, 202), (115, 202), (119, 202),
 (101, 203), (105, 203), (107, 203), (110, 203), (118, 203),
 (103, 204), (108, 204), (114, 204), (120, 204),
 (110, 205), (114, 205), (117, 205), (119, 205),
 (107, 206), (113, 206), (115, 206), (116, 206), (117, 206),
 (102, 207), (112, 207), (115, 207),
 (103, 208), (107, 208), (108, 208),
 (103, 209), (104, 209);

-- ---------------------------------------------------------------------
-- 5. NOTIFICATIONS INITIALES (16 NOTIFICATIONS LU / NON LU)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO notification (notif_id, titre, message, type, post_id) VALUES
 (101, 'Nouvelle demande Organisateur',
  'Thomas André souhaite obtenir le statut Organisateur. Message : « Responsable pôle tech du BDE MIAGE, je souhaite organiser des ateliers Spring Boot / Angular et des sessions de code review pour les M1/M2. »',
  'ORGANIZER_REQUEST', NULL),

 (102, 'Nouvelle demande Organisateur',
  'Clara Mercier souhaite obtenir le statut Organisateur. Message : « Alternante Data & IA chez Société Générale (M2 IBI), j''aimerais animer une conférence retour d''expérience avec notre équipe Data. »',
  'ORGANIZER_REQUEST', NULL),

 (103, 'Nouvelle demande Organisateur',
  'Mehdi Benali souhaite obtenir le statut Organisateur. Message : « Co-organisateur du tournoi inter-MIAGE de futsal, je voudrais pouvoir publier les rencontres sportives de l''année. »',
  'ORGANIZER_REQUEST', NULL),

 (104, 'Nouvelle demande Organisateur',
  'Juliette Garnier souhaite obtenir le statut Organisateur. Message : « Déléguée de promotion M1, je souhaite organiser des afterworks mensuels entre étudiants et anciens diplômés. »',
  'ORGANIZER_REQUEST', NULL),

 (105, 'Demande Organisateur refusée',
  'Votre demande pour obtenir le statut Organisateur a été refusée. Vous pouvez soumettre une nouvelle demande depuis votre espace Mon compte.',
  'ROLE_CHANGE', NULL),

 (106, 'Mise à jour de votre statut',
  'Félicitations ! Votre compte dispose désormais du statut Organisateur : vous pouvez créer des événements.',
  'ROLE_CHANGE', NULL),

 (107, 'Inscription confirmée',
  'Votre inscription à l''événement "IA Générative & Architectures Cloud en Production" est confirmée.',
  'EVENT_INSCRIPTION', 101),

 (108, 'Inscription confirmée',
  'Votre inscription à l''événement "Afterwork de Noël Alum-IAGE & Diplômés" est confirmée.',
  'EVENT_INSCRIPTION', 102),

 (109, 'Place libérée — Inscription confirmée',
  'Une place s''est libérée : vous êtes maintenant inscrit(e) à l''événement "Forum Entreprises & Alternances MIAGE 2027".',
  'EVENT_PROMOTION', 104),

 (110, 'Nouvelle inscription',
  'Thomas André s''est inscrit(e) à votre événement "IA Générative & Architectures Cloud en Production".',
  'EVENT_INSCRIPTION', 101),

 (111, 'Événement complet',
  'Votre événement "Afterwork de Noël Alum-IAGE & Diplômés" a atteint sa capacité maximale (3 places).',
  'EVENT_FULL', 102),

 (112, 'Événement complet',
  'Votre événement "Atelier Spring Boot 4 & Angular Signals : de 0 à la prod" a atteint sa capacité maximale (2 places).',
  'EVENT_FULL', 103),

 (113, 'Nouveau commentaire',
  'Lucas Morel a commenté le post "Architecture Spring Boot + Angular : comment gérer proprement les JWT ?".',
  'INFO', 202),

 (114, 'Nouveau commentaire',
  'Manon Girard a commenté le post "Alternance M2 Data / IA chez Société Générale : mon retour d''expérience".',
  'INFO', 201),

 (115, 'Inscription confirmée',
  'Votre inscription à l''événement "Tournoi Futsal Inter-Promos MIAGE" est confirmée.',
  'EVENT_INSCRIPTION', 105),

 (116, 'Bienvenue sur Alum-IAGE',
  'Votre profil étudiant est actif. Consultez les événements à venir et échangez avec les alumni sur le forum.',
  'INFO', NULL);

INSERT IGNORE INTO liaison_notification (notif_id, user_id, is_read) VALUES
 -- Notifications pour Admin 1 (101) : 4 non lues + 1 lue
 (101, 101, FALSE),
 (102, 101, FALSE),
 (103, 101, FALSE),
 (104, 101, FALSE),
 (107, 101, TRUE),

 -- Notifications pour Admin 2 (102) : 3 non lues + 1 lue
 (101, 102, FALSE),
 (102, 102, FALSE),
 (103, 102, TRUE),
 (104, 102, FALSE),

 -- Notifications pour Organisateurs (103..106)
 (106, 103, TRUE),
 (110, 103, FALSE),
 (111, 104, FALSE),
 (112, 105, FALSE),
 (106, 106, TRUE),

 -- Notifications pour Étudiants (107..115)
 (107, 107, FALSE),
 (108, 107, TRUE),
 (113, 107, FALSE),
 (116, 107, TRUE),

 (107, 108, TRUE),
 (108, 108, FALSE),
 (114, 108, FALSE),

 (115, 109, FALSE),
 (109, 110, FALSE),
 (105, 111, FALSE),

 (107, 112, TRUE),
 (108, 112, FALSE),
 (116, 112, TRUE),

 (115, 113, FALSE),
 (116, 113, TRUE),
 (116, 114, FALSE),
 (116, 115, FALSE);
