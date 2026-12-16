# bc_nasch — Transaction brute Bitcoin

[Ouvrir la vue classique](https://nico1as.github.io/bc_nasch/)

Saisir un TXID ou une adresse publique pour lire une transaction Bitcoin. Aucune transaction de démonstration ne se charge automatiquement. La vue classique affiche deux colonnes, l’hexadécimal à gauche et l’ASCII à droite. En marge, la position du premier octet est exprimée en hexadécimal. Les transactions sont présentées sur 16 octets par ligne ou 8 sur mobile.

Un point médian représente tout octet hors de l’ASCII imprimable (0x20 à 0x7E). La légende affiche le texte en UTF-8, le montant et l’adresse du destinataire. Une sélection colorée donne accès au détail des octets.

## Préparer un message

Le formulaire affiche le texte, le montant prévu en satoshis et l’adresse publique de la carte (facultative, au format bc1q P2WPKH, 42 caractères). Il contrôle la somme de vérification de l’adresse et dérive le programme témoin localement. Seul le script OP_RETURN est proposé à la copie. Le site ne signe et ne diffuse aucune transaction.

La maquette montre un modèle non signé à une entrée et deux sorties, OP_RETURN puis SATSCARD. Les octets inconnus, dont la référence à la transaction précédente, sont marqués `??`. Le nombre, l’ordre et la position des champs pourront changer dans la transaction réelle. La recherche d’un TXID permet de lire la transaction effectivement publiée. Elle ne modifie aucun octet.

Pour les brouillons, les paramètres `message`, `sats` et `to` sont placés après le `#` dans le lien. Le texte, le montant et l’adresse sont visibles par quiconque possède ce lien ou le QR code, et peuvent rester dans l’historique du navigateur. Les brouillons ne contactent aucun explorateur. Un QR code est généré localement pour les liens ne dépassant pas 271 octets.

## Simulation complète

Coche « Simuler une transaction complète » et saisis un montant. Le mode `#message=...&sats=400000&sim=1` utilise une adresse d’exemple du [BIP 173](https://bips.dev/173/) au format testnet. L’entrée est fictive, son index de sortie est impossible et les données de témoin sont factices. Aucune signature n’est créée. Le TXID est l’empreinte calculée sur la sérialisation sans témoin de cet exemple. La page n’associe ce TXID à aucun bloc.

Les colonnes hexadécimale et ASCII, les surlignages et le bouton de copie exploitent les octets complets de la simulation. Son QR code et le bouton de partage ouvrent la vue en lecture seule. Aucun appel à un explorateur, aucune diffusion et aucun paiement. Les recherches réelles restent disponibles séparément par TXID ou adresse publique.

## Vue du destinataire

Les QR codes des simulations et des transactions réelles ouvrent la page en lecture seule avec `?r=1`. Le montant et l’adresse restent visibles au-dessus des octets. Le texte se découvre dans la colonne ASCII, sans en-tête de message ni formulaire de modification. Toucher les octets orange renforce le surlignage sans révéler le texte ailleurs.

Dans une simulation, le fragment `#s=...` encode le montant et le message en base64url pour éviter d’afficher le texte dans l’aperçu du lecteur de QR code. Il ne chiffre pas le message. Toute personne ayant le QR code peut lire les données. Un QR de transaction réelle pointe vers le TXID et, si elle a été sélectionnée, l’adresse publique.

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

Exécuter `node test.mjs` avec Node.js 20 ou plus récent. Les tests hors ligne couvrent la transaction publique de Noël, les transactions à plusieurs sorties, les adresses standard, le rejet d’une adresse incohérente et un vecteur de référence QR, les montants, la validation des adresses et la position des octets dans la maquette.
