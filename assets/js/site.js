/* Team Jatayu site behaviour: header state, mobile menu, scroll reveal,
   active nav link, results scroller, photo lightbox, contact form -> email draft.
   No scroll listeners: everything scroll-related uses IntersectionObserver. */
(() => {
  const d = document;
  const root = d.documentElement;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header: solid background once the top of the page is out of view.
  const header = d.querySelector(".site-header");
  new IntersectionObserver(([entry]) => header.classList.toggle("is-scrolled", !entry.isIntersecting))
    .observe(d.getElementById("top-sentinel"));

  // Mobile menu.
  const toggle = d.querySelector(".menu-toggle");
  const nav = d.getElementById("site-nav");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    root.classList.toggle("menu-open", open);
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  d.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
  });
  matchMedia("(min-width: 1200px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  // Reveal sections as they enter the viewport.
  const reveal = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      obs.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  d.querySelectorAll("[data-reveal]").forEach((el) => reveal.observe(el));

  // Mark the nav link for the section in the middle of the screen.
  const links = new Map(
    [...d.querySelectorAll('.nav-list a[href^="#"]')].map((a) => [a.getAttribute("href").slice(1), a])
  );
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      links.forEach((a) => a.removeAttribute("aria-current"));
      links.get(entry.target.id)?.setAttribute("aria-current", "true");
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = d.getElementById(id); if (s) spy.observe(s); });

  // Results scroller buttons: move one card at a time.
  d.querySelectorAll("[data-scroll]").forEach((btn) => {
    const track = d.getElementById(btn.getAttribute("aria-controls"));
    btn.addEventListener("click", () => {
      const card = track.querySelector("li");
      const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
      track.scrollBy({ left: step * Number(btn.dataset.scroll), behavior: reduceMotion ? "auto" : "smooth" });
    });
  });

  // Lightbox for every [data-lightbox] link. Without JS the links open the image itself.
  const box = d.querySelector(".lightbox");
  const items = [...d.querySelectorAll("[data-lightbox]")];
  const boxImg = box.querySelector("img");
  const boxCap = box.querySelector("figcaption");
  let index = 0;
  const show = (i) => {
    index = (i + items.length) % items.length;
    const link = items[index];
    boxImg.src = link.href;
    boxImg.alt = link.querySelector("img").alt;
    boxCap.textContent = link.dataset.caption || link.closest("figure")?.querySelector("figcaption")?.textContent || "";
  };
  items.forEach((link, i) => link.addEventListener("click", (e) => {
    e.preventDefault();
    show(i);
    box.showModal();
  }));
  box.querySelector(".lb-prev").addEventListener("click", () => show(index - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(index + 1));
  box.querySelector(".lb-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });

  // Contact form: validate, then open an email draft to the team.
  // ponytail: mailto needs no backend; swap for a form service if the team wants submissions without an email app.
  const form = d.querySelector(".contact-form");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = form.querySelector(".form-status");
    let firstBad = null;
    form.querySelectorAll("[required]").forEach((field) => {
      const bad = !field.value.trim() || !field.checkValidity();
      field.setAttribute("aria-invalid", String(bad));
      d.getElementById(field.getAttribute("aria-describedby")).textContent = bad ? field.dataset.error : "";
      if (bad && !firstBad) firstBad = field;
    });
    if (firstBad) { status.textContent = ""; firstBad.focus(); return; }
    const v = (name) => form.elements[name].value.trim();
    const subject = `${v("topic")}: message from ${v("name")}`;
    const body = `${v("message")}\n\n${v("name")}\n${v("email")}`;
    location.href = `mailto:teamjatayumait@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = "Your email app should now open with the message ready to send. If it does not, write to teamjatayumait@gmail.com.";
  });
})();
