# ARKLONE MUSIC

Reproductor web para escuchar música local y explorar/reproducir contenido de Spotify desde una misma interfaz. Cada fuente conserva su propio motor de reproducción: la aplicación no mezcla audio local con Spotify en una misma cola.

> **Versión:** 0.1.0 · **Estado:** primera versión preparada para despliegue manual.
>
> **Demo:** [arklone-music.vercel.app](https://arklone-music.vercel.app/)

## Contenidos

- [Características](#características)
- [Arquitectura](#arquitectura)
- [Flujos principales](#flujos-principales)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos y desarrollo local](#requisitos-y-desarrollo-local)
- [Variables de entorno](#variables-de-entorno)
- [Pruebas y compilación](#pruebas-y-compilación)
- [Despliegue](#despliegue)
- [Datos, privacidad y límites conocidos](#datos-privacidad-y-límites-conocidos)
- [Decisiones y próximos pasos](#decisiones-y-próximos-pasos)

## Características

### Biblioteca y reproducción local

- Importación de archivos de audio desde el dispositivo.
- Lectura de etiquetas y portadas mediante `music-metadata` cuando el formato las incluye.
- Persistencia de archivos, metadatos y playlists locales en IndexedDB.
- Búsqueda y administración de la biblioteca local.
- Reproducción con `HTMLAudioElement`, controles de transporte y visualizador basado en Web Audio cuando el navegador lo permite.

### Spotify

- Autorización mediante OAuth 2.0 Authorization Code con PKCE.
- Consulta de perfil, playlists, canciones y álbumes guardados, y artistas seguidos.
- Biblioteca ordenable por título, artista y fecha agregada, con el total de canciones guardadas y sus páginas cargadas.
- Búsqueda de canciones, álbumes, artistas y playlists.
- Resultados de canciones paginados con opción para cargar más.
- Reproducción desde una canción seleccionada en un álbum o playlist, con continuidad hacia las canciones anteriores y siguientes.
- Favoritos de canciones, álbumes, artistas y playlists, sincronizados con la biblioteca de Spotify.
- Opción para agregar canciones al final de la cola activa de Spotify sin interrumpir la reproducción.
- Creación de playlists privadas y agregado de canciones desde los resultados o el detalle de un álbum.
- Cola completa de reproducción con canciones anteriores y siguientes; permite reordenar y quitar canciones pendientes.
- Letras sincronizadas con la canción en reproducción cuando están disponibles en LRCLIB.
- Indicador de fuente de audio y dispositivo activo en el reproductor.
- Visualización de errores de autenticación, permisos, conectividad y reproducción.

El acceso a las funciones de Spotify depende de los permisos y las condiciones vigentes de la plataforma. El Web Playback SDK requiere una cuenta Spotify Premium.

### Experiencia de uso

- Dashboard con accesos a las fuentes y estado de reproducción actual.
- Biblioteca unificada con filtros por fuente.
- Reproductor persistente entre rutas.
- Interfaz responsive con tema oscuro Cyber Future.
- PWA instalable en la pantalla de inicio, con interfaz disponible sin conexión; los datos de Spotify no se cachean.
- Controles de reproducción y metadatos de la canción en el panel multimedia del dispositivo cuando el navegador lo soporta.
- Pantalla de configuración que informa el estado de las fuentes y el almacenamiento local.

## Arquitectura

La aplicación está organizada por responsabilidades. Las páginas consumen stores de Zustand; los stores coordinan servicios, persistencia y motores, sin hacer que los componentes visuales dependan directamente de los detalles de Spotify o del audio local.

```mermaid
flowchart TB
    Browser["Navegador"]
    Router["React Router"]
    Shell["AppShell<br/>Sidebar + PlayerBar"]
    Pages["Páginas React"]

    subgraph State["Estado de aplicación · Zustand"]
        LibraryStore["Local library store"]
        LocalPlayerStore["Local player store"]
        SpotifyStore["Spotify store"]
        SourceStore["Playback source store"]
    end

    subgraph Local["Fuente local"]
        Parser["music-metadata<br/>parser bajo demanda"]
        IndexedDB["IndexedDB"]
        LocalEngine["LocalPlayerEngine"]
        Audio["HTMLAudioElement"]
        Analyzer["Web Audio API"]
    end

    subgraph Spotify["Fuente Spotify"]
        Auth["SpotifyAuthService<br/>OAuth + PKCE"]
        Api["Spotify Web API"]
        SpotifyEngine["SpotifyPlayerEngine"]
        SDK["Spotify Web Playback SDK"]
    end

    Browser --> Router --> Shell --> Pages
    Pages --> LibraryStore
    Pages --> LocalPlayerStore
    Pages --> SpotifyStore
    LibraryStore --> Parser
    LibraryStore --> IndexedDB
    LocalPlayerStore --> LocalEngine --> Audio
    LocalEngine --> Analyzer
    SpotifyStore --> Auth
    SpotifyStore --> Api
    SpotifyStore --> SpotifyEngine --> SDK
    LocalPlayerStore --> SourceStore
    SpotifyStore --> SourceStore
```

### Motores intercambiables, fuentes separadas

`IPlayerEngine` define las operaciones comunes de reproducción. `LocalPlayerEngine` y `SpotifyPlayerEngine` implementan esa interfaz, pero mantienen estado y capacidades específicas de su fuente. `playbackSourceStore` serializa los cambios de fuente y pausa la fuente activa antes de iniciar la otra.

```mermaid
flowchart LR
    UI["PlayerBar"]
    LocalStore["Local player store"]
    SpotifyStore["Spotify store"]
    Coordinator["Playback source coordinator"]
    LocalEngine["LocalPlayerEngine"]
    SpotifyEngine["SpotifyPlayerEngine"]
    LocalAudio["HTML audio"]
    SpotifySDK["Spotify SDK"]

    UI --> LocalStore
    UI --> SpotifyStore
    LocalStore --> Coordinator
    SpotifyStore --> Coordinator
    Coordinator -->|"pausa fuente anterior"| LocalEngine
    Coordinator -->|"pausa fuente anterior"| SpotifyEngine
    LocalStore --> LocalEngine --> LocalAudio
    SpotifyStore --> SpotifyEngine --> SpotifySDK
```

El coordinador es una exclusión mutua de reproducción entre fuentes, no una cola compartida. Los controles que Spotify no ofrece por este SDK no se simulan: por ejemplo, aleatorio y repetición se muestran únicamente para la fuente local.

## Flujos principales

### Importar y reproducir música local

```mermaid
sequenceDiagram
    actor Usuario
    participant UI as Música local
    participant Store as Local library store
    participant Parser as Parser de audio
    participant DB as IndexedDB
    participant Engine as LocalPlayerEngine

    Usuario->>UI: Selecciona archivos
    UI->>Store: importFiles(files)
    Store->>Parser: Carga dinámica y lectura de metadatos
    Parser-->>Store: Archivo + metadatos + portada
    Store->>DB: Guarda Blob, metadatos y playlists
    Usuario->>UI: Reproduce una canción
    UI->>Store: playTrack(trackId)
    Store->>Engine: Carga URL temporal y reproduce
    Engine-->>UI: Tiempo, duración, volumen y visualizador
```

Los archivos se guardan como `Blob` en IndexedDB. Al restaurar la biblioteca, se reconstruye un `File` y se crea una URL de objeto temporal para reproducirlo; esa URL no se usa como referencia persistente.

### Conectar Spotify

```mermaid
sequenceDiagram
    actor Usuario
    participant App as Aplicación web
    participant Auth as SpotifyAuthService
    participant Spotify as Spotify Accounts
    participant API as Spotify Web API
    participant SDK as Web Playback SDK

    Usuario->>App: Conectar Spotify
    App->>Auth: Inicia Authorization Code + PKCE
    Auth->>Auth: Genera verifier, challenge y state
    Auth->>Spotify: Redirige con client_id, scopes y challenge
    Spotify-->>App: Callback con code y state
    App->>Auth: Valida state y entrega code_verifier
    Auth->>Spotify: Intercambia code por tokens
    Auth-->>App: Access token en memoria
    Auth->>Auth: Refresh token en localStorage
    App->>API: Consulta biblioteca con Bearer token
    App->>SDK: Inicializa reproductor con token bajo demanda
```

El `state` se comprueba al regresar del proveedor y los parámetros del callback se eliminan de la URL. El token de acceso vive en memoria; el refresh token se conserva en `localStorage` para restaurar la sesión tras recargar y se borra al desconectar. Si se agregan permisos nuevos, la cuenta debe volver a autorizar la aplicación.

### Instalar en el celular

La aplicación es una PWA y necesita servirse por HTTPS (Vercel ya lo proporciona). En Android, abre el sitio en Chrome y usa **Instalar aplicación** desde Inicio para iniciar la instalación; la opción también está disponible en el menú del navegador. En iPhone o iPad, abre el sitio en Safari, toca **Compartir** y selecciona **Agregar a pantalla de inicio**.

La PWA guarda únicamente los archivos de la interfaz para poder abrirla sin conexión. La reproducción, la autenticación y el contenido de Spotify siguen necesitando conexión y las capacidades del navegador; instalarla no convierte el reproductor web en un reproductor nativo.

## Estructura del proyecto

```text
src/
├── app/
│   └── App.tsx                    # Router y rutas de la aplicación
├── components/
│   └── layout/                    # AppShell, Sidebar y PlayerBar
├── core/
│   └── player/                    # IPlayerEngine y coordinación de fuentes
├── features/
│   ├── local-library/
│   │   ├── services/              # Lectura de metadatos
│   │   ├── storage/               # Persistencia IndexedDB
│   │   ├── store/                 # Biblioteca y reproducción local
│   │   └── types.ts
│   └── spotify/
│       ├── components/            # Navegación de contenido Spotify
│       ├── services/              # OAuth, Web API y Web Playback SDK
│       ├── store/
│       └── types.ts
├── pages/                         # Dashboard, biblioteca, Spotify, playlists...
└── styles/                        # Tema y estilos globales
```

## Requisitos y desarrollo local

- Node.js compatible con la versión de Vite declarada en `package.json`.
- npm.
- Navegador moderno con IndexedDB, File API y HTML audio.
- Aplicación registrada en Spotify Developer Dashboard para usar la integración.

Instala dependencias y crea la configuración local:

```powershell
npm ci
Copy-Item .env.example .env.local
```

Configura el Client ID en `.env.local` y registra en Spotify este URI de desarrollo:

```text
http://127.0.0.1:5173/spotify
```

Inicia el entorno:

```bash
npm run dev
```

## Variables de entorno

| Variable | Requerida | Propósito |
| --- | --- | --- |
| `VITE_SPOTIFY_CLIENT_ID` | Sí para Spotify | Client ID público de la aplicación Spotify. |
| `VITE_SPOTIFY_REDIRECT_URI` | No | URI OAuth. Si se omite, se calcula como `window.location.origin + /spotify`. |

El archivo [`.env.example`](.env.example) contiene valores de ejemplo para desarrollo local. Las variables `VITE_*` se insertan en el bundle del navegador: no pongas Client Secrets, tokens ni credenciales privadas allí. El proyecto no necesita Client Secret porque usa PKCE.

## Pruebas y compilación

```bash
npm test
npm run typecheck
npm run build
npm run preview
```

- `npm test`: ejecuta Vitest en modo no interactivo. La suite actual cubre la pantalla de configuración.
- `npm run typecheck`: verifica tipos TypeScript sin emitir archivos.
- `npm run build`: ejecuta TypeScript y genera el bundle de producción en `dist`.
- `npm run preview`: sirve localmente el build generado.

Antes de una publicación, además de la suite automatizada, completa una comprobación manual de importación y reproducción local, OAuth (aceptación y cancelación), navegación directa por rutas, reproducción Spotify en una cuenta elegible y diseño móvil.

## Despliegue

ARKLONE MUSIC es una SPA estática; para esta versión no necesita backend.

1. Sube el código al repositorio y conecta el repositorio con Vercel.
2. Configura `VITE_SPOTIFY_CLIENT_ID` en las variables de entorno de Vercel.
3. Tras obtener la URL asignada por Vercel, configura opcionalmente `VITE_SPOTIFY_REDIRECT_URI` con `https://<dominio>/spotify`.
4. Añade exactamente ese mismo URI en Spotify Developer Dashboard.
5. En Vercel, [vercel.json](vercel.json) reescribe las rutas de la SPA a `index.html`, para que funcionen rutas directas como `/spotify`, `/library` y `/playlists`.
6. Despliega de nuevo si cambias variables de entorno: Vite las incorpora durante el build.
7. Revisa en Spotify Developer Dashboard el modo de acceso, los usuarios permitidos y los requisitos vigentes antes de compartir la aplicación.

## Datos, privacidad y límites conocidos

- **Biblioteca local:** archivos y playlists se guardan en IndexedDB para el origen del sitio. No se suben a un backend ni se sincronizan entre dispositivos. Borrar los datos del sitio puede eliminarlos.
- **Sesión Spotify:** el access token permanece en memoria y el refresh token en `localStorage` de este navegador. La sesión se restaura al recargar la aplicación y se borra al desconectar.
- **Letras:** al abrirlas, se consulta LRCLIB usando título, artista, álbum y duración de la canción. La búsqueda es bajo demanda, no comparte credenciales de Spotify y sus resultados solo se mantienen en memoria durante la sesión.
- **Reproducción Spotify:** depende de Premium, la región, el catálogo, los permisos OAuth y la disponibilidad del SDK.
- **Formatos locales:** la reproducción final depende de los formatos que soporte el navegador. La lectura de metadatos puede no estar disponible para todos los archivos.
- **Visualizador:** la fuente local utiliza análisis Web Audio cuando está soportado; Spotify muestra una animación visual sin acceso al espectro de audio del stream.
- **PWA:** el service worker cachea el shell y los recursos estáticos compilados; no cachea solicitudes ni respuestas de Spotify.
- **Sin backend:** no existen cuentas propias de ARKLONE, sincronización remota ni almacenamiento en la nube.
- **Sin historial persistente:** el Dashboard muestra la reproducción actual; no registra un historial de canciones escuchadas.

## Decisiones y próximos pasos

### Decisiones de arquitectura

- Mantener dos fuentes y motores de reproducción independientes.
- Usar IndexedDB para archivos locales y playlists sin enviar audio a un servidor.
- Usar OAuth Authorization Code con PKCE en el cliente, sin Client Secret.
- No incorporar backend mientras la aplicación no requiera sincronización o servicios propios.
- Cargar el parser de metadatos bajo demanda al importar archivos, reduciendo el JavaScript inicial.

### Fuera del alcance de esta primera versión

- Backend, cuentas ARKLONE, sincronización o base de datos remota.
- Tema Modern Light y preferencias avanzadas.
- Historial persistente de reproducciones.
- Pruebas automatizadas completas de OAuth, IndexedDB y reproducción real. La integración con Spotify requiere además validación manual en una cuenta y un entorno habilitados.
