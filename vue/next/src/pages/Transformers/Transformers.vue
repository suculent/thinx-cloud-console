<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>Settings</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Settings - <span class="fw-semi-bold">Transformers</span>
    </h1>

    <!-- Tracer scope (06-07): the create dialog, bulk toolbar and typed-confirm delete land in 06-08.
         Until then the add button is present but disabled. -->
    <div class="settings-add">
      <b-button variant="success" data-cy="transformer-add" disabled><i class="fa fa-plus" aria-hidden="true"></i><span class="button-text">Add Transformer</span></b-button>
    </div>

    <AppAlert v-if="loadFailed" variant="danger" show data-cy="transformers-load-error">Could not load transformers. Refresh to retry.</AppAlert>

    <p>Status transformers are JavaScript functions that process and transform device status data before display.</p>

    <div v-if="loading" role="status">Loading…</div>
    <div v-else-if="!loadFailed" class="table-responsive">
      <table class="table table-striped transformers-table">
        <caption class="visually-hidden">Transformers</caption>
        <thead>
          <tr><th>Name</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.utid" data-cy="transformer-row">
            <td><span class="transformer-name" dir="auto" :title="displayName(item)" data-cy="transformer-name">{{ displayName(item) }}</span></td>
            <td class="actions-cell">
              <IconButton icon="fa fa-wrench icon-white" label="Edit" data-cy="transformer-edit" @click="editTransformer(item.utid)" />
            </td>
          </tr>
          <tr v-if="!items.length">
            <td colspan="2">No transformers yet.</td>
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
import { useTransformersStore } from '@/stores/transformers.js';

// Minimal tracer list (06-07): rows plus Edit so the editor is reachable. 06-08 completes it.
export default {
  name: 'Transformers',
  components: { IconButton, AppAlert },
  data() {
    return { items: [], loading: true, loadFailed: false };
  },
  created() {
    this.loadData();
  },
  methods: {
    ...mapState(useTransformersStore, { getItems: 'getItems' }),
    ...mapActions(useTransformersStore, { fetchItems: 'fetchItems' }),
    // The stored alias when it is a non-blank string, else the utid (UI-T05).
    displayName(item) {
      return typeof item.alias === 'string' && item.alias.trim() ? item.alias : item.utid;
    },
    editTransformer(utid) {
      this.$router.push({ name: 'TransformerEditor', params: { utid } });
    },
    async loadData() {
      try {
        await this.fetchItems();
        this.items = Array.isArray(this.getItems()) ? this.getItems() : [];
        this.loadFailed = false;
      } catch (e) {
        this.items = [];
        this.loadFailed = true;
      }
      this.loading = false;
    },
  },
};
</script>
