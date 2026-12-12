<template>
  <div>
    <b-breadcrumb>
      <b-breadcrumb-item active>Settings</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Settings - <span class="fw-semi-bold">Deploy Keys</span>
    </h1>
    <div class="key-create">
      <b-form class="key-create-form" @submit.prevent="create">
        <label for="deploy-key-name">Key name</label>
        <b-form-input
          id="deploy-key-name"
          v-model="keyName"
          maxlength="120"
          required
          placeholder="e.g. Firmware Repository"
          :disabled="creating"
          aria-describedby="deploy-key-name-feedback"
          :aria-invalid="String(!!(createServerReason || createClientReason))"
        />
        <b-button type="submit" variant="success" :disabled="creating || !createNameValid || !!createServerReason">{{ creating ? 'Generating…' : 'Generate Deploy Key' }}</b-button>
      </b-form>
      <p id="deploy-key-name-feedback" class="key-name-feedback" aria-live="polite" data-cy="create-key-feedback">{{ createFeedback }}</p>
    </div>
    <AppAlert v-if="error" variant="danger" show dismissible data-cy="keys-error" @dismissed="error = null">{{ error }}</AppAlert>
    <AppAlert v-if="loadFailed" variant="danger" show data-cy="keys-load-error">Could not load deploy keys. Refresh to retry.</AppAlert>
    <p>Deploy keys grant access to private Git repositories. Add the public key to your repository's deploy keys.</p>
    <div v-if="loading" role="status">Loading…</div>
    <div v-else-if="!loadFailed" class="table-responsive">
      <table class="table deploy-keys-table">
        <caption class="visually-hidden">Deploy keys</caption>
        <thead>
          <tr><th><span class="visually-hidden">Select</span></th><th>Name</th><th>Generated</th><th>Public key</th><th>Actions</th></tr>
        </thead>
        <tbody v-for="item in items" :key="item.id" class="key-group" data-cy="deploy-key-group">
          <tr data-cy="deploy-key-row">
            <td></td>
            <td><span class="key-name" dir="auto" :title="item.name" data-cy="key-name">{{ item.name }}</span></td>
            <td class="text-nowrap">{{ formatDate(item.date) }}</td>
            <td class="text-nowrap"><span class="key-fingerprint" title="SHA-256 fingerprint of the public key" data-cy="key-fingerprint">{{ fingerprintText(item.fingerprint) }}</span></td>
            <td class="actions-cell">
              <IconButton :icon="isShown(item) ? 'fa fa-eye-slash' : 'fa fa-eye'" :label="isShown(item) ? 'Hide key' : 'Show key'" :aria-expanded="String(isShown(item))" :aria-controls="'key-text-' + item.id" :disabled="!hasPubkey(item)" data-cy="key-show" @click="toggleKey(item)" />
              <IconButton icon="fa fa-copy" label="Copy key" :disabled="!hasPubkey(item)" data-cy="key-copy" @click="copyToClipboard(item.pubkey)" />
            </td>
          </tr>
          <tr v-if="isShown(item)" class="key-detail-row">
            <td colspan="5"><pre class="key-text" :id="'key-text-' + item.id" data-cy="key-text">{{ item.pubkey }}</pre></td>
          </tr>
        </tbody>
        <tbody v-if="!items.length">
          <tr><td colspan="5">No deploy keys yet. Generate one with the form above.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import IconButton from '@/components/IconButton/IconButton.vue';
import AppAlert from '@/ui/AppAlert.vue';
import { copied } from '@/ui/notify.js';
import { useRsakeysStore } from '@/stores/rsakeys.js';
import { validateKeyName, keyNameMessage } from '@/utils/keyNames.js';

// MGMT-03, ported at strict parity from vue/src/pages/Rsakeys/Rsakeys.vue (D-01, D-02). The page
// keeps a plain <table>, one <tbody class="key-group"> per key, never a List/BTable (D-02).
// Phase 40 D-03: OpenBao unavailable or key generation switched off. The fixed sentence only; the
// code and any OpenBao detail are never shown.
const KEY_SERVICE_UNAVAILABLE = "Deploy keys can't be created right now, try again later.";

export default {
  name: 'Rsakeys',
  components: { IconButton, AppAlert },
  data() {
    return {
      items: [],
      loading: true,
      loadFailed: false,
      creating: false,
      error: null,
      keyName: '',
      createServerReason: null,
      shownIds: [],
    };
  },
  computed: {
    // Generate form (UI-K09): an empty field only disables Generate; any other refused name is
    // named under the form, and a server invalid_key_name reason replaces it until the name changes.
    createNameValid() { return validateKeyName(this.keyName).ok; },
    createClientReason() {
      const check = validateKeyName(this.keyName);
      return check.ok || check.reason === 'empty' ? null : check.reason;
    },
    createFeedback() {
      const reason = this.createServerReason || this.createClientReason;
      return reason ? keyNameMessage(reason) : '';
    },
  },
  watch: {
    keyName() { this.createServerReason = null; },
  },
  created() { this.loadData(); },
  methods: {
    ...mapState(useRsakeysStore, { getItems: 'getItems' }),
    ...mapActions(useRsakeysStore, ['fetchItems', 'createItem']),
    // The client check runs first; the server stays the authority, so its invalid_key_name
    // reason is shown under the form and the typed name is kept (KEY-04, D-07).
    async create() {
      // A name the server refused stays refused until it is edited (the watcher clears it).
      if (this.creating || !validateKeyName(this.keyName).ok || this.createServerReason) return;
      this.creating = true;
      this.error = null;
      this.createServerReason = null;
      try {
        const result = await this.createItem(this.keyName.trim());
        if (result && result.success) {
          this.keyName = '';
          await this.loadData();
          return;
        }
        if (result && result.response === 'invalid_key_name') {
          this.createServerReason = typeof result.reason === 'string' && result.reason ? result.reason : 'unknown';
          return;
        }
        if (result && result.response === 'key_service_unavailable') {
          this.error = KEY_SERVICE_UNAVAILABLE;
          return;
        }
        this.error = 'Could not generate the deploy key. Try again.';
      } catch (e) {
        this.error = 'Could not generate the deploy key. Try again.';
      } finally {
        this.creating = false;
      }
    },
    isShown(item) { return this.shownIds.includes(item.id); },
    // Several keys may be open at once; ids are kept in an array.
    toggleKey(item) {
      this.shownIds = this.isShown(item) ? this.shownIds.filter((id) => id !== item.id) : this.shownIds.concat(item.id);
    },
    hasPubkey(item) { return typeof item.pubkey === 'string' && item.pubkey.length > 0; },
    fingerprintText(value) { return typeof value === 'string' && value ? value : '—'; },
    // A failed load clears everything behind one non-dismissible alert (UI-K12); a successful one
    // prunes the open keys to listed ids (UI-K13). Only the first load shows Loading… (`loading`
    // starts true); a reload after a generate refreshes the rows in place.
    async loadData() {
      try {
        await this.fetchItems();
        const items = this.getItems() || [];
        const listed = items.map((item) => item.id);
        this.items = items;
        this.loadFailed = false;
        this.shownIds = this.shownIds.filter((id) => listed.includes(id));
      } catch (e) {
        this.items = [];
        this.shownIds = [];
        this.loadFailed = true;
        this.error = null;
      } finally {
        this.loading = false;
      }
    },
    formatDate(value) {
      if (!value) return '—';
      const date = new Date(value);
      return isNaN(date.getTime()) ? '—' : date.toLocaleString();
    },
    async copyToClipboard(value) {
      if (!value) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try { await navigator.clipboard.writeText(value); } catch (e) { this.copyFallback(value); }
        } else {
          this.copyFallback(value);
        }
        copied();
      } catch (e) {
        this.error = 'Could not copy the key. Use Show key and copy the text manually.';
      }
    },
    copyFallback(value) {
      const el = document.createElement('textarea');
      el.value = value;
      document.body.appendChild(el);
      try {
        el.select();
        if (!document.execCommand('copy')) throw new Error('copy failed');
      } finally {
        document.body.removeChild(el);
      }
    },
  },
};
</script>
