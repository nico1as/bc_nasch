# bc_nasch — Transaction brute Bitcoin

[Ouvrir la vue classique](https://nico1as.github.io/bc_nasch/)

Saisir un TXID ou une adresse publique pour lire une transaction Bitcoin. Aucune transaction de démonstration ne se charge automatiquement. La vue classique affiche deux colonnes, l’hexadécimal à gauche et l’ASCII à droite. En marge, la position du premier octet est exprimée en hexadécimal. Les transactions sont présentées sur 16 octets par ligne ou 8 sur mobile.

Un point médian représente tout octet hors de l’ASCII imprimable (0x20 à 0x7E). La légende affiche le texte en UTF-8, le montant et l’adresse du destinataire. Une sélection colorée donne accès au détail des octets.

## Préparer un message

Le formulaire de brouillon encode localement le texte en UTF-8 et affiche le script OP_RETURN avec son préfixe. Pour un brouillon, la première ligne isole le préfixe et les suivantes regroupent les mots autant que possible, sans modifier les octets. L’indication ASCII confirme que chaque octet du message est directement lisible. Le formulaire ne crée ni transaction ni paiement. Le texte est inclus dans le fragment `#message=...` du lien et reste visible à quiconque possède ce lien. Il peut aussi rester dans l’historique du navigateur. Le brouillon ne déclenche aucune requête aux explorateurs et ne modifie aucun enregistrement Bitcoin.

## Lire les couleurs

Cliquer sur un élément de la légende ou sur un passage coloré pour afficher son décodage. Cliquer à nouveau pour le refermer. Le montant reste surligné, même si les huit octets sont à cheval sur deux lignes.

- **Orange** pour les données poussées dans OP_RETURN. Le texte est décodé en UTF-8 quand il est lisible.
- **Vert** pour les huit octets de chaque montant hors OP_RETURN, en satoshis et en ordre little-endian. Si plusieurs sorties existent, sélectionner la bonne adresse pour exclure la monnaie rendue.
- **Bleu** pour les données du script identifiant la destination. Selon le type de sortie, il peut s’agir d’une empreinte de clé publique, d’une empreinte de script ou d’une clé de sortie Taproot. L’adresse complète et le montant portent le même numéro de sortie. Le navigateur recalcule les adresses SegWit (Bech32 ou Bech32m) et, avec Web Crypto, les adresses P2PKH et P2SH (Base58Check). En cas de divergence avec une adresse de l’explorateur, il rejette cette réponse et essaie la source de secours si elle est disponible.

Sur l’exemple de Noël, la sortie #1 contient `b20b000000000000` (2 994 sats, soit 0,00002994 BTC). L’empreinte en bleu `1386af4464dcce7ff671f7380bf8ecebd53fa774` donne l’adresse `bc1qzwr273rymn88lan37uuqh78va02nlfm5ad4h6s`. La transaction contient cette empreinte sous forme binaire. Les explorateurs affichent son encodage Bech32 avec le préfixe et la somme de contrôle.

En présence de plusieurs sorties, le sélecteur conserve l’adresse choisie dans le lien, y compris au rechargement. La légende affiche les huit octets en un seul groupe uniquement quand il s’agit d’une sortie unique.

**Hex seul** affiche la séquence hexadécimale continue et permet de l’imprimer sans légende ni QR code. **Copier** récupère les octets complets en hexadécimal. Par défaut, la vue annotée des très grandes transactions présente d’abord les 16 384 premiers octets. Un bouton affiche la suite.

## Liens directs

Les liens partagés utilisent un fragment (#) pour que les paramètres ne soient pas inclus dans la requête HTTP adressée à l’hébergeur. La syntaxe avec ? reste acceptée.
- `#tx=<TXID>` : transaction (total des sorties ordinaires, qui peut inclure la monnaie rendue).
- `#tx=<TXID>&address=<ADRESSE>` : montant exact envoyé à cette adresse.
- `#address=<ADRESSE>` : historique de cette adresse ; la page privilégie une transaction avec OP_RETURN dans la liste chargée.

## Données

La page consulte en HTTPS les endpoints de mempool.space, puis Blockstream Esplora en secours. Aucun serveur intermédiaire, aucune bibliothèque externe, aucun stockage de clés ou de secrets. L'explorateur interrogé voit l'adresse/TXID recherché.

Elle compare chaque sortie de l'API avec la transaction brute, et recalcule localement le TXID en SHA256d (hors witness pour SegWit) lorsque Web Crypto est disponible. La confirmation et l'horodatage proviennent de l'explorateur, et ne constituent pas une validation complète par un nœud Bitcoin local. Les montants affichés correspondent à des sorties historiques, pas nécessairement à un solde non dépensé.

Le site signale les erreurs des explorateurs en cas de données indisponibles.

## Pour le cadeau SATSCARD

Financer un emplacement scellé de la carte par une transaction intégrant un OP_RETURN ; garder le TXID et son adresse publique. La page ne crée ni ne signe de transaction. Ne jamais saisir de clé privée, phrase de récupération, code CVC ou autre secret.

Sur le site hébergé, sélectionner l’adresse de réception dans les sorties pour éviter de compter la monnaie rendue. Le navigateur génère le QR code du lien localement. Le bouton **Télécharger le QR code** enregistre un PNG. En vue annotée, **Imprimer / PDF** inclut le QR code. L'impression contient tous les octets de la transaction (les transactions très volumineuses peuvent occuper plusieurs pages). Le NFC d'origine de la carte n'est pas modifié ; un QR code sur l'enveloppe pointant vers le lien généré peut ouvrir directement cette page.

## Tests locaux

Exécuter `node test.mjs` avec Node.js 20 ou plus récent. Les tests hors ligne couvrent la transaction publique de Noël, les transactions à plusieurs sorties, les adresses standard, le rejet d’une adresse incohérente et un vecteur de référence QR.
