-- =====================================================================
--  Migration : ajout de la colonne demande_organisateur sur la table users.
--  A exécuter UNE fois dans phpMyAdmin (onglet SQL sur la base alumni)
--  si la base existait déjà avant cette mise à jour.
-- =====================================================================
SET NAMES utf8mb4;
USE alumni;

ALTER TABLE users
    ADD COLUMN demande_organisateur ENUM('NONE','PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'NONE'
    AFTER role;
