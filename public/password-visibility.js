(() => {
  const css = document.createElement("style");
  css.textContent = ".password-eye-wrap{position:relative;display:flex;align-items:center;width:100%;min-width:0}.password-eye-wrap>input{flex:1;min-width:0;padding-inline-end:48px!important}.password-eye-toggle{position:absolute;inset-inline-end:6px;top:50%;transform:translateY(-50%);width:38px;height:36px;padding:4px;border:0;background:transparent;color:#d9b65e;font-size:19px;line-height:1;cursor:pointer;border-radius:8px}.password-eye-toggle:focus-visible{outline:2px solid #e7b84f;outline-offset:2px}.password-eye-toggle:hover{background:#e7b84f1c}";
  document.head.append(css);
  function enhance(root=document) {
    root.querySelectorAll('input[type="password"]').forEach(input => {
      if (input.dataset.eyeReady === "1" || !input.parentNode) return;
      input.dataset.eyeReady = "1";
      const wrap = document.createElement("span");
      wrap.className = "password-eye-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.append(input);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "password-eye-toggle";
      button.textContent = "◉";
      button.setAttribute("aria-label", "إظهار كلمة المرور");
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        const visible = input.type === "password";
        input.type = visible ? "text" : "password";
        button.textContent = visible ? "◎" : "◉";
        button.setAttribute("aria-label", visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
        button.setAttribute("aria-pressed", String(visible));
        input.focus({preventScroll:true});
      });
      wrap.append(button);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => enhance());
  else enhance();
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node.nodeType === 1) { if (node.matches?.('input[type="password"]')) enhance(node.parentNode); enhance(node); }
  }))).observe(document.documentElement, {childList:true,subtree:true});
})();