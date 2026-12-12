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

        <!-- Right: editable fields + actions -->
        <b-col cols="12">
          <b-card title="Edit Device" class="mb-3">
            <b-form-group label="Alias">
              <b-input-group>
                <b-form-input v-model="editForm.alias" />
                <b-button variant="primary" @click="saveField('alias')">Save</b-button>
              </b-input-group>
            </b-form-group>
            <b-form-group label="Description">
              <b-input-group>
                <b-form-input v-model="editForm.description" />
                <b-button variant="primary" @click="saveField('description')">Save</b-button>
              </b-input-group>
            </b-form-group>
            <!-- Legacy parity (device.html "Auto Update"): shown only for platforms THiNX can build,
                 saved on toggle. The API reads it on check-in and on a push to the linked repository. -->
            <b-form-group
              v-if="buildSupported"
              label="Auto Update"
              label-for="device-auto-update"
              description="Build and deliver new firmware automatically when the linked repository changes."
              class="mb-0"
              data-cy="auto-update-group">
              <AppCheckbox
                id="device-auto-update"
                v-model="editForm.auto_update"
                switch
                :disabled="autoUpdateSaving"
                data-cy="auto-update-switch"
                @change="saveAutoUpdate">
                {{ editForm.auto_update ? 'On' : 'Off' }}
              </AppCheckbox>
            </b-form-group>
          </b-card>

          <!-- Legacy parity (services/console/src/app/views/device.html): the device settings the Legacy
               Device view edits. Selects and toggles save on change, text fields have a Save button.
               Every select reads the VALUE from @update:model-value: bootstrap-vue-next would hand
               @change a DOM Event, and "— No API key —" (null) must stay null. -->
          <b-card title="Device Settings" class="mb-3" data-cy="card-device-settings">
            <b-form-group label="API Key" label-for="device-apikey">
              <b-input-group>
                <b-form-select id="device-apikey" v-model="editForm.keyhash" :options="apikeyOptions" :disabled="settingsSaving" data-cy="apikey-select" @update:model-value="saveApikey" />
                <b-button variant="warning" to="/app/apikeys" data-cy="manage-apikeys">Manage API Keys</b-button>
              </b-input-group>
              <AppAlert v-if="!editForm.keyhash" variant="warning" show class="mt-2 mb-0" data-cy="apikey-missing">
                <strong><i class="fa fa-warning" aria-hidden="true"></i> No API Key assigned.</strong>
                We recommend one API Key per device to track key usage and misuse. A key is required for build.
                <span v-if="isSigfox">On Sigfox, change the key in the <a href="https://backend.sigfox.com" target="_blank" rel="noopener noreferrer">Sigfox Backend</a> callback configuration manually.</span>
              </AppAlert>
            </b-form-group>

            <b-form-group label="Source" label-for="device-source" :description="buildSupported ? null : 'This platform runs vendor firmware; THiNX does not build it.'">
              <b-input-group>
                <b-form-select id="device-source" v-model="editForm.source" :options="sourceOptions" :disabled="!buildSupported || sourceSaving" data-cy="source-select" @update:model-value="changeSource" />
                <b-button variant="warning" to="/app/repositories" data-cy="manage-repositories">Manage Repositories</b-button>
              </b-input-group>
            </b-form-group>

            <b-form-group label="Icon">
              <div class="d-flex align-items-center">
                <span class="device-icon me-2" :class="'platform-' + platformKey"><img class="device-icon-symbol" :src="iconSrc(editForm.icon)" alt="Current device icon" data-cy="device-icon-current"></span>
                <b-button size="sm" variant="secondary" :aria-expanded="showIcons ? 'true' : 'false'" data-cy="device-icon-toggle" @click="showIcons = !showIcons">{{ showIcons ? 'Close' : 'Change icon' }}</b-button>
              </div>
              <div v-if="showIcons" class="device-icon-picker mt-2" role="listbox" aria-label="Device icons" data-cy="device-icon-picker">
                <button
                  v-for="n in iconNumbers"
                  :key="n"
                  type="button"
                  class="device-icon-choice"
                  :class="{ 'is-selected': n === editForm.icon }"
                  role="option"
                  :aria-selected="n === editForm.icon ? 'true' : 'false'"
                  :aria-label="'Icon ' + n"
                  :disabled="settingsSaving"
                  @click="pickIcon(n)"><img :src="iconSrc(n)" alt=""></button>
              </div>
            </b-form-group>

            <b-form-group label="Category" label-for="device-category">
              <b-form-select id="device-category" v-model="editForm.category" :options="categoryOptions" :disabled="settingsSaving" data-cy="category-select" @update:model-value="saveCategory" />
            </b-form-group>

            <b-form-group label="Tags" label-for="device-tags" description="Type a tag and press Enter.">
              <b-input-group>
                <b-form-tags input-id="device-tags" v-model="editForm.tags" separator="," remove-on-delete placeholder="Add tag…" :disabled="settingsSaving" data-cy="tags-input" />
                <b-button variant="primary" :disabled="!tagsDirty || settingsSaving" data-cy="tags-save" @click="saveTags">Save</b-button>
              </b-input-group>
            </b-form-group>

            <!-- A select, not a text input with a datalist: typing into a datalist-backed input
                 crashes the Electron renderer Cypress runs in (SIGSEGV, CI 2026-11-06). -->
            <b-form-group label="Timezone" label-for="device-timezone" :description="deviceTimeText">
              <b-form-select id="device-timezone" v-model="editForm.timezone_utc" :options="timezoneSelectOptions" :disabled="settingsSaving" data-cy="timezone-select" @update:model-value="saveTimezone" />
            </b-form-group>

            <b-form-group label="Mesh Channels" class="mb-0">
              <AppCheckboxGroup
                v-if="meshOptions.length"
                v-model="editForm.mesh_ids"
                :options="meshOptions"
                :disabled="meshSaving"
                stacked
                data-cy="mesh-checkboxes"
                @change="changeMesh" />
              <p v-else class="mb-1" data-cy="mesh-empty">No channels yet.</p>
              <b-button size="sm" variant="warning" class="mt-1" to="/app/channels" data-cy="manage-channels">Manage Channels</b-button>
            </b-form-group>
          </b-card>

          <b-card v-if="device.source" title="Linked Repository" class="mb-3">
            <p class="mb-1">{{ linkedRepository ? linkedRepository.alias : 'Repository unavailable' }}</p>
            <p v-if="linkedRepository" class="font-monospace text-break">
              <a v-if="linkedRepositoryHref" :href="linkedRepositoryHref" target="_blank" rel="noopener noreferrer" data-cy="linked-repository-url">{{ linkedRepository.url }}</a>
              <span v-else data-cy="linked-repository-url">{{ linkedRepository.url }}</span>
            </p>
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
import AppCheckboxGroup from '@/ui/AppCheckboxGroup.vue';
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
import { DEVICE_SYMBOLS } from '@/utils/deviceSymbols.js';
import { CATEGORIES, DEFAULT_CATEGORY, ICON_COUNT, iconNumber, iconFileNumber, normalizeCategory, timezoneNames, timezoneAbbr, timeInZone, cleanTags, sameSet } from '@/utils/deviceSettings.js';

// DEV-02, ported at strict parity from vue/src/pages/Devices/DeviceDetail.vue (D-01, D-02).
// The map is the amCharts DeviceMap (05-08); this page owns the [data-cy=device-map] hook and the
// no-map branch for a device without a usable location. Build History opens the one shared build-log
// dialog through openBuildLog() (05-09); this page never mounts a dialog of its own.

export default {
  name: 'DeviceDetail',
  components: { AppAlert, AppCheckbox, AppCheckboxGroup, AppModal, DeviceMap },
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
      // Single-shot flag for the Auto Update switch: one PUT per toggle.
      autoUpdateSaving: false,
      // Device Settings card (Legacy parity): one write at a time per kind.
      settingsSaving: false,
      sourceSaving: false,
      meshSaving: false,
      showIcons: false,
      iconNumbers: Array.from({ length: ICON_COUNT }, (_, i) => i + 1),
      timezoneOptions: timezoneNames(),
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
    // Same gate as the Legacy Auto Update row and the device list's Build action.
    buildSupported() {
      return !!this.device && platformInfo(this.device.platform).build === true;
    },
    platformKey() {
      return this.device ? platformInfo(this.device.platform).key : 'unknown';
    },
    isSigfox() {
      return this.platformKey === 'sigfox';
    },
    // Keys by alias, hash prefix to tell same-named keys apart. A keyhash with no key behind it
    // (deleted key) still gets an option, so the select shows it instead of going blank.
    apikeyOptions() {
      const keys = (this.getApikeys() || []).filter(k => k && typeof k.hash === 'string');
      const options = [{ value: null, text: '— No API key —' }, ...keys.map(k => ({ value: k.hash, text: (k.alias || 'Unnamed key') + ' (' + k.hash.slice(0, 6) + ')' }))];
      const current = this.device && this.device.keyhash;
      if (current && !keys.some(k => k.hash === current)) options.push({ value: current, text: '(missing key) ' + String(current).slice(0, 6) });
      return options;
    },
    sourceOptions() {
      const repos = (this.getRepositories() || []).filter(r => r && r.id);
      const options = [{ value: null, text: '— No source —' }, ...repos.map(r => ({ value: r.id, text: (r.alias || r.id) + (r.url ? ' — ' + r.url : '') }))];
      const current = this.device && this.device.source;
      if (current && !repos.some(r => r.id === current)) options.push({ value: current, text: '(missing repository) ' + current });
      return options;
    },
    categoryOptions() {
      return CATEGORIES.map(c => ({ value: c, text: c }));
    },
    meshOptions() {
      const channels = (this.getChannels() || []).filter(c => c && c.mesh_id);
      const known = new Set(channels.map(c => c.mesh_id));
      const attached = (this.device && Array.isArray(this.device.mesh_ids)) ? this.device.mesh_ids : [];
      const missing = attached.filter(id => id && !known.has(id));
      return [...channels.map(c => ({ value: c.mesh_id, text: c.alias || c.mesh_id })), ...missing.map(id => ({ value: id, text: '(missing) ' + id }))];
    },
    tagsDirty() {
      return !!this.device && !sameSet(cleanTags(this.editForm.tags), cleanTags(this.device.tags));
    },
    // IANA zones the browser knows; a stored zone outside that list still gets an option.
    timezoneSelectOptions() {
      const zones = [...this.timezoneOptions];
      const current = this.device && this.device.timezone_utc;
      if (current && !zones.includes(current)) zones.unshift(current);
      if (!zones.includes('UTC')) zones.push('UTC');
      return [{ value: '', text: '— Choose a timezone —', disabled: true }, ...zones.map(z => ({ value: z, text: z }))];
    },
    deviceTimeText() {
      const zone = this.device && this.device.timezone_utc;
      const time = zone ? timeInZone(zone, this.now) : null;
      return time ? `It is ${time} in the device's timezone.` : 'No timezone set.';
    },
    linkedRepository() {
      return (this.getRepositories() || []).find(repo => repo.id === this.device.source) || null;
    },
    // Repository URLs are user-entered: only http(s) is ever bound to an href; SSH remotes,
    // javascript:, data: and anything unparseable stay plain text (G-35-4).
    linkedRepositoryHref() {
      const url = this.linkedRepository && this.linkedRepository.url;
      if (typeof url !== 'string') return null;
      try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
      } catch (e) {
        return null;
      }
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
    ...mapActions(useDevicesStore, ['loadDevices', 'revokeDevices', 'buildFirmware', 'transferDevices', 'updateDevice', 'attachSource', 'detachSource', 'attachMesh', 'detachMesh']),
    ...mapActions(useBuildlogStore, ['fetchBuildLog']),
    ...mapActions(useTransformersStore, { fetchTransformers: 'fetchItems' }),
    ...mapActions(useRepositoriesStore, { fetchRepositories: 'fetchItems' }),
    ...mapActions(useApikeysStore, { fetchApikeys: 'fetchItems' }),
    ...mapActions(useChannelsStore, { fetchChannels: 'fetchItems' }),
    // b_medium_NN.png for icons 1..73, otherwise 01.
    iconSrc(raw) { return DEVICE_SYMBOLS['b_medium_' + iconFileNumber(raw) + '.png']; },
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
      const keepAlias = !!before && this.editForm.alias !== before.alias;
      const keepDescription = !!before && (this.editForm.description || '') !== (before.description || '');
      const keepTags = !!before && this.tagsDirty;
      if (results[0].status === 'rejected' && before) this.device = before;
      else this.device = this.getByUdid()(udid) || null;
      if (this.device) {
        if (!keepAlias) this.editForm.alias = this.device.alias;
        if (!keepDescription) this.editForm.description = this.device.description || '';
        this.editForm.transformers = [...(this.device.transformers || [])];
        // Saved on toggle, so there is never an unsaved draft to keep. Only a stored `true`
        // is on: the API's auto-update checks are truthy/=== true, and a missing field is off.
        this.editForm.auto_update = this.device.auto_update === true;
        // Selects, the icon and the mesh ticks save on change, so they always mirror the device;
        // tags have a Save button and keep an unsaved draft like alias does.
        this.syncSettings();
        if (!keepTags) this.editForm.tags = cleanTags(this.device.tags);
        const allBuilds = this.getBuildItems() || [];
        this.buildHistory = allBuilds.filter(b => b.udid === udid);
      }
      this.loading = false;
    },
    async saveField(field) {
      const value = this.editForm[field];
      const result = await this.updateDevice({
        udid: this.device.udid,
        changes: { [field]: value },
      });
      if (result && result.success) {
        // A copy: this.device is the store's own item and must not be mutated in place.
        this.device = Object.assign({}, this.device, { [field]: value });
        this.message = 'Saved.';
        await this.loadDevice();
      } else {
        this.error = (result && result.message) || 'Failed to save.';
      }
    },
    // The switch's user change (AppCheckbox hands over the boolean, not a DOM Event; not a watcher,
    // so loadDevice() setting it is not a save). A failed save puts the switch back to the stored value.
    async saveAutoUpdate(value) {
      if (this.autoUpdateSaving) return;
      const enabled = value === true;
      this.autoUpdateSaving = true;
      let result = null;
      try {
        result = await this.updateDevice({ udid: this.device.udid, changes: { auto_update: enabled } });
      } catch (e) {
        result = null;
      }
      if (result && result.success) {
        this.device = Object.assign({}, this.device, { auto_update: enabled });
        this.message = enabled ? 'Auto Update enabled.' : 'Auto Update disabled.';
        this.autoUpdateSaving = false;
        await this.loadDevice();
      } else {
        this.editForm.auto_update = this.device.auto_update === true;
        this.error = (result && result.message) || 'Could not save Auto Update.';
        this.autoUpdateSaving = false;
      }
    },
    // The save-on-change settings back to what the device stores (after a refused write).
    syncSettings() {
      if (!this.device) return;
      this.editForm.keyhash = this.device.keyhash || null;
      this.editForm.source = this.device.source || null;
      this.editForm.icon = iconNumber(this.device.icon) || 1;
      this.editForm.category = normalizeCategory(this.device.category);
      this.editForm.timezone_utc = this.device.timezone_utc || '';
      this.editForm.mesh_ids = Array.isArray(this.device.mesh_ids) ? [...this.device.mesh_ids] : [];
    },
    // One PUT /device for a Device Settings field (API key, icon, category, tags, timezone).
    // A refused write puts the controls back to the stored values.
    async saveSetting(changes, okMessage) {
      if (this.settingsSaving || !this.device) return false;
      this.settingsSaving = true;
      let result = null;
      try {
        result = await this.updateDevice({ udid: this.device.udid, changes });
      } catch (e) {
        result = null;
      }
      this.settingsSaving = false;
      if (result && result.success) {
        this.device = Object.assign({}, this.device, changes);
        this.message = okMessage;
        await this.loadDevice();
        return true;
      }
      this.syncSettings();
      this.error = (result && typeof result.message === 'string' && result.message) || 'Could not save the device settings.';
      return false;
    },
    // The selects hand over the chosen VALUE (@update:model-value): "— No API key —" stays null.
    saveApikey(value) {
      return this.saveSetting({ keyhash: value }, 'API key saved.');
    },
    saveCategory(value) {
      return this.saveSetting({ category: value }, 'Category saved.');
    },
    async pickIcon(n) {
      if (iconNumber(n) === null) return;
      if (n === iconNumber(this.device.icon)) { this.showIcons = false; return; }
      this.editForm.icon = n;
      if (await this.saveSetting({ icon: n }, 'Icon saved.')) this.showIcons = false;
    },
    async saveTags() {
      await this.saveSetting({ tags: cleanTags(this.editForm.tags) }, 'Tags saved.');
    },
    async saveTimezone(value) {
      const zone = (typeof value === 'string' ? value : '').trim();
      if (zone === (this.device.timezone_utc || '')) return;
      const abbr = timezoneAbbr(zone);
      if (!zone || abbr === null) {
        this.syncSettings();
        this.error = 'Choose a timezone from the list, for example Europe/Prague.';
        return;
      }
      await this.saveSetting({ timezone_utc: zone, timezone_abbr: abbr }, 'Timezone saved.');
    },
    // Source select: a repository attaches it (PUT /source/attach), "No source" detaches.
    async changeSource(value) {
      if (this.sourceSaving || !this.device) return;
      const sourceId = value || null;
      if (sourceId === (this.device.source || null)) return;
      this.sourceSaving = true;
      let result = null;
      try {
        result = sourceId
          ? await this.attachSource({ udid: this.device.udid, source_id: sourceId })
          : await this.detachSource({ udid: this.device.udid });
      } catch (e) {
        result = null;
      }
      this.sourceSaving = false;
      if (result && result.success) {
        this.device = Object.assign({}, this.device, { source: sourceId });
        this.message = sourceId ? 'Repository attached.' : 'Repository detached.';
        await this.loadDevice();
      } else {
        this.syncSettings();
        this.error = sourceId ? 'Could not attach the repository.' : 'Could not detach the repository.';
      }
    },
    // Mesh ticks (AppCheckboxGroup hands over the array): each newly ticked channel is attached,
    // each unticked one detached (PUT /mesh/attach, /mesh/detach), one request at a time.
    async changeMesh(selected) {
      if (this.meshSaving || !this.device) return;
      const stored = Array.isArray(this.device.mesh_ids) ? this.device.mesh_ids : [];
      const wanted = Array.isArray(selected) ? selected : [];
      const add = wanted.filter(id => !stored.includes(id));
      const remove = stored.filter(id => !wanted.includes(id));
      if (!add.length && !remove.length) return;
      this.meshSaving = true;
      const now = new Set(stored);
      let failed = 0;
      const run = async (action, mesh_id) => {
        try {
          const result = await action({ udid: this.device.udid, mesh_id });
          return !!(result && result.success);
        } catch (e) {
          return false;
        }
      };
      for (const mesh_id of add) {
        if (await run(this.attachMesh, mesh_id)) now.add(mesh_id); else failed++;
      }
      for (const mesh_id of remove) {
        if (await run(this.detachMesh, mesh_id)) now.delete(mesh_id); else failed++;
      }
      this.meshSaving = false;
      this.device = Object.assign({}, this.device, { mesh_ids: [...now] });
      if (failed) this.error = 'Could not update ' + failed + ' mesh channel(s).';
      else this.message = 'Mesh channels saved.';
      await this.loadDevice();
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
