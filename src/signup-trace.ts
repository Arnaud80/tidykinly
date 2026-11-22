// Opt-in QA trace. Record only event names and whether each field is filled.
export function enableSignupTrace() {
  const selector = '#auth-form[data-intent="signup"]';
  const fields = ["auth-email", "auth-password", "auth-password-confirmation"];
  let currentForm: HTMLFormElement | null = null;
  let previousState = "";

  function record(event: string) {
    const form = document.querySelector<HTMLFormElement>(selector);
    if (!form) {
      if (currentForm) console.info("[signup-trace] form removed");
      currentForm = null;
      previousState = "";
      return;
    }

    const filled = fields.map((id) => !!form.querySelector<HTMLInputElement>(`#${id}`)?.value);
    const state = `email=${filled[0]} password=${filled[1]} confirmation=${filled[2]}`;
    if (event === "field state" && form === currentForm && state === previousState) return;
    console.info(
      "[signup-trace]",
      event,
      form === currentForm ? "same form" : "new form",
      state,
    );
    currentForm = form;
    previousState = state;
  }

  for (const event of ["input", "change", "focusin", "focusout", "submit"]) {
    document.addEventListener(event, (e) => {
      if (e.target instanceof Element && e.target.closest(selector)) record(event);
    }, true);
  }

  for (const event of ["focus", "blur"]) {
    window.addEventListener(event, () => record(`window ${event}`));
  }

  // Some browser autofill transitions do not emit a DOM input event.
  window.setInterval(() => { if (currentForm) record("field state"); }, 250);

  new MutationObserver(() => {
    if (document.querySelector(selector) !== currentForm) record("DOM update");
  }).observe(document.querySelector("#app")!, { childList: true, subtree: true });
}
