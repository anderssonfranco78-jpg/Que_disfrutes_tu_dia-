# Sorpresa romántica interactiva

Página web estática, responsive y personalizable inspirada en el lenguaje visual del video de referencia. No reproduce el video ni sigue una animación lineal: la persona elige libremente entre la carta, las flores y la galería.

## Vista rápida

Abre `index.html` en Chrome, Safari o Firefox. Para probarla como un sitio real, también puedes iniciar un servidor local:

```bash
python -m http.server 8080
```

Después visita `http://localhost:8080`.

## Personalizar

Edita únicamente `config.js`:

- `personName`: nombre de la persona.
- `mainMessage`: texto de bienvenida.
- `specialDate`: fecha especial.
- `letter`: carta completa. Conserva los saltos de línea entre párrafos.
- `signature`: despedida de la carta.
- `flowerNotes`: cuatro mensajes alrededor del ramo.
- `photos`: ruta y descripción de cada imagen.
- `song`: ruta del audio.
- `colors`: paleta completa del sitio.

Para reemplazar las fotos, copia cuatro archivos en `assets/photos/` y actualiza sus rutas. Se recomiendan imágenes JPG o WebP, proporción 4:3 y entre 1200 y 1800 px de ancho.

Para cambiar la música, copia tu archivo en `assets/audio/` y cambia, por ejemplo:

```js
song: "assets/audio/nuestra-cancion.mp3",
```

La música solo puede comenzar después del primer toque debido a las reglas de reproducción automática de los navegadores móviles. Usa únicamente audio que tengas permiso de publicar.

## Estructura

```text
sorpresa-romantica/
├── index.html
├── style.css
├── script.js
├── config.js
├── README.md
└── assets/
    ├── favicon.svg
    ├── audio/
    │   └── tema-romantico.wav
    └── photos/
        ├── recuerdo-1.svg
        ├── recuerdo-2.svg
        ├── recuerdo-3.svg
        └── recuerdo-4.svg
```

## Publicar en GitHub Pages

### Opción web, sin usar terminal

1. Entra en [github.com/new](https://github.com/new) e inicia sesión.
2. Escribe un nombre, por ejemplo `sorpresa-para-sofia`, selecciona **Public** y pulsa **Create repository**.
3. En el repositorio, elige **Add file → Upload files**.
4. Arrastra **el contenido** de esta carpeta (incluyendo `assets`), no la carpeta contenedora. `index.html` debe quedar en la raíz del repositorio.
5. Pulsa **Commit changes**.
6. Abre **Settings → Pages**.
7. En **Build and deployment**, selecciona **Deploy from a branch**.
8. Elige la rama `main`, carpeta `/ (root)` y pulsa **Save**.
9. Espera uno o dos minutos. GitHub mostrará una dirección con este formato:

   `https://TU-USUARIO.github.io/sorpresa-para-sofia/`

### Opción con Git

Después de crear un repositorio vacío en GitHub, ejecuta dentro de esta carpeta:

```bash
git init
git add .
git commit -m "Crear sorpresa interactiva"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/sorpresa-para-sofia.git
git push -u origin main
```

Activa Pages siguiendo los pasos 6–9 de la opción anterior.

## Compartir por WhatsApp

1. Abre el enlace público en tu teléfono y comprueba fotos, texto y música.
2. Pega el enlace en el chat de WhatsApp.
3. Añade un mensaje breve, por ejemplo: “Preparé algo para ti. Ábrelo con sonido ♥”.
4. Si WhatsApp conserva una vista previa antigua, agrega temporalmente `?v=2` al final del enlace.

## Compatibilidad y rendimiento

- HTML, CSS y JavaScript puros; no requiere dependencias ni proceso de compilación.
- Adaptado a Chrome, Safari/iPhone y navegadores Android modernos.
- Usa `transform` y `opacity` para las microinteracciones y respeta `prefers-reduced-motion`.
- Las fotos se cargan desde archivos locales del proyecto y funcionan en GitHub Pages.
