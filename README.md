<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/images/logo/dark-flix.svg">
    <img src="public/images/logo/dark-flix-light.svg" alt="DarkFlix" width="280">
  </picture>

  <h1>DarkFlix</h1>

  <p>Catálogo multimedia con Angular 22, diseño cinematográfico y experiencia personalizada.</p>

  [Demo en producción](https://darkflix.dpdns.org/) · [Arquitectura](ARCHITECTURE.md) · [Reportar un problema](https://github.com/JoseVale99/dark-flix/issues)

  [![Angular](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
  [![GitHub stars](https://img.shields.io/github/stars/JoseVale99/dark-flix?logo=github&color=DA2549)](https://github.com/JoseVale99/dark-flix)
</div>

![Portada de DarkFlix con carrusel de títulos destacados y catálogo de películas](docs/screenshots/home.jpg)

## Descripción

DarkFlix es una aplicación web experimental que explora cómo construir una interfaz multimedia rápida y adaptable sobre una API REST de WordPress existente. El proyecto es una SPA headless: no requiere un backend propio para gestionar el catálogo y conserva las preferencias del usuario en el navegador.

La aplicación está diseñada para escritorio y móvil, con navegación en español e inglés, temas claro y oscuro y una arquitectura que separa la interfaz, el estado y el acceso a datos.

## Características

| Área | Funcionalidad |
| --- | --- |
| Portada | Carrusel de destacados con rotación automática, pausa, navegación manual y gestos táctiles. Imágenes adaptables y tráilers bajo demanda. |
| Catálogo | Películas, series y animes, filtros por género, país y año, paginación y búsqueda global. |
| Detalles | Fichas con imágenes panorámicas, información del título, reparto, temporadas, episodios y contenido relacionado. |
| Perfiles | Hasta cuatro perfiles locales con 16 avatares ilustrados y colores personalizables. Favoritos e historial independientes. |
| Continuar viendo | Marcadores de reproducción por película o episodio, con recuperación de posición en reproductores compatibles. |
| Apariencia | Modo claro y oscuro persistente, logo animado, navegación responsive e interfaz bilingüe. |
| PWA | Instalación como aplicación web, caché de recursos y consulta de contenido previamente almacenado sin conexión. |
| Comunidad | Enlace al repositorio y contador de estrellas actualizado desde la API pública de GitHub, sin credenciales. |

El progreso automático depende de las capacidades del reproductor. Cuando un iframe externo no expone su posición de reproducción, DarkFlix permite guardar el minuto manualmente. El contenido de terceros requiere conexión y su disponibilidad depende de los proveedores.

## Arquitectura

```mermaid
flowchart LR
    UI["Interfaz Angular<br/>Features y componentes"] --> State["Signals y RxJS<br/>Estado reactivo"]
    State --> Services["Servicios y adaptadores<br/>de datos"]
    Services --> HTTP["HttpClient<br/>Interceptors"]
    HTTP --> API["API REST externa"]
    State --> Storage["localStorage<br/>Perfiles y preferencias"]
    HTTP --> SW["Service Worker<br/>Caché PWA"]
```

La arquitectura organiza las responsabilidades en tres áreas:

- **Core:** servicios, modelos, acceso a la API, internacionalización, guards e interceptores.
- **Features:** vistas cargadas bajo demanda para inicio, catálogo, búsqueda, perfiles, favoritos y detalles.
- **Shared:** componentes, directivas y pipes reutilizables.

El estado se gestiona mediante Signals y RxJS, con detección de cambios zoneless y componentes standalone. Los perfiles almacenan sus datos de forma independiente con identificadores locales; no representan cuentas autenticadas ni sincronizadas entre dispositivos.

### Rendimiento

- Carga diferida de rutas y de imágenes mediante `IntersectionObserver`.
- Uso de imágenes responsivas con alternativas de mayor resolución cuando el proveedor las ofrece.
- Los reproductores y tráilers se inicializan bajo demanda, sin reproducción automática al entrar.
- Caché HTTP con vigencias diferenciadas para el catálogo y las fichas.
- Animaciones CSS sobre transformación y opacidad, con soporte para preferencias de movimiento reducido.
- Restauración del tema antes del primer render para reducir parpadeos.
- Una consulta de estrellas por sesión, con caché local de 30 minutos y conservación del último contador válido ante errores.

Consulta [ARCHITECTURE.md](ARCHITECTURE.md) para más contexto sobre la organización del código.

El respaldo JSON de perfiles y progreso funciona localmente. La integración opcional con Google Drive requiere configurar un cliente OAuth; consulta [la guía de respaldos](docs/profile-backups.md).

## Stack tecnológico

| Área | Tecnología |
| --- | --- |
| Framework | Angular 22, standalone, Signals y detección de cambios zoneless |
| Lenguaje | TypeScript 6 |
| Estilos | Tailwind CSS 4 y PostCSS |
| Reactividad | Signals y RxJS 7.8 |
| Navegación | Angular Router, rutas lazy-loaded y guards |
| HTTP | HttpClient, Fetch e interceptores funcionales |
| Persistencia | localStorage y Angular Service Worker |
| Pruebas | Vitest, jsdom y fast-check |
| Compilación | Angular CLI y esbuild |

La interfaz utiliza utilidades de Tailwind y tokens compartidos en `src/styles.css`. No depende de frameworks de componentes externos.

## Inicio rápido

### Requisitos

- Node.js 22.22.3 o superior de la rama 22, Node.js 24.15.0 o superior de la rama 24, o Node.js 26 o superior.
- npm 10 o posterior.

Estas versiones corresponden a los requisitos del Angular CLI instalado en el proyecto.

```bash
git clone https://github.com/JoseVale99/dark-flix.git
cd dark-flix
npm ci
```

### Configuración local

La configuración de desarrollo utiliza los reemplazos de archivos de Angular. Crea `src/environments/environment.development.ts` en tu equipo:

```ts
export const environment = {
  production: false,
  apiBaseUrl: '/wp-api/v1',
};
```

El archivo `proxy.conf.json` contiene las rutas de desarrollo para los servicios externos. Mantén las configuraciones privadas y cualquier credencial fuera del repositorio.

Inicia el servidor:

```bash
npm start
```

Abre [http://localhost:4200](http://localhost:4200).

## Comandos

| Comando | Descripción |
| --- | --- |
| `npm start` | Servidor local de desarrollo. |
| `npm run build` | Compilación de producción. |
| `npm run watch` | Compilación de desarrollo con observación de cambios. |
| `npm test -- --watch=false` | Ejecuta la suite de pruebas una vez. |
| `npm test` | Ejecuta las pruebas en el modo configurado por Angular CLI. |

## Estructura del proyecto

```text
dark-flix/
├── docs/
│   └── screenshots/          # Capturas de la aplicación
├── public/
│   ├── images/               # Marca y avatares vectoriales
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── api/
│   │   │   ├── guards/
│   │   │   ├── i18n/
│   │   │   ├── interceptors/
│   │   │   ├── models/
│   │   │   └── services/
│   │   ├── features/
│   │   │   ├── browse/
│   │   │   ├── catalog/
│   │   │   ├── movie/
│   │   │   ├── my-list/
│   │   │   ├── profiles/
│   │   │   └── search/
│   │   └── shared/
│   │       ├── components/
│   │       ├── directives/
│   │       └── pipes/
│   ├── environments/
│   └── styles.css
├── ARCHITECTURE.md
├── angular.json
├── ngsw-config.json
├── proxy.conf.json
├── vercel.json
└── package.json
```

## Pruebas

```bash
npm test -- --watch=false
npm run build
```

La versión actual pasó 70 pruebas en 23 archivos. La cobertura incluye servicios de reproducción, persistencia de temas, avatares, acceso a datos, caché HTTP, navegación del carrusel, logo y consulta de estrellas de GitHub.

## Despliegue

La aplicación está publicada en [darkflix.dpdns.org](https://darkflix.dpdns.org/).

```bash
npm run build
```

El resultado se genera en `dist/dark-flix/browser/`. Para desplegar la SPA en un hosting estático, configura las rutas de la API y el fallback a `index.html`. El proyecto incluye `vercel.json` para Vercel. El Service Worker se habilita en producción.

## Próximos pasos

- Mejorar la cobertura de pruebas de extremo a extremo.
- Auditar la accesibilidad de los flujos principales.
- Evaluar alternativas de reproducción con interfaces documentadas y verificables.
- Explorar sincronización de perfiles y preferencias entre dispositivos.

## Contribución

Los cambios y reportes son bienvenidos. Para contribuir:

1. Crea un fork y una rama con un nombre descriptivo.
2. Mantén la organización de Core, Features y Shared.
3. Usa componentes standalone, Signals y utilidades de Tailwind cuando corresponda.
4. Añade pruebas para la lógica nueva y verifica la compilación.
5. Utiliza [Conventional Commits](https://www.conventionalcommits.org/) y abre un pull request con los cambios descritos.

Puedes reportar problemas o sugerencias en [GitHub Issues](https://github.com/JoseVale99/dark-flix/issues).

## Licencia y alcance

El proyecto se ha descrito como MIT en su documentación. El archivo de licencia completo aún está pendiente de incorporarse al repositorio.

DarkFlix es un proyecto de frontend y portafolio. La aplicación no aloja archivos multimedia; integra metadatos, imágenes y reproductores proporcionados por servicios externos. Los derechos de las obras y del material gráfico corresponden a sus titulares. La disponibilidad y las condiciones de acceso dependen de los proveedores respectivos.

## Autor

**José Valentín Zárate Carreño**<br>
Full Stack Software Engineer

[Portafolio](https://jose-valentin-zarate.dev.ar/) · [GitHub](https://github.com/JoseVale99) · [LinkedIn](https://www.linkedin.com/in/jose-valentin-zc/)

Si el proyecto te resulta interesante, puedes [darle una estrella en GitHub](https://github.com/JoseVale99/dark-flix).
