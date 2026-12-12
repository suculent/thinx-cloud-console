<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>Settings</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Settings - <span class="fw-semi-bold">Environment Globals</span>
    </h1>

    <div class="settings-add">
      <b-button variant="success" data-cy="enviro-add"><i class="fa fa-plus" aria-hidden="true"></i><span class="button-text">Add Variable</span></b-button>
    </div>

    <AppAlert v-if="error" variant="danger" show dismissible @dismissed="error = null">{{ error }}</AppAlert>
    <AppAlert v-if="loadFailed" variant="danger" show data-cy="enviros-load-error">Could not load environment variables. Refresh to retry.</AppAlert>

    <p>Global environment variables are available to all your devices during firmware builds.</p>

    <!-- Page-local table (UI-T19, UI-T20): rows keyed by the variable name; values are never listed. -->
    <div v-if="loading" role="status">Loading…</div>
    <div v-else-if="!loadFailed" class="table-responsive">
      <table class="table table-striped enviros-table">
        <caption class="visually-hidden">Environment variables</caption>
        <thead>
          <tr><th><span class="visually-hidden">Select</span></th><th>Key</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.label" data-cy="enviro-row">
            <td><AppCheckbox v-model="selectedKeys" :value="item.label" :aria-label="'Select ' + item.label" :disabled="isDeleting(item)" data-cy="enviro-select" /></td>
            <td><span class="enviro-key" :title="item.label" data-cy="enviro-key">{{ item.label }}</span></td>
            <td class="actions-cell">
              <IconButton icon="fa fa-pencil" label="Edit value" :disabled="isDeleting(item)" data-cy="enviro-edit" />
            </td>
          </tr>
          <tr v-if="!items.length">
            <td colspan="3">No environment variables yet. Add one with Add Variable.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import IconButton from '@/components/IconButton/IconButton.vue';
import AppAlert from '@/ui/AppAlert.vue';
import AppCheckbox from '@/ui/AppCheckbox.vue';
import { useEnvirosStore } from '@/stores/enviros.js';

// MGMT-04, ported at strict parity from vue/src/pages/Enviros/Enviros.vue (D-01, D-02). The page
// keeps a plain <table> (never List). Only the variable names are listed: a value is write-only
// and never read back, shown, retained or logged (T-05-11). The page load uses loadItems, which
// throws on any failed answer, never fetchItems, which would swallow a refused reply.
export default {
  name: 'Enviros',
  components: { IconButton, AppAlert, AppCheckbox },
  data() {
    return {
      items: [],
      selectedKeys: [],
      loading: true,
      loadFailed: false,
      error: null,
      deletingKeys: [],
    };
  },
  created() {
    this.$watch(() => this.$route.params, () => { this.loadData(); }, { immediate: true });
  },
  methods: {
    ...mapState(useEnvirosStore, { getItems: 'getItems' }),
    ...mapActions(useEnvirosStore, { loadEnviros: 'loadItems' }),
    isDeleting(item) { return this.deletingKeys.includes(item.label); },
    // The listed rows; the selection keeps only names that are still listed (UI-T25). An
    // undefined store list is an empty one (WR-02).
    showItems(items) {
      const rows = items || [];
      const listed = rows.map((item) => item.label);
      this.items = rows;
      this.selectedKeys = this.selectedKeys.filter((name) => listed.includes(name));
    },
    // Only the first load shows Loading… (`loading` starts true); reloads refresh in place.
    // A failed load clears the rows and the selection behind one non-dismissible alert and
    // leaves the action error alone (UI-T25).
    async loadData() {
      try {
        await this.loadEnviros();
        this.showItems(this.getItems());
        this.loadFailed = false;
      } catch (e) {
        this.items = [];
        this.selectedKeys = [];
        this.loadFailed = true;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
