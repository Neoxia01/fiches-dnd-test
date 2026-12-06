# Fiches de personnage D&D — application (Android + Windows)

Cette version est une **web app installable** : elle fonctionne hors ligne et s'installe comme une vraie application.
Les personnages sont enregistrés **sur chaque appareil**. Pour passer de l'un à l'autre : **Carnet → Réglages → Exporter**, puis **Importer** le fichier sur l'autre appareil.

## 1. Mettre l'application en ligne avec GitHub Pages (une seule fois, ~5 min)

1. Sur github.com, clique **New repository**. Nom : `fiches-dnd`, coche **Public**, puis **Create repository**.
2. Clique **uploading an existing file**, glisse **tous les fichiers de ce dossier** (pas le dossier lui-même), puis **Commit changes**.
3. Va dans **Settings → Pages**. Sous *Build and deployment* : Source = **Deploy from a branch**, Branch = **main** / **(root)** → **Save**.
4. Attends 1 à 2 minutes. Ton adresse : `https://TON-PSEUDO.github.io/fiches-dnd/`

## 2. Installer

- **Android** : ouvre l'adresse dans **Chrome** → menu **⋮** → **Installer l'application** (ou *Ajouter à l'écran d'accueil*).
- **Windows** : ouvre l'adresse dans **Edge** ou **Chrome** → icône d'installation à droite de la barre d'adresse (ou menu → *Applications* → *Installer ce site en tant qu'application*).
- Un bouton **Installer** apparaît aussi dans l'app quand le navigateur le permet.

## 3. Récupérer Antwan depuis la version Claude

1. Dans la fiche sur Claude : **Carnet → Réglages → Sauvegarde de tous les personnages → Exporter**. Tu obtiens `personnages-AAAA-MM-JJ.json`.
2. Dans l'application installée : **Carnet → Réglages → Importer un fichier** et choisis ce fichier.
3. Fais pareil pour chaque appareil (envoie-toi le fichier par mail, Drive, etc.).

## Mettre à jour l'application

Le code est réparti en plusieurs fichiers : `index.html`, la feuille de style `css/style.css` et les scripts du dossier `js/` (chargés dans l'ordre indiqué en bas de `index.html`, ils partagent les mêmes variables globales). Remplace les fichiers modifiés dans le dépôt GitHub (Add file → Upload files). Si tu ajoutes un fichier, ajoute-le aussi à la liste `SHELL` de `sw.js`. Pour forcer la mise à jour hors ligne, augmente le numéro de `fiches-dnd-vN` dans `sw.js`. Tes personnages ne sont pas touchés.

## Bon à savoir

- Si tu vides les données du navigateur ou désinstalles l'app, les personnages de cet appareil sont effacés : **exporte régulièrement**.
- Les modifications faites sur un appareil n'apparaissent pas automatiquement sur l'autre : exporte / importe après chaque séance.

## Synchronisation en ligne (compte e-mail + mot de passe) — branche de test

Les personnages peuvent être enregistrés en ligne dans une base **Supabase** et synchronisés entre tous les appareils.

- **Se connecter** : au premier lancement, l'écran de connexion s'affiche. Plus tard : **Carnet → Réglages → Compte**.
- **Sans compte** : « Continuer sans compte » garde le fonctionnement d'avant (personnages sur l'appareil uniquement).
- **Premier passage en ligne** : les personnages déjà enregistrés sur l'appareil sont envoyés dans le compte (rien n'est écrasé).
- **Sécurité** : chaque compte ne voit et ne modifie que ses propres personnages (règles Row Level Security de la base).

La configuration est dans `js/config.js` (adresse du projet et clé publique, faites pour être visibles dans le code).
Pour utiliser un autre projet Supabase, il faut y créer la table `documents` (voir la migration du projet de test) et remplacer ces deux valeurs.

## Base de règles (bibliothèque)

Une fois connecté, l'appli télécharge la base de règles D&D 2024 en français
(sorts, dons, classes, espèces, historiques, objets magiques, équipement…) depuis
Supabase (table `ref_entries`, lisible seulement par les comptes connectés) et la garde
sur l'appareil (IndexedDB) : elle reste disponible hors ligne. Elle n'est
retéléchargée que si sa version (table `ref_meta`) change, ou via
Carnet → Réglages → « Mettre à jour la base ».

- **Carnet → Bibliothèque** : recherche dans toute la base, filtres par catégorie.
- **Sorts** : la liste de sorts de la classe du personnage (toutes les classes),
  avec description complète ; bouton « Toutes les classes » pour les sorts
  obtenus par un don ou un objet.

Le contenu de la base n'est pas dans ce dépôt (textes sous droits).
