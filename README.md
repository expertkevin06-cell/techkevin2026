# TechKevin2026 — Banc de diagnostic expert

PWA de diagnostic automobile **2018 → 2027** : 62 marques, 356 modèles,
842 motorisations et puissances réelles (FR · EU · AS · US · CN), corrélation
stricte marque → modèle → millésime → motorisation → puissance, fiches de
pannes / campagnes / TSB / DTC avec protocoles de remise en état, plans
d'entretien **0 → 200 000 km** avec normes d'huile, liquides de
refroidissement, huiles de boîte et mises à jour obligatoires, lots de
20 000 fiches, import multi-format, fond marin animé réglable, et
auto-vérification complète avec localisation `fichier:ligne:colonne`.

---

## 1. Accès

| Rôle | Mot de passe | Droits |
|---|---|---|
| **Administrateur** | `Kevin83600` | Accès total : lots 20 000, import, exports, réglages, gestion des tiers. **Base massive sauvegardée localement.** |
| **Tiers** | `Expert83` | Consultation stricte à l'écran : recherche, corrélation, protocoles, plans. **Aucun import, aucun export, aucune copie, aucun téléchargement, aucune installation, aucune sauvegarde locale.** |
| **Tiers par code** | `TIER-XXXXXX` | Identique au profil tiers, nominatif, révocable à distance par l'administrateur. |

> **Session volatile sur tous les navigateurs** (Chrome, Firefox, Edge,
> Safari, WebView APK) : le mot de passe est exigé à **chaque lancement**.
> Aucune session, aucun jeton ni aucune empreinte de connexion n'est écrit
> sur l'appareil ; une reprise d'onglet gelé ou bfcache force un
> rechargement et donc une re-authentification.

---

## 2. Déploiement GitHub Pages

### 2.1 Structure publiée à la racine du dépôt
