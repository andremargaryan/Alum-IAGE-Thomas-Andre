-- =====================================================================
--  Migration : simplification des catégories d'événements aux 5 valeurs
--  officielles (Conférence, Afterwork, Atelier, Forum, Sport).
--  A exécuter UNE fois dans phpMyAdmin (onglet SQL sur la base alumni).
-- =====================================================================
SET NAMES utf8mb4;
USE alumni;

-- 1. Renommer proprement les anciens libellés s'ils existent encore
UPDATE IGNORE categorie
SET libelle = 'Afterwork'
WHERE libelle = 'Soirée' AND type_post = 'EVENEMENT';

UPDATE IGNORE categorie
SET libelle = 'Atelier'
WHERE libelle = 'Atelier / Workshop' AND type_post = 'EVENEMENT';

UPDATE IGNORE categorie
SET libelle = 'Forum'
WHERE libelle = 'Forum Entreprises' AND type_post = 'EVENEMENT';

-- 2. Garantir la présence des 5 catégories d'événements
INSERT IGNORE INTO categorie (libelle, type_post) VALUES
 ('Conférence', 'EVENEMENT'),
 ('Afterwork',  'EVENEMENT'),
 ('Atelier',    'EVENEMENT'),
 ('Forum',      'EVENEMENT'),
 ('Sport',      'EVENEMENT');

-- 3. Rattacher les éventuels événements liés à d'anciennes catégories vers 'Conférence'
UPDATE post p
JOIN categorie c
  ON p.categorie_id = c.categorie_id
 AND p.type_post = c.type_post
JOIN categorie fallback
  ON fallback.libelle = 'Conférence'
 AND fallback.type_post = 'EVENEMENT'
SET p.categorie_id = fallback.categorie_id
WHERE p.type_post = 'EVENEMENT'
  AND c.libelle NOT IN ('Conférence', 'Afterwork', 'Atelier', 'Forum', 'Sport');

-- 4. Supprimer les autres catégories d'événements inutiles
DELETE FROM categorie
WHERE type_post = 'EVENEMENT'
  AND libelle NOT IN ('Conférence', 'Afterwork', 'Atelier', 'Forum', 'Sport');
