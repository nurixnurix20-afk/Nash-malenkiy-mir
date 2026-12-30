"use strict";

// An intentionally local purchase simulation. No credentials, payments or API calls.
// Player links and downloaded gifts never participate in the storefront.
if (!window.giftId && !sharedLink.test(location.hash))
  window.Shop = (() => {
    const key = "semya.mir.trial-purchase.v1",
      modal = $("purchase"),
      owner = $("manageVault");
    let locked = true,
      role = null,
      useLook = false;
    try {
      locked = localStorage.getItem(key) !== "unlocked";
    } catch {}
    const original = window.story,
      demoKey = "semya.mir.demo-recipient";
    const sample = (to) => {
      const s = {
        ...freshGift(),
        husband: "Юсуф",
        wife: "Амина",
        look: demoPair.map((person) => person.slice()),
        to,
      };
      return Object.assign(s, Letters.build(s));
    };
    function selectDemo(to) {
      role = to;
      window.story = to === "husband" ? sample(to) : original;
      data = window.story;
      $$("[data-demo-for]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.demoFor === to));
      try {
        localStorage.setItem(demoKey, to);
      } catch {}
      updateStart();
    }
    $$("[data-demo-for]").forEach(
      (b) =>
        (b.onclick = () => {
          if (!locked) selectDemo(b.dataset.demoFor);
        }),
    );
    function sync() {
      document.documentElement.classList.toggle("shopClosed", locked);
      $("resetPurchase").hidden = locked;
      if (Vault.enabled) (locked ? $("ownerAccess") : $("form")).append(owner);
      $$(".season").forEach((el, i) => {
        el.querySelector("small").innerHTML = locked
          ? i
            ? icon("lock") + "Полная игра"
            : icon("play") + "Демо"
          : places[i] + " →";
      });
      $("box").classList.remove("open");
      $("box").ariaExpanded = "false";
      $("box").nextElementSibling.hidden = false;
      $("invite").hidden = true;
      $("box").setAttribute("aria-label", locked ? "Попробовать весеннюю сцену" : "Открыть подарок");
      $("box").nextElementSibling.textContent = locked ? "Попробовать бесплатно" : "Нажмите на подарок";
      if (locked) $("startLabel").textContent = "Играть в демо";
      else {
        let chosen = role;
        try {
          chosen ||= localStorage.getItem(demoKey);
        } catch {}
        selectDemo(chosen === "husband" ? "husband" : "wife");
      }
    }
    function dialog(section, tag, title, image) {
      for (const id of ["trialChoice", "orderOffer", "orderThanks"]) $(id).hidden = id !== section;
      $("orderArt").hidden = !image;
      if (image) $("orderImage").src = asset(image);
      $("orderTag").textContent = tag;
      $("orderTitle").textContent = title;
      modal.dataset.view = section;
      if (!modal.open) modal.showModal();
      $("orderTitle").focus({ preventScroll: true });
      modal.scrollTop = 0;
    }
    function choose() {
      dialog("trialChoice", "Бесплатная сцена", "Для кого подарок?");
      $$("[data-trial]").forEach((b) => {
        const c = b.querySelector("canvas").getContext("2d"),
          husband = b.dataset.trial === "husband";
        c.clearRect(0, 0, 336, 225);
        Couple.together(c, 168, 216, 197, demoPair, 0, false, 1, 1, {
          scene: 0,
          gesture: husband ? "tea" : "bouquet",
          progress: 1,
          giver: husband ? 1 : 0,
        });
      });
    }
    function tryStory(to) {
      role = to;
      modal.close();
      startGame({ ...sample(to), trial: true });
    }
    function offer(finished = false) {
      dialog(
        "orderOffer",
        "Наш маленький мир",
        finished ? "Весна только началась" : "Подарите вашу историю",
        "cover.webp",
      );
      $("offerText").textContent = finished
        ? "Впереди ещё семь открыток. Дайте героям ваши имена и подарите эту прогулку " +
          (role === "husband" ? "мужу." : "жене.")
        : "Соберите игру для близкого человека. Получатель откроет её бесплатно.";
      $("retryTrial").textContent = finished ? "Попробовать другую историю" : "Попробовать бесплатно";
    }
    $("mockBuy").onclick = () => {
      if (!locked) return;
      let saved = false;
      try {
        localStorage.setItem(key, "unlocked");
        saved = true;
      } catch {}
      locked = false;
      if (role && !restoredDraft && (!revision || pendingDelete)) setCopy({ to: role });
      sync();
      $("purchaseScope").textContent = saved
        ? "Доступ открыт в этом браузере. Сбросить демо-покупку можно внизу страницы."
        : "Доступ открыт до закрытия или обновления вкладки.";
      $("createNow").textContent =
        restoredDraft || (revision && !pendingDelete) ? "Продолжить создание" : "Создать подарок";
      dialog("orderThanks", "Демо-покупка", "Вся игра открыта", "garden.webp");
    };
    $("createNow").onclick = () => {
      modal.close();
      // Trial choices can seed a fresh gift. Never replace a saved couple or their words.
      if (!restoredDraft && (!revision || pendingDelete)) {
        if (useLook) {
          $("useLook").click();
          return;
        }
      }
      openWizard();
    };
    $("closeOrder").onclick = () => modal.close();
    $("retryTrial").onclick = choose;
    $$("[data-trial]").forEach((b) => (b.onclick = () => tryStory(b.dataset.trial)));
    $$("[data-buy]").forEach(
      (b) =>
        (b.onclick = () => {
          useLook = false;
          offer();
        }),
    );
    $("resetPurchase").onclick = () => {
      try {
        localStorage.removeItem(key);
      } catch {}
      locked = true;
      role = null;
      useLook = false;
      sync();
      $("top").scrollIntoView();
    };
    // Keep the paid paths' normal listeners. Only intercept entry points on the public landing page.
    document.addEventListener(
      "click",
      (e) => {
        if (!locked) return;
        const target = e.target.closest(
          "#startGame,#tour,.season,#box,#useLook,[data-edit],#invite,#starsTour,#quietTour,#roomTour",
        );
        if (!target) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        useLook = target.id === "useLook";
        if (target.matches("#startGame,#tour,#box,.season:first-child")) choose();
        else offer();
      },
      true,
    );
    sync();
    return {
      get locked() {
        return locked;
      },
      finished: () => offer(true),
    };
  })();
