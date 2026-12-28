# TechKevin2026 — Banc de diagnostic expert

Application web installable et APK de diagnostic automobile **2006 → 2027** :
**78 marques, 501 modèles, 1 592 motorisations et puissances réelles**
(FR · EU · AS · US · CN), corrélation stricte marque → modèle → millésime →
motorisation → puissance, **200 270 fiches** de pannes, rappels, campagnes,
TSB et bulletins techniques avec protocoles de remise en état, **plans de
maintenance 0 → 250 000 km**, spécifications de compression et de pression
d'huile, emplacement de frappe à froid VIN et consignation haute tension par
véhicule, diagnostic sur photo local, emblèmes de marques, miniature et
rendu volumique du véhicule en trois-quarts avant, fond d'écran photo
administrateur, et auto-vérification complète avec localisation
`fichier:ligne:colonne`.

---

## 1. Accès et authentification

| Rôle | Identifiant | Droits |
|---|---|---|
| **Administrateur** | *communiqué hors ligne — jamais stocké en clair* | Accès total : lots de 20 000 fiches, import, exports, réglages, gestion des tiers, **photo de fond**. Base massive sauvegardée localement. |
| **Tiers** | *communiqué hors ligne — jamais stocké en clair* | Consultation stricte à l'écran : recherche, corrélation, protocoles, plans. **Aucun import, aucun export, aucune copie, aucun téléchargement, aucune installation, aucune sauvegarde locale, aucune photo de fond.** |
| **Tiers par code** | `TIER-XXXXXX` nominatif | Identique au profil tiers, révocable à distance par l'administrateur. |

### Garanties

- **Aucun mot de passe en clair** dans le dépôt, les fichiers servis, les journaux, l'interface ou le stockage : les identifiants n'existent que sous forme d'empreinte décodée en mémoire.
- **Mot de passe exigé à chaque connexion et à chaque lancement** (navigateur, PWA, APK) : session volatile, champ vide et masqué, remplissage automatique neutralisé, saisie manuelle requise.
- **Verrou de cycle de vie** : arrière-plan, suspension, veille, fermeture et reprise bfcache détruisent la session. La perte de focus seule (clavier logiciel, notification) ne déconnecte pas.
- **Déconnexion** permanente en haut à droite, pour l'administrateur comme pour le tiers.

---

## 2. Plans de maintenance 0 → 250 000 km

Seize familles de cadences constructeur couvrent les **1 592 motorisations** :
vidange et filtres, bougies et préchauffage, distribution courroie ou chaîne,
liquides de refroidissement, boîtes et réducteurs, FAP / GPF, bilan haute
tension, freins, géométrie, pneumatiques.

La **grande révision 200 000 → 250 000 km** est datée opération par opération :
injecteurs et sondes lambda à 210 000, turbo et crépine, amortisseurs et
freins à 220 000, chaîne ou courroie de seconde vie, FAP, embrayage et
volant moteur, roulements et silentblocs à 230 000, boîte, refroidissement,
EGR, climatisation et direction à 240 000, bilan mécanique complet ou bilan
de pack haute tension à 250 000 — avec **inspection tous les 5 000 km**.

Réglages appliqués en direct : usage annuel, sévérité, climat, intervalle de
vidange, qualité des pièces, taux horaire. **Étanchéité énergétique stricte** :
un plan électrique ne contient aucune opération thermique, et réciproquement.
Exports texte et PDF alignés sur l'horizon 250 000 km.

---

## 3.Diagnostic, VIN et consignation

- **Spécifications constructeur** : compression théorique, minimale et écart
  admissible par cylindre ; pression d'huile minimale au ralenti chaud et à
  2 000 tr/min, pour les 1 348 motorisations thermiques. Les 244 électriques
  reçoivent la référence de réducteur.
- **Frappe à froid VIN** : 102 règles modèle, 61 positions marque, sens de
  frappe et condition de lecture réels, croquis vue de dessus et zoom.
- **Consignation haute tension** : 39 points de sectionnement, 337 véhicules
  électrifiés couverts, procédure en huit étapes, temps d'attente et EPI.
- **Diagnostic rapide** : 29 méthodologies de confirmation, une par organe,
  avec signe confirmatif, signe infirmatif, astuce et piège, verdict live.
- **Diagnostic sur photo** : analyse locale embarquée, aucune image transmise.

---

## 4. Fond d'écran et représentation du véhicule

- **Photo de fond administrateur** : import par fichier, glisser-déposer ou
  appareil photo, puis table de réglages complète appliquée à l'instant où
  elle bouge — cadrage, échelle, position, rotation, miroir, opacité, flou,
  luminosité, contraste, saturation, teinte, noir et blanc, sépia, fusion,
  voile coloré, assombrissement de lisibilité, mouvement Ken Burns, vitesse
  et amplitude. Six préréglages, retrait, persistance locale administrateur.
- **Véhicule en trois-quarts avant** : carrosserie loftée en volume, caméra
  perspective, faces triées en profondeur, éclairage clé, remplissage, ciel
  et rim, vitrage teinté, jantes projetées dans leur plan, feux à signature
  de marque avec halo, ombre de contact et reflet au sol. Glisser pour
  orbiter, molette pour zoomer.
- **Emblème de marque**, poussière lumineuse, grain argentique, vignettage et
  voile d'interface réglables. Une seule boucle d'animation, ratio de pixels
  plafonné, calques mis en cache.

---

## 5. Structure publiée
