# bc_nasch — Une inscription Bitcoin

Page HTML autonome, en français, pour explorer un versement Bitcoin et imprimer un certificat avec le message OP_RETURN et la sérialisation brute de la transaction.

## Déploiement GitHub Pages

1. Créer le dépôt GitHub `bc_nasch`.
2. Ajouter `index.html` à la racine de la branche `main`.
3. Dans **Settings → Pages**, sélectionner **Deploy from a branch**, `main`, `/ (root)`, puis **Save**.
4. Utiliser l'URL GitHub Pages ainsi obtenue. Sur la page, rechercher le TXID ou l'adresse publique du cadeau, sélectionner le dépôt si nécessaire puis cliquer sur **Copier le lien**.

Les liens partagés utilisent un fragment (#) pour que les paramètres ne soient pas inclus dans la requête HTTP adressée à l’hébergeur. La syntaxe avec ? reste acceptée.
- `#tx=<TXID>` : transaction (total des sorties ordinaires, qui peut inclure la monnaie rendue).
- `#tx=<TXID>&address=<ADRESSE>` : montant exact envoyé à cette adresse.
- `#address=<ADRESSE>` : historique de cette adresse ; la page privilégie une transaction avec OP_RETURN dans la liste chargée.

## Données

La page consulte en HTTPS les endpoints de mempool.space, puis Blockstream Esplora en secours. Aucun serveur intermédiaire, aucune bibliothèque externe, aucun stockage de clés ou de secrets. L'explorateur interrogé voit l'adresse/TXID recherché.

Elle compare chaque sortie de l'API avec la transaction brute, et recalcule localement le TXID en SHA256d (hors witness pour SegWit) lorsque Web Crypto est disponible. La confirmation et l'horodatage proviennent de l'explorateur, et ne constituent pas une validation complète par un nœud Bitcoin local. Les montants affichés correspondent à des sorties historiques, pas nécessairement à un solde non dépensé.

Le bouton Exemple réel recherche la transaction publique contenant « Merry Christmas! » documentée par https://ra0.org/op-return/144a014b96a7c359320ffbf01879c621d28a5a5a49eea040b9e4f2d6b3ba5916/0 . Elle n'a rien à voir avec le cadeau personnel. Le site n'invente aucune donnée si les API sont indisponibles.

## Pour le cadeau SATSCARD

Financer un emplacement scellé de la carte par une transaction intégrant un OP_RETURN ; garder le TXID et son adresse publique. La page ne crée ni ne signe de transaction. Ne jamais saisir de clé privée, phrase de récupération, code CVC ou autre secret.

Sur le site hébergé, sélectionner l’adresse de réception dans les sorties pour éviter de compter la monnaie rendue. Le navigateur génère le QR code du lien localement. Le bouton **Télécharger le QR code** enregistre un PNG. Le bouton **Imprimer / PDF** inclut ce code sur le certificat. L'impression contient tous les octets de la transaction (les transactions très volumineuses peuvent occuper plusieurs pages). Le NFC d'origine de la carte n'est pas modifié ; un QR code sur l'enveloppe pointant vers le lien généré peut ouvrir directement cette page.

## Tests locaux

Exécuter `node test.mjs` avec Node.js 20 ou plus récent. Les tests utilisent des transactions synthétiques et un vecteur de référence QR hors ligne.
