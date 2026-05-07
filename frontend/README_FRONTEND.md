# Eventora Frontend

Ceci est le projet frontend pour l'application Eventora, construit avec React, Vite et Axios.

## Prérequis

- Node.js (v18+)
- Backend Spring Boot en cours d'exécution sur le port 8080

## Installation

```bash
cd frontend
npm install
```

## Lancement

```bash
npm run dev
```

L'application sera disponible sur [http://localhost:5173](http://localhost:5173).

## Comptes de test

Tous les comptes ont le mot de passe : `password123`

- **Admin:** `admin@eventora.app`
- **Client:** `client@example.com`
- **Vendor:** `vendor1@example.com`

## Fonctionnalités incluses

- Login avec JWT
- Déconnexion
- Affichage de la liste des prestataires (Vendors)
- Intercepteur Axios pour l'envoi automatique du token Bearer
