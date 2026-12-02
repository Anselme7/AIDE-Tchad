# AIDE-Tchad : site et plateforme (PRD v1.1)

Site institutionnel trilingue (français, anglais, arabe avec lecture de droite à gauche), avec administration, dons manuels et préparation du paiement en ligne.

```
apps/
  api/   NestJS + Prisma + PostgreSQL   (API publique, administration, paiements)
  web/   Next.js 14 (App Router) + Tailwind  (site public SEO + panneau /admin)
docker-compose.yml   PostgreSQL, Mailpit (e-mails de test), MinIO (stockage de test)
```

> **État du code.** Ce dépôt a été écrit sans accès réseau : les dépendances n'ont pas pu être installées, donc **rien n'a été compilé ni exécuté**. Seuls la syntaxe TypeScript et la validité des fichiers de traduction ont été contrôlées. Prévoyez une première session de mise au point (`npm install`, `npm run build`, corrections de types éventuelles) avant toute mise en ligne.

## Démarrage local

Prérequis : Node 20+, Docker.

```bash
cp .env.example apps/api/.env          # puis adapter
cp .env.example apps/web/.env.local    # seules les variables API_ORIGIN / NEXT_PUBLIC_* servent
docker compose up -d                   # PostgreSQL, Mailpit (http://localhost:8025), MinIO (http://localhost:9001)
npm install
# créer le bucket "aide-tchad" dans MinIO (console :9001) et le rendre lisible publiquement
npm run db:migrate -- --name init      # crée les tables à partir de apps/api/prisma/schema.prisma
npm run db:seed                        # rôles, compte super admin, catégories, paramètres (dont WhatsApp)
npm run dev:api                        # http://localhost:4000/api
npm run dev:web                        # http://localhost:3000  (redirige vers /fr/accueil)
```

Première connexion : `http://localhost:3000/admin/login` avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` du seed. L'écran suivant impose l'activation de la double authentification (application type Google Authenticator). **Changez le mot de passe du seed** (`POST /api/auth/password`).

## Ce qui est en place (correspondance avec le PRD)

| PRD | Réalisation |
|---|---|
| 11 rubriques publiques | `apps/web/src/app/(site)/[locale]/*` : accueil, à propos, mission et valeurs, domaines, projets (+ fiche), actualités (+ article), partenaires, publications, don, devenir partenaire, contact |
| FR / EN / AR, RTL | Dictionnaires `src/i18n/*.json`, `dir="rtl"` pour l'arabe, polices Cairo/Figtree, classes logiques Tailwind |
| URL par langue, SEO | `/fr/accueil`, `/en/home`, `/ar/home` (middleware), `hreflang`, canonique, Open Graph, JSON-LD, `sitemap.xml`, `robots.txt` |
| Contenu traduit par langue | Table `Translation` (une ligne par langue, statut brouillon / à relire / publié), repli sur le français signalé au visiteur |
| Administration | `/admin` : tableau de bord, actualités, projets (indicateurs validés, activités), pages, partenaires, publications, messages, dons, utilisateurs, paramètres, journal |
| Rôles | `SUPER_ADMIN`, `CONTENT_ADMIN`, `FINANCE`, contrôlés côté serveur (`RolesGuard`) |
| Sécurité | Mots de passe argon2id, sessions en base (cookie `httpOnly`, `SameSite=Strict`), CSRF par double soumission, A2F TOTP imposée, limitation de débit, `helmet`, validation stricte des entrées, HTML nettoyé, contrôle du contenu réel des fichiers téléversés |
| Formulaires | Contact et partenariat : enregistrement en base d'abord, e-mails ensuite (un échec d'e-mail n'annule rien), accusé de réception dans la langue du visiteur, champ piège + délai minimum anti-spam |
| Dons manuels | Déclaration (montant, devise, moyen, date, référence, projet ou domaine, justificatif), statut « en attente de vérification », confirmation ou rejet par le rôle financier, numéro de reçu, refus des références en double |
| Paiement en ligne | Adaptateur `apps/api/src/payments` : page de paiement hébergée par le prestataire, webhook signé HMAC vérifié, montant et devise recoupés, idempotence. **Inactif tant que `PAYMENT_*` est vide** |
| Données publiques | Seuls les indicateurs marqués « validé » et les partenaires marqués « visible » sortent de l'API. Les totaux de dons restent privés tant que `publish_donation_totals` n'est pas à `true` |
| WhatsApp | +235 66 81 94 91 : bouton flottant, pied de page, page contact, schéma JSON-LD, paramètre public `whatsapp` |

## Paiement en ligne : ce qu'il reste à faire

Le PRD laisse le prestataire à choisir. Une fois retenu :
1. Renseigner `PAYMENT_PROVIDER`, `PAYMENT_API_URL`, `PAYMENT_API_KEY`, `PAYMENT_WEBHOOK_SECRET`, `API_PUBLIC_URL`.
2. Adapter deux fonctions dans `payments.service.ts` : `createCheckout` (appel du prestataire) et la lecture du JSON du webhook, selon sa documentation.
3. Tester en mode bac à sable : paiement réussi, échoué, webhook rejoué (doit rester sans effet), signature invalide (doit renvoyer 401).

Les numéros de carte ne passent jamais par ce serveur.

## Mise en production (recommandations)

- **Hébergement** : un petit VPS (2 vCPU / 4 Go) derrière Caddy ou Nginx avec HTTPS, ou Vercel pour `web` + un hébergeur Node pour `api`. PostgreSQL managé de préférence.
- `NODE_ENV=production`, `COOKIE_SECURE=true`, `WEB_ORIGIN=https://votre-domaine`, `NEXT_PUBLIC_SITE_URL=https://votre-domaine`. Le site et l'API doivent être servis sous le même domaine (`/api` est relayé par Next) pour que cookies et CSRF fonctionnent.
- Déploiement des tables : `npx prisma migrate deploy` (jamais `migrate dev`).
- Stockage objet S3 compatible (Cloudflare R2, DigitalOcean Spaces, S3) : renseigner `S3_*`.
- E-mails : un vrai SMTP ou service transactionnel ; configurer SPF, DKIM et DMARC pour `aide-tchad.org`.
- **Sauvegardes** : `pg_dump` quotidien chiffré, conservé hors du serveur, et **un test de restauration** avant la mise en ligne. Sauvegarder aussi le bucket.
- **Coordonnées bancaires** : à publier uniquement après validation par la direction, dans la page don (zone « bank » du dictionnaire ou page éditable).
- Créer l'adresse `contact@aide-tchad.org` avant la mise en ligne : elle est affichée publiquement.

## Contenus à valider par la direction

Les textes de mission, vision, valeurs et description des domaines ont été rédigés à partir du PRD et de la dénomination de l'ONG ; ils sont marqués « provisoires » sur le site. Les traductions anglaise et arabe sont à faire relire par un locuteur natif. Les pages `about` et `mission` peuvent être remplacées par du contenu éditable depuis `/admin → Pages` (clés `about`, `mission`).

## Non réalisé / à prévoir

- Tests automatisés et intégration continue.
- Réinitialisation de mot de passe par e-mail (aujourd'hui : un super administrateur crée un nouveau compte ou réinitialise l'A2F).
- Gestion des catégories d'actualités et liaison projets ↔ partenaires dans l'interface (l'API existe : `PUT /api/admin/projects/:id/partners`).
- Bibliothèque de médias visuelle, génération de reçus PDF, export CSV des dons, mode sombre.
- Anti-spam renforcé (Turnstile/hCaptcha) si le site subit des abus.
- Pages légales (mentions, confidentialité) : créer la page `privacy` dans l'administration et la relier au pied de page.
