<template>
  <button
    type="button"
    class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    :aria-label="`Copy ${label}`"
    :title="copied ? 'Copied' : `Copy ${label}`"
    @click="copy"
  >
    <!-- Copy icon -->
    <svg
      v-if="!copied"
      class="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4" />
    </svg>
    <!-- Tick icon, shown briefly after copying -->
    <svg
      v-else
      class="h-4 w-4 text-green-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
    <span class="sr-only" aria-live="polite">{{ copied ? `${label} copied` : "" }}</span>
  </button>
</template>

<script lang="ts">
export default defineComponent({
  props: {
    value: {
      type: String,
      required: true,
    },
    label: {
      type: String,
      default: "value",
    },
  },
  setup(props) {
    const copied = ref(false);
    let resetTimer: ReturnType<typeof setTimeout> | undefined;

    async function copy() {
      try {
        await navigator.clipboard.writeText(props.value);
        copied.value = true;
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copied.value = false;
        }, 1500);
      } catch {
        // Clipboard access can be refused (e.g. insecure context or browser permissions).
        // Fail quietly; the value is still visible on screen to copy by hand.
      }
    }

    onBeforeUnmount(() => {
      clearTimeout(resetTimer);
    });

    return { copied, copy };
  },
});
</script>
