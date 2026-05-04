// Firebase Cloud Messaging Service Worker for Syntra
// This file is needed for push notifications to work in the webview

importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js');

// Firebase configuration placeholder
// Replace with your actual Firebase config when setting up FCM
const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

// Only initialize if config is provided
if (firebaseConfig.apiKey) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message:', payload);
    const title = payload.notification?.title || 'Syntra';
    const options = {
      body: payload.notification?.body || '',
      icon: '/syntra-icon.png',
      badge: '/syntra-icon.png',
      tag: `syntra-push-${Date.now()}`,
    };
    self.registration.showNotification(title, options);
  });
}

// Listen for push events directly (for Capacitor)
self.addEventListener('push', (event) => {
  if (!event.data) return;
  
  try {
    const data = event.data.json();
    const title = data.notification?.title || 'Syntra';
    const options = {
      body: data.notification?.body || '',
      icon: '/syntra-icon.png',
      badge: '/syntra-icon.png',
      tag: `syntra-push-${Date.now()}`,
      data: data.data || {},
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch (e) {
    // Fallback for plain text push
    const title = 'Syntra';
    const options = {
      body: event.data ? event.data.text() : '',
      icon: '/syntra-icon.png',
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const data = event.notification.data || {};
  const urlToOpen = data.url || '/';
  
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if available
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          return client.focus();
        }
      }
      // Open new window
      return self.clients.openWindow(urlToOpen);
    })
  );
});
