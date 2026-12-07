# Amna Douceur — site de démonstration (PWA)

Marque de soins naturels pour cheveux crépus, bouclés et ondulés (Sénégal, Dakar en premier marché).
Site statique : HTML, CSS et JavaScript, sans outil de compilation ni dépendance externe.

## Contenu du dossier
- `index.html` : page unique (l'application s'affiche dans `#app`)
- `styles.css` : styles (mobile d'abord, affichage ordinateur à partir de 900 px)
- `data.js` : produits, prix, textes, règles du diagnostic et de la routine
- `app.js` : navigation, panier, diagnostic, commande, assistante
- `manifest.webmanifest` : nom, couleurs et icônes de l'application installable
- `sw.js` : service worker (fonctionnement hors connexion)
- `pwa.js` : enregistrement du service worker et bandeau « Installer l'application »
- `404.html`, `.nojekyll` : réglages pour GitHub Pages
- `assets/icons/` : icônes de l'application (192, 512, maskable, iPhone)
- `assets/fonts/` : polices (Montserrat, Inter)
- `assets/img/` : logo officiel et photos (produits, Femme / Homme / Enfant). Une photo par produit, nommée comme l'identifiant du produit (ex. `karite.jpg`)

## Voir le site sur son ordinateur
Dans ce dossier : `python3 -m http.server 8000`, puis ouvrir http://localhost:8000
(ou double-clic sur `index.html`, mais certains navigateurs bloquent alors les polices).

## Mettre le site en ligne gratuitement
**Netlify (le plus simple)** : aller sur https://app.netlify.com/drop et glisser-déposer ce dossier.
Un lien public est créé tout de suite. Dans « Site settings », on peut changer le nom du lien.

**GitHub Pages** :
1. Créer un dépôt sur GitHub, y envoyer **tout le contenu du dossier** (le fichier `index.html` doit être à la racine du dépôt).
2. Settings → Pages → Build and deployment → Deploy from a branch → branche `main`, dossier `/ (root)` → Save.
3. Après 1 à 2 minutes, le site est à `https://VOTRE-NOM.github.io/NOM-DU-DEPOT/`.
Tous les chemins sont relatifs : le site marche dans un sous-dossier, sans rien changer.

## Application installable (PWA)
- Sur Android (Chrome) : un bandeau « Installer » apparaît après quelques secondes, ou menu ⋮ → « Installer l'application ».
- Sur iPhone (Safari) : Partager → « Sur l'écran d'accueil ».
- Sur ordinateur (Chrome / Edge) : icône d'installation dans la barre d'adresse.
- Hors connexion : après une première visite en ligne, l'application s'ouvre et reste utilisable. Les photos s'enregistrent au fur et à mesure qu'on les voit.
- La PWA ne fonctionne qu'en **https** (GitHub Pages l'est) ou sur `localhost`. Ouvrir `index.html` par double-clic ne l'active pas.
- **Quand vous modifiez le site** : dans `sw.js`, changer `VERSION` (ex. `amna-douceur-v2`) avant de pousser sur GitHub, pour que les anciens appareils prennent la nouvelle version.

Aucune configuration serveur n'est nécessaire : les pages utilisent des adresses de type `#boutique` (pas de réécriture d'URL).

## Ce qui est simulé (mode présentation)
- Code de vérification fictif : **472000** (aucun SMS envoyé).
- Paiements Wave et Orange Money : simulés, aucun débit.
- Rappels : aucun message réel envoyé.
- Commandes et suivi : enregistrés seulement dans le navigateur (`localStorage`).
- Avis d'exemple : marqués comme exemples.
- Les photos viennent de la maquette. Pour en changer une, remplacez le fichier du même nom dans `assets/img/`.

## Modifier le contenu
- Produits, prix, descriptions : `data.js` (tableau `PRODUCTS`).
- Coordonnées (WhatsApp, e-mail, adresse) : `data.js` (objet `CONTACT`).
- Frais de livraison : `DELIVERY_FEE` dans `data.js`.
- Couleurs et tailles : variables en haut de `styles.css`.

## Passer à de vraies commandes (étapes suivantes)
1. Commandes par WhatsApp : le panier peut envoyer un message pré-rempli au numéro de la marque (le lien `waLink` existe déjà dans `app.js`).
2. Paiement réel Wave / Orange Money : nécessite des comptes marchands et une partie serveur.
3. Changer une photo : remplacer le fichier dans `assets/img/` en gardant le même nom (JPG, environ 900 px de large).

## Accessibilité vérifiée
Contrôle automatique axe-core (WCAG 2 A/AA) sur 23 pages, mobile et ordinateur : contrastes, titres, repères, noms accessibles.
Le texte courant fait 16 px au minimum sur mobile, 17 px sur ordinateur.
