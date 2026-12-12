<template>
  <div v-if="device">
    <b-breadcrumb>
      <b-breadcrumb-item to="/app/devices">Devices</b-breadcrumb-item>
      <b-breadcrumb-item active>{{ device.alias }}</b-breadcrumb-item>
    </b-breadcrumb>
    <h1 class="page-title">
      Device - <span class="fw-semi-bold">{{ device.alias }}</span>
    </h1>

    <!-- POL-01 D-18 (UI-C06): the content column is capped at 1140px, left-aligned under the title. -->
    <div class="device-detail-content" data-cy="device-detail-content">
      <AppAlert v-if="error" variant="danger" show dismissible @dismissed="error = null">{{ error }}</AppAlert>
      <AppAlert v-if="message" variant="success" show dismissible @dismissed="message = null">{{ message }}</AppAlert>

      <b-card title="Actions" class="mb-3" data-cy="card-actions">
        <b-button ref="buildButton" variant="primary" class="me-2 mb-2" data-cy="action-build" :disabled="buildPending" @click="buildDevice">
          <b-spinner v-if="buildPending" small aria-hidden="true" data-cy="action-build-spinner"></b-spinner>
          <i v-else class="fa fa-cogs" aria-hidden="true"></i>
          <span class="button-text">Build Firmware</span>
        </b-button>
        <span class="visually-hidden" role="status" data-cy="action-build-status">{{ buildPending ? 'Requesting build…' : '' }}</span>
        <b-button variant="danger" class="me-2 mb-2" @click="revokeDevice"><i class="fa fa-trash me-1" aria-hidden="true" /> Revoke Device</b-button>
        <b-button variant="warning" data-cy="action-transfer" class="me-2 mb-2" @click="openTransfer"><i class="fa fa-exchange me-1" aria-hidden="true" /> Transfer Device</b-button>
      </b-card>

      <b-row>
        <!-- Left: metadata -->
        <b-col cols="12">
          <b-card title="Device Info" class="mb-3" data-cy="card-device-info">
            <table class="table table-sm table-borderless mb-0">
              <tbody>
                <tr><td class="text-muted" style="width:140px">UDID</td><td><code>{{ device.udid }}</code></td></tr>
                <tr><td class="text-muted">MAC</td><td>{{ device.mac }}</td></tr>
                <tr><td class="text-muted">Platform</td><td>{{ device.platform }}</td></tr>
                <tr><td class="text-muted">Firmware</td><td>{{ device.firmware }}</td></tr>
                <tr><td class="text-muted">Version</td><td>{{ device.version }}</td></tr>
                <tr><td class="text-muted">Status</td><td>{{ device.status }}</td></tr>
                <tr><td class="text-muted">Last seen</td><td>{{ fromNow(device.lastupdate) }}</td></tr>
                <tr><td class="text-muted">Commit</td><td><code>{{ device.commit }}</code></td></tr>
                <tr>
                  <td class="text-muted">MQTT Channel</td>
                  <td>
                    <code data-cy="mqtt-channel">{{ mqttChannel }}</code>
                    <b-button size="sm" variant="link" class="p-0 ms-2" data-cy="mqtt-channel-copy" aria-label="Copy MQTT channel" @click="copyText(mqttChannel)"><i class="fa fa-clipboard" aria-hidden="true"></i></b-button>
                  </td>
                </tr>
              </tbody>
            </table>
            <!-- Legacy shows the device's transformer error above its status. -->
            <AppAlert v-if="device.transformer_error" variant="danger" show class="mt-2 mb-0" data-cy="transformer-error">{{ device.transformer_error }}</AppAlert>
          </b-card>

          <b-card title="Network" class="mb-3">
            <table class="table table-sm table-borderless mb-0">
              <tbody>
                <tr><td class="text-muted" style="width:140px">RSSI</td><td data-cy="device-rssi">{{ rssiText }}</td></tr>
                <tr v-if="device.snr !== undefined && device.snr !== null"><td class="text-muted">SNR</td><td data-cy="device-snr">{{ device.snr }}</td></tr>
                <tr><td class="text-muted">Station</td><td>{{ device.station }}</td></tr>
                <tr><td class="text-muted">Lat/Lon</td><td>{{ device.lat }}, {{ device.lon }}</td></tr>
              </tbody>
            </table>
            <!-- Only for a usable location (utils/deviceGeo.js); legacy 0/0 or junk shows no map. -->
            <div v-if="mapPins.length" class="mt-2" data-cy="device-map">
              <device-map :pins="mapPins" :height="220" />
            </div>
          </b-card>
        </b-col>
      </b-row>
    </div>

    <AppModal id="transfer-modal" title="Transfer Device" ok-title="Transfer" ok-variant="warning" @ok="transferDevice">
      <p>Transfer this device to another owner.</p>
      <b-form-group label="Target owner email" label-for="transfer-to">
        <b-form-input id="transfer-to" v-model="transferForm.to" placeholder="owner@example.com" required />
      </b-form-group>
      <AppCheckbox v-model="transferForm.mig_sources" class="mb-2" data-cy="transfer-mig-sources">Migrate source repositories</AppCheckbox>
      <AppCheckbox v-model="transferForm.mig_apikeys" data-cy="transfer-mig-apikeys">Migrate API keys</AppCheckbox>
      <template #footer="{ ok, cancel }">
        <b-button variant="secondary" data-cy="device-transfer-cancel" @click="cancel()">Cancel</b-button>
        <b-button variant="warning" data-cy="device-transfer-ok" @click="ok()">Transfer</b-button>
      </template>
    </AppModal>
  </div>
  <div v-else-if="loading" class="text-center py-5">
    <b-spinner label="Loading device..." />
    <p class="text-muted mt-2">Loading device...</p>
  </div>
  <div v-else>
    <AppAlert variant="warning" show>Device not found.</AppAlert>
    <b-button to="/app/devices" variant="secondary">Back to Devices</b-button>
  </div>
</template>

<script>
import { mapState, mapActions } from 'pinia';
import AppAlert from '@/ui/AppAlert.vue';
import AppCheckbox from '@/ui/AppCheckbox.vue';
import AppModal from '@/ui/AppModal.vue';
import DeviceMap from '@/components/DeviceMap/DeviceMap.vue';
import { confirm } from '@/ui/confirm.js';
import { showModal, hideModal } from '@/ui/modal.js';
import { useDevicesStore } from '@/stores/devices.js';
import { useBuildlogStore } from '@/stores/buildlog.js';
import { useTransformersStore } from '@/stores/transformers.js';
import { useRepositoriesStore } from '@/stores/repositories.js';
import { useApikeysStore } from '@/stores/apikeys.js';
import { useChannelsStore } from '@/stores/channels.js';
import { fromNow } from '@/utils/time.js';
import { platformInfo } from '@/utils/platforms.js';
import { devicePins, formatRssi } from '@/utils/deviceGeo.js';
import { DEFAULT_CATEGORY } from '@/utils/deviceSettings.js';

// DEV-02, ported at strict parity from vue/src/pages/Devices/DeviceDetail.vue (D-01, D-02).
// The map is the amCharts DeviceMap (05-08); this page owns the [data-cy=device-map] hook and the
// no-map branch for a device without a usable location. Build History opens the one shared build-log
// dialog through openBuildLog() (05-09); this page never mounts a dialog of its own.

export default {
  name: 'DeviceDetail',
  components: { AppAlert, AppCheckbox, AppModal, DeviceMap },
  data() {
    return {
      device: null,
      loading: true,
      error: null,
      message: null,
      // POL-01 D-17: set from the Build Firmware click until POST /build settles; not the build itself.
      buildPending: false,
      editForm: {
        alias: '', description: '', transformers: [], auto_update: false,
        keyhash: null, source: null, icon: 1, category: DEFAULT_CATEGORY, tags: [], timezone_utc: '', mesh_ids: [],
      },
      // Re-evaluated every minute so "It is … in the device's timezone" stays current.
      now: new Date(),
      clockTimer: null,
      buildHistory: [],
      transferForm: { to: '', mig_sources: false, mig_apikeys: false },
    };
  },
  computed: {
    rssiText() {
      return this.device ? formatRssi(this.device.rssi) : '—';
    },
    // One pin, or none when the device has no usable location.
    mapPins() {
      return this.device ? devicePins([this.device]) : [];
    },
    // Legacy: '/' + owner + '/' + udid. The device list carries the owner id.
    mqttChannel() {
      if (!this.device) return '';
      return '/' + (this.device.owner || '') + '/' + this.device.udid;
    },
    buildSupported() {
      return !!this.device && platformInfo(this.device.platform).build === true;
    },
  },
  created() {
    // The route is reused for another udid; a leave (params become empty) must not reload.
    this.$watch(() => this.$route.params.udid, (udid) => { if (udid) this.loadDevice(); }, { immediate: true });
    this.clockTimer = setInterval(() => { this.now = new Date(); }, 60000);
  },
  beforeUnmount() {
    clearInterval(this.clockTimer);
  },
  methods: {
    fromNow,
    ...mapState(useDevicesStore, { getByUdid: 'getByUdid' }),
    ...mapState(useBuildlogStore, { getBuildItems: 'getItems' }),
    ...mapState(useTransformersStore, { getTransformers: 'getItems' }),
    ...mapState(useRepositoriesStore, { getRepositories: 'getItems' }),
    ...mapState(useApikeysStore, { getApikeys: 'getItems' }),
    ...mapState(useChannelsStore, { getChannels: 'getItems' }),
    ...mapActions(useDevicesStore, ['loadDevices', 'revokeDevices', 'buildFirmware', 'transferDevices']),
    ...mapActions(useBuildlogStore, ['fetchBuildLog']),
    ...mapActions(useTransformersStore, { fetchTransformers: 'fetchItems' }),
    ...mapActions(useRepositoriesStore, { fetchRepositories: 'fetchItems' }),
    ...mapActions(useApikeysStore, { fetchApikeys: 'fetchItems' }),
    ...mapActions(useChannelsStore, { fetchChannels: 'fetchItems' }),
    // A re-read never overwrites a draft the user changed that the triggering save did not write
    // (CR-01). The list is read through the throwing loader: when it fails after a stored write,
    // the device on screen (with the written values) stays instead of the stale store item (WR-05).
    async loadDevice() {
      this.loading = true;
      const udid = this.$route.params.udid;
      const results = await Promise.allSettled([
        this.loadDevices(), this.fetchBuildLog(), this.fetchTransformers(),
        this.fetchRepositories(), this.fetchApikeys(), this.fetchChannels(),
      ]);
      if (results.some(result => result.status === 'rejected')) this.error = 'Some device details could not be loaded. Refresh to retry.';
      const before = this.device;
      if (results[0].status === 'rejected' && before) this.device = before;
      else this.device = this.getByUdid()(udid) || null;
      if (this.device) {
        this.editForm.alias = this.device.alias;
        this.editForm.description = this.device.description || '';
        this.editForm.transformers = [...(this.device.transformers || [])];
        const allBuilds = this.getBuildItems() || [];
        this.buildHistory = allBuilds.filter(b => b.udid === udid);
      }
      this.loading = false;
    },
    async copyText(text) {
      try {
        await navigator.clipboard.writeText(text);
        this.message = 'Copied to clipboard.';
      } catch (e) {
        this.error = 'Could not copy. Select the text and copy it manually.';
      }
    },
    // One POST /build per click (D-17, UI-C05): a second click, a double click or a key repeat
    // while the request is in flight returns at once. The flag is reset however the request
    // settles; the build itself is not tracked. A button that had focus gets it back, because
    // the disabled button drops focus to the body; a mouse user's focus is never moved.
    async buildDevice() {
      if (this.buildPending) return;
      const ref = this.$refs.buildButton;
      const button = ref && ref.$el ? ref.$el : ref;
      const hadFocus = !!button && typeof document !== 'undefined' && document.activeElement === button;
      this.message = null;
      this.error = null;
      this.buildPending = true;
      let result;
      try {
        result = await this.buildFirmware({ udid: this.device.udid, source_id: this.device.source });
      } catch (e) {
        result = { success: false };
      } finally {
        this.buildPending = false;
      }
      if (result && result.success) this.message = 'Build triggered.';
      else this.error = this.buildFailure(result);
      if (hadFocus) {
        this.$nextTick(() => {
          if (typeof button.focus === 'function') button.focus();
        });
      }
    },
    // The API answers a failed /build with { success: false, response: <reason> }; the reason
    // is shown as text when it is a non-blank string, else Build failed. (44 IN-01).
    buildFailure(result) {
      const text = (v) => (typeof v === 'string' && v.trim() !== '' ? v : null);
      return (result && (text(result.message) || text(result.response))) || 'Build failed.';
    },
    // Only an explicit OK revokes (T-05-13); Esc, the backdrop, the X and Cancel send nothing.
    async revokeDevice() {
      const confirmed = await confirm('Revoke this device? This cannot be undone.', {
        title: 'Confirm Revoke', okVariant: 'danger', okTitle: 'Revoke',
      });
      if (!confirmed) return;
      const result = await this.revokeDevices([this.device.udid]);
      if (result && result.success) {
        this.$router.push('/app/devices');
      } else {
        this.error = (result && result.message) || 'Failed to revoke device.';
      }
    },
    openTransfer() { showModal('transfer-modal'); },
    async transferDevice(bvModalEvt) {
      bvModalEvt.preventDefault();
      if (!this.transferForm.to.trim()) return;
      const result = await this.transferDevices({
        udids: [this.device.udid],
        to: this.transferForm.to.trim(),
        mig_sources: this.transferForm.mig_sources,
        mig_apikeys: this.transferForm.mig_apikeys,
      });
      hideModal('transfer-modal');
      if (result && result.success) {
        this.$router.push('/app/devices');
      } else {
        this.error = (result && result.message) || 'Failed to transfer device.';
      }
    },
  },
};
</script>
