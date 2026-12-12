<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>Management</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Management - <span class="fw-semi-bold">Repositories</span>
    </h1>

    <p>
      <b-button variant="success" data-cy="repo-add" @click="openCreate">Add Repository</b-button>
      <b-button
        variant="danger"
        data-cy="repo-delete"
        @click="deleteSelected"
        :disabled="!isSelected"
        class="ms-2"
      >Delete ({{ selectedCount }})</b-button>
    </p>

    <AppAlert v-if="error" variant="danger" show dismissible data-cy="repositories-error" @dismissed="error = null">{{ error }}</AppAlert>
    <AppAlert v-if="loadFailed" variant="danger" show data-cy="repositories-load-error">Could not load repositories. Refresh to retry.</AppAlert>

    <List
      v-if="!loadFailed"
      data-cy="repos-table"
      @selection-update="selectionUpdated"
      :datasource="items"
      :dataheaders="headers"
      :showLoading="loading"
    >
      <template #cell(platform)="{ value }"><PlatformBullet :platform="value" /></template>
    </List>
  </div>
</template>

<script>
import List from '@/components/List/List.vue';
import PlatformBullet from '@/components/PlatformBullet/PlatformBullet.vue';
import AppAlert from '@/ui/AppAlert.vue';
import { mapState, mapActions } from 'pinia';
import { useRepositoriesStore } from '@/stores/repositories.js';

// MGMT-02, ported at strict parity from vue/src/pages/Repositories/Repositories.vue (D-01, D-02).
// There is deliberately no device-count column: GET /source does not return one (REPO-05 is
// deferred in the store), so the columns are exactly what getHeaders() returns.
export default {
  name: "Repositories",
  components: { List, PlatformBullet, AppAlert },
  data() {
    return {
      isSelected: false,
      selectedCount: 0,
      selectedIds: [],
      items: [],
      headers: [],
      loading: true,
      loadFailed: false,
      error: null,
    };
  },
  created() {
    this.$watch(() => this.$route.params, () => { this.loadData(); }, { immediate: true });
  },
  methods: {
    ...mapState(useRepositoriesStore, { getItems: 'getItems', getHeaders: 'getHeaders' }),
    ...mapActions(useRepositoriesStore, ['fetchItems', 'createItem', 'deleteItems']),
    openCreate() {},
    async deleteSelected() {
      const source_ids = this.selectedIds
        .map(id => this.items.find(item => item.id === id))
        .filter(Boolean)
        .map(item => item.id);
      if (!source_ids.length) return;
      const result = await this.deleteItems(source_ids);
      if (!result.success) {
        this.error = result.message || 'Failed to delete repositories.';
      } else if (result.refreshed === false) {
        // The delete was stored but the follow-up read failed: reload, so the page shows
        // the load error instead of the deleted rows (audit W2).
        await this.loadData();
      } else {
        // The store re-read the list after the delete; show it (PD-09).
        this.items = this.getItems() || [];
      }
      this.selectedIds = [];
      this.isSelected = false;
      this.selectedCount = 0;
    },
    selectionUpdated(value) {
      this.isSelected = value.count > 0;
      this.selectedCount = value.count;
      this.selectedIds = value.items || [];
    },
    // A network failure throws out of repositories/fetchItems (audit W2): show one load error
    // and no stale rows or selection, so nothing stale can be deleted. A refused reply resolves
    // with the current list, as before.
    async loadData() {
      this.loading = true;
      try {
        await this.fetchItems();
        this.items = this.getItems() || [];
        this.headers = this.getHeaders() || [];
        this.loadFailed = false;
      } catch (e) {
        this.items = [];
        this.selectedIds = [];
        this.isSelected = false;
        this.selectedCount = 0;
        this.loadFailed = true;
        this.error = null;
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
