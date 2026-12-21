# TechKevin2026 — Banc de diagnostic expert

PWA / APK de diagnostic automobile **2018 → 2027** : 62 marques, 356 modèles,
842 motorisations et puissances réelles (FR · EU · AS · US · CN), corrélation
stricte marque → modèle → millésime → motorisation → puissance, fiches de
pannes / campagnes / TSB / DTC avec protocoles de remise en état, plans
d'entretien **0 → 200 000 km** avec normes d'huile, liquides de
refroidissement, huiles de boîte, mises à jour obligatoires, emplacement de
frappe à froid VIN et consignation HT par véhicule, diagnostic photo local,
lots de 20 000 fiches, import multi-format, fond cascade d'eau vive + bulles
colorées réglable, et auto-vérification complète avec localisation
`fichier:ligne:colonne`.

---

## 1. Accès & authentification

| Rôle | Identifiant | Droits |
|---|---|---|
| **Administrateur** | *communiqué hors ligne — non stocké en clair* | Accès total : lots 20 000, import, exports, réglages, gestion des tiers. **Base massive sauvegardée localement.** |
| **Tiers** | *communiqué hors ligne — non stocké en clair* | Consultation stricte à l'écran : recherche, corrélation, protocoles, plans. **Aucun import, aucun export, aucune copie, aucun téléchargement, aucune installation, aucune sauvegarde locale.** |
| **Tiers par code** | `TIER-XXXXXX` nominatif | Identique au profil tiers, révocable à distance par l'administrateur. |

### Garanties de confidentialité des identifiants

- **Aucun mot de passe en clair** dans le dépôt, les fichiers servis, les
  logs, l'interface ou le stockage : les identifiants ne existent que sous
  forme d'empreinte Base64 décodée en mémoire (`js/config.js`), jamais
  écrite sur disque.
- **Champ de saisie vide et masqué** à chaque lancement : type `password`,
  `readonly` jusqu'au focus, pré-remplissage et autofill neutralisés
  (champs leurres, vidages répétés, saisie manuelle exigée).
- **Mot de passe exigé à chaque ouverture** (navigateur, PWA, APK) :
  session volatile en mémoire seulement, détruite au passage en
  arrière-plan, à la suspension, à la veille, à la fermeture et sur reprise
  bfcache. Aucune session restaurée, aucun jeton persistant.
- Le mode administrateur ne s'ouvre **que** après saisie manuelle correcte
  de l'identifiant administrateur ; le mode tiers après l'identifiant tiers
  ou un code nominatif actif.

### Réglage requis du dépôt

**Settings → Pages → Source = `GitHub Actions`** pour que le workflow
`deploy.yml` publie et passe au vert.

---

## 2. Structure publiée
