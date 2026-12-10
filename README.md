# WEBYA NFC — Boutique en ligne

**WE MAKE IT SIMPLE.** Une boutique en ligne en français et en arabe (darija) qui vend 2 produits :

| Produit | Couleur | Prix |
|---|---|---|
| Bracelet NFC | Noir simple | 200 MAD |
| Carte NFC | Noir | 200 MAD |

- **Livraison :** 0 DH, avec la mention « Delivery depends on the city / Livraison selon la ville / التوصيل حسب المدينة ». Le prix de la livraison est fixé avec le client sur WhatsApp.
- **Commande :** le client indique son nom, son téléphone, sa ville et son adresse, puis choisit ses produits et quantités. Le site prépare un message WhatsApp avec tout le détail.
- **Paiement :** à la livraison (Cash on Delivery).
- **Langue :** un bouton **Français / العربية** en haut de la page traduit tout le site. En arabe, la page s'affiche de droite à gauche.

## Lancer le site

Il faut Node.js 18 ou plus récent.

```bash
npm install
ADMIN_PASSWORD='votre-mot-de-passe' npm start
```

- Boutique : http://localhost:3000
- Admin : http://localhost:3000/admin (utilisateur : `admin`)

Si vous ne donnez pas de `ADMIN_PASSWORD`, un mot de passe aléatoire est créé et affiché une seule fois dans la console. Vous pouvez le changer ensuite dans **Admin → Sécurité**.

## Administration (/admin)

- **Commandes :** voir toutes les commandes, les rechercher, changer leur statut (Nouvelle, Confirmée, Expédiée, Livrée, Annulée) et écrire au client sur WhatsApp.
- **Produits :** changer le prix et les photos (ajouter, supprimer, changer l'ordre).
- **Numéro WhatsApp :** choisir le numéro qui reçoit les commandes, 0612455022 ou 0772711685.
- **Sécurité :** changer le mot de passe.

## Hébergement

Il faut un hébergement qui fait tourner Node.js, par exemple un VPS, Render ou Railway. En production, utilisez le HTTPS et ajoutez `NODE_ENV=production`.

**Sauvegardez régulièrement** les dossiers `data/` (commandes et prix) et `uploads/` (photos).
