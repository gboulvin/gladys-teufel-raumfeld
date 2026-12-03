# Teufel Raumfeld

Pilotez vos enceintes multiroom Teufel Raumfeld depuis Gladys, sur votre réseau local. Chaque pièce devient un lecteur de musique.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Teufel Raumfeld** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'**adresse de l'hôte Raumfeld** : le Connector, ou l'enceinte qui fait office d'hôte (adresse IP ou nom, le port 47365 est utilisé). Réglez si besoin l'intervalle de rafraîchissement (15 s par défaut). Enregistrez, puis utilisez **Tester la connexion** : elle compte les pièces trouvées. Tout reste sur votre réseau local, aucun compte n'est nécessaire.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque pièce Raumfeld apparaît comme un lecteur de musique, avec son volume, sa sourdine, son état de lecture, les boutons précédent/suivant et le titre, l'artiste, l'album, la pochette, la durée et la position en cours. Ajoutez les pièces voulues. Le volume et la sourdine sont propres à la pièce ; lecture, pause, précédent et suivant agissent sur la zone de la pièce. Une pièce hors zone ne joue rien et refuse ces commandes.

## Scènes et tableaux de bord

**Déclencheurs** : _État de lecture modifié_ (filtre par pièce et par nouvel état) et _Morceau changé_ (variables : pièce, titre, artiste, album). Ils se déclenchent sur un changement uniquement, jamais à la première lecture.

**Actions** : _Régler le volume d'une pièce_, _Contrôler la lecture d'une pièce_ (lecture, pause, suivant, précédent) et _Mettre toutes les pièces en pause_.

**Widget** : _Pièces Raumfeld_ montre ce que joue chaque pièce et propose un bouton pour tout mettre en pause.

## Aide

Les pièces ne répondent pas ? Vérifiez l'adresse de l'hôte, qu'il est allumé et joignable depuis la machine Gladys (l'intégration ne peut pas utiliser la découverte multicast). Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-teufel-raumfeld/issues).
