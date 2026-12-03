# Teufel Raumfeld

Steuern Sie Ihre Teufel-Raumfeld-Multiroom-Lautsprecher aus Gladys, über Ihr lokales Netzwerk. Jeder Raum wird zu einem Musikplayer.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Teufel Raumfeld** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und geben Sie die **Adresse des Raumfeld-Hosts** ein: der Connector oder der Lautsprecher, der als Host dient (IP-Adresse oder Name, Port 47365 wird verwendet). Stellen Sie optional das Aktualisierungsintervall ein (standardmäßig 15 s). Speichern Sie und nutzen Sie **Verbindung testen**: Es zählt die gefundenen Räume. Alles bleibt in Ihrem lokalen Netzwerk, ein Konto ist nicht nötig.

## Verwendung

Öffnen Sie den Tab **Erkennung**: Jeder Raumfeld-Raum erscheint als Musikplayer mit Lautstärke, Stumm, Wiedergabestatus, Tasten für vorherigen/nächsten Titel sowie aktuellem Titel, Künstler, Album, Cover, Dauer und Position. Fügen Sie die gewünschten Räume hinzu. Lautstärke und Stumm gelten pro Raum; Wiedergabe, Pause, vorheriger und nächster Titel wirken auf die Zone des Raums. Ein Raum ohne Zone spielt nichts und lehnt diese Befehle ab.

## Szenen und Dashboards

**Auslöser**: _Wiedergabestatus geändert_ (Filter nach Raum und neuem Status) und _Titel gewechselt_ (Variablen: Raum, Titel, Künstler, Album). Sie lösen nur bei einer Änderung aus, nie beim ersten Lesen.

**Aktionen**: _Lautstärke eines Raums einstellen_, _Wiedergabe eines Raums steuern_ (Wiedergabe, Pause, nächster, vorheriger) und _Alle Räume pausieren_.

**Widget**: _Raumfeld-Räume_ zeigt, was jeder Raum spielt, und bietet eine Schaltfläche zum Pausieren aller Räume.

## Hilfe

Die Räume antworten nicht? Prüfen Sie die Host-Adresse, ob der Host eingeschaltet und vom Gladys-Rechner erreichbar ist (die Integration kann keine Multicast-Erkennung nutzen). Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-teufel-raumfeld/issues).
