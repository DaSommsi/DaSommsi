/** Language switch and click-to-zoom. The initial language is set inline in <head>. */

const buttons = [...document.querySelectorAll("[data-set-lang]")];

function setLang(lang) {
  document.documentElement.lang = lang;
  buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === lang)));
  try {
    localStorage.setItem("app_lang", lang);
  } catch {
    // Storage can be blocked; the switch still works for this page.
  }
}

buttons.forEach((b) => b.addEventListener("click", () => setLang(b.dataset.setLang)));
setLang(document.documentElement.lang);

const zoomable = document.querySelectorAll("img[data-zoom]");
if (zoomable.length) {
  const dialog = document.createElement("dialog");
  dialog.className = "zoom";
  const big = document.createElement("img");
  dialog.append(big);
  document.body.append(dialog);
  dialog.addEventListener("click", () => dialog.close());

  zoomable.forEach((img) => {
    img.tabIndex = 0;
    const open = () => {
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      dialog.showModal();
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter") open();
    });
  });
}
