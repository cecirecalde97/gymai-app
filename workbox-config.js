module.exports = {
  globDirectory: 'dist/',
  globPatterns: ['**/*.{html,js,css,png,jpg,gif,svg,ico,woff,woff2}'],
  swDest: 'dist/sw.js',
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: [
    {
      // Exercise images from GitHub CDN
      urlPattern: /^https:\/\/raw\.githubusercontent\.com\/.*/i,
      handler: 'StaleWhileRevalidate',
      options: {
        cacheName: 'exercise-images',
        expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
      },
    },
    {
      // Backend API — network first, fall back to cache
      urlPattern: /^https:\/\/.*railway\.app\/api\/.*/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'api-cache',
        networkTimeoutSeconds: 4,
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
      },
    },
  ],
};
