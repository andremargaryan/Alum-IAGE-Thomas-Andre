-- =====================================================================
--  Migration : message de demande organisateur, type sur notification,
--  et enrichissement des catégories d'événements MIAGE.
--  A exécuter UNE fois dans phpMyAdmin (onglet SQL sur la base alumni)
--  si la base existait déjà avant cette mise à jour.
-- =====================================================================
SET NAMES utf8mb4;
USE alumni;

-- 1. Message de motivation pour la demande Organisateur
ALTER TABLE users
    ADD COLUMN message_demande_organisateur VARCHAR(1000) NULL
    AFTER demande_organisateur;

-- 2. Type de notification (INFO, ROLE_CHANGE, EVENT_INSCRIPTION, EVENT_PROMOTION, EVENT_DELETED...)
ALTER TABLE notification
    ADD COLUMN type VARCHAR(40) NOT NULL DEFAULT 'INFO'
    AFTER message;

-- 3. Catégories d'événements MIAGE (mise à jour douce + ajouts idempotents)
UPDATE IGNORE categorie
SET libelle = 'Afterwork'
WHERE libelle = 'Soirée' AND type_post = 'EVENEMENT';

UPDATE IGNORE categorie
SET libelle = 'Atelier / Workshop'
WHERE libelle = 'Atelier' AND type_post = 'EVENEMENT';

INSERT IGNORE INTO categorie (libelle, type_post) VALUES
 ('Conférence',         'EVENEMENT'),
 ('Afterwork',          'EVENEMENT'),
 ('Atelier / Workshop', 'EVENEMENT'),
 ('Networking',         'EVENEMENT'),
 ('Forum Entreprises',  'EVENEMENT'),
 ('Hackathon',          'EVENEMENT'),
 ('Gala',               'EVENEMENT'),
 ('Table ronde',        'EVENEMENT'),
 ('Sport',              'EVENEMENT');
