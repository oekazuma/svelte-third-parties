<script lang="ts">
  import { resolve } from '$app/paths';
  import { getCalApi } from 'svelte-third-parties/cal';

  let log = $state<string[]>([]);

  async function book() {
    try {
      const cal = await getCalApi({ nonce: 'abc' });
      cal('modal', { calLink: 'ada/popup', config: { layout: 'month_view' } });
    } catch (error) {
      log.push(String(error));
    }
  }
</script>

<button onclick={book}>Book</button>
<a href={resolve('/cal')}>Inline</a>

<output>{log.join(', ')}</output>
