# Mesa de cartas: pruebas visuales

Página de prueba para comparar estéticas y animaciones del juego de cartas. No es el juego: es un lugar para ver cómo quedan las cartas moviéndose sobre la mesa.

## Qué se puede probar

- **Cámara:** vista cenital, tres cuartos y primera persona (sentado a la mesa), más una inclinación libre.
- **Ambientaciones:** paño clásico, taberna de madera, moderno oscuro, pergamino y nocturno.
- **Cartas:** la forma del juego (banda de color arriba, título, texto y costo en un círculo), baraja francesa o española, y varias proporciones.
- **Tablero de islas:** un archipiélago propio de 11 islas, cada una con su palo, lugares para construir y conexiones limitadas. Las islas se unen por puentes (los usa cualquiera) y por rutas de barco con muelles, que son del Gremio del Río: las demás facciones solo pasan si alquilan el barco y le pagan una moneda. Tiene pista de puntos de 0 a 30, fichas y peones que se mueven de isla en isla (o navegan por la ruta) y dados.
- **Vista Tablero:** el tablero solo, sin mesa, lo más grande posible. Se puede acercar, alejar y arrastrar, y agregar, mover o quitar piezas de cada facción: guerreros, peones, edificios (en los cuadraditos de cada isla) y fichas. Los espacios de agua encerrados entre puentes y rutas son bajíos marcados de la A a la G; solo el Errante entra ahí.
- **Turno como en el juego:** empezar con 3 cartas, robar al final del turno (1 más extras por edificios, máximo 5 en mano y el resto al descarte), gastar una carta, fabricar un objeto (la carta queda junto al tablero de facción) y emboscada en un combate sobre una isla. Hay un botón para ver un turno completo.
- **Vista Partida:** la pantalla de juego con todo junto. Arriba el tablero grande y debajo tu mano (elegís una carta y la fabricás o la gastás, o robás). Abajo de las cartas hay un resumen corto: ronda y fase del turno, tus puntos y tu progreso, mazo, descarte y puntos en juego, y los rivales. El botón "Ver todo" abre los paneles completos, con el mismo aspecto que las Pantallas: tu facción (progreso con costo y puntos, puestos, líderes, reserva y seguidores), la mesa (con la tabla de facciones) y lo que cada uno tiene en juego, con los objetos sin fabricar.
  Tiene aire de barco: cubierta de tablones oscuros, del tono del marco del tablero, y los datos en carteles de pergamino clavados encima, con íconos de timón (pasar de fase), cofre (mazo), brújula (ronda) y doblones (puntos). El tablero queda fijo, entero y plano (no se arrastra ni se acerca; eso queda en la vista Tablero). A los costados hay dos columnas: a la izquierda el mazo (tocarlo roba) y a la derecha el descarte, como pilas de cartas. En pantallas de 1400 px o más, debajo del mazo van los paneles de tu facción y de lo que hay en juego, y debajo del descarte el de la mesa, así todo entra en una pantalla sin scroll; en pantallas más chicas esos paneles se abren con "Ver todo". Las cartas de la mano están en abanico, en 3D, apoyadas sobre los tablones.
- **Tablero cenital y nítido:** en las vistas Tablero y Partida el tablero se ve siempre desde arriba, sin inclinación, y se dibuja plano (sin efectos 3D) para que el navegador lo muestre a la resolución real de la pantalla. El dibujo es de ilustración: costas y árboles con contorno, rompiente blanca alrededor de cada isla, olas definidas y el nombre de cada isla en un cartel. Sin ruido ni desenfoque.
- **Modo En juego:** el botón de arriba a la derecha pone la página a pantalla completa sin los controles: desde la Mesa 3D muestra la mesa, y desde las otras vistas, la pantalla de Partida, para ver cómo queda en el tamaño real de la pantalla. Se sale con el mismo botón o con Esc.
- **Panel que se esconde:** en compu, el panel de la derecha se corre cuando sacás el cursor y vuelve al llevarlo al borde derecho o al tocar la pestañita. Con "Fijar panel" queda siempre a la vista.
- **Pantallas:** armar la partida, panel de facción con su pista de progreso, resumen de la mesa y la mano, todas interactivas.
- **Estilos de interfaz:** plano (como hoy), iPhone / Mac con botones en relieve, juego de mesa (papel y madera) y vidrio oscuro.
- **Animaciones:** repartir, jugar una carta (vuela, gira y cae con rebote y sombra), el rival juega y la carta se da vuelta en el aire, recoger la baza, barajar, y una demo automática.
- **Estilo de movimiento:** con rebote, suave, arcade o seco, y control de velocidad.
- **Sonidos** sintetizados en el navegador, sin archivos.

Tocá una carta de tu mano para jugarla. En el tablero, tocá una pieza y después una isla.

## Cómo está hecho

- HTML, CSS y JavaScript sin compilación.
- [GSAP](https://gsap.com/) para las animaciones (cargado desde cdnjs).
- La mesa es un plano 3D con CSS (`perspective` + `rotateX`); las cartas viven en coordenadas de la mesa, así que las mismas animaciones funcionan en cualquier vista.
- Cada carta tiene dos capas: `.card` (posición, altura y "pararse" hacia la cámara) y `.inner` (giro sobre la mesa y dar vuelta).

Para verla localmente, abrí `index.html` en el navegador o serví la carpeta con cualquier servidor estático.

## Nota

Los nombres de cartas, facciones y objetos son de relleno, solo para ver cómo queda la estética.
