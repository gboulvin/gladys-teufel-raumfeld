# Teufel Raumfeld

Controle sus altavoces multiroom Teufel Raumfeld desde Gladys, en su red local. Cada habitación se convierte en un reproductor de música.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Teufel Raumfeld** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** e introduzca la **dirección del host Raumfeld**: el Connector o el altavoz que actúa como host (dirección IP o nombre, se usa el puerto 47365). Si lo desea, ajuste el intervalo de actualización (15 s por defecto). Guarde y use **Probar la conexión**: cuenta las habitaciones encontradas. Todo permanece en su red local, no se necesita ninguna cuenta.

## Uso

Abra la pestaña **Descubrimiento**: cada habitación Raumfeld aparece como un reproductor de música con su volumen, silencio, estado de reproducción, botones anterior/siguiente y el título, artista, álbum, carátula, duración y posición actuales. Añada las habitaciones que quiera. El volumen y el silencio son por habitación; reproducir, pausar, anterior y siguiente actúan sobre la zona de la habitación. Una habitación sin zona no reproduce nada y rechaza estos comandos.

## Escenas y paneles

**Disparadores**: _Estado de reproducción cambiado_ (filtro por habitación y nuevo estado) y _Pista cambiada_ (variables: habitación, título, artista, álbum). Se disparan solo ante un cambio, nunca en la primera lectura.

**Acciones**: _Ajustar el volumen de una habitación_, _Controlar la reproducción de una habitación_ (reproducir, pausar, siguiente, anterior) y _Pausar todas las habitaciones_.

**Widget**: _Habitaciones Raumfeld_ muestra lo que reproduce cada habitación y ofrece un botón para pausarlo todo.

## Ayuda

¿Las habitaciones no responden? Compruebe la dirección del host, que esté encendido y accesible desde la máquina de Gladys (la integración no puede usar el descubrimiento multicast). ¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-teufel-raumfeld/issues).
