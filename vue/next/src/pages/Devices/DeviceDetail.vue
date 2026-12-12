<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item to="/app/devices">Devices</b-breadcrumb-item>
      <b-breadcrumb-item active>{{ $route.params.udid }}</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Device - <span class="fw-semi-bold">{{ $route.params.udid }}</span>
    </h1>
  </div>
</template>

<script>
// Phase 5 route stub (05-02): a minimal valid page frame so the lazy route resolves and the build
// stays green. 05-10 replaces this file with the real Device Detail page; router.js is not touched again.
export default {
  name: 'DeviceDetail',
};
</script>
