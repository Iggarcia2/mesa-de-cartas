# Mesa de cartas: pruebas visuales

Página de prueba para comparar estéticas y animaciones del juego de cartas. No es el juego: es un lugar para ver cómo quedan las cartas moviéndose sobre la mesa.

## Qué se puede probar

- **Cámara:** vista cenital, tres cuartos y primera persona (sentado a la mesa), más una inclinación libre.
- **Ambientaciones:** paño clásico, taberna de madera, moderno oscuro, pergamino y nocturno.
- **Cartas:** baraja francesa o española, y cuatro formas (póker, española, tarot, casi cuadrada).
- **Animaciones:** repartir, jugar una carta (vuela, gira y cae con rebote y sombra), el rival juega y la carta se da vuelta en el aire, recoger la baza, barajar, y una demo automática.
- **Estilo de movimiento:** con rebote, suave, arcade o seco, y control de velocidad.
- **Sonidos** sintetizados en el navegador, sin archivos.

Tocá una carta de tu mano para jugarla.

## Cómo está hecho

- HTML, CSS y JavaScript sin compilación.
- [GSAP](https://gsap.com/) para las animaciones (cargado desde cdnjs).
- La mesa es un plano 3D con CSS (`perspective` + `rotateX`); las cartas viven en coordenadas de la mesa, así que las mismas animaciones funcionan en cualquier vista.
- Cada carta tiene dos capas: `.card` (posición, altura y "pararse" hacia la cámara) y `.inner` (giro sobre la mesa y dar vuelta).

Para verla localmente, abrí `index.html` en el navegador o serví la carpeta con cualquier servidor estático.

## Pendiente

La forma de las cartas es provisoria: falta ajustarla a la versión del compañero.
