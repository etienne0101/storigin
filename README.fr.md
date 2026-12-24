# Storigin

Exportez votre arbre généalogique. Recevez un atlas illustré de vos ancêtres.

[English version](README.md)

![La carte d'une famille en 1870, avec le parcours d'une aïeule et sa fiche](docs/images/person.webp)

Storigin lit l'export de votre site ou de votre logiciel de généalogie et en fait un site complet, sur votre ordinateur :

- **La carte** : relief gravé, frontières de l'époque, et chaque déplacement de chaque ancêtre au fil d'une règle des années.
- **Lignée, vies, métiers, chiffres** : l'éventail, qui vivait en même temps, ce qu'ils faisaient, combien de temps ils ont vécu, jusqu'où ils allaient se marier.
- **Les lieux** : Wikipédia, une image, et les traces de la famille.
- **Le temps qu'il faisait à leur naissance** : relevé tout près, recalculé, ou seulement la saison, et c'est toujours précisé.
- **Les célébrités** : les ancêtres qui ont une fiche Wikidata, et les gens connus nés dans les mêmes communes.
- **Les documents** : vos actes et vos photos, rattachés aux bonnes personnes.
- **Les livrets** : un petit livre à feuilleter par ancêtre, par lieu, par côté de la famille.

Les personnes vivantes sont retirées avant tout affichage. Il n'y a ni serveur, ni compte à créer.

Toutes les personnes visibles sur les images sont inventées.

## Commencer

Il faut [Node.js](https://nodejs.org) 22 ou plus récent. Téléchargez ce dépôt (bouton vert **Code**, puis **Download ZIP**, et décompressez), ouvrez un terminal dans son dossier, puis lancez :

```bash
npm install
```

```bash
npm start
```

Votre navigateur s'ouvre sur une page où déposer vos fichiers. Vous pouvez d'abord essayer avec une famille inventée. Le choix de la langue est en haut de la page.

Trois modes d'emploi sont possibles, et se combinent.

## Mode 1. Votre export, et rien d'autre

**Depuis Geneanet**

1. Ouvrez la [page d'export de votre arbre](https://gw.geneanet.org/my-tree/operations/export) (*Menu*, *Exporter & Restaurer*, *Exports et sauvegardes*), cochez *Mon arbre en ligne* et téléchargez le fichier GEDCOM.
2. Geneanet livre les images à part. Depuis le tableau de bord de votre compte, téléchargez tous vos documents : ils arrivent en un ou plusieurs zips, souvent nommés `…_media_images_1.zip`.
3. Déposez le tout sur la page, d'un seul coup, sans rien décompresser.

**Depuis un autre logiciel.** Gramps, Heredis, MyHeritage, Ancestry, Family Tree Maker, RootsMagic, webtrees et la plupart des autres savent écrire un fichier GEDCOM. Déposez-le avec le dossier ou le zip de ses médias.

L'atlas d'un petit arbre apparaît en quelques secondes. Wikipédia et la météo arrivent pendant que vous lisez. Pour un grand arbre, la première fois peut prendre de longues minutes, car les bases publiques limitent la cadence.

L'**Atelier** sert à finir à la main :

- les fichiers rattachés à personne, avec des propositions ;
- les lieux introuvables ;
- les dates impossibles ;
- la personne au pied de l'arbre, le titre, les réglages de confidentialité.

Vos corrections sont rangées à côté de l'export : elles s'appliquent de nouveau quand vous en importez un plus récent.

**Télécharger mon atlas** vous donne un zip. Ouvrez son `index.html`, ou [mettez-le en ligne](docs/HOSTING.md) (en anglais).

Sans navigateur, posez vos fichiers dans `sources/` et lancez la commande suivante. Le site est écrit dans `out/`.

```bash
npm run atlas -- --lang fr
```

### Comment une image trouve sa personne

De la preuve la plus forte à la plus faible :

1. ce que vous avez indiqué ;
2. l'heure du fichier dans l'archive Geneanet, qui correspond à un repère du GEDCOM ;
3. le chemin ou le numéro de dépôt écrit dans le GEDCOM ;
4. le nom, l'année et le type d'acte dans le nom du fichier (`Duvallon Marie naissance 1858.jpg`).

En cas de doute, rien n'est rattaché en silence : le fichier attend dans l'Atelier.

## Mode 2. Avec une IA qui travaille pour vous

Dans l'atlas, choisissez **Atelier**, puis **Demander de l'aide à une IA**. Choisissez **Claude, ChatGPT, Gemini ou Mistral** et collez votre clé API.

Elle cherche les lieux manquants, propose qui figure sur une image, interroge les dates impossibles, vérifie un fait sur Wikipédia et vous aide à écrire l'histoire d'un ancêtre. Elle propose seulement : vous acceptez ou refusez chaque changement.

- La clé va directement de votre navigateur au fournisseur choisi. Elle est oubliée à la fermeture de la page, sauf si vous cochez la case pour la garder. Ne la cochez jamais sur un ordinateur partagé.
- Le fournisseur vous facture directement. Il reçoit ce que vous écrivez et les parties de l'atlas que l'assistant lit. Les personnes vivantes n'y sont pas, elles ne sont donc pas envoyées.
- Claude Opus 5.6, choisi par défaut pour Claude, impose une conservation des données de 30 jours chez le fournisseur. Vous pouvez prendre un autre modèle dans la liste.

Une clé API n'est pas un abonnement à ChatGPT ou à Claude : elle se crée sur le site pour développeurs du fournisseur, et l'usage est payé à part.

## Mode 3. Les prompts seulement

Vous avez déjà un site, ou vous voulez refaire celui-ci à votre façon ? Toute la méthode est écrite pour les agents de code (Claude Code, Codex, Cursor, Gemini CLI et d'autres). Les prompts sont en anglais, mais vous pouvez parler français à votre agent.

| Vous voulez | Donnez à votre agent |
|---|---|
| Adapter ce dépôt | le dépôt, qu'il lit grâce à [AGENTS.md](AGENTS.md), et votre demande |
| Améliorer un site que vous avez déjà | [prompts/adapt.md](prompts/adapt.md) |
| Refaire le même atlas à partir de rien | [prompts/rebuild.md](prompts/rebuild.md) |
| Coller un seul fichier dans une conversation | [prompts/all-in-one.md](prompts/all-in-one.md) |

Les guides se lisent aussi pour eux-mêmes : [méthode](prompts/guides/method.md), [sources](prompts/guides/sources.md), [pièges](prompts/guides/pitfalls.md), [design](prompts/guides/design.md), [vie privée](prompts/guides/privacy.md).

## Vie privée

- **Vos fichiers restent dans votre navigateur**, ou sur votre ordinateur avec la version en ligne de commande.
- **Ce qui sort :** des noms de lieux, des coordonnées et des dates, vers des bases publiques. Jamais un nom de personne. Pour retrouver un ancêtre sur Wikidata, Storigin demande qui est né et mort tels jours, et compare les noms chez vous.
- **Personnes vivantes :** toute personne sans décès connu née il y a moins de 111 ans, ou dont les dates ne peuvent pas être estimées. Elle devient « Vivant », sans nom, et son nom est aussi retiré des notes des autres. Les actes d'état civil attendent 25 ans après un décès.
- **Si vous copiez ce dépôt pour publier votre version**, `.gitignore` écarte déjà les exports, les images et les atlas. `npm run check:privacy` vérifie une seconde fois.

Un logiciel peut laisser passer quelque chose, comme un surnom dans une note. Relisez votre atlas avant de le partager.

## Ce qu'il ne fait pas

- Il n'invente rien : une date inconnue est estimée et dessinée comme telle, un fait inconnu reste inconnu.
- Il ne fouille pas les archives à votre place, et ne relie jamais votre arbre à une célébrité sur la seule foi d'un nom.
- Avant 1940, les stations météo couvrent surtout l'Europe et l'Amérique du Nord. Les saisons reconstituées ne couvrent que l'Europe.

C'est une première version. Elle a été essayée sur des arbres inventés, écrits à la manière de Geneanet et d'autres logiciels, jusqu'à 10 000 personnes. Si votre export la fait trébucher, [ouvrez un ticket](https://github.com/etienne0101/storigin/issues) avec un exemple inventé, jamais avec votre propre fichier.

## Licence

Le code est sous [licence Apache 2.0](LICENSE). Les données et les images gardent leur propre licence, indiquée sur la page **Sources** de l'atlas : laissez cette page dans ce que vous publiez. Storigin n'est lié ni à Geneanet, ni à aucun des logiciels cités.
