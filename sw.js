// Service Worker para PWA - Control de Guardias
const CACHE_NAME = 'guardias-pwa-v1.0.0';
const urlsToCache = [
    '/',
    '/index.html',
    '/gestor-logo-512.png',
    '/manifest.json',
    'https://fonts.googleapis.com/icon?family=Material+Icons',
    'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
];

// Instalación del Service Worker
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('📦 Cache abierto');
                return cache.addAll(urlsToCache);
            })
            .then(() => {
                console.log('✅ Archivos cacheados exitosamente');
                return self.skipWaiting();
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        console.log('🗑️ Eliminando cache antiguo:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('✅ Service Worker activado y listo');
            return self.clients.claim();
        })
    );
});

// Interceptar peticiones
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Cache hit - devolver respuesta
                if (response) {
                    return response;
                }

                // Clone de la petición
                const fetchRequest = event.request.clone();

                return fetch(fetchRequest).then(response => {
                    // Verificar si es una respuesta válida
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }

                    // Clone de la respuesta
                    const responseToCache = response.clone();

                    // Almacenar en cache
                    caches.open(CACHE_NAME)
                        .then(cache => {
                            // No cachear archivos de API o dinámicos
                            if (!event.request.url.includes('api/') && 
                                !event.request.url.includes('?') &&
                                !event.request.url.includes('export')) {
                                cache.put(event.request, responseToCache);
                            }
                        });

                    return response;
                }).catch(() => {
                    // Offline fallback
                    if (event.request.mode === 'navigate') {
                        return caches.match('/index.html');
                    }
                });
            })
    );
});

// Sincronización en segundo plano (para backups)
self.addEventListener('sync', event => {
    if (event.tag === 'sync-backup') {
        event.waitUntil(syncBackup());
    }
});

async function syncBackup() {
    try {
        const cache = await caches.open(CACHE_NAME);
        const response = await cache.match('/backup-data');
        if (response) {
            const data = await response.json();
            // Aquí se podría enviar a un servidor
            console.log('📤 Backup sincronizado:', data);
        }
    } catch (error) {
        console.error('❌ Error en sincronización:', error);
    }
}

// Notificaciones push (opcional)
self.addEventListener('push', event => {
    const options = {
        body: event.data ? event.data.text() : 'Actualización de guardias disponible',
        icon: 'gestor-logo-512.png',
        badge: 'gestor-logo-512.png',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Ver guardias',
                icon: 'gestor-logo-512.png'
            },
            {
                action: 'close',
                title: 'Cerrar',
                icon: 'gestor-logo-512.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('📋 Control de Guardias', options)
    );
});

self.addEventListener('notificationclick', event => {
    event.notification.close();
    
    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/')
        );
    }
});

console.log('📱 Service Worker de Guardias cargado');