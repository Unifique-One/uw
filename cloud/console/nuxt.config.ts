export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },
  ssr: false,
  
  nitro: {
    preset: 'static'
  },
  
  devServer: {
    port: 8080,
    host: 'localhost'
  },
  
  modules: [
    '@nuxt/ui',
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt'
  ],

  ui: {
    global: true,
    icons: ['lucide', 'mdi']
  },

  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: ''
  },

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.ts'
  },

  app: {
    head: {
      title: 'Console Unifique Cloud',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Cloud & Ceph S3 Management Console' }
      ],
      link: [
        { rel: 'icon', type: 'image/webp', href: '/img/unicd.webp' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap' }
      ]
    }
  },

  pinia: {
    storesDirs: ['./stores/**']
  },

  runtimeConfig: {
    public: {
      apiBase: ''
    }
  }
})
