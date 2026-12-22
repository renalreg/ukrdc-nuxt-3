<template>
  <!-- Compact chip for an internal (UKKA-issued) identifier, e.g. UKRDC ID or PID -->
  <div
    class="inline-flex max-w-full items-center gap-2 rounded-md border border-gray-200 bg-gray-50 py-0.5 pr-0.5 pl-1.5 text-sm"
  >
    <span class="shrink-0 rounded-sm bg-red-700 px-1.5 py-0.5 text-xs font-semibold text-white">{{ label }}</span>
    <span class="sensitive truncate font-semibold tabular-nums">{{ value }}</span>
    <BaseCopyButton :value="value" :label="label" />
  </div>
</template>

<script lang="ts">
import BaseCopyButton from "~/components/base/BaseCopyButton.vue";

export default defineComponent({
  components: {
    BaseCopyButton,
  },
  props: {
    label: {
      type: String,
      required: true,
    },
    value: {
      type: String,
      required: true,
    },
  },
  setup() {
    return {};
  },
});
</script>
