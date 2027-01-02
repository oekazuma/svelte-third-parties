<script lang="ts">
  import { enhance } from '$app/forms';

  let { form } = $props();
</script>

<form
  method="POST"
  use:enhance={() =>
    ({ update }) =>
      update({ reset: false })}
>
  <input name="token" aria-label="Token" />
  <input name="action" aria-label="Action" value="signup" />
  <button>Send</button>
</form>

<output>{form?.answers}</output>
