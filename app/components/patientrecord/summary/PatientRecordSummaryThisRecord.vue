<template>
  <!-- Identifiers that belong to this specific record (not the patient as a whole) -->
  <UCard :ui="{ body: 'p-0 sm:p-0' }">
    <dl class="divide-y divide-gray-200 text-sm">
      <div class="flex items-center justify-between gap-4 px-4 py-2">
        <dt>
          <span class="rounded-sm bg-red-700 px-1.5 py-0.5 text-xs font-semibold text-white">PID</span>
        </dt>
        <dd class="flex min-w-0 items-center gap-1">
          <span class="sensitive truncate font-semibold tabular-nums">{{ record.pid }}</span>
          <BaseCopyButton :value="record.pid" label="PID" />
        </dd>
      </div>
      <!-- Optional: the UKRDC ID this record is linked to (used where there is no Related Records header to show it) -->
      <div v-if="showUkrdcid" class="flex items-center justify-between gap-4 px-4 py-2">
        <dt>
          <span class="rounded-sm bg-red-700 px-1.5 py-0.5 text-xs font-semibold text-white">UKRDC ID</span>
        </dt>
        <dd class="flex min-w-0 items-center gap-1">
          <span class="sensitive truncate font-semibold tabular-nums">{{ record.ukrdcid }}</span>
          <BaseCopyButton :value="record.ukrdcid" label="UKRDC ID" />
        </dd>
      </div>
      <div class="flex items-center justify-between gap-4 px-4 py-3">
        <dt class="text-gray-500">Sending facility</dt>
        <dd class="font-medium">{{ record.sendingfacility }}</dd>
      </div>
      <div class="flex items-center justify-between gap-4 px-4 py-3">
        <dt class="text-gray-500">Extract</dt>
        <dd class="font-medium">{{ record.sendingextract }}</dd>
      </div>
    </dl>
  </UCard>
</template>

<script lang="ts">
import type { PatientRecordSchema } from "@ukkidney/ukrdc-axios-ts";

import BaseCopyButton from "~/components/base/BaseCopyButton.vue";

export default defineComponent({
  components: {
    BaseCopyButton,
  },
  props: {
    record: {
      type: Object as () => PatientRecordSchema,
      required: true,
    },
    showUkrdcid: {
      type: Boolean,
      default: false,
    },
  },
  setup() {
    return {};
  },
});
</script>
