<script setup lang="ts">
definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})
navigateTo('/dashboard', { replace: true })
</script>
<template><div /></template>
